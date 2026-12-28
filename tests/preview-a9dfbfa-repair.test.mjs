import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const app = read("client/src/App.tsx");
const breach = read("client/src/BreachCenter.tsx");
const shieldAdv = read("client/src/ShieldAdvanced.tsx");
const css = read("client/src/theme.css");
const entry = read("server/entries/actions.ts");

test("consent withdrawal disables every AI button", () => {
  for (const frag of [
    "explainMut.isPending || expText.trim().length < 20 || !aiConsent",
    "compareMut.isPending || cmpOld.trim().length < 20 || cmpNew.trim().length < 20 || !aiConsent",
    "negMut.isPending || !aiConsent",
    "subsMut.isPending || vaultBlocked || !aiConsent",
    "genLetter.isPending || !aiConsent",
    "disabled={ask.isPending || !assistantConsent}",
  ]) assert.ok(app.includes(frag), frag);
  assert.ok(breach.includes("mut.isPending || !aiConsent"));
  for (const f of ["Shield.tsx", "ControlCenter.tsx", "Phase2.tsx", "Phase3.tsx"]) {
    assert.ok(read(`client/src/${f}`).includes("!aiConsent"), f);
  }
});

test("rate limit allows a normal journey and message is honest in six languages", () => {
  assert.ok(entry.includes("Math.max(60,"));
  for (const frag of ["انتظر قليلًا", "wait a little", "warten Sie kurz", "Espera un poco", "Attendez un peu", "biraz bekleyip"]) {
    assert.ok(app.includes(frag), frag);
  }
  assert.ok(app.includes("/RATE_LIMIT/.test(e.message)"));
  assert.ok(app.includes('onMutate: () => setAssistantError("")'));
  assert.ok(app.includes('onMutate: () => setToolsError("")'));
});

test("Arabic money format unified de-DE two decimals", () => {
  assert.ok(app.includes('currency === "EUR" ? "de-DE"'));
  assert.ok(shieldAdv.includes('"de-DE"'));
  assert.ok(shieldAdv.includes("minimumFractionDigits: 2"));
  for (const f of ["Phase2.tsx", "Phase3.tsx"]) assert.ok(read(`client/src/${f}`).includes('"de-DE"'), f);
});

test("error translates on language change", () => {
  assert.ok(app.includes("Object.values(RATE_LIMIT_TEXT).includes(prev)"));
  assert.ok(app.includes("setToolsError(translateError)"));
});

test("identity audit RTL grid and unified numerals", () => {
  assert.ok(css.includes(".bv-identity-area{display:grid!important"));
  assert.ok(shieldAdv.includes("bv-identity-area"));
  for (const name of readdirSync(new URL("../client/src/", import.meta.url))) {
    if (/\.(tsx|ts)$/.test(name)) {
      assert.ok(!/[\u0660-\u0669]/.test(read(`client/src/${name}`)), name);
    }
  }
});

test("German letter fields are LTR", () => {
  for (const f of ["senderName", "senderAddress", "recipientName", "recipientAddress", "letterNote"]) {
    assert.ok(app.includes(`dir="ltr" aria-label={t.${f}}`), f);
  }
});
