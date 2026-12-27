import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const app = await readFile(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
const lock = JSON.parse(await readFile(new URL("../package-lock.json", import.meta.url), "utf8"));

test("zod is at or above the GHSA-mrhx-c7xc-m3w5 fix", () => {
  assert.equal(pkg.dependencies.zod, "4.6.7");
  assert.equal(lock.packages["node_modules/zod"].version, "4.6.7");
});

test("saving is opt-in by default for privacy in six languages", () => {
  assert.match(app, /const \[save, setSave\] = useState\(false\); \/\/ Privacy first: saving is opt-in\./);
  assert.equal((app.match(/saveHint:/g) ?? []).length, 6);
  assert.match(app, /Off by default for privacy/);
  assert.match(app, /غير مفعّل افتراضيًا للخصوصية/);
});

test("known result labels relabel after a UI language switch", () => {
  assert.match(app, /function localizeResultLabel\(value: string, lang: Lang\)/);
  assert.match(app, /"فاتورة", "invoice", "rechnung", "factura", "facture", "fatura"/);
  assert.match(app, /localizeResultLabel\(r\.detectedType, lang\)/);
  assert.match(app, /localizeResultLabel\(f\.label, lang\)/);
  assert.match(app, /\{t\.detected\}:\{" "\}<bdi/);
});

test("rating summary keeps spaces and singular/plural in six languages", () => {
  assert.equal((app.match(/feedbackCountOne:/g) ?? []).length, 6);
  assert.equal((app.match(/feedbackCountLabel:/g) ?? []).length, 6);
  assert.match(app, /return `\$\{t\.feedbackAverage\}: \$\{average\.toFixed\(1\)\} \/ 5 · \$\{count\} \$\{label\}`;/);
  assert.match(app, /<span>\{ratingSummaryText\(t, ratingSummaryQuery\.data\.average, ratingSummaryQuery\.data\.count\)\}<\/span>/);
});
