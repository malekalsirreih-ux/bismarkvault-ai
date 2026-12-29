import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (p) => readFile(new URL(`../${p}`, import.meta.url), "utf8");
const [app, menu, css, shield, dashboard, developers, moduleExplainer, prerender, server, display] =
  await Promise.all([
    read("client/src/App.tsx"), read("client/src/MenuSlider.tsx"), read("client/src/theme.css"),
    read("client/src/ShieldAdvanced.tsx"), read("client/src/Dashboard.tsx"),
    read("client/src/Developers.tsx"), read("client/src/ModuleExplainer.tsx"),
    read("scripts/prerender.mjs"), read("server/src/actions.ts"), read("client/src/display-text.ts"),
  ]);

const spacePercents = eval(`(${display
  .replace("export function spacePercents(value: string): string", "function spacePercents(value)")
  .replace("const protectedParts: string[] = [];", "const protectedParts = [];")
  .replace("(_m, i: string)", "(_m, i)")})`);

test("Arabic flag is Syria: green-white-black, exactly three red stars, phone-safe", () => {
  assert.match(menu, /data-flag="syria-three-red-stars"/);
  assert.match(menu, /fill="#007a3d"/);
  assert.match(menu, /\[7\.5, 15, 22\.5\]\.map/);
  assert.equal((menu.match(/fill="#ce1126"/g) ?? []).length, 1);
  assert.doesNotMatch(menu, /🇮🇶|Iraq/);
  assert.match(css, /\.bv-syria-flag \{ width: 1\.9em/);
  assert.match(css, /@media \(max-width: 640px\)[\s\S]*\.bv-topbar \.bv-lang button \{ min-width: 32px/);
});

test("vault icon, heading inset, one wordmark space, one page width", () => {
  assert.match(app, /<Vault size=\{24\} className="bv-page-heading-icon"/);
  assert.doesNotMatch(app, /<History size=\{24\}[^>]*historyTitle/);
  assert.match(css, /\.bv-main h1, \.bv-main h2, \.bv-main h3, \.bv-main h4 \{[^}]*padding-inline-start/);
  assert.match(css, /\.bv-wordmark-ai \{ margin-inline-start: 0 !important/);
  assert.equal((app.match(/\{"BismarkVault "\}/g) ?? []).length, 2);
  assert.match(css, /\.bv-main, \.bv-main\.bv-main-wide \{[^}]*max-width: 1180px !important/);
  assert.match(developers, /bv-dev-intro mt-2 grid/);
  assert.doesNotMatch(developers, /max-w-3xl/);
});

test("gaps compact: dashboard align-start, trust/shield/scene", () => {
  assert.match(dashboard, /bv-dashboard-grid grid/);
  assert.match(css, /\.bv-dashboard-grid \{ align-items: start !important/);
  assert.match(css, /\.bv-trust-contact \{ min-height: 0 !important/);
  assert.match(css, /\.bv-shield-hero \{ padding-block:/);
  assert.match(css, /\.bv-scene-index \{[^}]*position: relative !important/);
});

test("threat weather: one stale warning, oldest-source staleness, dedupe, loading", () => {
  assert.equal((shield.match(/\{t\.weatherStale\}/g) ?? []).length, 1);
  assert.match(shield, /weatherStaleShort/);
  assert.match(shield, /validSourceDates/);
  assert.match(shield, /oldestSource/);
  assert.match(shield, /seenWeather/);
  assert.match(shield, /weatherQuery\.isPending \? \(/);
  assert.match(shield, /t\.weatherLoading/);
  assert.match(server, /sourceDate: z\.string\(\)\.regex/);
  assert.match(server, /one item per category/);
  assert.match(server, /Never repeat the same assessment note/);
});

test("percent spacing executes correctly and domains stay intact", () => {
  const cases = new Map([
    ["charges5%interest", "charges 5% interest"],
    ["A5%monthly", "A 5% monthly"],
    ["the5%monthly", "the 5% monthly"],
    ["example-verify.top and Node.js e.g. 50%", "example-verify.top and Node.js e.g. 50%"],
    ["النسبة:60.8%", "النسبة: 60.8%"],
    ["٦٠٫٨٪", "60.8%"],
    ["1.234,5%", "1234.5%"],
    ["60,8 % aus", "60.8% aus"],
    ["450€شهريًا", "450 € شهريًا"],
    ["BismarkVaultAI", "BismarkVault AI"],
    ["+5%/Monat", "+5% / Monat"],
  ]);
  for (const [input, expected] of cases) assert.equal(spacePercents(input), expected, input);
  assert.match(css, /\.bv-percent, \.bv-date \{ margin-inline: 0 !important/);
  assert.doesNotMatch(app, /isPercent|isDate/);
});

test("Arabic labels, assistant suggestion and sample title follow language", () => {
  for (const alias of ["total amount due", "disconnection fee", "service disconnection", "default interest", "verify invoice"])
    assert.ok(app.includes(`"${alias}"`), alias);
  assert.match(app, /ASSISTANT_TEXT\[lang\]\.suggestions\[idx\]/);
  assert.match(app, /SAMPLE_TITLES\[lang\]\[key\]/);
  assert.doesNotMatch(app, /Beispielrechnung \(نموذج تجريبي\)/);
  assert.match(app, /invoice: "Sample invoice"/);
});

test("example lines wrap and RTL/phone transform cannot clip", () => {
  assert.match(css, /\.bv-hero-doc-line, \.bv-proof-line \{[^}]*white-space: normal !important/);
  assert.match(css, /\[dir="rtl"\] \.bv-proof-doc, \[dir="rtl"\] \.bv-hero-doc \{ transform: none !important/);
  assert.match(app, /normalizeDisplayText\(active\[1\], lang\)/);
});

test("legal pages have site header, language anchors, logo and bidi isolation", () => {
  assert.match(prerender, /bismarkVaultLogo/);
  assert.match(prerender, /siteNav/);
  assert.match(prerender, /langNav/);
  assert.match(prerender, /id="lang-\$\{l\}"/);
  assert.match(prerender, /unicode-bidi:plaintext/);
  assert.match(prerender, /<bdi dir="ltr">/);
  assert.match(app, /function LegalText/);
  assert.match(app, /<LegalText text=\{LEGAL_TEXTS\[lang\]\.privacy\} lang=\{lang\} \/>/);
});

test("no visitor save promise remains", () => {
  const all = app + moduleExplainer;
  assert.doesNotMatch(all, /saved for you alone|Your private vault|will be saved here|Save the analysis to the vault to turn/);
  assert.match(app, /Vault reminders are owner-only\. As a visitor, download the calendar file/);
  assert.match(moduleExplainer, /Owner-only Vault/);
});

test("scanner has one dynamic button and neutral HTTPS title", () => {
  assert.equal((shield.match(/data-testid="bv-scan-domain"/g) ?? []).length, 1);
  assert.match(shield, /submitScan\(Boolean\(scanResult\)\)/);
  assert.match(shield, /scanResult \? t\.rescan : t\.scanBtn/);
  assert.doesNotMatch(shield, /HTTPS works|HTTPS يعمل|HTTPS funktioniert/);
  assert.match(shield, /title: "HTTPS check"/);
});

test("DHL impersonation clears legit signals, including generic claimed-brand hosts", () => {
  assert.match(server, /function claimedBrandMismatch/);
  assert.match(server, /claimedBrandMismatch\(args\.text, host\)/);
  assert.match(server, /claimedBrandMismatch\(args\.claimedSender, h\)/);
  assert.match(server, /legitSignals: floor >= 40 \? \[\] : result\.legitSignals/);
  assert.match(server, /dhl: \["dhl\.com", "dhl\.de", "deutschepost\.de"\]/);
});

test("weather loading uses saved city, skeleton and previous data", () => {
  assert.match(dashboard, /Loading weather\{loc\.city/);
  assert.match(dashboard, /bv-weather-skeleton/);
  assert.match(dashboard, /placeholderData: keepPreviousData/);
  assert.doesNotMatch(dashboard, /weatherQuery\.isPending && \(\s*<p[^>]*>\{DASH\.en\.locating\}/);
  assert.match(dashboard, /Weather · \$\{loc\.city/);
});

test("brand matching is segment-based and scanner scoring cannot inflate", async () => {
  const phase4 = await read("client/src/Phase4.tsx");
  assert.match(server, /tracking\.dhl\.de is not "ing"/);
  assert.match(server, /officialAny/);
  assert.match(phase4, /\(\^\|\[.-\]\)\(paypal\|apple/);
  assert.match(server, /fixed denominator: info earns 0/);
  assert.match(server, /httpsOk = res\.status < 400/);
  assert.match(css, /\.bv-topbar \.bv-nav-icon \{ display: inline-flex !important/);
});
