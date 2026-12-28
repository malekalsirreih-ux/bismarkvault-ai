import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const shield = readFileSync(new URL("../client/src/ShieldAdvanced.tsx", import.meta.url), "utf8");
const phase2 = readFileSync(new URL("../client/src/Phase2.tsx", import.meta.url), "utf8");
const phase3 = readFileSync(new URL("../client/src/Phase3.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../client/src/theme.css", import.meta.url), "utf8");

test("amounts and percentages use one display convention", () => {
  assert.match(app, /function normalizeDisplayText/);
  assert.match(app, /450\.00 €/);
  assert.doesNotMatch(app, /€450\.00/);
  assert.match(app, /normalizeMoneyAmount\(f\.amount, lang\)/);
  assert.match(shield, /\$1 €/);
  assert.match(phase2, /currency === "EUR"/);
  assert.match(phase3, /currency === "EUR"/);
});

test("Arabic finance center translates pro Monat", () => {
  assert.match(app, /PER_MONTH_TEXT/);
  assert.match(app, /pro\\s\+Monat/);
  assert.match(app, /كل شهر/);
});

test("dates use DD.MM.YYYY in UI and Shield sources", () => {
  assert.match(app, /return `\$\{m\[3\]\}\.\$\{m\[2\]\}\.\$\{m\[1\]\}`/);
  assert.match(shield, /dateFmt\.format\(new Date\(`\$\{item\.sourceDate\}T00:00:00Z`\)\)/);
  assert.doesNotMatch(shield, /dateStyle: "medium"/);
  assert.match(phase2, /pad\(d\.getDate\(\)\)/);
  assert.match(phase3, /pad\(d\.getDate\(\)\)/);
});

test("German scam text and IBAN are LTR-isolated and unbroken", () => {
  assert.match(app, /className="bv-scam-text/);
  assert.match(app, /dir="auto"/);
  assert.match(app, /bv-iban/);
  assert.match(app, /bv-german-quote/);
  assert.match(css, /\.bv-iban \{[^}]*white-space: nowrap/);
});

test("short scam text gives a translated error instead of silent disable", () => {
  assert.match(app, /SCAM_TOO_SHORT_TEXT/);
  assert.match(app, /scamText\.trim\(\)\.length < 10/);
  assert.match(app, /setScamTooShort\(true\)/);
  assert.doesNotMatch(app, /disabled=\{scamMut\.isPending \|\| scamText\.trim\(\)\.length < 10/);
  for (const phrase of ["النص قصير جدًا", "too short", "zu kurz", "demasiado corto", "trop court", "çok kısa"]) {
    assert.ok(app.includes(phrase), phrase);
  }
});

test("re-analysis warns and keeps the assistant conversation archived", () => {
  assert.match(app, /ASSISTANT_ARCHIVE_TEXT/);
  assert.match(app, /window\.confirm\(ASSISTANT_ARCHIVE_TEXT\[lang\]\.confirm\)/);
  assert.match(app, /setArchivedAssistantMessages\(previousConversation\)/);
  assert.match(app, /bv-assistant-archive/);
});
