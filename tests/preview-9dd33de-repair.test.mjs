import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import { build } from "esbuild";
import { createHmac } from "node:crypto";

const read = (f) => fs.readFileSync(f, "utf8");

test("view paths are physical files and rewrites avoid /index.html", () => {
  const vercel = JSON.parse(read("vercel.json"));
  assert.ok(vercel.rewrites.length > 0);
  for (const r of vercel.rewrites) assert.equal(r.destination, "/");
  const prerender = read("scripts/prerender.mjs");
  for (const view of ["shield", "tools", "vault"]) assert.match(prerender, new RegExp(`"${view}"`));
  assert.match(prerender, /copyFileSync\("dist\/index\.html", `dist\/\$\{view\}\.html`\)/);
});

test("IP scan is rejected client-side with localized domain message", () => {
  const adv = read("client/src/ShieldAdvanced.tsx");
  assert.match(adv, /normalizeScanHost/);
  assert.match(adv, /8\.8\.8\.8|IP address alone|عنوان IP وحده/);
  assert.equal((adv.match(/scanNeedDomain:/g) ?? []).length, 7); // type + 6 langs
});

test("percents never glue to neighbouring words", () => {
  const helper = read("client/src/display-text.ts");
  assert.match(helper, /spacePercents/);
  for (const f of ["Shield.tsx", "ShieldAdvanced.tsx", "BreachCenter.tsx", "ControlCenter.tsx", "Phase2.tsx", "Phase3.tsx"]) {
    assert.match(read(`client/src/${f}`), /spacePercents\(/, f);
  }
  const app = read("client/src/App.tsx");
  assert.doesNotMatch(app, /className="bv-percent">\{part\}<\/span>/); // percent stays in the text node so spaces survive extraction
});

test("today label keeps space after separator; ticker stays English", () => {
  const dash = read("client/src/Dashboard.tsx");
  assert.match(dash, /\$\{d\.today\} · \$\{selectedLabel\}/);
  assert.match(dash, /label: "Local time"/);
});

test("link check explains disabled reason beside the tool in six languages", () => {
  const shield = read("client/src/Shield.tsx");
  assert.equal((shield.match(/linkNeedConsent:/g) ?? []).length, 7);
  assert.match(shield, /\{!aiConsent && <p[^>]*>\{t\.linkNeedConsent\}<\/p>\}/);
});

// Owner save, locally: mock provider, owner cookie, save:true must persist;
// non-owner save must not.
const result = {
  detectedType: "invoice",
  summary: "Fictional invoice.",
  overallRisk: "medium",
  keyFacts: [{ label: "Amount", value: "450,00 €", kind: "amount", sourceQuote: "Gesamtbetrag: 450,00 €" }],
  financialFindings: [], legalRisks: [], suggestedActions: [], openQuestions: [],
  deadlines: [{ title: "Payment", dueDate: "2027-01-15", detail: "Pay", sourceQuote: "Zahlbar bis: 15. Januar 2027" }],
};
let server; let POST;
const bundlePath = ".tmp-owner-save-test.mjs";
const dbPath = `/tmp/bv-owner-save-test-${process.pid}.db`;
before(async () => {
  server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => { body += c; });
    req.on("end", () => {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(result) } }], usage: { prompt_tokens: 10, completion_tokens: 10 } }));
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  process.env.DATABASE_URL = `file:${dbPath}`;
  process.env.AI_API_KEY = "test-key";
  process.env.AI_MODEL = "google/gemini-3.1-flash-lite";
  process.env.AI_BASE_URL = `http://127.0.0.1:${server.address().port}/v1`;
  process.env.AI_DAILY_IP_LIMIT = "100";
  process.env.SESSION_SECRET = "owner-save-test-secret";
  await build({ entryPoints: ["server/entries/actions.ts"], outfile: bundlePath, bundle: true, platform: "node", format: "esm", packages: "external", logLevel: "silent" });
  ({ POST } = await import(`../${bundlePath}?test=${Date.now()}`));
});
after(async () => {
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(bundlePath, { force: true });
  fs.rmSync(dbPath, { force: true });
});
function ownerCookie() {
  const exp = String(Date.now() + 3600000);
  const sig = createHmac("sha256", "owner-save-test-secret").update(exp).digest("base64url");
  return `bv_owner=${exp}.${sig}`;
}
async function analyze(cookie) {
  const res = await POST(new Request("http://local/api/actions", {
    method: "POST",
    headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
    body: JSON.stringify({ action: "analyzeDocument", args: {
      title: "Fictional", language: "en", country: "de", aiConsent: true, save: true,
      text: "Rechnung Nr. 1042\nGesamtbetrag: 450,00 €\nZahlbar bis: 15. Januar 2027\nBei Verzug: 5 % pro Monat",
    } }),
  }));
  return { status: res.status, body: await res.json() };
}
test("owner save persists locally; non-owner save does not", async () => {
  const guest = await analyze("");
  assert.equal(guest.status, 200);
  assert.equal(guest.body.result.saved, false);
  const owner = await analyze(ownerCookie());
  assert.equal(owner.status, 200);
  assert.equal(owner.body.result.saved, true);
  assert.ok(owner.body.result.analysis?.id > 0);
});
