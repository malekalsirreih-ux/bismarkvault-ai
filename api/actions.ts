import { Actions as actions } from "../server/src/actions";
import { ensureDatabase, makeCtx, rateLimit } from "../server/src/runtime/server";
import m0001 from "../drizzle/0001_initial.sql?raw";
import m0002 from "../drizzle/0002_analyses_and_followups.sql?raw";
import m0003 from "../drizzle/0003_deadlines_and_letters.sql?raw";
import m0004 from "../drizzle/0004_cases_and_negotiation_letters.sql?raw";
import m0005 from "../drizzle/0005_country_packs_and_feedback.sql?raw";
import m0006 from "../drizzle/0006_weather_cache.sql?raw";
import m0007 from "../drizzle/0007_developer_waitlist.sql?raw";
import m0008 from "../drizzle/0008_control_center_permissions_approvals_audit.sql?raw";
import m0009 from "../drizzle/0009_phase2_money_legal_family.sql?raw";
import m0010 from "../drizzle/0010_phase3_business_operations_developers.sql?raw";
import m0011 from "../drizzle/0011_phase4_sentinel_trust.sql?raw";

const migrations = {
  "0001_initial.sql": m0001, "0002_analyses_and_followups.sql": m0002,
  "0003_deadlines_and_letters.sql": m0003, "0004_cases_and_negotiation_letters.sql": m0004,
  "0005_country_packs_and_feedback.sql": m0005, "0006_weather_cache.sql": m0006,
  "0007_developer_waitlist.sql": m0007, "0008_control_center_permissions_approvals_audit.sql": m0008,
  "0009_phase2_money_legal_family.sql": m0009, "0010_phase3_business_operations_developers.sql": m0010,
  "0011_phase4_sentinel_trust.sql": m0011,
};
const AI_ACTIONS = new Set(["analyzeDocument","askFollowUp","generateLetter","checkScam","compareDocuments","explainLetter","negotiate","findSubscriptions","conveneCouncil","simulateFuture","clauseXray","checkLink","analyzeBreach","refreshThreatWeather","generateOpsDraft"]);

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}
export async function POST(req: Request) {
  try {
    const length = Number(req.headers.get("content-length") || 0);
    if (length > 12_000_000) return json({ error: "Request too large" }, 413);
    const body = await req.json();
    const action = (actions as any)[body?.action];
    if (!action) return json({ error: "Unknown action" }, 404);
    await ensureDatabase(migrations);
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    await rateLimit(`ip:${ip}:hour`, 300, 60 * 60 * 1000);
    if (AI_ACTIONS.has(body.action)) await rateLimit(`ip:${ip}:ai:day`, Number(process.env.AI_DAILY_LIMIT_PER_IP || "10"), 24 * 60 * 60 * 1000);
    const args = action.request.parse(body.args ?? {});
    const result = await action.handler(makeCtx(req), args);
    return json({ result: action.response.parse(result) });
  } catch (error: any) {
    const message = error?.issues ? "Invalid request" : String(error?.message || "Server error");
    return json({ error: message }, /budget|Rate limit/i.test(message) ? 429 : 400);
  }
}
export const config = { maxDuration: 300 };
