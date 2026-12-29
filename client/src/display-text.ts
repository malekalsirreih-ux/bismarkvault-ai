/* Shared spacing for AI free text rendered outside App.tsx.
   Percentages keep one shape ("60.8%") and are never glued to neighbouring
   words or punctuation: "of 60.8% per month", never "of60,8%per" and never
   "60.8% ." Arabic/Latin/digit boundaries and missing space after common
   punctuation are repaired the same way. Verbatim source quotes must not
   be passed through this helper. */
export function spacePercents(value: string): string {
  if (!value) return value;
  let out = value.replace(/\u00a0/g, " ");
  // Arabic-Indic digits and the Arabic percent sign read as Western digits/%.
  out = out.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660));
  out = out.replace(/(\d+(?:[.,]\d+)?)\s*(?:٪|percent|per\s*cent|prozent|por\s*ciento|pour\s*cent|yüzde|بالمئة|بالمائة)/gi, "$1%");
  out = out.replace(/(?:٪|%)\s*(\d+(?:[.,]\d+)?)/g, "$1%");
  out = out.replace(/(\d+),(\d+)%/g, "$1.$2%");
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
  // Collapse only horizontal runs created by the repairs; keep line breaks.
  out = out.replace(/[ \t]{2,}/g, " ");
  return out;
}
