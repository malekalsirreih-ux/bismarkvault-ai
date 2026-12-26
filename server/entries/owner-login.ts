import { checkOwnerPassword, ensureRuntimeTables, ownerCookie, rateLimit } from "../src/runtime/server.js";
export async function POST(req: Request) {
  try {
    await ensureRuntimeTables();
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    await rateLimit(`owner-login:${ip}`, 5, 15 * 60 * 1000);
    const { password } = (await req.json()) as any;
    if (!checkOwnerPassword(String(password || ""))) return Response.json({ error: "Invalid password" }, { status: 401 });
    return new Response(JSON.stringify({ ok: true }), { headers: { "content-type": "application/json", "set-cookie": ownerCookie(), "cache-control": "no-store" } });
  } catch { return Response.json({ error: "Login unavailable" }, { status: 429 }); }
}
