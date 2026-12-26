// Local-only preview server (Bun). Production uses Vercel Functions in /api.
import { POST as actionsPost } from "../api/actions.js";
import { POST as ownerLoginPost } from "../api/owner-login.js";
import { GET as healthGet } from "../api/health.js";

const port = Number(process.env.PORT || 4173);
Bun.serve({
  port,
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/api/actions" && req.method === "POST") return actionsPost(req);
    if (url.pathname === "/api/owner-login" && req.method === "POST") return ownerLoginPost(req);
    if (url.pathname === "/api/health") return healthGet();
    const path = url.pathname === "/" ? "/index.html" : url.pathname;
    const file = Bun.file(`dist${path}`);
    if (await file.exists()) return new Response(file);
    return new Response(Bun.file("dist/index.html"));
  },
});
console.log(`BismarkVault standalone preview: http://localhost:${port}`);
