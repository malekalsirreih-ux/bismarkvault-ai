import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const app = fs.readFileSync("client/src/App.tsx", "utf8");
const css = fs.readFileSync("client/src/theme.css", "utf8");
const server = fs.readFileSync("server/src/actions.ts", "utf8");

test("ticker is locked readable and unmasked at phone width", () => {
  assert.match(css, /\.bv-app \.bv-news-ticker \{[^}]*background: #ffffff !important/);
  assert.match(css, /@media \(max-width: 900px\) \{\s*\.bv-app \.bv-news-ticker \{ mask-image: none !important/);
});

test("formal hero and document card are locked light with dark text", () => {
  assert.match(css, /\.bv-app:not\(\.bv-anime\) \.bv-hero \{[^}]*#fffaf0/);
  assert.match(css, /\.bv-app:not\(\.bv-anime\) \.bv-hero-doc \{[^}]*#ffffff/);
  assert.match(css, /\.bv-app:not\(\.bv-anime\) \.bv-hero h1 \{ color: #0a0a0a !important; \}/);
});

test("storm hero copy is visible immediately, no enter animation", () => {
  assert.match(css, /\.bv-app\.bv-anime \.bv-hero-copy > \*,[^}]*animation: none !important; opacity: 1 !important/);
  assert.match(css, /@media \(max-width: 900px\) \{\s*\.bv-app\.bv-anime \.bv-hero \{ height: auto; min-height: 0;/);
});

test("spacing: country hint and assistant counter are single strings", () => {
  assert.match(app, /\{`— \$\{t\.countryHint\}`\}/);
  assert.match(app, /\{`\$\{question\.length\} \/ 500`\}/);
  assert.doesNotMatch(app, /— \{t\.countryHint\}/);
});

test("rating comment label is not the section title repeated below stars", () => {
  assert.match(app, /feedbackComment: "تعليق اختياري"/);
  assert.match(app, /\{t\.feedbackComment\}/);
  assert.match(css, /\.bv-rating \{ display: flex; flex-direction: column; \}/);
});

test("assistant placeholders are short and input stacks on phones", () => {
  assert.match(app, /placeholder: "مثال: ما آخر موعد؟"/);
  assert.doesNotMatch(app, /placeholder: "e\.g\. What is the deadline\? What is the biggest risk\?/);
  assert.match(css, /\.bv-assistant-input::placeholder/);
});

test("see-example underline is one continuous line", () => {
  assert.match(app, /bv-quiet-link-text/);
  assert.match(css, /\.bv-quiet-link \{[^}]*border-bottom: 2px solid/);
});

test("arabic day counts use correct plural forms", () => {
  assert.match(app, /n >= 11 && n <= 99\) return `\$\{n\} يومًا`/);
  assert.match(app, /return `بعد \$\{arabicDayCount\(d\)\}`/);
  assert.match(css, /\.bv-country-hint \{ flex: 1 1 220px/);
});

test("late-charge guard and prompt rule exist", () => {
  assert.match(server, /function guardLateChargeRisk/);
  assert.match(server, /never say there are no risks/);
  assert.match(server, /guardLateChargeRisk\(verifiedResult/);
});
