// Polish plural forms: 1 przepis, 2-4 przepisy (not 12-14), 5+ przepisów
export function plural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one;
  const t = n % 10;
  const h = n % 100;
  return t >= 2 && t <= 4 && (h < 12 || h > 14) ? few : many;
}

export const przepisow = (n: number) => plural(n, "przepis", "przepisy", "przepisów");
export const artykulow = (n: number) => plural(n, "artykuł", "artykuły", "artykułów");
