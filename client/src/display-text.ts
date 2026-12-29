/* Percent spacing for AI free text rendered outside App.tsx:
   "of 5% per", never "of5%per". */
export function spacePercents(value: string): string {
  if (!value) return value;
  return value
    .replace(/([\p{L}])(\d+(?:[.,]\d+)?%)/gu, "$1 $2")
    .replace(/(\d+(?:[.,]\d+)?%)([\p{L}])/gu, "$1 $2");
}
