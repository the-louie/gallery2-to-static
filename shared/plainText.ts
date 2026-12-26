/**
 * Plain text for descriptions in page heads, the same for the static pages (backend/pages.ts) and the app
 * (ImageDetailPage): a crawler that runs scripts and one that reads only the HTML must get the same text.
 */

/** Safety cap for iterative tag stripping to prevent infinite loops. */
const MAX_ITERATIONS = 10;

/**
 * Strip BBCode tags from a string. Iteratively removes innermost [...] pairs
 * (e.g. [b], [/b], [color=red], [url=https://x.com]) until no brackets remain
 * or MAX_ITERATIONS is reached. Handles nested brackets correctly.
 * Idempotent: plain text is returned unchanged.
 *
 * @param text - Non-null title string (call site must not pass null/undefined)
 * @returns Plain text with all BBCode tags removed
 */
export function stripBBCode(text: string): string {
  const pattern = /\[[^\[\]]*\]/g;
  let result = text;
  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const next = result.replace(pattern, '');
    if (next === result) break;
    result = next;
  }
  return result;
}

/** The longest description a page head carries. */
export const DESCRIPTION_MAX = 300;

/** Plain one-line text for a meta description: BBCode and line breaks out, cut at a word. */
export function plainText(s: string | null | undefined, max = DESCRIPTION_MAX): string {
    const text = stripBBCode(s ?? '').replace(/\s+/g, ' ').trim();
    if (text.length <= max) return text;
    const cut = text.slice(0, max);
    const space = cut.lastIndexOf(' ');
    return `${(space > max / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}
