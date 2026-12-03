/**
 * URL segments shared by the frontend router and the backend page writer (backend/pages.ts).
 *
 * titleToSegment() is the frontend counterpart of backend/cleanupUipath.ts (see the COUPLING note in
 * frontend/src/utils/albumPath.ts; test vectors in /test-vectors/nordic-path-normalization.json).
 * getPhotoSlug() is the URL segment of a photo page (URL-01). Single source of truth: the static
 * page of a photo must sit at exactly the URL the app links to.
 */

/** Illegal URL characters replaced with underscore. No bare hyphen inside the class (would create a char range). */
const RE_ILLEGAL = /[[\]\\/?%:|"'><#\s&]/gi; // same set as backend/cleanupUipath.ts (no redundant escapes)
/** BBCode markup tags, stripped defensively (titles are pre-stripped by backend). */
const RE_MARKUP = /\[.*?\]/g;

/** Standard HTML entities unescaped before path normalization. */
const HTML_ENTITIES: [RegExp, string][] = [
  [/&amp;/gi, '&'],
  [/&lt;/gi, '<'],
  [/&gt;/gi, '>'],
  [/&quot;/gi, '"'],
  [/&#39;/gi, "'"],
];

/** Unescape the five standard HTML entities. Defensive for pre-decoded titles. */
function unescapeBasicHtml(s: string): string {
  let x = s;
  for (const [re, rep] of HTML_ENTITIES) {
    re.lastIndex = 0;
    x = x.replace(re, rep);
  }
  return x;
}

const NORDIC: [RegExp, string][] = [
  [/&ouml;/gi, 'o'],
  [/&auml;/gi, 'a'],
  [/&aring;/gi, 'a'],
  [/&ouml(?!;)/gi, 'o'],
  [/&auml(?!;)/gi, 'a'],
  [/&aring(?!;)/gi, 'a'],
];
const NORDIC_UNICODE: [string, string][] = [
  ['å', 'a'], ['ä', 'a'], ['ö', 'o'],
  ['Å', 'a'], ['Ä', 'a'], ['Ö', 'o'],
];

function normalizeNordic(s: string): string {
  let x = s;
  for (const [re, rep] of NORDIC) {
    re.lastIndex = 0;
    x = x.replace(re, rep);
  }
  for (const [char, rep] of NORDIC_UNICODE) {
    x = x.split(char).join(rep);
  }
  return x;
}

/**
 * Convert album title to URL-safe segment. Matches backend cleanup_uipathcomponent output (lowercase, illegal → _, Nordic → ASCII).
 */
export function titleToSegment(title: string | null | undefined, _id?: number): string {
  if (title == null) return '';
  let x = String(title).replace(/\0/g, '');
  RE_MARKUP.lastIndex = 0;
  x = x.replace(RE_MARKUP, '');
  x = unescapeBasicHtml(x);
  x = normalizeNordic(x);
  RE_ILLEGAL.lastIndex = 0;
  x = x.replace(RE_ILLEGAL, '_');
  x = x.replace(/__/g, '_').replace(/_-_/g, '-');
  x = x.toLowerCase();
  x = normalizeNordic(x);
  return x;
}

/**
 * URL segment for a photo (URL-01): its file name without the extension, normalized like album
 * titles (`CIMG0053_.JPG` → `cimg0053_`); dots become `_` so no slug ends in `.jpg`. Falls back to
 * the title, then to `photo_<id>`.
 */
export function getPhotoSlug(image: { id: number; pathComponent?: string | null; title?: string | null }): string {
  const name = (image.pathComponent ?? '').split('/').pop() || image.title || '';
  const slug = titleToSegment(name.replace(/\.[^.]*$/, '')).replace(/\./g, '_');
  return slug === '' ? `photo_${image.id}` : slug;
}
