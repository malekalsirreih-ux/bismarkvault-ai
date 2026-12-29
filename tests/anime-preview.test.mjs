import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const app = await readFile(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const css = await readFile(new URL("../client/src/theme.css", import.meta.url), "utf8");

test("storm dragon opens Preview by default and Formal remains available", () => {
  assert.match(app, /bv-storm-dragon-preview/);
  assert.match(app, /import\("\.\/assets\/storm-dragon-desktop"\)/);
  assert.match(app, /import\("\.\/assets\/storm-dragon-mobile"\)/);
  assert.doesNotMatch(app, /from "\.\/assets\/storm-dragon"/);
  assert.match(app, /get\("anime"\)/);
  assert.match(app, /aria-pressed=\{animeMode\}/);
  assert.match(app, /aria-pressed=\{!animeMode\}/);
  // Guardian and emergency bar render only in anime mode.
  assert.match(app, /<picture className="bv-storm-dragon"/);
  assert.match(app, /bv-storm-seals/);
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

test("storm dragon CSS keeps touch targets and reduced motion", () => {
  assert.match(css, /\.bv-mode-toggle button \{[\s\S]*min-height: var\(--bv-touch\)/);
  assert.match(css, /\.bv-anime \.bv-hero-stage \{ display: none; \}/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.bv-storm-dragon img/);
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

test("light surfaces are light at the source, not by a stacked repair layer", () => {
  // The file no longer opens with a dark theme or dark glass surfaces.
  assert.doesNotMatch(css, /color-scheme: dark/);
  assert.doesNotMatch(css, /--bg: #0a0908/);
  assert.doesNotMatch(css, /#0d0b08|#080706/);
  assert.doesNotMatch(css, /background: rgba\(0,0,0,\.42\)/);
  assert.doesNotMatch(css, /Phone Preview repair/);
  // Nested result sections, articles and inputs are light with dark text.
  assert.match(css, /section section\[aria-label\][\s\S]*background: linear-gradient\(160deg, #ffffff, #fdfcf8\) !important;/);
  assert.match(css, /\.bv-main input, \.bv-main select, \.bv-main textarea \{[\s\S]*background: #ffffff !important; color: #111111;/);
  assert.match(css, /html, body \{ background: #ffffff; \}/);
  assert.match(css, /\.bv-hero, \.bv-anime \.bv-hero \{[\s\S]*linear-gradient\(180deg, #fffaf0/);
  // Reveal animation never leaves result text faint.
  assert.doesNotMatch(css, /opacity: \.35; transform: translateY\(10px\)/);
});

test("phone header fits one row and ticker stays inside the column", () => {
  assert.match(css, /@media \(max-width: 640px\) \{[\s\S]*\.bv-lang button > span:last-child \{ display: none; \}/);
  assert.match(css, /\.bv-news-ticker \{ width: 100%; box-sizing: border-box;/);
  assert.match(css, /\.bv-ticker-track, \.bv-ticker-group \{ direction: ltr; \}/);
  assert.match(css, /scroll-margin-top: 82px;/);
  assert.match(css, /\.bv-anime \.bv-hero-grid \{[\s\S]*grid-template-columns: minmax\(0, 1\.12fr\) minmax\(132px, \.88fr\);/);
  assert.match(css, /\.bv-anime-guardian img \{[\s\S]*height: min\(310px, 44svh\);/);
});

test("guardian motion is calm and respects reduced motion", () => {
  assert.match(css, /@keyframes bv-guardian-breathe/);
  assert.match(css, /@keyframes bv-guardian-sheen/);
  assert.match(css, /\.bv-anime-guardian:hover img/);
  assert.match(css, /\.bv-anime-guardian:active img/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*\.bv-anime-guardian, \.bv-anime-guardian::after \{ animation: none !important; \}/);
});

test("formal hero and ticker stay light while storm dragon hero is cinematic", () => {
  assert.match(css, /color-scheme: only light;/);
  assert.match(css, /\.bv-app \.bv-hero, \.bv-app\.bv-anime \.bv-hero \{[\s\S]*background-color: #fffaf0 !important;/);
  assert.match(css, /\.bv-app\.bv-anime \.bv-hero \{[\s\S]*background: #05070d !important;/);
  assert.match(css, /\.bv-storm-dragon img \{[\s\S]*object-fit: cover;/);
  assert.match(css, /\.bv-app \.bv-news-ticker \{[\s\S]*background-color: #ffffff !important; background-image: none !important; color: #111111 !important;/);
});

test("desktop header cannot overlap brand, nav, or language buttons", () => {
  assert.match(css, /\.bv-topbar-inner \{ max-width: none; width: 100%; box-sizing: border-box; \}/);
  assert.match(css, /\.bv-topbar \.bv-nav \{ justify-content: center; overflow: hidden; \}/);
  assert.match(css, /@media \(min-width: 1440px\) and \(max-width: 1679px\) \{[\s\S]*\.bv-topbar \.bv-lang button > span:last-child \{ display: none; \}/);
  assert.match(css, /@media \(min-width: 1680px\) \{[\s\S]*\.bv-topbar \{ width: min\(1560px, calc\(100% - 24px\)\); \}/);
});

test("phone forced-dark guard keeps formal hero and ticker light", async () => {
  const html = await readFile(new URL("../client/index.html", import.meta.url), "utf8");
  assert.match(html, /<meta name="color-scheme" content="only light" \/>/);
  assert.match(html, /<meta name="theme-color" content="#ffffff" \/>/);
  assert.match(css, /@media \(max-width: 900px\) \{[\s\S]*\.bv-app \.bv-hero, \.bv-app\.bv-anime \.bv-hero \{[\s\S]*background: linear-gradient\(180deg, #fffaf0/);
  assert.match(css, /@media \(max-width: 900px\) \{[\s\S]*\.bv-app \.bv-news-ticker \{[\s\S]*background: #ffffff !important;/);
});

test("storm hero fits first screen, seals never break dates, RTL gradient mirrors", () => {
  assert.match(css, /height: min\(740px, calc\(100svh - 196px\)\);/);
  assert.match(css, /\[dir="rtl"\] \.bv-storm-dragon::after/);
  assert.match(css, /\.bv-storm-seals strong \{[^}]*white-space: nowrap;/);
  assert.doesNotMatch(css, /\.bv-storm-seals strong \{[^}]*overflow-wrap: anywhere/);
  assert.match(css, /\.bv-app\.bv-anime \.bv-scene-proof \{/);
  assert.match(css, /\.bv-app\.bv-anime \.bv-hero \.bv-scene-index \{ display: none; \}/);
});

test("storm content overlays the artwork inside the first screen", () => {
  assert.match(css, /grid-template-areas: "copy \." "seals \.";/);
  assert.match(css, /\.bv-app\.bv-anime \.bv-hero-copy \{ grid-area: copy;/);
  assert.match(css, /\.bv-storm-seals \{\s*grid-area: seals;/);
  assert.match(css, /@media \(max-width: 900px\) \{[\s\S]*grid-template-areas: "copy" "\." "seals";/);
  assert.match(css, /height: min\(720px, calc\(100svh - 184px\)\);/);
});

test("delay-cost seal month unit is translated in all six languages", () => {
  for (const unit of ['perMonth: "كل شهر"', 'perMonth: "/ month"', 'perMonth: "/ Monat"', 'perMonth: "/ mes"', 'perMonth: "/ mois"', 'perMonth: "/ ay"']) {
    assert.ok(app.includes(unit), unit);
  }
  assert.doesNotMatch(app, /\+5% \/ Monat/);
  assert.equal(app.match(/ANIME_TEXT\[lang\]\.perMonth/g)?.length, 2);
});

test("header never duplicates menu and nav, languages flag-only until wide", () => {
  assert.match(css, /@media \(min-width: 1440px\) \{\s*\.bv-topbar \.bv-menu-btn \{ display: none; \}/);
  assert.match(css, /@media \(max-width: 1679px\) \{[\s\S]*\.bv-topbar \.bv-lang button > span:last-child \{ display: none; \}/);
});

test("formal hero is compact and ticker edge fade is narrow", () => {
  assert.match(css, /\.bv-app:not\(\.bv-anime\) \.bv-hero \{ padding-block: 26px 30px; \}/);
  assert.match(css, /\.bv-app:not\(\.bv-anime\) \.bv-hero-chip-c \{ bottom: 0; \}/);
  assert.match(css, /mask-image: linear-gradient\(90deg, transparent 0, rgba\(0,0,0,\.18\) 36px/);
});

test("storm artwork cannot hide hero content behind it", () => {
  // Regression: `.bv-hero > *:not(.bv-hero-watermark)` (specificity 0,2,0)
  // overrode `.bv-storm-dragon { position:absolute }` (0,1,0), putting the
  // artwork in normal flow at full height and pushing/clipping the grid.
  assert.match(css, /\.bv-app\.bv-anime \.bv-hero > \.bv-storm-dragon \{[\s\S]*position: absolute; inset: 0; z-index: 0;/);
  assert.match(css, /\.bv-app\.bv-anime \.bv-hero > \.bv-hero-grid \{[\s\S]*position: relative; z-index: 2;/);
  assert.match(css, /\.bv-app\.bv-anime \.bv-hero-copy,\s*\.bv-app\.bv-anime \.bv-storm-seals \{[\s\S]*position: relative; z-index: 3;/);
  assert.match(css, /#000 128px, #000 calc\(100% - 128px\)/);
  assert.equal(app.match(/\+5% \$\{ANIME_TEXT\[lang\]\.perMonth\}/g)?.length, 2);
});

test("helmet stays inside hero, seals are buttons, no internal Preview note", async () => {
  assert.match(css, /\.bv-storm-dragon img \{ object-position: 64% 10%;/);
  assert.match(css, /\[dir="rtl"\] \.bv-storm-dragon img \{ object-position: 36% 10%;/);
  assert.match(css, /@media \(max-width: 900px\) \{[\s\S]*\.bv-storm-dragon img \{ object-position: 56% 8%; \}/);
  assert.match(app, /className="bv-storm-seal"/);
  assert.match(app, /goToProofFinding\(0\)/);
  assert.match(app, /goToProofFinding\(2\)/);
  assert.match(app, /setView\("control"\)/);
  assert.match(css, /\.bv-storm-seals > \.bv-storm-seal:focus-visible/);
  assert.doesNotMatch(app, /Approved Preview direction/);
  assert.doesNotMatch(app, /ANIME_TEXT\[lang\]\.note/);
  assert.doesNotMatch(app, /bv-mode-note/);
});

test("result anchor clears sticky header and quick question asks directly with consent", () => {
  assert.match(app, /className="bv-result-anchor"/);
  assert.match(css, /\.bv-main \[id\], \.bv-main \[data-guide\], \.bv-result-anchor \{ scroll-margin-top: 132px; \}/);
  assert.match(app, /ask\.mutate\(suggestion\)/);
  assert.match(app, /if \(!assistantConsent\) \{ setAssistantError\(ASSISTANT_TEXT\[lang\]\.consentRequired\); return; \}/);
});

test("generated api bundle carries ts-nocheck and chunks are split", async () => {
  const bundle = await readFile(new URL("../scripts/bundle-api.mjs", import.meta.url), "utf8");
  const vite = await readFile(new URL("../vite.config.ts", import.meta.url), "utf8");
  assert.match(bundle, /@ts-nocheck — GENERATED/);
  assert.match(vite, /manualChunks/);
  assert.match(vite, /vendor-charts/);
});

test("RTL hero mirror pivots at centre, counter is bidi-isolated, ticker fades softly", async () => {
  // scaleX(-1) around 32% shifted the artwork 36% sideways and hid
  // Bismarck in Arabic; the mirror must pivot at 50%.
  assert.match(css, /\[dir="rtl"\] \.bv-storm-dragon img \{ transform-origin: 50% 18%; \}/);
  assert.doesNotMatch(css.slice(css.lastIndexOf("RTL/ticker/counter repair")), /transform-origin: 32%/);
  assert.match(app, /<bdi dir="ltr" className="bv-char-count">\{`\$\{question\.length\} \/ 500`\}<\/bdi>/);
  assert.match(css, /\.bv-char-count \{ direction: ltr; unicode-bidi: isolate;/);
  assert.match(css, /rgba\(0,0,0,\.62\) 76px, #000 128px/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*\.bv-news-ticker \{ mask-image: none;/);
});

test("build warnings addressed: allowScripts, cache-dir env, lazy pdf chunk", async () => {
  const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  const vercel = JSON.parse(await readFile(new URL("../vercel.json", import.meta.url), "utf8"));
  const vite = await readFile(new URL("../vite.config.ts", import.meta.url), "utf8");
  assert.equal(pkg.allowScripts["esbuild@0.28.2"], true);
  assert.match(vercel.installCommand, /env -u npm_config_cache_dir/);
  assert.doesNotMatch(vercel.buildCommand, /\bnpm\b/); // build phase must not invoke npm (Vercel-injected npm_config_cache_dir warning)
  assert.match(vite, /chunkSizeWarningLimit: 1500/);
  // pdf engine stays lazy: dynamic import only, never a static import
  assert.match(app, /await import\("unpdf"\)/);
  assert.doesNotMatch(app, /from "unpdf"/);
});

test("camera button photographs a paper into the same image analysis path", () => {
  assert.match(app, /function openCamera\(\)/); assert.match(app, /CAMERA_MSG\[lang\]\[cameraMsg\]/); assert.match(app, /addEventListener\(\"cancel\"/);
  assert.match(app, /<input ref=\{camInputRef\} type="file" accept="image\/\*" capture="environment"[^>]*onChange=\{onImageFile\}/);
  assert.match(app, /\{t\.cameraDoc\}/);
  assert.match(app, /\{t\.retakePhoto\}/);
  // six-language labels
  for (const label of ["صوّر ورقة أو ملفًا بالكاميرا", "Photograph a paper or file", "Blatt oder Akte fotografieren", "Fotografiar una hoja o archivo", "Photographier une feuille ou un dossier", "Kağıt veya dosya fotoğraflayın"]) {
    assert.ok(app.includes(label), label);
  }
  // captured photo reuses downscale + consent reset, never auto-sends
  assert.match(app, /2000 \/ Math\.max\(img\.width, img\.height\)/);
  assert.match(app, /setImage\(\{ dataBase64, mimeType, preview: URL\.createObjectURL\(file\), name: file\.name \}\);/);
});

test("upload actions balanced grid, assistant consent persists per document session with revoke", () => {
  assert.match(app, /bv-upload-actions mt-3 grid gap-2 min-\[480px\]:grid-cols-2/);
  // consent is NOT reset after an answer; only on document change / revoke
  assert.doesNotMatch(app, /const asked = \(override \?\? question\)\.trim\(\);\s*setQuestion\(""\);\s*setAssistantConsent\(false\);/);
  assert.match(app, /setAssistantError\(""\);\s*setAssistantMessages\(\[\]\);/);
  for (const label of ["إلغاء الموافقة", "Withdraw consent", "Einwilligung widerrufen", "Retirar el consentimiento", "Retirer le consentement", "Onayı geri çek"]) {
    assert.ok(app.includes(label), label);
  }
  assert.match(app, /<AiConsentGate lang=\{lang\} \/>/);
});
