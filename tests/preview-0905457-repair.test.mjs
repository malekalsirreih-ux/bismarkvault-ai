import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const shield = readFileSync(new URL("../client/src/ShieldAdvanced.tsx", import.meta.url), "utf8");
const phase2 = readFileSync(new URL("../client/src/Phase2.tsx", import.meta.url), "utf8");
const phase3 = readFileSync(new URL("../client/src/Phase3.tsx", import.meta.url), "utf8");
const server = readFileSync(new URL("../server/src/actions.ts", import.meta.url), "utf8");
const css = readFileSync(new URL("../client/src/theme.css", import.meta.url), "utf8");

test("Storm Vault dashboard cards are dark and readable", () => {
  assert.match(css, /\.bv-app\.bv-anime \.bv-dash-cell \{[^}]*background:#10141f !important/);
  assert.match(css, /\.bv-app\.bv-anime \.bv-clock-digital \{ color:#ffffff !important; \}/);
});

test("IBAN is extracted into facts and finance with source line", () => {
  assert.match(server, /function guardIbanExtraction/);
  assert.match(server, /label: "IBAN", value: iban\.grouped, kind: "reference", sourceQuote: iban\.line/);
  assert.match(server, /financialFindings\.push\(\{ title: "IBAN"/);
  assert.match(server, /guardIbanExtraction\(guardLateChargeRisk/);
});

test("assistant falls back to a verbatim source line (IBAN/amount/date)", () => {
  assert.match(server, /function findAssistantSourceQuote/);
  assert.match(server, /findAssistantSourceQuote\(args\.question, modelAnswer\.answer, sourceText, result\)/);
});

test("dates unified incl. action dueHint and month names", () => {
  assert.match(app, /MONTH_NAMES/);
  assert.match(app, /normalizeDisplayText\(localizeKnownResultValue\(a\.dueHint, lang\), lang\)/);
  assert.doesNotMatch(app, /15 January 2027/);
  assert.doesNotMatch(app, /Jan 15, 2027/);
});

test("amounts unified 1.234,56 € in App, Shield, Phase2/3", () => {
  assert.match(app, /function normalizeAmountToken/);
  assert.doesNotMatch(app, /"[^"]*450\.00 €/);
  assert.match(shield, /new Intl\.NumberFormat\("de-DE"/);
  assert.match(phase2, /currency === "EUR" \? "de-DE"/);
  assert.match(phase3, /currency === "EUR" \? "de-DE"/);
});

test("percent reads 95% in RTL (isolated LTR)", () => {
  assert.match(css, /\.bv-percent \{ direction:ltr !important; unicode-bidi:isolate !important;/);
  assert.match(app, /className="bv-percent">\{scamResult\.score\}%/);
});

test("identity audit empty track is never thick black", () => {
  assert.match(shield, /is-empty/);
  assert.match(css, /\.bv-identity-area \.bv-risk-track\.is-empty \{ background:#e9e1cb !important; \}/);
  assert.match(css, /\.bv-identity-area \.bv-risk-fill \{[^}]*min-width:0 !important;/);
});

test("headings localize exactly; free text keeps original language", () => {
  assert.match(app, /localizeResultLabel\(f\.title, lang\)/);
  assert.doesNotMatch(app, /RISK_WORDS/);
  assert.match(app, /no single-word swaps/);
  assert.match(app, /"IBAN"/);
});

test("re-analysis archive uses in-page dialog, not window.confirm", () => {
  assert.doesNotMatch(app, /window\.confirm\(/);
  assert.match(app, /data-testid="bv-archive-confirm"/);
  assert.match(app, /data-testid="bv-archive-continue"/);
  assert.match(app, /setArchivedAssistantMessages\(archiveConfirm\)/);
  assert.match(css, /\.bv-archive-dialog \{/);
});
