/* Shared spacing for AI free text rendered outside App.tsx.
   Percentages keep one shape ("60.8%") and are never glued to neighbouring
   words or punctuation: "of 60.8% per month", never "of60,8%per" and never
   "60.8% ." Arabic/Latin/digit boundaries and missing space after common
   punctuation are repaired the same way. Verbatim source quotes must not
   be passed through this helper. */
export function spacePercents(value: string): string {
  if (!value) return value;
  const protectedParts: string[] = [];
  let out = value.replace(/\u00a0/g, " ").replace(
    /https?:\/\/[^\s]+|www\.[^\s]+|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|\b(?:[a-z0-9-]+\.)+(?:com|de|org|net|top|io|eu|info|xyz|online|site|app|dev|co|me|gov|edu)\b|\b(?:Node\.js|e\.g\.|i\.e\.|z\.B\.|u\.a\.|etc\.)/gi,
    (m) => { protectedParts.push(m); return `\uE000${protectedParts.length - 1}\uE001`; },
  );
  // Arabic-Indic digits and the Arabic percent sign read as Western digits/%.
  out = out.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/(\d)\u066b(\d)/g, "$1.$2").replace(/(\d)\u066c(?=\d)/g, "$1,");
  out = out
    .replace(/BismarkVaultAI/g, "BismarkVault AI")
    .replace(/([\p{L}\p{N}]):(?=\d)/gu, "$1: ")
    .replace(/\s*·\s*/g, " · ")
    .replace(/(€)(?=[\p{L}])/gu, "$1 ")
    .replace(/(%)\/(?=[\p{L}])/gu, "$1 / ")
    .replace(/([\p{L}])(\d{1,2}\.\d{1,2}\.)/gu, "$1 $2")
    .replace(/([\p{Ll}])(\d+\.(?=[A-ZÄÖÜ]))/gu, "$1 $2");
  out = out.replace(/(\d+(?:[.,]\d+)?)\s*(?:٪|percent|per\s*cent|prozent|por\s*ciento|pour\s*cent|yüzde|بالمئة|بالمائة)/gi, "$1%");
  out = out.replace(/(?:٪|%)\s*(\d+(?:[.,]\d+)?)/g, "$1%");
  out = out.replace(/(\d[\d.]*),(\d+)\s*%/g, (_m, intPart, frac) => `${intPart.replace(/\./g, "")}.${frac}%`).replace(/(%)(?=['’][\p{L}])/gu, "$1 ");
  out = out.replace(/(\d+(?:\.\d+)?)\s+%/g, "$1%");
  // Percent boundaries: letters/digits before, letters after; punctuation
  // stays attached to the percent instead of receiving a stray space.
  out = out.replace(/([\p{L}])(\d+(?:\.\d+)?%)/gu, "$1 $2");
  out = out.replace(/(\d+(?:\.\d+)?%)([\p{L}])/gu, "$1 $2");
  out = out.replace(/(\d+(?:\.\d+)?%)\s+([،؛.:!?؟])/g, "$1$2");
  out = out.replace(/([،؛])(?=\S)/g, "$1 ");
  out = out.replace(/([.!?؟])(?=[\p{L}])/gu, "$1 ");
  out = out.replace(/(?<=[\p{L}]):(?=[\p{L}])/gu, ": ");
  out = out.replace(/\s+([،؛.:!?؟])/g, "$1");
  // Arabic/Latin/digit glue in mixed free text.
  out = out.replace(/([\u0600-\u06FF])([A-Za-z])/g, "$1 $2");
  out = out.replace(/([A-Za-z])([\u0600-\u06FF])/g, "$1 $2");
  out = out.replace(/([\u0600-\u06FF])(\d)/g, "$1 $2");
  out = out.replace(/(\d)([\u0600-\u06FF])/g, "$1 $2");
  // Parentheses, slashes and currency boundaries in mixed-direction text:
  // "المبلغ(450 €)" / "450€" / "النوع:فاتورة" / "أو/و" read with spaces,
  // while URLs, times, decimals and IBANs stay untouched.
  out = out.replace(/([\p{L}\d])\(/gu, "$1 (");
  out = out.replace(/\)([\p{L}\d])/gu, ") $1");
  out = out.replace(/\(\s+/g, "(").replace(/\s+\)/g, ")");
  out = out.replace(/(\d)\s*€/g, "$1 €").replace(/€\s*(\d)/g, "$1 €");
  out = out.replace(/([\u0600-\u06FF])\/(?=[\u0600-\u06FF])/g, "$1 / ");
  out = out.replace(/([\u0600-\u06FF])\/(?=[A-Za-z0-9])/g, "$1 / ");
  out = out.replace(/([A-Za-z0-9])\/(?=[\u0600-\u06FF])/g, "$1 / ");
  out = out.replace(/([\p{L}\d])—(?=[\p{L}\d])/gu, "$1 — ");
  out = out.replace(/([\p{L}\d])–(?=[\p{L}])/gu, "$1 – ");
  out = out.replace(/(بـ)(?=[A-Za-z0-9])/g, "$1 ");
  out = out.replace(/([،؛])(?=\S)/g, "$1 ");
  out = out.replace(/\s+([،؛؟])/g, "$1");
  out = out.replace(/(?<=[\p{L}]);(?=[\p{L}])/gu, "; ");
  out = out.replace(/([\p{L}])(\d{2}\.\d{2}\.20\d{2})/gu, "$1 $2");
  out = out.replace(/(\d{2}\.\d{2}\.20\d{2})([\p{L}])/gu, "$1 $2");
  // Collapse only horizontal runs created by the repairs; keep line breaks.
  out = out.replace(/[ \t]{2,}/g, " ");
  out = out.replace(/\uE000(\d+)\uE001/g, (_m, i: string) => protectedParts[Number(i)] ?? "");
  return out;
}
