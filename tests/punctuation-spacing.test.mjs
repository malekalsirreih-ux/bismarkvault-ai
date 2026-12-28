import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const app = await readFile(new URL("../client/src/App.tsx", import.meta.url), "utf8");

// Extract and actually run the spacing helpers from the source.
function extract(name) {
  const start = app.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `${name} must exist`);
  const end = app.indexOf("\n}\n", start);
  const src = app.slice(start, end + 2);
  const body = src.slice(src.indexOf("{"));
  const params = name === "labeledText" ? "label, value" : "parts";
  return `function ${name}(${params}) ${body}`;
}
const labeledText = eval(`(${extract("labeledText")})`);
const dotJoinedText = eval(`(${extract("dotJoinedText")})`);

test("colon and dot separators always keep explicit spaces", () => {
  assert.equal(labeledText("النوع المكتشف", "فاتورة"), "النوع المكتشف: فاتورة");
  assert.equal(labeledText("Detected type", "Invoice"), "Detected type: Invoice");
  assert.equal(dotJoinedText(["الجمعة، 15.01.2027", "بعد 19 يومًا"]), "الجمعة، 15.01.2027 · بعد 19 يومًا");
  assert.equal(dotJoinedText(["الآن", "قبل"]), "الآن · قبل");
  assert.equal(dotJoinedText(["2027", "بعد"]), "2027 · بعد");
  assert.equal(dotJoinedText(["a", null, "", " b "]), "a · b");
  for (const text of [
    labeledText("النوع المكتشف", "فاتورة"),
    dotJoinedText(["2027", "بعد"]),
    dotJoinedText(["Average rating: 5.0 / 5", "1 real rating"]),
  ]) {
    assert.doesNotMatch(text, /[^\s]:[^\s]/, text);
    assert.doesNotMatch(text, /[^\s]·|[^\s]·[^\s]|·[^\s]/, text);
  }
});

test("result, assistant, rating and deadline surfaces use single spaced strings", () => {
  // Result detected type + priority chip + deadline chip
  assert.match(app, /<bdi>\{labeledText\(t\.detected, localizeResultLabel\(r\.detectedType, lang\)\)\}<\/bdi>/);
  assert.match(app, /dotJoinedText\(\[t\.priority\[a\.priority\]/);
  assert.equal((app.match(/deadlineChipText\(t, lang, (?:d|expResult\.deadline)/g) ?? []).length, 3);
  assert.match(app, /function deadlineChipText\(t: \(typeof T\)\[Lang\], lang: Lang, iso: string\): string \{\n  return dotJoinedText\(\[fmtDate\(lang, iso\), dueLabel\(t, iso, lang\)\]\);/);
  // Rating summary + history + feedback meta + subscriptions + scam score
  assert.match(app, /labeledText\(t\.feedbackAverage, `\$\{average\.toFixed\(1\)\} \/ 5`\)/);
  assert.match(app, /labeledText\(t\.riskScore, t\.riskLevels\[item\.overallRisk\]\)/);
  assert.match(app, /dotJoinedText\(\[LANG_NAMES\[f\.language\], t\.countries\[f\.country\]/);
  assert.match(app, /dotJoinedText\(\[item\.amount, item\.period\]\)/);
  assert.match(app, /labeledText\(t\.scamScore, `\$\{scamResult\.score\}%`\)/);
  // Assistant Q/A and source quote are direction-isolated single strings
  assert.match(app, /bv-german-quote.*m\.sourceQuote/);
  assert.match(app, /renderIsolatedText\(m\.answer, lang\)/);
  // Deadline alert line is one dot-joined string
  assert.match(app, /<bdi>\{dotJoinedText\(\[\n\s+`\$\{d\.title\} — /);
});

test("no glued JSX punctuation remains in App surfaces", () => {
  // JSX text like `} · {` or `}: {` loses its spaces; forbid it outside types.
  const body = app.replace(/function \w+\([^)]*\)[^{]*\{/g, "");
  assert.doesNotMatch(body, /\} · \{/);
  assert.doesNotMatch(body, /\{" · "\}/);
  assert.doesNotMatch(app, /\{t\.detected\}:/);
  assert.doesNotMatch(app, /\{fmtDate\(lang, [^)]+\)\} ·/);
});

test("six languages keep detected, rating and due labels", () => {
  for (const key of ["detected:", "feedbackAverage:", "dueInDays:", "overdueDays:"]) {
    assert.equal((app.match(new RegExp(key, "g")) ?? []).length >= 6, true, key);
  }
});
