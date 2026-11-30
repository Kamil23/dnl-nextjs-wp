// Display titles stay emoji-free in the Apple-style UI (data keeps them:
// the seasonal calendar and the meta tags still use the originals).
export function stripEmoji(s: string): string {
  return s
    .replace(/[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}️‍]/gu, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}
