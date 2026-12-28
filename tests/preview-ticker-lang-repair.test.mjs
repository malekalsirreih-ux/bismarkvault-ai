import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const css = readFileSync(new URL("../client/src/theme.css", import.meta.url), "utf8");
const finalLayer = css.slice(css.lastIndexOf("Preview repair 28 Dec 2026 (final two defects)"));
test("ticker has no edge mask and wraps complete", () => {
  assert.match(finalLayer, /\.bv-app \.bv-news-ticker \{[^}]*mask-image: none !important/);
  assert.match(finalLayer, /\.bv-app \.bv-ticker-track \{[^}]*animation: none !important[^}]*flex-wrap: wrap/);
  assert.match(finalLayer, /aria-hidden="true"\] \{ display: none !important; \}/);
});
test("language buttons cannot overlap or clip labels", () => {
  assert.match(finalLayer, /\.bv-topbar \.bv-lang button \{[^}]*flex: 0 0 auto[^}]*white-space: nowrap[^}]*overflow: visible/);
  assert.match(finalLayer, /button > span:last-child \{[^}]*display: inline[^}]*overflow: visible/);
});
