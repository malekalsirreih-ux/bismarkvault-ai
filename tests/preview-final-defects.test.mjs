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
  assert.match(app, /Owner-only and off by default/);
  assert.match(app, /للمالك فقط وغير مفعّل افتراضيًا/);
});

test("known result labels relabel after a UI language switch", () => {
  assert.match(app, /function localizeResultLabel\(value: string, lang: Lang\)/);
  assert.match(app, /"فاتورة", "invoice", "rechnung", "factura", "facture", "fatura"/);
  assert.match(app, /localizeResultLabel\(r\.detectedType, lang\)/);
  assert.match(app, /localizeResultLabel\(f\.label, lang\)/);
  assert.match(app, /<bdi>\{labeledText\(t\.detected, localizeResultLabel\(r\.detectedType, lang\)\)\}<\/bdi>/);
});

test("rating summary keeps spaces and singular/plural in six languages", () => {
  assert.equal((app.match(/feedbackCountOne:/g) ?? []).length, 6);
  assert.equal((app.match(/feedbackCountLabel:/g) ?? []).length, 6);
  assert.match(app, /labeledText\(t\.feedbackAverage, `\$\{average\.toFixed\(1\)\} \/ 5`\)/);
  assert.match(app, /return dotJoinedText\(\[/);
  assert.match(app, /<span>\{ratingSummaryText\(t, ratingSummaryQuery\.data\.average, ratingSummaryQuery\.data\.count\)\}<\/span>/);
});

test("known result enums localize exactly and free-text language is disclosed", () => {
  assert.match(app, /"finance", "financial", "finance center"/);
  assert.match(app, /"low", "منخفضة"/);
  assert.match(app, /function localizeKnownResultValue\(value: string, lang: Lang\)/);
  assert.match(app, /localizeResultLabel\(f\.title, lang\)/);
  assert.match(app, /localizeResultLabel\(x\.title, lang\)/);
  assert.match(app, /localizeKnownResultValue\(a\.title, lang\)/);
  assert.match(app, /localizeKnownResultValue\(d\.title, lang\)/);
  assert.equal((app.match(/resultLanguageNote: "/g) ?? []).length, 6);
  assert.match(app, /resultLanguage !== lang/);
  assert.match(app, /resultLanguage: data\.analysis\?\.language \?\? analysisLanguage/);
  assert.match(app, /resultLanguage: a\.language/);
  assert.match(app, /renderIsolatedText\(r\.summary, lang\)/);
});

test("saving optional line is visible outside folded options in six languages", () => {
  assert.equal((app.match(/saveOptional: "/g) ?? []).length, 6);
  assert.match(app, /الحفظ في القبو للمالك فقط، وهو اختياري وغير مفعّل افتراضيًا/);
  assert.match(app, /Vault saving is owner-only, optional and off by default/);
  const line = app.indexOf("RESULT_UI_TEXT[lang].saveOptional");
  const options = app.indexOf('<details className="bv-options">');
  assert.ok(line > 0 && options > line, "save line must render before folded options");
});

test("upload labels do not imply analysis and file selection never sends", () => {
  for (const label of [
    'uploadPdf: "رفع ملف PDF"',
    'uploadPdf: "Upload a PDF file"',
    'uploadPdf: "PDF-Datei hochladen"',
    'uploadPdf: "Subir un archivo PDF"',
    'uploadPdf: "Téléverser un fichier PDF"',
    'uploadPdf: "PDF dosyası yükleyin"',
  ]) assert.ok(app.includes(label), label);
  assert.doesNotMatch(app, /uploadPdf: "[^"]*(analyze|analys|analizar|analyser|تحليله|analiz edin)/i);
  for (const [start, end] of [
    ["async function onTextFile", "async function onImageFile"],
    ["async function onImageFile", "async function onPdfFile"],
    ["async function onPdfFile", "function startAnalyze"],
  ]) {
    const body = app.slice(app.indexOf(start), app.indexOf(end));
    assert.doesNotMatch(body, /setAiConsent/, start);
    assert.doesNotMatch(body, /analyze\.mutate|api\.analyzeDocument|startAnalyze\(\)/, start);
  }
  const startBody = app.slice(app.indexOf("function startAnalyze"), app.indexOf("function loadSample"));
  assert.ok(startBody.indexOf("if (!aiConsent)") < startBody.indexOf("analyze.mutate(lang)"));
  assert.match(app, /capture="environment"[^>]*onChange=\{onImageFile\}/);
});

test("language switching alone preserves analysis consent in both directions", () => {
  const start = app.indexOf("function changeLanguage(next: Lang)");
  const end = app.indexOf("const [image, setImage]", start);
  assert.ok(start > 0 && end > start, "changeLanguage must exist");
  const body = app.slice(start, end);
  assert.match(body, /setLang\(next\);/);
  assert.doesNotMatch(body, /setAiConsent/);
  // Both language entry points use the consent-preserving handler:
  // header buttons cover ar -> en and en -> ar, and the drawer does too.
  assert.match(app, /onClick=\{\(\) => changeLanguage\(l\)\}/);
  assert.match(app, /onLang=\{changeLanguage\}/);
  assert.doesNotMatch(app, /onClick=\{\(\) => setLang\(l\)\}|onLang=\{setLang\}/);
  // One session consent covers analysis, council, assistant and tools;
  // document changes do not force re-consent, withdrawal stays explicit.
  assert.match(app, /const aiConsent = useAiConsent\(\);/);
  assert.match(app, /const assistantConsent = aiConsent;/);
  assert.doesNotMatch(app, /setAiConsent\(false\)/);
  assert.match(app, /disabled=\{scamMut\.isPending \|\| !scamText\.trim\(\) \|\| !aiConsent\}/);
});

test("character counter keeps a space and correct singular/plural in six languages", () => {
  assert.equal((app.match(/charOne: "/g) ?? []).length, 6);
  assert.equal((app.match(/charOther: "/g) ?? []).length, 6);
  for (const pair of [
    'charOne: "حرف", charOther: "أحرف"',
    'charOne: "character", charOther: "characters"',
    'charOne: "Zeichen", charOther: "Zeichen"',
    'charOne: "carácter", charOther: "caracteres"',
    'charOne: "caractère", charOther: "caractères"',
    'charOne: "karakter", charOther: "karakter"',
  ]) assert.ok(app.includes(pair), pair);
  assert.match(app, /function characterCountText\(t: \(typeof T\)\[Lang\], count: number, lang: Lang\): string/);
  assert.match(app, /return `\$\{formatted\} \$\{noun\}`;/);
  assert.match(app, /<bdi>\{characterCountText\(t, text\.length, lang\)\}<\/bdi>/);
  assert.doesNotMatch(app, /\{text\.length\.toLocaleString\(\)\} \{t\.chars\}/);
  assert.match(app, /else if \(count <= 10\) noun = "أحرف";/);
  assert.match(app, /else if \(count <= 99\) noun = "حرفًا";/);
});
