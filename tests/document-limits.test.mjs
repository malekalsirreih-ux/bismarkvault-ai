import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  MAX_FREE_PAGES,
  MAX_FREE_TEXT_CHARS,
  documentTooLongMessage,
  freeDocumentLimitError,
  imageDimensions,
} from "../server/src/document-limits.ts";

function pngBase64(width, height) {
  const buf = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  buf.writeUInt32BE(13, 8);
  buf.write("IHDR", 12, "ascii");
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  return buf.toString("base64");
}

function jpegBase64(width, height) {
  const buf = Buffer.alloc(21);
  buf[0] = 0xff; buf[1] = 0xd8; // SOI
  buf[2] = 0xff; buf[3] = 0xc0; // SOF0
  buf.writeUInt16BE(17, 4);
  buf[6] = 8; // precision
  buf.writeUInt16BE(height, 7);
  buf.writeUInt16BE(width, 9);
  return buf.toString("base64");
}

test("free limit is two pages / 10,000 characters", () => {
  assert.equal(MAX_FREE_PAGES, 2);
  assert.equal(MAX_FREE_TEXT_CHARS, 10_000);
});

test("one and two page PDFs pass, three pages are rejected", () => {
  const text = "x".repeat(500);
  assert.equal(freeDocumentLimitError({ text, sourceKind: "pdf", pageCount: 1 }, "ar"), null);
  assert.equal(freeDocumentLimitError({ text, sourceKind: "pdf", pageCount: 2 }, "ar"), null);
  assert.match(freeDocumentLimitError({ text, sourceKind: "pdf", pageCount: 3 }, "ar"), /صفحتين/);
  // A PDF without a declared page count cannot be checked and is rejected.
  assert.notEqual(freeDocumentLimitError({ text, sourceKind: "pdf", pageCount: null }, "en"), null);
});

test("text at the cap passes, above it is rejected in every language", () => {
  assert.equal(freeDocumentLimitError({ text: "a".repeat(10_000) }, "en"), null);
  for (const lang of ["ar", "en", "de", "es", "fr", "tr"]) {
    const msg = freeDocumentLimitError({ text: "a".repeat(10_001) }, lang);
    assert.equal(msg, documentTooLongMessage(lang));
    assert.match(msg, /10[.,\s]000/);
  }
});

test("image dimensions are read from PNG and JPEG headers", () => {
  assert.deepEqual(imageDimensions(pngBase64(1414, 2000), "image/png"), { width: 1414, height: 2000 });
  assert.deepEqual(imageDimensions(jpegBase64(1414, 2000), "image/jpeg"), { width: 1414, height: 2000 });
  assert.equal(imageDimensions("not-base64!!", "image/png"), null);
  assert.equal(imageDimensions(pngBase64(10, 10), "image/gif"), null);
});

test("oversized or collage images are rejected, one document photo passes", () => {
  const ok = { dataBase64: jpegBase64(1414, 2000), mimeType: "image/jpeg" };
  assert.equal(freeDocumentLimitError({ image: ok }, "en"), null);
  const wide = { dataBase64: jpegBase64(6000, 2000), mimeType: "image/jpeg" };
  assert.notEqual(freeDocumentLimitError({ image: wide }, "en"), null);
  const huge = { dataBase64: "A".repeat(4_000_001), mimeType: "image/jpeg" };
  assert.notEqual(freeDocumentLimitError({ image: huge }, "en"), null);
});

test("server enforces the limit before analysis and on bypass paths", () => {
  const actions = readFileSync("server/src/actions.ts", "utf8");
  assert.match(actions, /freeDocumentLimitError\(args, args\.language\)/);
  assert.match(actions, /pageCount: z\.number\(\)\.int\(\)/);
  // compare / explain / scam / clause context share the same text cap
  assert.ok((actions.match(/MAX_FREE_TEXT_CHARS/g) || []).length >= 6);
  const app = readFileSync("client/src/App.tsx", "utf8");
  assert.match(app, /totalPages > MAX_FREE_PAGES/);
  assert.match(app, /pageCount: sourceKind === "pdf"/);
});
