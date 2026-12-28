import { Actions as actions } from "../src/actions.js";
import { createHash } from "node:crypto";
import { ensureDatabase, makeCtx, rateLimit, SafeActionError } from "../src/runtime/server.js";
import { migrations } from "../src/migrations.js";

const AI_ACTIONS = new Set(["analyzeDocument","askFollowUp","askDocumentAssistant","generateLetter","checkScam","compareDocuments","explainLetter","negotiate","findSubscriptions","conveneCouncil","simulateFuture","clauseXray","checkLink","analyzeBreach","refreshThreatWeather","generateOpsDraft"]);

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}

function issueDetails(error: any) {
  return Array.isArray(error?.issues)
    ? error.issues.slice(0, 10).map((issue: any) => ({ path: issue.path, code: issue.code }))
    : undefined;
}

function isDatabaseError(error: any) {
  return /libsql|sqlite|no such table|database is locked|failed to connect.*database/i.test(
    `${error?.name || ""} ${error?.message || ""}`,
  );
}

function isUserActionError(message: string) {
  return /AI_CONSENT_REQUIRED|10[.,\s]000|too short|قصير جدًا|Emergency stop|الإيقاف الطارئ|switched off|معطّل|Human approval|موافقة بشرية|vault is private|القبو خاص|too large|كبير/i.test(message);
}

export async function POST(req: Request) {
  let actionName = "unknown";
  let stage = "request";
  try {
    const length = Number(req.headers.get("content-length") || 0);
    if (length > 12_000_000) return json({ error: "Request too large", code: "REQUEST_TOO_LARGE" }, 413);
    const body: any = await req.json().catch(() => null);
    actionName = typeof body?.action === "string" ? body.action : "unknown";
    const action = (actions as any)[body?.action];
    if (!action) return json({ error: "Unknown action", code: "UNKNOWN_ACTION" }, 404);

    stage = "database";
    await ensureDatabase(migrations);
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    await rateLimit(`ip:${ip}:hour`, 600, 60 * 60 * 1000);
    if (AI_ACTIONS.has(body.action)) await rateLimit(`ip:${ip}:ai:day`, Math.max(60, Number(process.env.AI_DAILY_LIMIT_PER_IP || process.env.AI_DAILY_IP_LIMIT || "60") || 60), 24 * 60 * 60 * 1000);
    if (body.action === "submitFeedback") {
      // Anti-abuse without tracking: max 5 ratings/day per address, keyed
      // by a hash that rotates daily; the raw IP is never stored with a rating.
      const day = new Date().toISOString().slice(0, 10);
      const bucket = createHash("sha256").update(`feedback:${day}:${ip}`).digest("hex").slice(0, 32);
      await rateLimit(`feedback:${bucket}`, 5, 24 * 60 * 60 * 1000);
    }

    stage = "validation";
    const args = action.request.parse(body.args ?? {});
    stage = "action";
    const result = await action.handler(makeCtx(req), args);
    stage = "response";
    return json({ result: action.response.parse(result) });
  } catch (error: any) {
    if (error instanceof SafeActionError) {
      return json({ error: error.message, code: error.code }, error.status);
    }
    const message = String(error?.message || "Server error");
    if (stage === "validation" && error?.issues) {
      return json({ error: "Invalid request", code: "INVALID_REQUEST", details: issueDetails(error) }, 400);
    }
    if (stage === "response" && error?.issues) {
      console.error("Action response did not match schema", { action: actionName, details: issueDetails(error) });
      return json({ error: "Server returned an invalid response.", code: "RESPONSE_INVALID" }, 502);
    }
    if (stage === "database" || isDatabaseError(error)) {
      console.error("Database stage failed", { action: actionName, stage, name: error?.name, message: message.slice(0, 300) });
      return json({ error: "Database is temporarily unavailable.", code: "DATABASE_UNAVAILABLE" }, 503);
    }
    if (isUserActionError(message)) {
      return json({ error: message, code: "ACTION_REJECTED" }, 400);
    }
    console.error("Action failed", { action: actionName, stage, name: error?.name, message: message.slice(0, 300) });
    return json({ error: "Server error.", code: "ACTION_FAILED" }, 500);
  }
}
export const config = { maxDuration: 300 };
