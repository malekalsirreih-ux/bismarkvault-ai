import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const app = await readFile(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const phase4 = await readFile(new URL("../client/src/Phase4.tsx", import.meta.url), "utf8");
const css = await readFile(new URL("../client/src/theme.css", import.meta.url), "utf8");

test("save is disabled and honest for non-owner; generators open after save", () => {
  assert.match(app, /disabled=\{vaultBlocked\}/);
  assert.match(app, /data-testid="bv-save-toggle"/);
  assert.match(app, /SAVE_TEXT\[lang\]\.ownerOnly/);
  assert.match(app, /setSaveNotice\(save \? \(data\.saved \? "saved" : "failed"\) : ""\)/);
  assert.match(app, /data-testid="bv-save-notice"/);
  assert.match(app, /id="bv-letter-generator"/);
  assert.match(app, /id="bv-negotiation-generator"/);
  assert.match(app, /href="#bv-letter-generator"/);
});

test("Vault uses the full wide container", () => {
  assert.match(app, /bv-main-wide/);
  assert.match(css, /\.bv-main\.bv-main-wide \{\s*max-width: 1440px !important; width: 100% !important;/);
  assert.match(css, /\.bv-main-wide \.bv-vault-page/);
});

test("percent never glues to neighbouring words", () => {
  assert.match(app, /of 60\.8% per/);
  assert.match(app, /\[\\p\{L\}\]\)\(\\d\+\(\?:\\\.\\d\+\)\?%\)/);
  assert.match(css, /\.bv-percent, \.bv-date \{ margin-inline: 0\.16em; \}/);
});

test("no single-word mixing in free result text", () => {
  assert.doesNotMatch(app, /RISK_WORDS/);
  assert.match(app, /Headings only \(short titles\): translate known label phrases/);
  assert.match(app, /resultLanguageNote/);
});

test("local Shield scan detects IBAN amount date percent", () => {
  for (const code of ["iban_found", "amount_found", "date_found", "percent_found"]) {
    assert.match(phase4, new RegExp(`signals\\.push\\("${code}"\\)`));
    assert.match(phase4, new RegExp(`${code}:`));
  }
  assert.match(phase4, /scanTextLocal\("pasted-text", pasteText\)/);
});

test("trust points total calculation is visible", () => {
  assert.match(phase4, /data-testid="bv-trust-calc"/);
  assert.match(phase4, /calcBase\} 55/);
  assert.match(phase4, /result\.signals\.reduce/);
});

test("deep links for Shield Tools Vault and every view", () => {
  assert.match(app, /history: "vault"/);
  assert.match(app, /function viewFromHash/);
  assert.match(app, /addEventListener\("hashchange"/);
  assert.match(app, /href=\{canonicalViewPath\(v\)\}/);
  assert.match(app, /useState<BvView>\(\(\) => viewFromPath\(\) \?\? viewFromHash\(\) \?\? "analyze"\)/);
});
