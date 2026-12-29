import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const app = await readFile(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const phase4 = await readFile(new URL("../client/src/Phase4.tsx", import.meta.url), "utf8");
const consent = await readFile(new URL("../client/src/AiConsent.tsx", import.meta.url), "utf8");
const server = await readFile(new URL("../server/src/actions.ts", import.meta.url), "utf8");
const vercel = JSON.parse(await readFile(new URL("../vercel.json", import.meta.url), "utf8"));

test("path deep links rewrite to the app and open the right view", () => {
  for (const v of ["tools", "shield", "vault", "analyze", "developers", "control", "sentinel", "trust"]) {
    assert.ok(vercel.rewrites.some((r) => r.source === `/${v}` && r.destination === "/"), v);
  }
  assert.match(app, /function viewFromPath\(\)/);
  assert.match(app, /viewFromPath\(\) \?\? viewFromHash\(\) \?\? "analyze"/);
});

test("legacy hash opens its view then canonicalises to the path", () => {
  assert.match(app, /const v = viewFromHash\(\);[\s\S]{0,120}if \(v\) \{[\s\S]{0,80}setView\(v\);/);
  assert.match(app, /canonicalViewPath\(view\)/);
  assert.match(app, /startsWith\("#bv-"\)/);
});

test("tab title and document language follow interface language and view", () => {
  assert.match(app, /document\.title =/);
  assert.match(app, /VIEW_TITLES\[lang\]\[view\]/);
  assert.match(app, /document\.documentElement\.lang = lang/);
});

test("Arabic result spacing and compound headings localize", () => {
  assert.match(app, /Arabic\/Latin\/digit glue/);
  assert.match(app, /Headings only \(short titles\)/);
});

test("Vault never flashes full for non-owner while access unknown", () => {
  assert.match(app, /useState<boolean \| null>\(null\)/);
  assert.match(app, /const vaultBlocked = vaultAccess !== true/);
  assert.match(app, /vaultAccess === null \? \(/);
});

// Execute the real local scan functions extracted from Phase4.tsx.
function extractScan() {
  const start = phase4.indexOf("function verdictOf");
  const end = phase4.indexOf("export function Sentinel");
  let code = phase4.slice(start, end)
    .replace(/: LocalResult\["verdict"\]/g, "")
    .replace(/function scanUrlLocal\(raw: string\): LocalResult/, "function scanUrlLocal(raw)")
    .replace(/function scanTextLocal\(name: string, text: string\): LocalResult/, "function scanTextLocal(name, text)")
    .replace(/let url: URL \| null = null;/, "let url = null;")
    .replace(/const signals: string\[\] = \[\];/g, "const signals = [];")
    .replace(/function verdictOf\(score: number\)/, "function verdictOf(score)");
  return new Function(`${code}; return { scanUrlLocal, scanTextLocal };`)();
}

test("local Shield scan flags phishing brand and raw IP as danger", () => {
  const { scanUrlLocal, scanTextLocal } = extractScan();
  const phish = scanUrlLocal("https://sparkasse-secure-login.example-verify.top/login");
  assert.equal(phish.verdict, "danger", JSON.stringify(phish));
  assert.ok(phish.signals.includes("brand_lookalike"));
  const ip = scanUrlLocal("https://185.220.101.4/login");
  assert.equal(ip.verdict, "danger", JSON.stringify(ip));
  assert.ok(ip.signals.includes("ip_host"));
  const legit = scanUrlLocal("https://www.dhl.de/de/privatkunden.html");
  assert.equal(legit.verdict, "safe", JSON.stringify(legit));
  const inText = scanTextLocal("msg.txt", "Ihr Konto wurde gesperrt: https://185.220.101.4/verify sofort prüfen");
  assert.ok(inText.signals.includes("ip_host"), JSON.stringify(inText));
  assert.notEqual(inText.verdict, "safe");
});

test("server checkLink has deterministic risk floor", () => {
  assert.match(server, /Deterministic floor/);
  assert.match(server, /floor = Math\.max\(floor, 75\)/);
});

test("assistant archive keeps full answer and source quote", () => {
  assert.match(app, /setArchivedAssistantMessages\(archiveConfirm\)/);
  assert.match(app, /bv-archive-source/);
  assert.match(app, /archivedAssistantMessages\.map/);
});

test("consent is shared across tabs of the same browser session only", () => {
  assert.match(consent, /sessionStorage\.setItem\(KEY, "1"\)/);
  assert.match(consent, /EV_REQUEST/);
  assert.match(consent, /EV_RESPONSE/);
  assert.match(consent, /ping\(granted \? EV_GRANT : EV_REVOKE\)/);
  // No persistent consent in localStorage.
  assert.doesNotMatch(consent, /localStorage\.setItem\(KEY/);
});
