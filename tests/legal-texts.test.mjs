import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const legal = readFileSync(new URL("../client/src/legal-texts.ts", import.meta.url), "utf8");
const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");

test("privacy names processors and no-sale promise in every language", () => {
  for (const name of ["OpenRouter", "Turso", "Vercel", "contact@bismarkvault.org"]) {
    assert.ok(legal.split(name).length - 1 >= 6, name);
  }
  assert.match(legal, /kein Verkauf personenbezogener Daten/);
  assert.match(legal, /do not sell personal data/);
});

test("terms state two-page limit and legal-advice disclaimer", () => {
  assert.match(legal, /eine oder zwei Seiten/);
  assert.match(legal, /10\.000 Zeichen/);
  assert.match(legal, /keine Rechts-, Finanz- oder Steuerberatung/);
});

test("footer links legal sections and no employer is named", () => {
  for (const [label, href] of [["Impressum", "/impressum"], ["Datenschutz", "/datenschutz"], ["AGB", "/agb"]])
    assert.ok(app.includes(`href="${href}">${label}</a>`), label);
  assert.doesNotMatch(app + legal, /Staatsanwaltschaft|Justizhelfer|Justizwachtmeister/);
});
