import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../client/src/theme.css", import.meta.url), "utf8");
const shield = readFileSync(new URL("../client/src/Shield.tsx", import.meta.url), "utf8");
const adv = readFileSync(new URL("../client/src/ShieldAdvanced.tsx", import.meta.url), "utf8");

test("Storm Shield outer container dark complete", () => {
  assert.match(shield, /bv-shield-page/);
  assert.match(css, /\.bv-app\.bv-anime \.bv-shield-page \{[\s\S]*#05070d/);
  assert.match(css, /\.bv-app\.bv-anime \.bv-shield-page h2/);
});
test("header opaque with enough scroll offset", () => {
  assert.match(css, /\.bv-topbar, \.bv-topbar\.is-compact \{\s*background:var\(--bg\) !important; opacity:1 !important;/);
  assert.match(css, /html \{ scroll-padding-top:176px !important; \}/);
});
test("section switch scrolls to top after lazy mount, no white gap", () => {
  assert.match(app, /requestAnimationFrame\(\(\) => requestAnimationFrame\(toTop\)\)/);
  assert.match(app, /setTimeout\(toTop, 380\)/);
  assert.match(css, /\.bv-app\.bv-anime \.bv-main \{ background:#05070d !important; \}/);
  assert.match(css, /\.bv-shield-page \{ margin-top:0 !important; \}/);
});
test("labels unclipped and disabled buttons neutral", () => {
  assert.match(adv, /bv-area-label/);
  assert.match(adv, /bv-threat-category/);
  assert.match(css, /\.bv-area-label \{[\s\S]*white-space:normal !important/);
  assert.match(css, /\.bv-options > summary \{[\s\S]*white-space:normal !important/);
  assert.match(css, /\.bv-proof-reset \{[\s\S]*white-space:normal !important/);
  assert.match(css, /\.bv-app button:disabled \{\s*background:#e8e2d2 !important/);
});
test("bidi percent Arabic suffix in reading order", () => {
  assert.match(app, /perMonth: "كل شهر"/);
  assert.match(app, /<bdi><span dir="ltr">\+5%<\/span> \{ANIME_TEXT\[lang\]\.perMonth\}<\/bdi>/);
});
test("camera message cleared on language mode section switch", () => {
  assert.match(app, /useEffect\(\(\) => \{ setCameraMsg\(""\); \}, \[lang, animeMode, view\]\);/);
});
