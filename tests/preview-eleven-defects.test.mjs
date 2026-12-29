import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { transformSync } from "esbuild";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const app = read("client/src/App.tsx");
const consent = read("client/src/AiConsent.tsx");
const shield = read("client/src/Shield.tsx");
const adv = read("client/src/ShieldAdvanced.tsx");
const dash = read("client/src/Dashboard.tsx");
const server = read("server/src/actions.ts");
const menu = read("client/src/MenuSlider.tsx");

function loadSpacePercents() {
  const source = read("client/src/display-text.ts");
  const { code } = transformSync(source, { loader: "ts", format: "cjs" });
  const module = { exports: {} };
  new Function("module", "exports", code)(module, module.exports);
  return module.exports.spacePercents;
}

test("1 link consent is local beside the tool with a scroll link to the full gate", () => {
  assert.match(consent, /bv-ai-consent-local/);
  assert.match(consent, /data-bv-ai-consent-primary/);
  assert.match(consent, /scrollIntoView/);
  assert.doesNotMatch(consent, /if \(!isPrimary\) return null;/);
  const linkSection = shield.indexOf("t.linkTitle");
  const gate = shield.indexOf("<AiConsentGate", linkSection);
  const input = shield.indexOf("FIELDS.checkLink.url", linkSection);
  assert.ok(linkSection >= 0 && gate > linkSection && input > gate);
});

test("2 IP and invalid-domain validation runs before the permission gate", () => {
  const submit = adv.slice(adv.indexOf("function submitScan"), adv.indexOf("const grade ="));
  assert.ok(submit.indexOf("normalizeScanHost(domain)") < submit.indexOf("if (!consent)"));
  assert.match(submit, /if \(!host\) \{ setScanError\(t\.scanNeedDomain\)/);
  assert.match(adv, /IP address alone cannot be scanned|عنوان IP وحده/);
});

test("3 percent and mixed-text spacing is normalized without stray spaces", () => {
  const spacePercents = loadSpacePercents();
  assert.equal(spacePercents("of60,8%per month"), "of 60.8% per month");
  assert.equal(spacePercents("النسبة60,8%شهريًا."), "النسبة 60.8% شهريًا.");
  assert.equal(spacePercents("خصم 5 % ."), "خصم 5%.");
  assert.equal(spacePercents("المبلغ450يورو"), "المبلغ 450 يورو");
  assert.match(app, /of 60\.8% per/);
  assert.doesNotMatch(app, /bv-percent">\{part\}<\/span>\{" "\}/);
  assert.doesNotMatch(app, /bv-date">\{part\}<\/span>\{" "\}/);
});

test("4 scanner input is reduced to a real host only", () => {
  for (const source of [adv, server]) {
    assert.match(source, /new URL\(hasScheme \? trimmed/);
    assert.match(source, /url\.hostname\.toLowerCase\(\)/);
    assert.match(source, /authority\.includes\("@"\)/);
    assert.doesNotMatch(source, /hostname\.startsWith\("www\."\)\) hostname = hostname\.slice\(4\)/);
  }
  assert.match(server, /function normalizeDomain\(raw: string\)/);
  assert.match(adv, /function normalizeScanHost\(raw: string\)/);
});

test("5 subdomain: organizational records inherit with owner named", () => {
  assert.match(server, /function registrableDomain\(domain: string\)/);
  assert.match(server, /"co\.uk"/);
  assert.match(server, /organizationalDomain = registrableDomain\(domain\)/);
  assert.match(server, /dkimOwners = organizationalDomain === domain/); assert.match(server, /exactSpf\.length > 0 \? exactSpf : orgSpf/); assert.match(server, /mxExact\.length > 0 \? mxExact : mxOrg/);
  assert.match(server, /dmarcExact \?\? dmarcOrg/);
  assert.match(server, /parentDomains\(domain, organizationalDomain\)/);
  assert.match(server, /inherited from \$\{owner\}/);
  assert.match(server, /scan:v3:/);
  assert.match(adv, /function localizeEvidence\(evidence: string, lang: AdvLang\)/);
  assert.match(adv, /لا يوجد سجل SPF عند/);
  assert.match(adv, /موروث من/);
  assert.match(adv, /localizeEvidence\(f\.evidence, lang\)/);
});

test("6 known finance and contract labels localize instead of mixing Arabic", () => {
  for (const label of [
    "Issuer name", "Recipient name", "Invoice date", "Service period",
    "Net amount", "VAT rate", "Gross amount", "Bank details",
    "Payment method", "Account holder", "Contract start", "Contract end",
    "Monthly fee", "One-time fee", "Discount", "Payment reference",
  ]) assert.ok(app.includes(label), label);
  assert.match(app, /function localizeResultLabel\(value: string, lang: Lang\)/);
  assert.match(app, /resultLanguageNote/);
});

test("7 explicit IBAN is mod-97 validated and Finance carries its value", () => {
  assert.match(server, /function isValidIban\(compact: string\)/);
  assert.match(server, /remainder === 1/);
  assert.match(server, /\[ \\t\\r\\n\\u00a0-\]\{1,3\}\[A-Za-z0-9\]\{4\}/);
  assert.match(server, /amount: iban\.grouped/);
  assert.doesNotMatch(server, /financialFindings\.push\(\{ title: "IBAN"[^}]*amount: null/);
  assert.match(server, /value: iban\.grouped/);
});

test("8 canonical path links replace duplicate hash view links", () => {
  assert.match(app, /function canonicalViewPath\(view: BvView\)/);
  assert.match(app, /href=\{canonicalViewPath\(v\)\}/);
  assert.match(app, /viewFromPath\(\) \?\? viewFromHash\(\)/);
  assert.match(app, /startsWith\("#bv-"\)/);
  assert.doesNotMatch(app, /VIEW_HASH/);
  assert.doesNotMatch(app, /href=\{`#\$\{VIEW_/);
});

test("9 threat weather shows actual source date, stale warning, owner-only refresh", () => {
  assert.doesNotMatch(adv, /2026-12-20T00:00:00\.000Z/);
  assert.match(adv, /oldestSource/);
  assert.match(adv, /weatherIsStale/);
  assert.match(adv, /canRefreshWeather/);
  assert.match(adv, /weatherOwnerOnly/);
  assert.match(server, /canRefresh: z\.boolean\(\)/);
  assert.match(server, /const canRefresh = canAccessVault\(ctx\)/);
  assert.match(server, /refreshThreatWeather[\s\S]{0,500}requireOwner\(ctx\)/);
});

test("10 visitor copy does not promise Vault saving", () => {
  assert.match(app, /Vault saving is owner-only/);
  assert.match(app, /الحفظ في القبو للمالك فقط/);
  assert.match(app, /visitors cannot save or return to a saved analysis/);
  assert.doesNotMatch(app, /Analyze and save your contracts and bills to the vault, then come back/);
  assert.doesNotMatch(app, /حلّل عقودك وفواتيرك واحفظها في القبو ثم عد هنا/);
  assert.match(menu, /Owner-only vault: saved analyses and deadlines/);
  assert.match(app, /disabled=\{vaultBlocked\}/);
});

test("11 Mustermann, BismarkVault AI and timezone spacing are exact", () => {
  assert.match(app, /Max Mustermann/);
  assert.match(server, /function guardKnownNameSpelling/);
  assert.match(server, /Musterman\(\?!n\)/);
  assert.doesNotMatch(server, /BismarkVaultAI/);
  assert.match(server, /BismarkVault AI\/1\.0/);
  assert.match(dash, /tz\.replace\(\/_\/g, " "\)/);
  assert.match(dash, /` · \$\{offset\}`/);
});

test("page, mode and language matrix remains present", () => {
  for (const view of [
    "analyze", "history", "tools", "shield", "about", "developers", "control",
    "money", "legal", "family", "business", "operations", "sentinel", "trust",
  ]) assert.ok(app.includes(`"${view}"`) || menu.includes(`"${view}"`), view);
  assert.ok((app.match(/<ModeToggle lang=\{lang\}/g) ?? []).length >= 4);
  for (const lang of ["ar", "en", "de", "es", "fr", "tr"]) {
    assert.ok(app.includes(`${lang}:`), lang);
    assert.ok(adv.includes(`${lang}: {`), lang);
  }
});
