// Free-analysis document limit: one or two pages only (owner decision,
// 26 Dec 2026). Shared by the client (early, friendly rejection) and the
// server (authoritative check before any AI call, so the limit cannot be
// bypassed by calling the API directly).
//
// Equivalents, chosen so every input path costs roughly the same:
// - PDF: at most 2 pages (page count reported by the client; the text cap
//   below is the server-side backstop if that count is lied about).
// - Pasted / extracted text: at most 10,000 characters (~2 dense pages).
// - Image: a single image (one photographed document), downscaled by the
//   client to a 2,000px longest side; the server additionally caps the
//   encoded size, each side, and the total pixel count so a stitched
//   multi-page collage cannot smuggle in a long document.

export const MAX_FREE_PAGES = 2;
export const MAX_FREE_TEXT_CHARS = 10_000;
export const MAX_FREE_IMAGE_BASE64_CHARS = 4_000_000; // ~3 MB encoded
export const MAX_FREE_IMAGE_SIDE_PX = 3_000;
export const MAX_FREE_IMAGE_PIXELS = 6_000_000;

export type LimitLang = "ar" | "en" | "de" | "es" | "fr" | "tr";

const TOO_LONG: Record<LimitLang, string> = {
  ar: "التحليل المجاني يشمل صفحة أو صفحتين فقط (حتى 10,000 حرف). هذا المستند أطول من ذلك؛ قسّمه أو ارفع الصفحتين الأهم فقط.",
  en: "Free analysis covers one or two pages only (up to 10,000 characters). This document is longer; split it or upload only the two most important pages.",
  de: "Die kostenlose Analyse umfasst nur eine oder zwei Seiten (bis 10.000 Zeichen). Dieses Dokument ist länger; teilen Sie es oder laden Sie nur die zwei wichtigsten Seiten hoch.",
  es: "El análisis gratuito cubre solo una o dos páginas (hasta 10.000 caracteres). Este documento es más largo; divídelo o sube solo las dos páginas más importantes.",
  fr: "L'analyse gratuite couvre une ou deux pages seulement (jusqu'à 10 000 caractères). Ce document est plus long ; divisez-le ou importez uniquement les deux pages les plus importantes.",
  tr: "Ücretsiz analiz yalnızca bir veya iki sayfayı kapsar (en fazla 10.000 karakter). Bu belge daha uzun; bölün veya yalnızca en önemli iki sayfayı yükleyin.",
};

export function documentTooLongMessage(lang: LimitLang): string {
  return TOO_LONG[lang] ?? TOO_LONG.en;
}

export type FreeDocumentInput = {
  text?: string;
  pageCount?: number | null;
  sourceKind?: string;
  image?: { dataBase64: string; mimeType: string } | null;
};

// Returns the localized rejection message, or null when within the limit.
export function freeDocumentLimitError(
  input: FreeDocumentInput,
  lang: LimitLang,
): string | null {
  const message = documentTooLongMessage(lang);
  if (input.pageCount != null && input.pageCount > MAX_FREE_PAGES) return message;
  // A PDF must declare its page count; without it the page limit cannot be
  // checked, so it is rejected rather than trusted.
  if (input.sourceKind === "pdf" && (input.pageCount == null || input.pageCount < 1)) {
    return message;
  }
  if ((input.text ?? "").trim().length > MAX_FREE_TEXT_CHARS) return message;
  if (input.image) {
    if (input.image.dataBase64.length > MAX_FREE_IMAGE_BASE64_CHARS) return message;
    const dims = imageDimensions(input.image.dataBase64, input.image.mimeType);
    if (!dims) return message;
    if (
      dims.width > MAX_FREE_IMAGE_SIDE_PX ||
      dims.height > MAX_FREE_IMAGE_SIDE_PX ||
      dims.width * dims.height > MAX_FREE_IMAGE_PIXELS
    ) {
      return message;
    }
  }
  return null;
}

// Reads pixel dimensions from a PNG or JPEG header without decoding the
// whole image. Returns null for anything else / malformed input.
export function imageDimensions(
  dataBase64: string,
  mimeType: string,
): { width: number; height: number } | null {
  // Headers live at the start; 256 KB of base64 is far more than enough
  // even with large EXIF blocks before the JPEG frame header.
  const bytes = decodeBase64Prefix(dataBase64, 262_144);
  if (!bytes) return null;
  if (mimeType === "image/png") {
    // 8-byte signature, then IHDR: length(4) "IHDR" width(4) height(4).
    if (bytes.length < 24) return null;
    const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if (!sig.every((b, i) => bytes[i] === b)) return null;
    if (String.fromCharCode(bytes[12]!, bytes[13]!, bytes[14]!, bytes[15]!) !== "IHDR") return null;
    const width = readU32(bytes, 16);
    const height = readU32(bytes, 20);
    return width > 0 && height > 0 ? { width, height } : null;
  }
  if (mimeType === "image/jpeg") {
    if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
    let i = 2;
    while (i + 9 < bytes.length) {
      if (bytes[i] !== 0xff) return null;
      const marker = bytes[i + 1]!;
      // Standalone markers carry no length.
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        i += 2;
        continue;
      }
      const segLen = (bytes[i + 2]! << 8) | bytes[i + 3]!;
      if (segLen < 2) return null;
      // Start-of-frame markers (excluding DHT/JPG/DAC) hold the dimensions.
      const isSof =
        marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (isSof) {
        const height = (bytes[i + 5]! << 8) | bytes[i + 6]!;
        const width = (bytes[i + 7]! << 8) | bytes[i + 8]!;
        return width > 0 && height > 0 ? { width, height } : null;
      }
      i += 2 + segLen;
    }
    return null;
  }
  return null;
}

function readU32(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset]! << 24) |
      (bytes[offset + 1]! << 16) |
      (bytes[offset + 2]! << 8) |
      bytes[offset + 3]!) >>>
    0
  );
}

function decodeBase64Prefix(dataBase64: string, maxChars: number): Uint8Array | null {
  const clean = dataBase64.replace(/\s+/g, "").slice(0, maxChars);
  const usable = clean.length - (clean.length % 4);
  if (usable < 4) return null;
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const lookup = new Map([...alphabet].map((c, i) => [c, i]));
  const out: number[] = [];
  for (let i = 0; i < usable; i += 4) {
    const a = lookup.get(clean[i]!);
    const b = lookup.get(clean[i + 1]!);
    const c = clean[i + 2] === "=" ? 0 : lookup.get(clean[i + 2]!);
    const d = clean[i + 3] === "=" ? 0 : lookup.get(clean[i + 3]!);
    if (a === undefined || b === undefined || c === undefined || d === undefined) return null;
    out.push(((a << 2) | (b >> 4)) & 0xff);
    if (clean[i + 2] !== "=") out.push((((b & 0x0f) << 4) | (c >> 2)) & 0xff);
    if (clean[i + 3] !== "=") out.push((((c & 0x03) << 6) | d) & 0xff);
  }
  return new Uint8Array(out);
}
