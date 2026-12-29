import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { transformSync } from "esbuild";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const app = read("client/src/App.tsx");
const menu = read("client/src/MenuSlider.tsx");
const css = read("client/src/theme.css");
const control = read("client/src/ControlCenter.tsx");
const phase3 = read("client/src/Phase3.tsx");
const phase4 = read("client/src/Phase4.tsx");
const shieldAdv = read("client/src/ShieldAdvanced.tsx");
const server = read("server/src/actions.ts");
const prerender = read("scripts/prerender.mjs");
const sitemap = read("public/sitemap.xml");

function loadSpacePercents() {
  const { code } = transformSync(read("client/src/display-text.ts"), { loader: "ts", format: "cjs" });
  const module = { exports: {} };
  new Function("module", "exports", code)(module, module.exports);
  return module.exports.spacePercents;
}

test("mode toggle on every view exactly once in source", () => {
  assert.equal((app.match(/<ModeToggle /g) ?? []).length, 14);
  for (const view of ["control", "money", "legal", "family", "business", "operations", "sentinel", "trust", "developers"])
    assert.match(app, new RegExp(`view === "${view}"[\\s\\S]{0,120}<ModeToggle`));
  assert.match(app, /bv-about-page[\s\S]{0,200}<ModeToggle/);
});

test("Storm Control and Operations cards dark, Formal explicit", () => {
  assert.match(control, /bv-module-page bv-control-page/);
  assert.match(phase3, /bv-operations-page/);
  assert.match(phase3, /const cardCls = "bv-card /);
  assert.match(css, /\.bv-app\.bv-anime \.bv-main \.bv-card/);
  assert.match(css, /section:not\(\.bv-hero\):not\(\.bv-scene\)/);
  assert.match(css, /\[class\*="bg-white"\][\s\S]{0,500}background-color: #121826 !important/);
  assert.match(css, /\.bv-app:not\(\.bv-anime\) \.bv-main \.bv-card[\s\S]{0,600}color: #171410 !important/);
});

test("gaps icons logo compact and unclipped, one wordmark space", () => {
  assert.match(css, /\.bv-module-page\.py-6[\s\S]{0,160}padding-block: 10px 22px !important/);
  assert.match(css, /\.bv-main h2 > svg[\s\S]{0,160}flex: 0 0 auto !important; overflow: visible !important/);
  assert.match(css, /\.bv-brand-logo img[\s\S]{0,160}object-fit: contain !important/);
  assert.match(css, /\.bv-wordmark-ai \{ margin-inline-start: 0 !important; \}/);
  assert.equal((app.match(/\{"BismarkVault "\}/g) ?? []).length, 2);
  assert.match(menu, /\{"BismarkVault "\}/);
});

test("Arabic spacing boundaries execute", () => {
  const space = loadSpacePercents();
  assert.equal(space("النسبة60.8%شهريًا"), "النسبة 60.8% شهريًا");
  assert.equal(space("المبلغ450€"), "المبلغ 450 €");
  assert.equal(space("بتاريخ29.12.2026انتهى"), "بتاريخ 29.12.2026 انتهى");
  assert.equal(space("أو/و"), "أو / و");
  assert.equal(space("النوع:فاتورة"), "النوع: فاتورة");
  assert.equal(space("كلمة—كلمة"), "كلمة — كلمة");
  assert.equal(space("يعمل بـHTTPS"), "يعمل بـ HTTPS");
  assert.equal(space("https://example.com/a"), "https://example.com/a");
});

test("legal text follows language and isolates Latin terms", () => {
  assert.match(app, /function LegalText\(\{ text, lang \}/);
  assert.match(app, /<div lang=\{lang\} dir=\{dir\}>/);
  assert.match(app, /<LegalText text=\{LEGAL_TEXTS\[lang\]\.privacy\} lang=\{lang\} \/>/);
  assert.match(prerender, /prefers-color-scheme:dark/);
  assert.match(prerender, /content="light dark"/);
});

test("scanner inherits SPF DKIM MX from organizational domain", () => {
  assert.match(server, /orgTxtRec/);
  assert.match(server, /exactSpf\.length > 0 \? exactSpf : orgSpf/);
  assert.match(server, /dkimOwners = organizationalDomain === domain \? \[domain\] : \[domain, organizationalDomain\]/);
  assert.match(server, /mxExact\.length > 0 \? mxExact : mxOrg/);
  assert.match(server, /www is part of the host/);
});

test("DHL compound and claimed-brand impersonation never safe", () => {
  assert.match(server, /dhlpaket\|dhlservice\|dhlversand\|deutschepost/);
  assert.match(server, /hasOfficialForClaimed/);
  assert.match(server, /Brand named \+ payment\/code demand/);
  assert.match(server, /legitSignals: floor >= 40 \? \[\]/);
  assert.match(phase4, /compoundBrand/);
  assert.match(phase4, /Claimed brand in the text/);
});

test("threat weather stale panel collapsed with warning", () => {
  assert.match(shieldAdv, /bv-threat-stale-details/);
  assert.match(shieldAdv, /weatherIsStale \? \(/);
  assert.match(shieldAdv, /validSourceDates\.some/);
  assert.match(shieldAdv, /role="alert"[\s\S]{0,160}weatherStale/);
});

test("lazy views labelled skeleton, preload, scroll cancel", () => {
  assert.match(app, /function ViewLoading/);
  assert.match(app, /VIEW_LOADING/);
  assert.equal((app.match(/<ViewLoading lang=\{lang\} \/>/g) ?? []).length, 9);
  assert.match(app, /function preloadView/);
  assert.match(menu, /onPreload\?\.\(v\)/);
  assert.match(app, /addEventListener\("keydown", cancel/);
  assert.match(css, /\.bv-view-skeleton/);
  assert.match(css, /prefers-reduced-motion: no-preference/);
});

test("sitemap public pages only, per-view canonical", () => {
  for (const path of ["/shield", "/tools", "/control", "/sentinel", "/trust", "/developers", "/about", "/impressum", "/datenschutz", "/agb"])
    assert.ok(sitemap.includes(`https://bismarkvault.org${path}<`), path);
  for (const path of ["/vault", "/money", "/operations", "/business", "/family"])
    assert.ok(!sitemap.includes(`https://bismarkvault.org${path}<`), path);
  assert.match(prerender, /VIEW_META/);
  assert.match(prerender, /rel="canonical" href="\$\{ORIGIN\}\$\{path\}"/);
  assert.match(prerender, /SITEMAP_PATHS/);
});

test("content labels consistent, ticker stays English", () => {
  assert.doesNotMatch(app, /de: "Operations"|tr: "Operasyon"/);
  assert.doesNotMatch(menu, /operations: \["Operations", "Aufgaben|operations: \["Operasyon", "Görevler/);
  assert.match(app, /NewsTicker/);
});
