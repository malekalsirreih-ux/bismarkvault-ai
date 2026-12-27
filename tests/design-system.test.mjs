import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const css = await readFile(new URL("../client/src/theme.css", import.meta.url), "utf8");
const design = await readFile(new URL("../DESIGN.md", import.meta.url), "utf8");
const layer = css.slice(css.indexOf("BismarkVault Design System 1.0"));

test("design system documents one canonical numeric system", () => {
  assert.match(design, /base unit is \*\*4 px\*\*/);
  assert.match(design, /44 × 44 px/);
  assert.match(design, /current Syrian flag/);
  assert.match(design, /prefers-reduced-motion/);
  assert.match(design, /no Apple assets/i);
});

test("canonical CSS tokens and touch targets are present", () => {
  for (const token of [
    "--bv-space-1: 4px",
    "--bv-space-2: 8px",
    "--bv-touch: 44px",
    "--bv-gold-text: #7c5c06",
    "--bv-radius-card: 24px",
  ]) assert.ok(layer.includes(token), token);
  assert.match(layer, /\.bv-lang button[\s\S]*min-height: var\(--bv-touch\)/);
  assert.match(layer, /input\[type="checkbox"\][\s\S]*width: 24px/);
  assert.match(layer, /font-size: 16px; line-height: 24px/);
});

test("accessibility and direction rules are enforced in CSS", () => {
  assert.match(layer, /:focus-visible[\s\S]*outline: 3px/);
  assert.match(layer, /prefers-reduced-motion: reduce/);
  assert.match(layer, /prefers-reduced-transparency: reduce/);
  assert.match(layer, /forced-colors: active/);
  assert.match(layer, /\[dir="rtl"\][\s\S]*letter-spacing: 0 !important/);
  assert.match(layer, /safe-area-inset-top/);
});

test("menu button label can never be squeezed or clipped", () => {
  assert.match(layer, /\.bv-menu-btn \{[\s\S]*flex: 0 0 auto;[\s\S]*width: max-content;[\s\S]*min-width: var\(--bv-touch\);[\s\S]*min-height: var\(--bv-touch\);[\s\S]*white-space: nowrap;[\s\S]*overflow: visible;/);
  assert.match(layer, /\.bv-topbar\.is-compact \.bv-menu-btn > span \{[\s\S]*max-width: none;[\s\S]*opacity: 1;[\s\S]*overflow: visible;/);
  assert.match(layer, /\.bv-topbar-inner \{ flex-wrap: wrap; \}/);
});


test("clock is white, gold, clear, and reduced-motion aware", async () => {
  const dashboard = await readFile(new URL("../client/src/Dashboard.tsx", import.meta.url), "utf8");
  assert.match(dashboard, /bv-analog-clock/);
  assert.match(dashboard, /prefers-reduced-motion: reduce/);
  assert.match(css, /\.bv-clock-face \{ fill: #ffffff; \}/);
  assert.match(css, /\.bv-clock-ring \{[^}]*stroke: var\(--bv-gold\)/);
  assert.match(css, /\.bv-clock-digital \{[^}]*tabular-nums/);
  assert.match(dashboard, /<p dir="ltr" className="bv-clock-digital/);
  assert.match(css, /\.bv-clock-wrap \{[^}]*grid-template-columns: auto minmax\(0, 1fr\)/);
  assert.match(css, /\.bv-clock-wrap \{[^}]*container-type: inline-size/);
  assert.match(css, /\.bv-clock-digital \{[^}]*direction: ltr;[^}]*max-width: 100%;[^}]*font-size: clamp\(22px, 11cqw, 38px\)/);
  assert.match(dashboard, /<div className="bv-dash-cell" dir="ltr" lang="en">\s*<p className=\{sectionTitle\}>\{DASH\.en\.clockLabel\}/);
  assert.match(dashboard, /const timeText = new Intl\.DateTimeFormat\("en-GB"/);
  assert.match(dashboard, /const dateText = new Intl\.DateTimeFormat\("en-GB"/);
  assert.match(dashboard, /<ModuleNote id="clock" lang="en" \/>/);
  assert.match(dashboard, /DASH\.en\.weatherLabel/);
  assert.match(dashboard, /<ModuleNote id="weather" lang="en" \/>/);
  assert.match(dashboard, /api\.getWeather\(\{[^}]*language: "en"/s);
  assert.match(dashboard, /api\.searchCity\(\{ query, language: "en" \}\)/);
});

test("homepage news ticker is English-only, honest about weather, and pausable", async () => {
  const dashboard = await readFile(new URL("../client/src/Dashboard.tsx", import.meta.url), "utf8");
  const app = await readFile(new URL("../client/src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /<NewsTicker \/>[\s\S]*data-guide="hero"/);
  assert.match(dashboard, /export function NewsTicker/);
  assert.match(dashboard, /className="bv-news-ticker" dir="ltr" lang="en"/);
  assert.match(dashboard, /Choose a city in the Vault/);
  assert.doesNotMatch(dashboard.slice(dashboard.indexOf("export function NewsTicker"), dashboard.indexOf("export function Dashboard")), /geolocation/);
  assert.match(css, /\.bv-news-ticker:hover \.bv-ticker-track[\s\S]*animation-play-state: paused/);
  assert.match(css, /\.bv-news-ticker:active \.bv-ticker-track/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.bv-ticker-track \{ animation: none !important/);
});

test("free note explains no data sale, no ads, and owner-covered costs in six languages", async () => {
  const app = await readFile(new URL("../client/src/App.tsx", import.meta.url), "utf8");
  for (const text of [
    "لا نبيع بياناتك ولا نعرض إعلانات. تكاليف التشغيل نتحملها نحن.",
    "We do not sell your data and show no ads. We cover the operating costs ourselves.",
    "BismarkVault ist kostenlos. Wir verkaufen keine Daten und zeigen keine Werbung. Die Betriebskosten tragen wir selbst.",
    "No vendemos tus datos ni mostramos publicidad.",
    "Nous ne vendons pas vos données et n’affichons aucune publicité.",
    "Verilerinizi satmıyoruz ve reklam göstermiyoruz.",
  ]) assert.ok(app.includes(text), text);
  assert.match(app, /t\.freeBadge\}[\s\S]*bv-free-note[\s\S]*FREE_NOTE\[lang\]/);
});
