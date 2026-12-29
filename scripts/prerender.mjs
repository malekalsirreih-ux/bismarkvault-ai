// Light SSG (28 Dec 2026, Malek: «احفظ للغد»): prerender the homepage text
// and the legal pages (Impressum / Datenschutz / AGB) into static HTML at
// build time so search engines and non-browser tools see real text in the
// initial HTML. No Next.js, no design change: the React app mounts into the
// same root and replaces the static fallback; analysis and vault stay
// interactive. All copy is read from the existing sources (App.tsx strings
// and legal-texts.ts) so the static text can never drift from the app.
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { buildSync } from "esbuild";

const ORIGIN = "https://bismarkvault.org";
const LANGS = ["ar", "en", "de", "es", "fr", "tr"];
const LANG_NAMES = { ar: "العربية", en: "English", de: "Deutsch", es: "Español", fr: "Français", tr: "Türkçe" };

const app = readFileSync("client/src/App.tsx", "utf8");

// --- extract the six-language UI strings straight from App.tsx ---
function fields(name) {
  const re = new RegExp(`\\b${name}:\\s*("(?:[^"\\\\]|\\\\.)*")`, "g");
  const out = [...app.matchAll(re)].map((m) => JSON.parse(m[1]));
  if (out.length !== 6) throw new Error(`prerender: expected 6 ${name} strings, found ${out.length}`);
  return Object.fromEntries(LANGS.map((l, i) => [l, out[i]]));
}
const heroTitle = fields("heroTitle");
const heroSub = fields("heroSub");
const mission = fields("mission");
const freeBadge = fields("freeBadge");
const aboutBody = fields("aboutBody");
const ownerLine = fields("ownerLine");
const addressLabel = fields("addressLabel");
const contactBody = fields("contactBody");
const privacyTitle = fields("privacyTitle");
const legalTitle = fields("legalTitle");
const legalBody = fields("legalBody");

const freeNoteBlock = app.slice(app.indexOf("const FREE_NOTE"), app.indexOf("};", app.indexOf("const FREE_NOTE")));
const freeNote = Object.fromEntries(
  LANGS.map((l) => {
    const m = freeNoteBlock.match(new RegExp(`\\b${l}:\\s*("(?:[^"\\\\]|\\\\.)*")`));
    if (!m) throw new Error(`prerender: FREE_NOTE missing ${l}`);
    return [l, JSON.parse(m[1])];
  }),
);

const addrBlock = app.slice(app.indexOf("const IMPRESSUM_ADDRESS"), app.indexOf("];", app.indexOf("const IMPRESSUM_ADDRESS")));
const address = [...addrBlock.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => JSON.parse(`"${m[1]}"`));
if (address.length !== 4) throw new Error(`prerender: expected 4 Impressum lines, found ${address.length}`);

// --- legal texts via esbuild (source of truth: client/src/legal-texts.ts) ---
const bundled = buildSync({
  entryPoints: ["client/src/legal-texts.ts"],
  bundle: true, write: false, format: "esm", platform: "node",
});
const { LEGAL_TEXTS } = await import(
  "data:text/javascript;base64," + Buffer.from(bundled.outputFiles[0].text).toString("base64")
);

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const paras = (s) => s.split(/\n\n+/).map((p) => `<p>${esc(p).replace(/\n/g, "<br />")}</p>`).join("\n");
const addressHtml = `<address dir="ltr">${address.map(esc).join("<br />")}</address>`;
const legalNav = `<nav aria-label="Legal"><a href="/impressum">Impressum</a> · <a href="/datenschutz">Datenschutz</a> · <a href="/agb">AGB</a> · <a href="mailto:contact@bismarkvault.org" dir="ltr">contact@bismarkvault.org</a></nav>`;
const dirOf = (l) => (l === "ar" ? "rtl" : "ltr");

// --- homepage: static text inside the React root (replaced on mount) ---
const langSection = (l, heading) => `
      <section lang="${l}" dir="${dirOf(l)}">
        ${heading}
        <p>${esc(heroSub[l])}</p>
        <p>${esc(aboutBody[l])}</p>
        <p>${esc(freeNote[l])}</p>
        <p>${esc(mission[l])}</p>
      </section>`;
const homepageStatic = `<div data-generated-space-root="">
    <main style="max-width:760px;margin:0 auto;padding:48px 20px;font-family:system-ui,sans-serif;color:#111;line-height:1.7">
      <p style="color:#8a6d1f;font-weight:700">BismarkVault AI — ${esc(freeBadge.en)}</p>
      ${langSection("en", `<h1>${esc(heroTitle.en)}</h1>`)}
      ${["ar", "de", "es", "fr", "tr"].map((l) => langSection(l, `<h2>${esc(heroTitle[l])}</h2>`)).join("\n")}
      <footer>
        ${legalNav}
        ${addressHtml}
      </footer>
    </main>
  </div>`;

let index = readFileSync("dist/index.html", "utf8");
if (!index.includes('<div data-generated-space-root=""></div>')) {
  throw new Error("prerender: dist/index.html root div not found — refusing to guess");
}
if (!index.includes(`<link rel="canonical" href="${ORIGIN}/" />`)) {
  throw new Error("prerender: homepage canonical missing or not the final URL");
}
index = index.replace('<div data-generated-space-root=""></div>', homepageStatic);
writeFileSync("dist/index.html", index);

// --- legal pages: German first (authoritative), then the other five ---
const legalCss = `body{margin:0;background:#fff;color:#111;font-family:system-ui,sans-serif;line-height:1.75}
main{max-width:760px;margin:0 auto;padding:40px 20px 64px}
h1{font-size:2rem;line-height:1.25}h2{margin-top:2.2em;color:#8a6d1f}
a{color:#8a6d1f;font-weight:600}address{font-style:normal}
header{border-bottom:1px solid #e7ddc4}header div{max-width:760px;margin:0 auto;padding:16px 20px;display:flex;gap:16px;flex-wrap:wrap;align-items:center}
.brand{font-weight:800;color:#111;text-decoration:none;font-size:1.1rem}`;

function legalPage({ file, path, title, description, bodyDe, bodyOther }) {
  const html = `<!doctype html>
<html lang="de" dir="ltr">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="color-scheme" content="only light" />
    <meta name="theme-color" content="#ffffff" />
    <meta name="description" content="${esc(description)}" />
    <meta name="robots" content="index,follow" />
    <link rel="canonical" href="${ORIGIN}${path}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${esc(title)} — BismarkVault AI" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${ORIGIN}${path}" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" sizes="any" />
    <title>${esc(title)} — BismarkVault AI</title>
    <style>${legalCss}</style>
  </head>
  <body>
    <header><div><a class="brand" href="/">BismarkVault AI</a>${legalNav}</div></header>
    <main>
      <h1>${esc(title)}</h1>
      ${bodyDe}
      ${bodyOther}
      <footer>${legalNav}</footer>
    </main>
  </body>
</html>
`;
  writeFileSync(`dist/${file}`, html);
}

const otherLangs = (render) =>
  LANGS.filter((l) => l !== "de")
    .map((l) => `<section lang="${l}" dir="${dirOf(l)}"><h2>${esc(LANG_NAMES[l])}</h2>${render(l)}</section>`)
    .join("\n");

const impressumBody = (l) => `
        <p>${esc(ownerLine[l])}</p>
        <p><strong>${esc(addressLabel[l])}</strong></p>
        ${addressHtml}
        <p>${esc(contactBody[l])} <a href="mailto:contact@bismarkvault.org" dir="ltr">contact@bismarkvault.org</a></p>
        <h3>${esc(legalTitle[l])}</h3>
        ${paras(legalBody[l])}`;

legalPage({
  file: "impressum.html", path: "/impressum", title: "Impressum",
  description: "Impressum und Kontakt von BismarkVault AI — kostenloses Non-Profit-Projekt von Malek Alsirreih.",
  bodyDe: impressumBody("de"),
  bodyOther: otherLangs(impressumBody),
});
legalPage({
  file: "datenschutz.html", path: "/datenschutz", title: "Datenschutz",
  description: "Datenschutzerklärung von BismarkVault AI — keine Werbung, kein Verkauf personenbezogener Daten.",
  bodyDe: `<h2 lang="de">${esc(privacyTitle.de)}</h2>${paras(LEGAL_TEXTS.de.privacy)}<p><strong>${esc(addressLabel.de)}</strong></p>${addressHtml}`,
  bodyOther: otherLangs((l) => `<h3>${esc(privacyTitle[l])}</h3>${paras(LEGAL_TEXTS[l].privacy)}<p><strong>${esc(addressLabel[l])}</strong></p>${addressHtml}`),
});
legalPage({
  file: "agb.html", path: "/agb", title: "AGB — Nutzungsbedingungen",
  description: "Nutzungsbedingungen von BismarkVault AI — kostenloser, nicht gewinnorientierter Dienst, keine Rechtsberatung.",
  bodyDe: `<h2 lang="de">${esc(LEGAL_TEXTS.de.termsTitle)}</h2>${paras(LEGAL_TEXTS.de.terms)}<p><strong>${esc(addressLabel.de)}</strong></p>${addressHtml}`,
  bodyOther: otherLangs((l) => `<h3>${esc(LEGAL_TEXTS[l].termsTitle)}</h3>${paras(LEGAL_TEXTS[l].terms)}<p><strong>${esc(addressLabel[l])}</strong></p>${addressHtml}`),
});

// --- sitemap: final direct URLs only, nothing that redirects ---
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${ORIGIN}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>
  <url><loc>${ORIGIN}/impressum</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>
  <url><loc>${ORIGIN}/datenschutz</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>
  <url><loc>${ORIGIN}/agb</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>
</urlset>
`;
writeFileSync("dist/sitemap.xml", sitemap);

// --- app view pages: physical files so /shield /tools /vault … resolve
// on Vercel even where cleanUrls + rewrites to /index.html 404. The app
// reads the path and opens the matching view; hash links keep working.
for (const view of ["analyze", "vault", "history", "tools", "shield", "about",
  "developers", "control", "money", "legal", "family", "business",
  "operations", "sentinel", "trust"]) {
  copyFileSync("dist/index.html", `dist/${view}.html`);
}
console.log("prerender: homepage static text + /impressum /datenschutz /agb + sitemap written");
