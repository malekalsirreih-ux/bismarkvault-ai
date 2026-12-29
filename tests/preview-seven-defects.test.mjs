import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const app = await readFile(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const dash = await readFile(new URL("../client/src/Dashboard.tsx", import.meta.url), "utf8");
const css = await readFile(new URL("../client/src/theme.css", import.meta.url), "utf8");
const server = await readFile(new URL("../server/src/actions.ts", import.meta.url), "utf8");

test("ticker/clock/weather stay English; non-weather Vault buttons localize", () => {
  assert.match(dash, /bv-news-ticker[^>]*dir="ltr" lang="en"/);
  assert.match(dash, /DASH\.en\.clockLabel/);
  assert.match(dash, /DASH\.en\.weatherLabel/);
  assert.match(dash, /dir="ltr" lang="en"/);
  assert.match(dash, /const d = DASH\[lang\];/);
  assert.match(app, /t\.historyTitle/);
  assert.match(app, /t\.exportBtn|t\.delete/);
});

test("IBAN grouped in narrative and deterministically restored server-side", () => {
  assert.match(app, /function groupIbanToken/);
  assert.match(app, /\[\\s-\]\?\[A-Za-z0-9\]\{4\}/);
  assert.match(server, /function isValidIban/); assert.match(server, /\[ \\t\\r\\n\\u00a0-\]\{1,3\}\[A-Za-z0-9\]\{4\}/);
  assert.match(server, /value: iban\.grouped, sourceQuote: f\.sourceQuote \?\? iban\.line/);
  assert.match(server, /detail: f\.detail\.includes\(iban\.grouped\)/);
  assert.match(server, /financialFindings\.push\(\{ title: "IBAN"/);
});

test("assistant archive shows full answer and full source quote", () => {
  assert.match(app, /Source: “\(\[\\s\\S\]\+\)”/);
  assert.match(app, /bv-archive-source/);
  assert.match(app, /ASSISTANT_TEXT\[lang\]\.noSource/);
  assert.match(css, /\.bv-assistant-archive, \.bv-archive-message, \.bv-archive-source \{\s*max-height: none !important; overflow: visible !important;/);
});

test("percent and narrative dates unified and isolated", () => {
  assert.match(app, /percent\|per\\s\*cent\|prozent/);
  assert.match(app, /\\u0660-\\u0669/);
  assert.doesNotMatch(app, /className="bv-percent">\{part\}/);
  assert.doesNotMatch(app, /className="bv-date"/);
  assert.match(app, /renderIsolatedText\(xray\.data\.plainMeaning, lang\)/);
  assert.match(app, /renderIsolatedText\(council\.chief\.reasoning, lang\)/);
  assert.match(css, /\.bv-percent, \.bv-date \{ unicode-bidi: isolate;/);
});

test("Formal/Storm toggle on every view", () => {
  assert.equal((app.match(/<ModeToggle lang=\{lang\}/g) ?? []).length, 14);
  assert.match(app, /bv-tools-page[\s\S]{0,200}<ModeToggle/);
  assert.match(app, /view === "shield"[\s\S]{0,200}<ModeToggle/);
  assert.match(app, /bv-vault-page[\s\S]{0,200}<ModeToggle/);
});

test("Vault wider and Shield never blank while loading", () => {
  assert.match(css, /main:has\(\.bv-vault-page\) \{ max-width: 1440px; \}/);
  assert.doesNotMatch(app, /<Suspense fallback=\{null\}><Shield/);
  assert.match(app, /bv-shield-loading/);
  assert.match(app, /shield: \(\) => import\("\.\/Shield"\)/); assert.match(app, /preloadView\("shield"\)/);
  assert.match(css, /\.bv-shield-loading \{\s*min-height: 420px;/);
});

test("Shield nav label is not clipped by its icon", () => {
  assert.match(css, /\.bv-topbar \.bv-nav-label \{\s*max-width: none !important; overflow: visible !important;/);
  assert.match(css, /\.bv-topbar \.bv-nav-link svg \{ flex: 0 0 auto; \}/);
  assert.match(css, /@media \(min-width: 1440px\) and \(max-width: 1679px\) \{\s*\.bv-topbar \.bv-nav-link svg \{ display: none; \}/);
});
