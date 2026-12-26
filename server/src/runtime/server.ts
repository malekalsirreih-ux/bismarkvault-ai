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
      for (const stmt of sql.split(/;\s*(?:\n|$)/).map(s => s.trim()).filter(Boolean)) await c.execute(stmt);
      await c.execute({ sql: "INSERT INTO _bv_migrations(name, applied_at) VALUES(?,?)", args: [name, new Date().toISOString()] });
    }
  })();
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
  if (Number(current.count) >= limit) throw new Error("Rate limit reached. Please try again later.");
  await c.execute({ sql: "UPDATE _bv_rate_limit SET count=count+1 WHERE bucket=?", args: [key] });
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
  if (!r.rowsAffected) throw new Error("Monthly AI budget cap reached. Free non-AI tools remain available.");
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

async function inferenceComplete<T>(prompt: string, options: InferenceOptions<T>): Promise<T> {
  const apiKey = process.env.AI_API_KEY;
  const model = process.env.AI_MODEL;
  const baseUrl = (process.env.AI_BASE_URL || "https://openrouter.ai/api/v1").replace(/\/$/, "");
  if (!apiKey || !model) throw new Error("AI provider is not configured yet.");
  if (prompt.length > 180_000) throw new Error("Document is too large for one analysis.");
  const inputPrice = Number(process.env.AI_INPUT_EUR_PER_MILLION || "1");
  const outputPrice = Number(process.env.AI_OUTPUT_EUR_PER_MILLION || "4");
  const maxOutput = Math.min(8000, Math.max(1000, Number(process.env.AI_MAX_OUTPUT_TOKENS || "4000")));
  // Conservative reservation: ~3 chars/token and full output allowance.
  const estimate = ((prompt.length / 3) * inputPrice + maxOutput * outputPrice) / 1_000_000;
  await reserveBudget(estimate);
  let actual = estimate;
  try {
    const schemaJson = jsonSchema(options.schema);
    const content: any[] = [{ type: "text", text: prompt + (schemaJson ? `\n\nReturn ONLY valid JSON matching this JSON Schema:\n${JSON.stringify(schemaJson)}` : "\n\nReturn only the requested content.") }];
    for (const image of options.images || []) content.push({ type: "image_url", image_url: { url: `data:${image.mediaType || image.mimeType || "image/jpeg"};base64,${image.dataBase64}` } });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.min(240, options.timeout_secs || 120) * 1000);
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST", signal: controller.signal,
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json", "x-title": "BismarkVault AI" },
      body: JSON.stringify({
        model, temperature: 0.1, max_tokens: maxOutput,
        response_format: schemaJson ? { type: "json_object" } : undefined,
        messages: [
          ...(options.system ? [{ role: "system", content: options.system }] : []),
          { role: "user", content },
        ],
      }),
    }).finally(() => clearTimeout(timer));
    if (!res.ok) throw new Error(`AI provider error (${res.status})`);
    const payload: any = await res.json();
    const usage = payload.usage || {};
    actual = ((usage.prompt_tokens || prompt.length / 3) * inputPrice + (usage.completion_tokens || maxOutput) * outputPrice) / 1_000_000;
    const text = payload.choices?.[0]?.message?.content;
    if (typeof text !== "string") throw new Error("AI provider returned no content");
    if ((options.schema as any)?._def?.typeName === "ZodString" || (options.schema as any)?.type === "string") {
      return options.schema.parse(text.replace(/^"|"$/g, ""));
    }
    const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    return options.schema.parse(JSON.parse(cleaned));
  } finally { await settleBudget(estimate, actual); }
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
