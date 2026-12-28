import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import { build } from "esbuild";
import { createHmac } from "node:crypto";
import { createClient } from "@libsql/client";

const result = {
  detectedType: "invoice",
  summary: "Fictional invoice for 450 EUR due 15 January 2027.",
  overallRisk: "medium",
  keyFacts: [{ label: "Amount", value: "450,00 €", kind: "amount", sourceQuote: "Gesamtbetrag: 450,00 €" }],
  financialFindings: [],
  legalRisks: [{ title: "Late fee", detail: "5% monthly", severity: "medium", clauseQuote: "Bei Verzug: 5 % pro Monat" }],
  suggestedActions: [],
  openQuestions: [],
  deadlines: [{ title: "Payment", dueDate: "2027-01-15", detail: "Pay by date", sourceQuote: "Zahlbar bis: 15. Januar 2027" }],
};
const text = "Rechnung Nr. 1042\nGesamtbetrag: 450,00 €\nZahlbar bis: 15. Januar 2027\nBei Verzug: 5 % pro Monat";
let mode = "valid";
let providerCalls = 0;
let lastPayload;
let server;
let POST;
const bundlePath = ".tmp-assistant-test.mjs";
const dbPath = `/tmp/bv-assistant-test-${process.pid}.db`;

before(async () => {
  server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => { body += c; });
    req.on("end", () => {
      providerCalls += 1;
      lastPayload = JSON.parse(body);
      const content = mode === "invented-quote"
        ? { answer: "The deadline is 15 January 2027.", sourceQuote: "This sentence is not in the document", grounded: true }
        : { answer: "The deadline is 15 January 2027.", sourceQuote: "Zahlbar bis: 15. Januar 2027", grounded: true };
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) } }], usage: { prompt_tokens: 10, completion_tokens: 10 } }));
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  process.env.DATABASE_URL = `file:${dbPath}`;
  process.env.AI_API_KEY = "test-key";
  process.env.AI_MODEL = "google/gemini-3.1-flash-lite";
  process.env.AI_BASE_URL = `http://127.0.0.1:${server.address().port}/v1`;
  process.env.AI_DAILY_IP_LIMIT = "100";
  process.env.SESSION_SECRET = "assistant-test-secret";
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
  const sig = createHmac("sha256", "assistant-test-secret").update(exp).digest("base64url");
  return `bv_owner=${exp}.${sig}`;
}
async function call(action, args, cookie = "") {
  const res = await POST(new Request("http://local/api/actions", {
    method: "POST",
    headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
    body: JSON.stringify({ action, args }),
  }));
  return { status: res.status, body: await res.json() };
}
async function ask(args = {}, cookie = "") {
  const res = await POST(new Request("http://local/api/actions", {
    method: "POST",
    headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
    body: JSON.stringify({ action: "askDocumentAssistant", args: {
      analysisId: null, question: "What is the deadline?", language: "en", country: "de",
      aiConsent: true, currentText: text, currentResult: result, history: [], ...args,
    } }),
  }));
  return { status: res.status, body: await res.json() };
}

test("assistant refuses without explicit consent and calls no provider", async () => {
  providerCalls = 0;
  const { status, body } = await ask({ aiConsent: false });
  assert.equal(status, 400);
  assert.match(body.error, /AI_CONSENT_REQUIRED/);
  assert.equal(providerCalls, 0);
});

test("assistant answers current document with verified source quote", async () => {
  mode = "valid"; providerCalls = 0;
  const { status, body } = await ask();
  assert.equal(status, 200);
  assert.equal(body.result.sourceQuote, "Zahlbar bis: 15. Januar 2027");
  assert.equal(body.result.sourceVerified, true);
  assert.equal(body.result.saved, false);
  assert.equal(providerCalls, 1);
  assert.match(JSON.stringify(lastPayload), /execute no actions|executes no action|never claim/i);
});

test("assistant strips invented quotes and falls back to verbatim line", async () => {
  mode = "invented-quote";
  const { status, body } = await ask();
  assert.equal(status, 200);
  // Invented quote is never shown; the real supporting line is quoted instead.
  assert.equal(body.result.sourceQuote, "Zahlbar bis: 15. Januar 2027");
  assert.equal(body.result.sourceVerified, true);
});

test("assistant bounds question and context before provider", async () => {
  providerCalls = 0;
  const longQuestion = await ask({ question: "x".repeat(501) });
  assert.equal(longQuestion.status, 400);
  const longText = await ask({ currentText: "x".repeat(10001) });
  assert.equal(longText.status, 400);
  assert.equal(providerCalls, 0);
});

test("assistant UI and server expose six languages, consent and scope", async () => {
  const app = fs.readFileSync("client/src/App.tsx", "utf8");
  const actions = fs.readFileSync("server/src/actions.ts", "utf8");
  const entries = fs.readFileSync("server/entries/actions.ts", "utf8");
  for (const lang of ["ar", "en", "de", "es", "fr", "tr"]) {
    assert.match(app, new RegExp(`\\n  ${lang}: \\{\\n    title: "[^"]+",\\n    scope:`));
  }
  assert.match(app, /api\.askDocumentAssistant/);
  assert.match(app, /assistantConsent/);
  assert.match(actions, /assertAgentAllowed\(ctx, "document", "ask_document_assistant"\)/);
  assert.match(entries, /"askDocumentAssistant"/);
});

test("saved owner analysis is loaded server-side, stored, and emergency stop blocks provider", async () => {
  mode = "valid";
  // Ensure migrations have run, then insert a fictional saved analysis.
  await call("getControlCenter", {});
  const db = createClient({ url: `file:${dbPath}` });
  const inserted = await db.execute({
    sql: "INSERT INTO analyses(title,doc_type,language,country,focus,source_kind,source_text,result_json,created_at) VALUES(?,?,?,?,?,?,?,?,?) RETURNING id",
    args: ["Fictional invoice", "invoice", "en", "de", "full", "text", text, JSON.stringify(result), Date.now()],
  });
  const id = Number(inserted.rows[0].id);
  providerCalls = 0;
  const savedAsk = await ask({ analysisId: id, currentText: "", currentResult: null }, ownerCookie());
  assert.equal(savedAsk.status, 200);
  assert.equal(savedAsk.body.result.saved, true);
  assert.equal(providerCalls, 1);
  const rows = await db.execute({ sql: "SELECT question,answer FROM followups WHERE analysis_id=?", args: [id] });
  assert.equal(rows.rows.length, 1);
  assert.match(String(rows.rows[0].answer), /Source:/);

  const stop = await call("setEmergencyStop", { stop: true }, ownerCookie());
  assert.equal(stop.status, 200);
  providerCalls = 0;
  const blocked = await ask();
  assert.notEqual(blocked.status, 200);
  assert.match(blocked.body.error, /Emergency stop/);
  assert.equal(providerCalls, 0);
  await call("setEmergencyStop", { stop: false }, ownerCookie());
  db.close();
});
