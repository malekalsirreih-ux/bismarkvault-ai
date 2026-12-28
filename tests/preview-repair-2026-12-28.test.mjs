import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const app = await readFile(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const css = await readFile(new URL("../client/src/theme.css", import.meta.url), "utf8");
const tail = css.slice(css.lastIndexOf("Preview repair 28 Dec 2026 (second batch)"));

test("Formal hero and composer-to-result gap stay light, forced-dark exempt", () => {
  assert.match(tail, /\.bv-app:not\(\.bv-anime\) \.bv-hero \{[^}]*background: linear-gradient\(180deg, #fffaf0/);
  assert.match(tail, /\.bv-app:not\(\.bv-anime\) \.bv-hero-copy \{[^}]*background: transparent !important/);
  assert.match(tail, /\.bv-app:not\(\.bv-anime\) \.bv-result-anchor \{[^}]*background: #ffffff !important/);
  assert.match(tail, /forced-color-adjust: none/);
});

test("ticker wraps readable at narrow widths, duplicate group hidden", () => {
  assert.match(tail, /@media \(max-width: 900px\) \{[^}]*\.bv-app \.bv-news-ticker \{[^}]*mask-image: none !important/);
  assert.match(tail, /\.bv-app \.bv-ticker-track \{[^}]*animation: none !important/);
  assert.match(tail, /\.bv-app \.bv-ticker-group\[aria-hidden="true"\] \{ display: none !important; \}/);
});

test("granting unified consent clears stale consent-required errors", () => {
  assert.match(app, /Object\.values\(AI_CONSENT\)\.some\(\(c\) => c\.required === prev\)/);
  assert.match(app, /Object\.values\(ASSISTANT_TEXT\)\.some\(\(c\) => c\.consentRequired === prev\)/);
});

test("unified consent gate with revoke appears in the analysis section", async () => {
  const intake = app.slice(app.indexOf('data-guide="intake"'), app.indexOf("bv-result-anchor"));
  assert.match(intake, /<AiConsentGate lang=\{lang\} \/>/);
  const gate = await readFile(new URL("../client/src/AiConsent.tsx", import.meta.url), "utf8");
  assert.match(gate, /setAiConsentSession\(false\)/);
  assert.match(gate, /revoke/);
});

test("assistant heading clears the sticky header", () => {
  assert.match(app, /id="bv-assistant"/);
  assert.match(tail, /\.bv-assistant, #bv-assistant \{ scroll-margin-top: 168px; \}/);
});

test("Analyze nav lands on the intake section, not page top", () => {
  assert.match(app, /function goAnalyze\(\)/);
  assert.match(app, /v === "analyze" \? goAnalyze\(\) : setView\(v\)/);
  assert.match(app, /pendingIntakeRef/);
});

test("Arabic hero title has diacritic room", () => {
  assert.match(tail, /\[dir="rtl"\] \.bv-hero h1 \{[^}]*line-height: 1\.62 !important/);
});

test("council scenario headings relabel locally, free text note shown", () => {
  assert.match(app, /const SCENARIO_LABEL: Record<Lang, Record<string, string>>/);
  assert.equal((app.match(/SCENARIO_LABEL\[lang\]\[s\.kind\] \?\? s\.label/g) ?? []).length, 2);
  assert.match(app, /resultLanguage=\{current\.resultLanguage\}/);
  assert.match(app, /RESULT_UI_TEXT\[lang\]\.resultLanguageNote/);
});
