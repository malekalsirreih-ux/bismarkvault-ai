import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { transformSync } from "esbuild";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const app = read("client/src/App.tsx");
const adv = read("client/src/ShieldAdvanced.tsx");
const dash = read("client/src/Dashboard.tsx");
const phase4 = read("client/src/Phase4.tsx");
const dev = read("client/src/Developers.tsx");
const menu = read("client/src/MenuSlider.tsx");
const server = read("server/src/actions.ts");
const css = read("client/src/theme.css");

function loadSpacePercents() {
  const source = read("client/src/display-text.ts");
  const { code } = transformSync(source, { loader: "ts", format: "cjs" });
  const module = { exports: {} };
  new Function("module", "exports", code)(module, module.exports);
  return module.exports.spacePercents;
}

test("1 Trust Impressum card readable both modes, quote not duplicated", () => {
  assert.match(app, /bv-trust-contact/);
  assert.match(css, /\.bv-app\.bv-anime \.bv-trust-contact \{[^}]*#141a2c/);
  assert.doesNotMatch(app, /Understand any document, in any language, before you sign\.”\s*<\/p>\s*<p className="mt-1 text-base font-semibold">\{t\.mission\}/);
  assert.match(app, /“\{t\.mission\}”/);
});

test("2 English ticker kept; city search icon cannot overlap Searching", () => {
  assert.match(dash, /bv-city-search-btn/);
  assert.match(dash, /DASH\.en\.searching/);
  assert.match(css, /\.bv-city-search-btn \{[^}]*flex: 0 0 auto; white-space: nowrap/);
  assert.match(css, /\.bv-city-search-btn svg \{ flex: 0 0 auto; \}/);
});

test("3 Arabic/bidi spacing: parentheses, slash, currency, dates", () => {
  const space = loadSpacePercents();
  assert.equal(space("المبلغ(450€)"), "المبلغ (450 €)");
  assert.equal(space("أو/و"), "أو / و");
  assert.equal(space("النوع:فاتورة"), "النوع: فاتورة");
  assert.equal(space("بتاريخ29.12.2026انتهى"), "بتاريخ 29.12.2026 انتهى");
  assert.equal(space("https://example.com/a"), "https://example.com/a");
});

test("4 www is never stripped silently, client or server", () => {
  assert.doesNotMatch(adv, /hostname\.startsWith\("www\."\)\) hostname = hostname\.slice\(4\)/);
  assert.doesNotMatch(server, /hostname\.startsWith\("www\."\)\) hostname = hostname\.slice\(4\)/);
  assert.match(server, /www is part of the host/);
});

test("5 api host without DNS: CNAME followed, HTTPS fail, score capped", () => {
  assert.match(server, /resolvePublicAddresses/);
  assert.match(server, /x\.type === 5/);
  assert.match(server, /add\("https", httpsOk \? "pass" : "fail"/);
  assert.match(server, /public DNS returned no A\/AAAA record for this host/);
  assert.match(server, /ips\.length === 0 \? Math\.min\(rawScore, 25\)/);
  assert.match(server, /host does not resolve in public DNS, so no certificate can be presented/);
  assert.match(adv, /noPublicDns/);
  assert.match(adv, /certNoResolve/);
});

test("6 DHL impersonation never safe: exact official domains everywhere", () => {
  assert.match(phase4, /registrable === d \|\| host === d \|\| host\.endsWith/);
  assert.doesNotMatch(phase4, /dhl\\\.\(com\|de\)\|google/);
  assert.match(server, /brandImpersonationHost/);
  assert.match(server, /dhl: \["dhl\.com", "dhl\.de", "deutschepost\.de"\]/);
  assert.match(server, /verdict: "likely_scam" as const/);
  assert.match(server, /legitSignals: \[\]/);
});

test("7 Vault footer to Developers lands at top after lazy mount", () => {
  assert.match(app, /bv-view-loading/);
  assert.match(app, /\[120, 380, 900, 1600\]/);
  assert.match(css, /\.bv-view-loading \{ min-height: 70vh; \}/);
  assert.match(css, /overflow-anchor: none/);
});

test("8 icons unclipped, Developers wide", () => {
  assert.match(css, /\.bv-main svg, \.bv-topbar svg, \.bv-footer svg, \.bv-drawer svg \{\s*flex: 0 0 auto; overflow: visible;/);
  assert.match(app, /view === "history" \|\| view === "developers" \? " bv-main-wide"/);
  assert.match(dev, /bv-developers-page/);
  assert.match(css, /\.bv-main-wide \.bv-developers-page \{ width: 100%; max-width: none; \}/);
});

test("9 stale threat weather hides current claim, shows date and alert", () => {
  assert.doesNotMatch(adv, /current attack climate|what to do this week|مناخ الهجمات الحالي|هذا الأسبوع\. بيانات/);
  assert.match(adv, /role="alert"/);
  assert.match(adv, /weatherIsStale && <span/);
});

test("10 BismarkVault AI has a visible space in header, drawer, footer", () => {
  assert.equal((app.match(/\{"BismarkVault "\}<span className="bv-wordmark-ai/g) ?? []).length, 2);
  assert.match(menu, /\{"BismarkVault "\}<span className="bv-wordmark-ai/);
  assert.match(css, /\.bv-wordmark-ai \{ margin-inline-start: \.22em;/);
});
