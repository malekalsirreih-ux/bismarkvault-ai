import assert from "node:assert/strict";
import { readFile, rm } from "node:fs/promises";
import test from "node:test";
import { build } from "esbuild";

const app = await readFile(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const actions = await readFile(new URL("../server/src/actions.ts", import.meta.url), "utf8");
const index = await readFile(new URL("../client/index.html", import.meta.url), "utf8");

test("default start language is English without a saved choice", () => {
  assert.match(app, /saved === "ar" \? saved : "en"/);
  assert.match(app, /catch \{ return "en"; \}/);
  assert.match(index, /<html lang="en" dir="ltr">/);
});

test("explicit AI consent gate exists in UI and server, six languages", () => {
  for (const lang of ["ar", "en", "de", "es", "fr", "tr"]) {
    assert.match(app, new RegExp(`${lang}: \\{ label: "[^"]*OpenRouter`));
  }
  assert.match(app, /if \(!aiConsent\)/);
  assert.match(app, /aiConsent,/);
  assert.match(actions, /aiConsent: z\.boolean\(\)\.default\(false\)/);
  assert.match(actions, /AI_CONSENT_REQUIRED/);
});

test("findings carry verbatim sourceQuote and prompt forbids invented quotes", () => {
  assert.equal((actions.match(/sourceQuote: z\.string\(\)\.nullable\(\)\.default\(null\)/g) ?? []).length, 3);
  assert.match(actions, /Never paraphrase or invent a quote/);
  assert.match(app, /SourceLink lang=\{lang\} sourceText=\{sourceText\} candidates=\{\[f\.sourceQuote, f\.value\]\}/);
  assert.match(app, /candidates=\{\[d\.sourceQuote, d\.dueDate\]\}/);
});

test("in-site deadline alerts cover 7 days / tomorrow / today, honestly", () => {
  assert.match(app, /daysUntil\(d\.dueDate\) >= 0 && daysUntil\(d\.dueDate\) <= 7/);
  assert.match(app, /DEADLINE_ALERT\[lang\]\.honest/);
  assert.match(app, /"TRIGGER:-P7D"/);
  assert.match(app, /"TRIGGER:-P1D"/);
});

test("source excerpt matching finds real lines and invents nothing", async () => {
  const outfile = new URL("./.source-links-test-bundle.mjs", import.meta.url).pathname;
  await build({
    entryPoints: [new URL("../client/src/source-links.ts", import.meta.url).pathname],
    outfile, bundle: true, platform: "node", format: "esm", logLevel: "silent",
  });
  try {
    const { findSourceExcerpt } = await import(`${outfile}?t=${Date.now()}`);
    const doc = "Rechnung Nr. 1042\nGesamtbetrag: 450,00 €\nZahlbar bis: 15.01.2027\nBei Verzug: 5 % pro Monat";
    assert.equal(findSourceExcerpt(doc, ["€450.00"])?.line, "Gesamtbetrag: 450,00 €");
    assert.equal(findSourceExcerpt(doc, ["2027-01-15"])?.line, "Zahlbar bis: 15.01.2027");
    assert.equal(findSourceExcerpt(doc, ["Bei Verzug: 5 % pro Monat"])?.lineIndex, 3);
    assert.equal(findSourceExcerpt(doc, ["999,99 €"]), null);
    assert.equal(findSourceExcerpt("", ["450,00 €"]), null);
  } finally {
    await rm(outfile, { force: true });
  }
});
