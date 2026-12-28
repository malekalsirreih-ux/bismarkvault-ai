import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../client/src/theme.css", import.meta.url), "utf8");
const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const dash = readFileSync(new URL("../client/src/Dashboard.tsx", import.meta.url), "utf8");
const consent = readFileSync(new URL("../client/src/AiConsent.tsx", import.meta.url), "utf8");
const layer = css.slice(css.lastIndexOf("remaining defects"));

test("Formal brake scene is light, Storm stays dark", () => {
  assert.match(layer, /\.bv-app:not\(\.bv-anime\) \.bv-scene-dark \{[^}]*#fffdf7[^}]*color: #111111 !important/);
  assert.match(layer, /\.bv-app:not\(\.bv-anime\) \.bv-scene-dark h2 \{ color: #0a0a0a !important; \}/);
  assert.match(layer, /\.bv-app\.bv-anime/); // Storm now dark consistently (final batch)
  assert.match(layer, /\.bv-app:not\(\.bv-anime\) \.bv-scene-gray \{[^}]*#ffffff[^}]*padding-bottom/);
});

test("Arabic language button contrast on light header", () => {
  assert.match(layer, /\.bv-topbar \.bv-lang button \{[^}]*color: #2c2413 !important[^}]*font-weight: 750/);
});

test("ticker has no trailing separator dot", () => {
  assert.match(dash, /itemIndex < items\.length - 1 && <span className="bv-ticker-dot"/);
});

test("one unified session consent display everywhere", () => {
  assert.match(consent, /موافقة جلسة واحدة لكل أدوات الذكاء الاصطناعي/);
  assert.match(consent, /One session consent for all AI tools/);
  // composer and assistant no longer render their own consent wording
  assert.doesNotMatch(app, /aria-label=\{AI_CONSENT\[lang\]\.label\}/);
  assert.doesNotMatch(app, /<span>\{ASSISTANT_TEXT\[lang\]\.consent\}<\/span>/);
  assert.ok((app.match(/<AiConsentGate lang=\{lang\} \/>/g) ?? []).length >= 5);
});

test("assistant bubbles preserve Arabic word spacing", () => {
  assert.match(app, /bv-assistant-q/);
  assert.match(layer, /\.bv-assistant-q, \.bv-assistant-a \{[^}]*word-spacing: \.06em[^}]*white-space: pre-wrap/);
});

test("known Arabic result labels localize locally", () => {
  for (const label of ["تاريخ الاستحقاق", "رسوم تذكير", "فائدة التأخير", "رقم العميل", "قطع الخدمة"]) {
    assert.ok(app.includes(`"${label}"`), label);
  }
  assert.match(app, /localizeResultLabel\(f\.label, lang\)/);
});
