// Source linking for analysis findings: locate a finding's wording in the
// original document text. Only real matches are returned — never invented
// excerpts. Matching is exact after whitespace/case normalization, plus
// numeric variants for amounts (450,00 <-> 450.00) and ISO dates
// (2027-01-15 <-> 15.01.2027 / 15/01/2027 / 15-01-2027).

export type SourceMatch = { line: string; matched: string; lineIndex: number };

function norm(s: string): string {
  return s.toLowerCase().replace(/\s+/g, " ").trim();
}

function variants(candidate: string): string[] {
  const out = new Set<string>();
  const c = candidate.trim();
  if (c.length < 2) return [];
  out.add(c);
  // Amount number token with swapped decimal separator.
  const num = c.match(/\d{1,3}(?:[.,\s]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?/);
  if (num && /\d/.test(c) && /[€$£]|eur|usd|gbp|sar|aed/i.test(c)) {
    const token = num[0].replace(/\s/g, "");
    out.add(token);
    out.add(token.replace(",", "."));
    out.add(token.replace(".", ","));
  }
  // ISO date -> common written forms.
  const iso = c.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    const [, y, m, d] = iso;
    const dd = String(Number(d));
    const mm = String(Number(m));
    out.add(`${d}.${m}.${y}`);
    out.add(`${dd}.${mm}.${y}`);
    out.add(`${d}/${m}/${y}`);
    out.add(`${dd}/${mm}/${y}`);
    out.add(`${d}-${m}-${y}`);
    out.add(`${y}/${m}/${d}`);
  }
  return [...out].filter((v) => v.length >= 2);
}

export function findSourceExcerpt(
  sourceText: string,
  candidates: (string | null | undefined)[],
): SourceMatch | null {
  if (!sourceText.trim()) return null;
  const lines = sourceText.split(/\r?\n/);
  for (const candidate of candidates) {
    if (!candidate) continue;
    for (const variant of variants(candidate)) {
      const needle = norm(variant);
      if (needle.length < 2) continue;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i] ?? "";
        if (norm(line).includes(needle)) {
          return { line: line.trim().slice(0, 400), matched: variant, lineIndex: i };
        }
      }
      // Multi-line quote: collapse the whole text and return a window.
      const flat = sourceText.replace(/\s+/g, " ");
      const idx = norm(flat).indexOf(needle);
      if (idx >= 0) {
        const start = Math.max(0, idx - 80);
        const excerpt = flat.slice(start, idx + needle.length + 80).trim();
        return { line: excerpt.slice(0, 400), matched: variant, lineIndex: -1 };
      }
    }
  }
  return null;
}
