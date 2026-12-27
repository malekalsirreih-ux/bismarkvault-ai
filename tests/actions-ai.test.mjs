import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import { build } from "esbuild";

const validResult = {
  detectedType: "invoice",
  summary: "Dummy invoice",
  overallRisk: "low",
  keyFacts: [],
  financialFindings: [],
  legalRisks: [],
  suggestedActions: [],
  openQuestions: [],
  deadlines: [],
};

let mode = "valid";
let providerCalls = 0;
let lastProviderPayload;
let server;
let POST;
const bundlePath = ".tmp-actions-test.mjs";
const dbPath = `/tmp/bv-actions-test-${process.pid}.db`;

function providerReply(res, content) {
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify({
    choices: [{ message: { content } }],
    usage: { prompt_tokens: 10, completion_tokens: 10 },
  }));
}

before(async () => {
  server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => { body += chunk; });
    req.on("end", () => {
      providerCalls += 1;
      const payload = JSON.parse(body);
      lastProviderPayload = payload;
      if (mode === "provider-401") {
        res.statusCode = 401;
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify({ error: { message: "invalid key sk-secret-should-not-leak" } }));
        return;
      }
      if (mode === "format-fallback" && payload.response_format?.type === "json_schema") {
        res.statusCode = 400;
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify({ error: { message: "response_format json_schema is not supported by this provider" } }));
        return;
      }
      if (mode === "repair" && providerCalls === 1) {
        providerReply(res, JSON.stringify({ summary: "missing required fields" }));
        return;
      }
      if (mode === "fenced") {
        providerReply(res, "```json\n" + JSON.stringify(validResult) + "\n```");
        return;
      }
      providerReply(res, JSON.stringify(validResult));
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  process.env.DATABASE_URL = `file:${dbPath}`;
  process.env.AI_API_KEY = "dummy-key";
  process.env.AI_MODEL = "google/gemini-3.1-flash-lite";
  process.env.AI_BASE_URL = `http://127.0.0.1:${server.address().port}/v1`;
  process.env.AI_DAILY_IP_LIMIT = "100";
  await build({
    entryPoints: ["server/entries/actions.ts"],
    outfile: bundlePath,
    bundle: true,
    platform: "node",
    format: "esm",
    packages: "external",
    logLevel: "silent",
  });
  ({ POST } = await import(`../${bundlePath}?test=${Date.now()}`));
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(bundlePath, { force: true });
  fs.rmSync(dbPath, { force: true });
});

async function analyze(args = {}) {
  const payload = {
    action: "analyzeDocument",
    args: {
      title: "",
      docType: "auto",
      language: "ar",
      country: "de",
      focus: "full",
      text: "Rechnung Nr. 123 vom 01.12.2026. Gesamtbetrag 49,99 EUR, zahlbar bis 15.12.2026.",
      image: null,
      save: true,
      sourceKind: "text",
      pageCount: null,
      aiConsent: true,
      ...args,
    },
  };
  const res = await POST(new Request("http://local/api/actions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  }));
  return { status: res.status, body: await res.json() };
}

test("analyzeDocument accepts fenced structured AI JSON", async () => {
  mode = "fenced";
  providerCalls = 0;
  const { status, body } = await analyze();
  assert.equal(status, 200);
  assert.equal(body.result.result.detectedType, "invoice");
  assert.equal(providerCalls, 1);
});

test("analyzeDocument repairs one schema-invalid AI response", async () => {
  mode = "repair";
  providerCalls = 0;
  const { status, body } = await analyze();
  assert.equal(status, 200);
  assert.equal(body.result.result.summary, "Dummy invoice");
  assert.equal(providerCalls, 2);
  assert.match(JSON.stringify(lastProviderPayload), /Validation issues/);
  assert.match(JSON.stringify(lastProviderPayload), /detectedType/);
});

test("analyzeDocument falls back when provider rejects json_schema", async () => {
  mode = "format-fallback";
  providerCalls = 0;
  const { status } = await analyze();
  assert.equal(status, 200);
  assert.equal(providerCalls, 2);
});

test("provider errors return a safe diagnostic code without secrets", async () => {
  mode = "provider-401";
  providerCalls = 0;
  const { status, body } = await analyze();
  assert.equal(status, 502);
  assert.equal(body.code, "AI_PROVIDER_401");
  assert.equal(JSON.stringify(body).includes("sk-secret"), false);
});

test("invalid client payload returns validation details", async () => {
  mode = "valid";
  const { status, body } = await analyze({ language: "xx" });
  assert.equal(status, 400);
  assert.equal(body.code, "INVALID_REQUEST");
  assert.equal(body.details[0].path[0], "language");
});

test("analyzeDocument refuses without explicit AI consent", async () => {
  mode = "fenced";
  providerCalls = 0;
  const { status } = await analyze({ aiConsent: false });
  assert.notEqual(status, 200);
  assert.equal(providerCalls, 0);
});

test("explicit late fee is never reported as no risks", async () => {
  mode = "valid"; // provider returns low risk, no legalRisks
  providerCalls = 0;
  const { status, body } = await analyze({
    save: false,
    text: "فاتورة رقم 1042. المبلغ 450 يورو. آخر موعد للدفع 15 يناير 2027. رسوم تأخير 5% شهريًا عند التأخر عن الدفع.",
  });
  assert.equal(status, 200);
  const r = body.result.result;
  assert.equal(r.overallRisk, "medium");
  assert.ok(r.legalRisks.length >= 1);
  assert.match(r.legalRisks.at(-1).clauseQuote, /رسوم تأخير 5%/);
});
