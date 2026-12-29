import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const prerender = read("scripts/prerender.mjs");
const vercel = JSON.parse(read("vercel.json"));
const pkg = JSON.parse(read("package.json"));
const sitemap = read("public/sitemap.xml");

test("build prerenders homepage and legal pages, no Next.js", () => {
  assert.match(pkg.scripts.build, /vite build && node scripts\/prerender\.mjs/);
  assert.match(vercel.buildCommand, /prerender\.mjs/);
  assert.ok(!JSON.stringify(pkg).includes('"next"'));
});

test("legal pages are clean final URLs excluded from the SPA rewrite", () => {
  assert.equal(vercel.cleanUrls, true);
  // Explicit view rewrites only: legal pages are never rewritten to the SPA.
  for (const slug of ["impressum", "datenschutz", "agb"]) {
    assert.ok(!vercel.rewrites.some((r) => r.source === `/${slug}` || r.source === `/${slug}/`), slug);
  }
  assert.ok(vercel.rewrites.some((r) => r.source === "/tools" && r.destination === "/"));
});

test("sitemap lists only final direct URLs (no www, http, or .html)", () => {
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locs, [
    "https://bismarkvault.org/",
    "https://bismarkvault.org/shield",
    "https://bismarkvault.org/tools",
    "https://bismarkvault.org/control",
    "https://bismarkvault.org/sentinel",
    "https://bismarkvault.org/trust",
    "https://bismarkvault.org/developers",
    "https://bismarkvault.org/about",
    "https://bismarkvault.org/impressum",
    "https://bismarkvault.org/datenschutz",
    "https://bismarkvault.org/agb",
  ]);
});

test("prerender reads copy from app sources and sets self-canonicals", () => {
  assert.match(prerender, /client\/src\/App\.tsx/);
  assert.match(prerender, /client\/src\/legal-texts\.ts/);
  assert.match(prerender, /rel="canonical" href="\$\{ORIGIN\}\$\{path\}"/);
  assert.match(prerender, /data-generated-space-root/);
});

// After a local build, the initial HTML itself must carry the text.
test("built HTML contains homepage and legal text without JavaScript", (t) => {
  if (!existsSync(new URL("../dist/index.html", import.meta.url))) return t.skip("dist not built");
  const index = read("dist/index.html");
  assert.match(index, /Understand any document before you sign or pay/);
  assert.match(index, /افهم أي مستند قبل أن توقّع أو تدفع/);
  assert.match(index, /href="\/impressum"/);
  assert.match(index, /rel="canonical" href="https:\/\/bismarkvault\.org\/"/);
  const impressum = read("dist/impressum.html");
  assert.match(impressum, /Stettiner Str\. 41/);
  assert.match(impressum, /rel="canonical" href="https:\/\/bismarkvault\.org\/impressum"/);
  const datenschutz = read("dist/datenschutz.html");
  assert.match(datenschutz, /kein Verkauf personenbezogener Daten/);
  assert.match(datenschutz, /rel="canonical" href="https:\/\/bismarkvault\.org\/datenschutz"/);
  const agb = read("dist/agb.html");
  assert.match(agb, /keine Rechts-, Finanz- oder Steuerberatung/);
  assert.match(agb, /rel="canonical" href="https:\/\/bismarkvault\.org\/agb"/);
  assert.equal(read("dist/sitemap.xml"), sitemap);
});
