import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const app = await readFile(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const css = await readFile(new URL("../client/src/theme.css", import.meta.url), "utf8");

test("anime guardian is opt-in and formal design stays default", () => {
  assert.match(app, /bv-anime-preview/);
  assert.match(app, /get\("anime"\)/);
  assert.match(app, /aria-pressed=\{animeMode\}/);
  assert.match(app, /aria-pressed=\{!animeMode\}/);
  // Guardian and emergency bar render only in anime mode.
  assert.match(app, /\{animeMode && \(\s*<figure className="bv-anime-guardian">/);
  assert.match(app, /\{animeMode && \(\s*<div className="bv-anime-stop">/);
  // Emergency bar leads to the real control center, not a fake stop.
  assert.match(app, /bv-anime-stop[\s\S]*setView\("control"\)/);
});

test("anime text exists in six languages and logo stays primary", () => {
  for (const label of ["بيسمارك الحارس", "Bismarck, the guardian", "Bismarck, der Wächter", "Bismarck, el guardián", "Bismarck, le gardien", "Bismarck, koruyucu"]) {
    assert.ok(app.includes(label), label);
  }
  assert.match(app, /bv-brand-logo[\s\S]*bismarkVaultLogo/);
});

test("anime CSS keeps touch targets and reduced motion", () => {
  assert.match(css, /\.bv-mode-toggle button \{[\s\S]*min-height: var\(--bv-touch\)/);
  assert.match(css, /\.bv-anime \.bv-hero-stage \{ display: none; \}/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.bv-anime-guardian/);
});

test("header is one opaque compact row without a black compact block", () => {
  assert.match(css, /\.bv-topbar \{[\s\S]*background: rgba\(255,255,255,\.97\);[\s\S]*backdrop-filter: none;/);
  assert.match(css, /\.bv-topbar-inner,\s*\.bv-topbar\.is-compact \.bv-topbar-inner \{[\s\S]*flex-wrap: nowrap;[\s\S]*min-height: 60px;/);
  assert.match(css, /\.bv-topbar\.is-compact \.bv-nav-link\.is-active \{[\s\S]*background: rgba\(212,160,23,\.18\);/);
  assert.match(css, /@media \(max-width: 1439px\) \{[\s\S]*\.bv-topbar \.bv-nav \{ display: none; \}/);
});

test("anime guardian is shorter, clearer, and first-screen sized", () => {
  assert.match(css, /\.bv-anime-guardian img \{[\s\S]*height: clamp\(320px, 52svh, 430px\);[\s\S]*aspect-ratio: 4 \/ 5;[\s\S]*filter: contrast\(1\.10\) saturate\(1\.14\)/);
  assert.match(css, /@media \(max-width: 640px\) \{[\s\S]*\.bv-anime-guardian img \{ height: min\(340px, 46svh\);/);
});
