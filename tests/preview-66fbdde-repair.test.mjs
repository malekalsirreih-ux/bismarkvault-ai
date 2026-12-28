import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../client/src/theme.css", import.meta.url), "utf8");

test("66fbdde: Storm Shield inner panels are dark with readable titles", () => {
  assert.match(css, /\.bv-app\.bv-anime \.bv-shield-page div\[class\*="rounded"\]/);
  assert.match(css, /background-color:#121826 !important/);
  assert.match(css, /\.bv-app\.bv-anime \.bv-shield-page h3[\s\S]*color:#ffffff !important/);
  assert.match(css, /\.bv-app\.bv-anime \.bv-shield-page \.text-\\\[var\\\(--accent\\\)\\\] \{ color:#ffd968 !important; \}/);
});

test("66fbdde: Analyze nav scrolls to top and gaps are compact", () => {
  assert.match(app, /function goAnalyze\(\) \{[\s\S]*window\.scrollTo\(\{ top: 0, behavior \}\)/);
  assert.doesNotMatch(app, /pendingIntakeRef\.current = true/);
  assert.match(css, /\.bv-shield-page > section \{ margin-top:16px !important; \}/);
  assert.match(css, /\.bv-app \.bv-scene \{ margin-top:10px !important;/);
});

test("66fbdde: header is full-width opaque sticky with no edge gaps", () => {
  assert.match(css, /\.bv-topbar, \.bv-topbar\.is-compact \{\n  position:sticky !important; top:0 !important;/);
  assert.match(css, /width:100% !important; max-width:none !important; margin:0 !important;/);
  assert.match(css, /border-radius:0 !important; opacity:1 !important;/);
});

test("66fbdde: money and mixed title bidi isolated", () => {
  assert.match(app, /className="bv-money ms-auto text-sm font-bold tabular-nums"/);
  assert.match(app, /className="bv-result-doc-title/);
  assert.match(css, /\.bv-money \{ direction:ltr !important; unicode-bidi:isolate !important;/);
});

test("66fbdde: assistant suggestions disabled without consent", () => {
  assert.match(app, /disabled=\{ask\.isPending \|\| !assistantConsent\}/);
  assert.match(app, /bv-assistant-suggestion/);
  assert.match(css, /\.bv-assistant-suggestion:disabled \{/);
});
