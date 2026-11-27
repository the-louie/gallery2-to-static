/**
 * SEO URL helpers for the runtime head manager (canonical / Open Graph).
 *
 * The canonical host is the apex `https://lanbilder.se` (operator 2026-11-26; www 301s to it). The
 * same canonical-path rule is mirrored on the backend in `backend/seo.ts` (sitemap `<loc>`), so a
 * page's `<link rel="canonical">` and its sitemap entry agree exactly.
 */

/** Canonical origin, no trailing slash. The apex; www redirects here. */
export const SITE_ORIGIN = "https://lanbilder.se";

/** Human site name for og:site_name. */
export const SITE_NAME = "lanbilder.se";

/**
 * The canonical form of an album URL path: the root is '/', every other album gets exactly one
 * trailing slash (the form the SPA links to and the sitemap lists).
 */
export function canonicalPath(urlPath: string): string {
  if (!urlPath || urlPath === "/") return "/";
  const trimmed = urlPath.replace(/\/+$/, "");
  const withSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${withSlash}/`;
}

/** Absolutise a site-relative path against SITE_ORIGIN; an already-absolute http(s) URL passes through. */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return SITE_ORIGIN + (path.startsWith("/") ? path : `/${path}`);
}
