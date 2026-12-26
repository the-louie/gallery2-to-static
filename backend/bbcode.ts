/**
 * BBCode stripping for album title fields.
 * Used so emitted JSON (metadata.albumTitle, children titles, index.json, search index)
 * contains plain text only. Call sites (sqlUtils) decode HTML entities first, then
 * call stripBBCode, so stored titles are readable (e.g. Nässlan not N&auml;sslan).
 * Description and summary are not processed here.
 *
 * Removes all [...] segments (opening, closing, and [tag=value]) by iteratively
 * stripping innermost bracket pairs until stable (max 10 iterations). This handles
 * nested brackets like [[tag]...[/tag]] that single-pass regex would leave behind.
 */

// The function itself lives in shared/plainText.ts, where the app reaches it too (descriptions in page heads).
export { stripBBCode } from '../shared/plainText.ts';
