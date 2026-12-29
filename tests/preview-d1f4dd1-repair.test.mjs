import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../client/src/theme.css", import.meta.url), "utf8");
const consent = readFileSync(new URL("../client/src/AiConsent.tsx", import.meta.url), "utf8");
const shield = readFileSync(new URL("../client/src/ShieldAdvanced.tsx", import.meta.url), "utf8");

test("brand LTR visible and returns to top", () => {
  assert.match(app, /dir="ltr" onClick=\{\(\) => \{ setView\("analyze"\); window\.scrollTo/);
  assert.match(css, /\.bv-app\.bv-anime \.bv-wordmark \{ color:#ffffff/);
});
test("mode variables drive Shield and Tools surfaces", () => {
  assert.match(css, /\.bv-app\.bv-anime \{[\s\S]*--surface:#10141f/);
  assert.match(css, /\.bv-app\.bv-anime section, \.bv-app\.bv-anime article/);
  assert.match(css, /\.bv-risk-track/);
  assert.match(shield, /bv-risk-track/);
  assert.match(shield, /answers\[i\] === oi \? "✓ "/);
});
test("one full consent gate plus compact local scroll link", () => {
  assert.match(consent, /bv-ai-consent-local/);
  assert.match(consent, /data-bv-ai-consent-primary/);
  assert.doesNotMatch(consent, /if \(!isPrimary\) return null;/);
});
test("camera timeout and translatable state", () => {
  assert.match(app, /useState<"" \| "opening" \| "cancelled" \| "failed">/);
  assert.match(app, /12000/);
  assert.match(app, /CAMERA_MSG\[lang\]\[cameraMsg\]/);
});
test("analyze disabled without consent or input", () => {
  assert.match(app, /disabled=\{analyze\.isPending \|\| !aiConsent \|\| \(!text\.trim\(\) && !image\)\}/);
});
test("brake labels and issuer label match", () => {
  assert.match(app, /"الكبح", "لا إجراء مهم دون موافقتك الصريحة/);
  assert.match(app, /"التوقف الطارئ", "زر واحد يوقف/);
  assert.match(app, /ar: "المُصدر", en: "Issuer"/);
});
test("formal compact and opaque header", () => {
  assert.match(css, /\.bv-app:not\(\.bv-anime\) \.bv-hero h1 \{[\s\S]*clamp\(34px,3\.6vw,54px\)/);
  assert.match(css, /\.bv-topbar \{[\s\S]*opacity:1 !important/);
});
