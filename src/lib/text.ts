/**
 * IELTS-style word count: words separated by whitespace; hyphenated words and contractions
 * count as one word; numbers count as words; standalone punctuation does not.
 */
export function countWords(text: string): number {
  return text
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
    .filter(Boolean).length;
}

/** Normalises an answer for comparison: case-insensitive, trims and collapses spaces. */
export function normalizeAnswer(s: string): string {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}
