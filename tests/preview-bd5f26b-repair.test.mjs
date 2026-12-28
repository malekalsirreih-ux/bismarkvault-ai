import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../client/src/theme.css", import.meta.url), "utf8");
const shieldAdv = readFileSync(new URL("../client/src/ShieldAdvanced.tsx", import.meta.url), "utf8");
const tail = css.slice(css.indexOf("bd5f26b six defects"));

test("header flush opaque without shadow strip", () => {
  assert.match(tail, /\.bv-topbar, \.bv-topbar\.is-compact \{[^}]*top:0 !important/);
  assert.match(tail, /box-shadow:none !important/);
  assert.match(tail, /backdrop-filter:none !important/);
});

test("shield intro compact, hero not viewport tall", () => {
  assert.match(tail, /\.bv-shield-page > \.bv-hero \{[^}]*min-height:0 !important/);
});

test("consent off disables assistant input, council, sim, xray", () => {
  assert.match(app, /disabled=\{ask\.isPending \|\| !assistantConsent\}\n\s+onChange/);
  assert.match(app, /disabled=\{convene\.isPending \|\| !aiConsent\}/);
  assert.match(app, /disabled=\{simulate\.isPending \|\| !aiConsent\}/);
  assert.match(app, /disabled=\{xrayMutation\.isPending \|\| !aiConsent\}/);
});

test("re-analysis clears previous result", () => {
  assert.match(app, /onMutate: \(\) => \{ setCurrent\(null\);/);
});

test("arabic money format unified with shield calculator", () => {
  assert.match(app, /lang === "ar" \? "ar-EG-u-nu-latn"/);
  assert.match(shieldAdv, /<bdi dir="ltr" className="bv-money">\{money\.format/);
});
