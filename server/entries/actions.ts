import { Actions as actions } from "../src/actions.js";
import { ensureDatabase, makeCtx, rateLimit } from "../src/runtime/server.js";
import { migrations } from "../src/migrations.js";

const AI_ACTIONS = new Set(["analyzeDocument","askFollowUp","generateLetter","checkScam","compareDocuments","explainLetter","negotiate","findSubscriptions","conveneCouncil","simulateFuture","clauseXray","checkLink","analyzeBreach","refreshThreatWeather","generateOpsDraft"]);

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}
export async function POST(req: Request) {
  try {
    const length = Number(req.headers.get("content-length") || 0);
    if (length > 12_000_000) return json({ error: "Request too large" }, 413);
    const body: any = await req.json();
    const action = (actions as any)[body?.action];
    if (!action) return json({ error: "Unknown action" }, 404);
    await ensureDatabase(migrations);
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    await rateLimit(`ip:${ip}:hour`, 300, 60 * 60 * 1000);
    if (AI_ACTIONS.has(body.action)) await rateLimit(`ip:${ip}:ai:day`, Number(process.env.AI_DAILY_LIMIT_PER_IP || process.env.AI_DAILY_IP_LIMIT || "10"), 24 * 60 * 60 * 1000);
    const args = action.request.parse(body.args ?? {});
    const result = await action.handler(makeCtx(req), args);
    return json({ result: action.response.parse(result) });
  } catch (error: any) {
    const message = error?.issues ? "Invalid request" : String(error?.message || "Server error");
    return json({ error: message }, /budget|Rate limit/i.test(message) ? 429 : 400);
  }
}
export const config = { maxDuration: 300 };
