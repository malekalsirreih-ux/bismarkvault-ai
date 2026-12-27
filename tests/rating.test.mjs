import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const app = await readFile(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const actions = await readFile(new URL("../server/src/actions.ts", import.meta.url), "utf8");
const entry = await readFile(new URL("../server/entries/actions.ts", import.meta.url), "utf8");
const legal = await readFile(new URL("../client/src/legal-texts.ts", import.meta.url), "utf8");

test("public rating summary is aggregate-only and null when no real ratings", () => {
  assert.match(actions, /getRatingSummary: defineAction/);
  assert.match(actions, /average: avg\(schema\.feedback\.rating\)/);
  assert.match(actions, /average: total > 0 && row\?\.average != null \? Number\(row\.average\) : null/);
  // UI shows average/count only when real ratings exist — never invented.
  assert.match(app, /ratingSummaryQuery\.data\.count > 0 && ratingSummaryQuery\.data\.average !== null/);
  assert.match(app, /api\.getRatingSummary\(\{\}\)/);
});

test("one rating per saved analysis; no identity stored", () => {
  assert.match(actions, /alreadyRated: z\.boolean\(\)/);
  assert.match(actions, /eq\(schema\.feedback\.analysisId, args\.analysisId\)/);
  // feedback insert carries no name/email/ip/document fields
  const insert = actions.slice(actions.indexOf(".insert(schema.feedback)"), actions.indexOf(".insert(schema.feedback)") + 400);
  assert.doesNotMatch(insert, /name|email|ip|sourceText/i);
});

test("anti-abuse rate limit uses daily-rotating hash, not raw IP storage", () => {
  assert.match(entry, /body\.action === "submitFeedback"/);
  assert.match(entry, /createHash\("sha256"\)\.update\(`feedback:\$\{day\}:\$\{ip\}`\)/);
  assert.match(entry, /rateLimit\(`feedback:\$\{bucket\}`, 5, 24 \* 60 \* 60 \* 1000\)/);
});

test("rating UI privacy text in six languages, local dedupe only", () => {
  assert.equal((app.match(/feedbackCountLabel:/g) ?? []).length, 6);
  assert.equal((app.match(/feedbackAlready:/g) ?? []).length, 6);
  assert.match(app, /bv-rated:/);
  assert.match(legal, /no name or email/);
  assert.match(legal, /keinen Namen und keine E-Mail/);
});
