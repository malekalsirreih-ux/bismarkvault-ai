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
