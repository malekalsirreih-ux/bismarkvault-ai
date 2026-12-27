import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import * as schema from "../schema.js";
import type { Ctx, InferenceOptions } from "./index.js";

const MIGRATIONS = [
  "0001_initial.sql","0002_analyses_and_followups.sql","0003_deadlines_and_letters.sql",
  "0004_cases_and_negotiation_letters.sql","0005_country_packs_and_feedback.sql",
  "0006_weather_cache.sql","0007_developer_waitlist.sql",
  "0008_control_center_permissions_approvals_audit.sql","0009_phase2_money_legal_family.sql",
  "0010_phase3_business_operations_developers.sql","0011_phase4_sentinel_trust.sql",
];

let client: ReturnType<typeof createClient> | undefined;
let db: ReturnType<typeof drizzle> | undefined;
let ready: Promise<void> | undefined;

export function getClient() {
  if (!client) {
    const url = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL || "file:./data/bismarkvault.db";
    client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN || undefined });
  }
  return client;
}
export function getDb() { if (!db) db = drizzle(getClient(), { schema }); return db; }

export async function ensureRuntimeTables() { const c=getClient(); await c.execute(`CREATE TABLE IF NOT EXISTS _bv_rate_limit (bucket TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0, reset_at INTEGER NOT NULL)`); }
// SQLite has no ADD COLUMN IF NOT EXISTS, so check the live schema first.
// This keeps migrations safely re-runnable after a partial first run
// (e.g. tables created but _bv_migrations not yet recorded) without
// touching existing rows.
async function executeMigrationStatement(c: ReturnType<typeof getClient>, stmt: string) {
  const alter = stmt.match(/^ALTER\s+TABLE\s+["'`]?(\w+)["'`]?\s+ADD\s+COLUMN\s+["'`]?(\w+)["'`]?/i);
  if (alter?.[1] && alter[2]) {
    const cols = await c.execute(`PRAGMA table_info(${alter[1]})`);
    if (cols.rows.some((row: any) => String(row.name).toLowerCase() === alter[2]!.toLowerCase())) return;
  }
  try {
    await c.execute(stmt);
  } catch (err: any) {
    // Belt and braces for races/partial runs: an already-existing
    // table/index/column is the desired end state, not a failure.
    if (/already exists|duplicate column/i.test(String(err?.message || err))) return;
    throw err;
  }
}

export async function ensureDatabase(migrations: Record<string, string>) {
  if (!ready) ready = (async () => {
    const c = getClient();
    await c.execute(`CREATE TABLE IF NOT EXISTS _bv_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)`);
    await c.execute(`CREATE TABLE IF NOT EXISTS _bv_ai_budget (
      month TEXT PRIMARY KEY, spent_eur REAL NOT NULL DEFAULT 0,
      reserved_eur REAL NOT NULL DEFAULT 0, calls INTEGER NOT NULL DEFAULT 0)`);
    await c.execute(`CREATE TABLE IF NOT EXISTS _bv_rate_limit (
      bucket TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0, reset_at INTEGER NOT NULL)`);
    for (const name of MIGRATIONS) {
      const seen = await c.execute({ sql: "SELECT name FROM _bv_migrations WHERE name=?", args: [name] });
      if (seen.rows.length) continue;
      const sql = migrations[name];
      if (!sql) throw new Error(`Missing migration ${name}`);
      for (const stmt of sql.split(/;\s*(?:\n|$)/).map(s => s.trim()).filter(Boolean)) {
        await executeMigrationStatement(c, stmt.replace(/^-->\s*statement-breakpoint\s*/i, ""));
      }
      await c.execute({ sql: "INSERT OR IGNORE INTO _bv_migrations(name, applied_at) VALUES(?,?)", args: [name, new Date().toISOString()] });
    }
  })().catch((err) => { ready = undefined; throw err; });
  return ready;
}

function sign(value: string, secret: string) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}
export function isOwnerRequest(req: Request): boolean {
  const secret = (process.env.OWNER_SESSION_SECRET || process.env.SESSION_SECRET);
  if (!secret) return false;
  const cookie = req.headers.get("cookie") || "";
  const token = cookie.split(";").map(s => s.trim()).find(s => s.startsWith("bv_owner="))?.slice(9);
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const expected = sign(exp, secret);
  return sig.length === expected.length && timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}
export function ownerCookie(): string {
  const secret = (process.env.OWNER_SESSION_SECRET || process.env.SESSION_SECRET);
  if (!secret) throw new Error("OWNER_SESSION_SECRET is not configured");
  const exp = String(Date.now() + 1000 * 60 * 60 * 12);
  return `bv_owner=${exp}.${sign(exp, secret)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=43200`;
}
export function checkOwnerPassword(password: string): boolean {
  const expected = process.env.OWNER_PASSWORD;
  if (!expected || !password) return false;
  const a = Buffer.from(password), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const c = getClient();
  const row = await c.execute({ sql: "SELECT count, reset_at FROM _bv_rate_limit WHERE bucket=?", args: [key] });
  const current = row.rows[0] as any;
  if (!current || Number(current.reset_at) <= now) {
    await c.execute({ sql: "INSERT INTO _bv_rate_limit(bucket,count,reset_at) VALUES(?,?,?) ON CONFLICT(bucket) DO UPDATE SET count=1, reset_at=excluded.reset_at", args: [key, 1, now + windowMs] });
    return;
  }
  if (Number(current.count) >= limit) throw new SafeActionError("RATE_LIMIT", 429, "Rate limit reached. Please try again later.");
  await c.execute({ sql: "UPDATE _bv_rate_limit SET count=count+1 WHERE bucket=?", args: [key] });
}

export class SafeActionError extends Error {
  code: string;
  status: number;
  constructor(code: string, status: number, message: string) {
    super(message);
    this.name = "SafeActionError";
    this.code = code;
    this.status = status;
  }
}

const MONTHLY_CAP_EUR = () => Math.min(10, Math.max(0, Number(process.env.AI_MONTHLY_BUDGET_EUR || process.env.AI_MONTHLY_CAP_EUR || "10")));
function monthKey() { return new Date().toISOString().slice(0, 7); }

async function reserveBudget(estimateEur: number) {
  const cap = MONTHLY_CAP_EUR();
  const month = monthKey(); const c = getClient();
  await c.execute({ sql: "INSERT OR IGNORE INTO _bv_ai_budget(month) VALUES(?)", args: [month] });
  const r = await c.execute({
    sql: `UPDATE _bv_ai_budget SET reserved_eur=reserved_eur+?, calls=calls+1
          WHERE month=? AND spent_eur+reserved_eur+?<=?`,
    args: [estimateEur, month, estimateEur, cap],
  });
  if (!r.rowsAffected) throw new SafeActionError("AI_BUDGET_CAP", 429, "Monthly AI budget cap reached. Free non-AI tools remain available.");
}
async function settleBudget(reserved: number, actual: number) {
  await getClient().execute({
    sql: "UPDATE _bv_ai_budget SET reserved_eur=MAX(0,reserved_eur-?), spent_eur=spent_eur+? WHERE month=?",
    args: [reserved, Math.min(actual, reserved), monthKey()],
  });
}

function jsonSchema(schemaDef: z.ZodType<any>) {
  try { return (z as any).toJSONSchema(schemaDef); } catch { return undefined; }
}

function isStringSchema(schemaDef: z.ZodType<any>) {
  return (schemaDef as any)?._def?.typeName === "ZodString" || (schemaDef as any)?.type === "string";
}

function providerText(payload: any): string | undefined {
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    const text = content.map((part: any) => typeof part === "string" ? part : part?.text || "").join("");
    return text || undefined;
  }
  return undefined;
}

function extractJson(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  try { return JSON.parse(cleaned); } catch {}
  const firstObject = cleaned.indexOf("{");
  const firstArray = cleaned.indexOf("[");
  const starts = [firstObject, firstArray].filter((n) => n >= 0);
  if (!starts.length) throw new Error("No JSON value in AI response");
  const start = Math.min(...starts);
  const end = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
  if (end <= start) throw new Error("Incomplete JSON value in AI response");
  return JSON.parse(cleaned.slice(start, end + 1));
}

function safeProviderDetail(payload: any, fallback: string) {
  const raw = payload?.error?.message || payload?.message || fallback;
  return String(raw).replace(/sk-[A-Za-z0-9_-]+/g, "[redacted]").slice(0, 300);
}

async function inferenceComplete<T>(prompt: string, options: InferenceOptions<T>): Promise<T> {
  const apiKey = process.env.AI_API_KEY?.trim();
  const model = process.env.AI_MODEL?.trim();
  const baseUrl = (process.env.AI_BASE_URL?.trim() || "https://openrouter.ai/api/v1").replace(/\/+$/, "");
  if (!apiKey || !model) throw new SafeActionError("AI_NOT_CONFIGURED", 503, "AI provider is not configured yet.");
  if (prompt.length > 180_000) throw new SafeActionError("DOCUMENT_TOO_LARGE", 400, "Document is too large for one analysis.");
  const inputPrice = Number(process.env.AI_INPUT_EUR_PER_MILLION || "1");
  const outputPrice = Number(process.env.AI_OUTPUT_EUR_PER_MILLION || "4");
  const maxOutput = Math.min(8000, Math.max(1000, Number(process.env.AI_MAX_OUTPUT_TOKENS || "4000")));
  const schemaJson = isStringSchema(options.schema) ? undefined : jsonSchema(options.schema);

  const callProvider = async (userPrompt: string) => {
    // Conservative reservation per provider call: ~3 chars/token and full
    // output allowance. A repair call reserves separately, so the monthly
    // cap remains a hard ceiling.
    const estimate = ((userPrompt.length / 3) * inputPrice + maxOutput * outputPrice) / 1_000_000;
    await reserveBudget(estimate);
    let actual = estimate;
    try {
      const content: any[] = [{ type: "text", text: userPrompt + (schemaJson ? `\n\nReturn ONLY valid JSON matching this JSON Schema:\n${JSON.stringify(schemaJson)}` : "\n\nReturn only the requested content.") }];
      for (const image of options.images || []) content.push({ type: "image_url", image_url: { url: `data:${image.mediaType || image.mimeType || "image/jpeg"};base64,${image.dataBase64}` } });
      const formats: any[] = schemaJson ? [
        { type: "json_schema", json_schema: { name: "bismarkvault_response", strict: false, schema: schemaJson } },
        { type: "json_object" },
        undefined,
      ] : [undefined];
      let lastError: SafeActionError | undefined;
      for (const responseFormat of formats) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), Math.min(240, options.timeout_secs || 120) * 1000);
        let res: Response;
        try {
          res = await fetch(`${baseUrl}/chat/completions`, {
            method: "POST", signal: controller.signal,
            headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json", "x-title": "BismarkVault AI" },
            body: JSON.stringify({
              model, temperature: 0.1, max_tokens: maxOutput,
              ...(responseFormat ? { response_format: responseFormat } : {}),
              ...(responseFormat?.type === "json_schema" ? { provider: { require_parameters: true } } : {}),
              messages: [
                ...(options.system ? [{ role: "system", content: options.system }] : []),
                { role: "user", content },
              ],
            }),
          });
        } catch (error: any) {
          const timedOut = error?.name === "AbortError";
          throw new SafeActionError(timedOut ? "AI_TIMEOUT" : "AI_UNREACHABLE", timedOut ? 504 : 502,
            timedOut ? "AI provider timed out." : "AI provider could not be reached.");
        } finally { clearTimeout(timer); }
        const payload: any = await res.json().catch(() => ({}));
        if (res.ok) {
          const usage = payload.usage || {};
          actual = ((usage.prompt_tokens || userPrompt.length / 3) * inputPrice + (usage.completion_tokens || maxOutput) * outputPrice) / 1_000_000;
          const text = providerText(payload);
          if (!text) throw new SafeActionError("AI_EMPTY_RESPONSE", 502, "AI provider returned no content.");
          return text;
        }
        const detail = safeProviderDetail(payload, res.statusText || "provider error");
        console.error("AI provider request failed", { status: res.status, model, detail });
        lastError = new SafeActionError(`AI_PROVIDER_${res.status}`, res.status === 429 ? 429 : 502,
          `AI provider error (${res.status}).`);
        const formatRejected = [400, 404, 422].includes(res.status) &&
          /response_format|structured|json_schema|require_parameters|provider.*parameter/i.test(detail);
        if (!formatRejected) throw lastError;
      }
      throw lastError || new SafeActionError("AI_PROVIDER_ERROR", 502, "AI provider error.");
    } finally { await settleBudget(estimate, actual); }
  };

  const parse = (text: string): T => isStringSchema(options.schema)
    ? options.schema.parse(text.trim().replace(/^"|"$/g, ""))
    : options.schema.parse(extractJson(text));

  const first = await callProvider(prompt);
  try {
    return parse(first);
  } catch (firstError: any) {
    if (isStringSchema(options.schema)) throw firstError;
    console.error("AI response did not match schema; requesting one repair", {
      issues: Array.isArray(firstError?.issues)
        ? firstError.issues.slice(0, 10).map((i: any) => ({ path: i.path, code: i.code }))
        : String(firstError?.message || "parse error").slice(0, 200),
    });
    const validationIssues = Array.isArray(firstError?.issues)
      ? firstError.issues.slice(0, 20).map((i: any) => ({
          path: Array.isArray(i.path) ? i.path.join(".") : "",
          code: String(i.code || "invalid"),
          message: String(i.message || "Invalid value").slice(0, 200),
        }))
      : [{ path: "", code: "parse_error", message: "Response was not valid JSON matching the schema." }];
    const repairPrompt = [
      "Repair the following AI response so it is ONLY valid JSON matching the JSON Schema appended below.",
      "Fix every validation issue listed. Do not add facts. Preserve the meaning and fill required fields with empty strings, empty arrays, null, or \"unknown\" only where the schema allows.",
      `Validation issues:\n${JSON.stringify(validationIssues)}`,
      `Invalid response:\n${first.slice(0, 12_000)}`,
    ].join("\n\n");
    const repaired = await callProvider(repairPrompt);
    try {
      return parse(repaired);
    } catch {
      throw new SafeActionError("AI_RESPONSE_INVALID", 502, "AI returned an invalid structured response.");
    }
  }
}

async function webSearch(query: string, options?: { since?: string }) {
  const key = process.env.TAVILY_API_KEY;
  if (!key) return { content: { results: [] } };
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({ query, max_results: 5, search_depth: "basic", ...(options?.since ? { start_date: options.since } : {}) }),
  });
  if (!res.ok) return { content: { results: [] } };
  const data: any = await res.json();
  return { content: { results: (data.results || []).map((r: any) => ({
    title: r.title, url: r.url, snippet: r.content, source: new URL(r.url).hostname, published_at: r.published_date,
  })) } };
}

export function makeCtx(req: Request): Ctx {
  return {
    db: () => getDb() as any,
    viewer: { isOwner: isOwnerRequest(req) },
    invalidateQueries: () => {},
    inference: { complete: inferenceComplete },
    tool: { web_search: webSearch },
  };
}
