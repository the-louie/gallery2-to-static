/**
 * Runtime head manager: keeps `<link rel="canonical">`, `<meta name="description">`, a `robots` meta,
 * and the Open Graph tags in sync with the current page. Titles stay with the existing per-theme code
 * (Layout / MatrixFrame / MatrixPhoto); this hook owns everything else a crawler or link-preview reads.
 *
 * Why runtime (not build-time): the app is a client-rendered SPA, so the static index.html shell is the
 * same for every route. Googlebot renders JS and picks these up; full prerendered per-album HTML (for
 * non-rendering crawlers and social scrapers) is the separate Tier-2 work. Until then this fixes the
 * duplicate-route and www/apex canonical problems and gives real per-page descriptions for Google.
 *
 * The tags this hook creates are marked `data-rh="1"` so it only ever removes its own; it updates (but
 * never deletes) the static `description` meta from index.html, so there is always a site-level
 * fallback. Each page should pass a full, non-stale set (description + canonicalPath + ogTitle), so
 * navigating between routes never leaves another page's values behind.
 */
import { useEffect } from "react";
import { absoluteUrl, canonicalPath as toCanonicalPath, SITE_NAME } from "@/utils/seo";

export interface DocumentHeadOptions {
  /** `<meta name="description">` and og:description. Pass the page's own text (albums: the album
   * description, else the site description) so it is never stale from a previous route. */
  description?: string | null;
  /** The page's canonical URL *path* (e.g. '/dreamhack/' or '/'); absolutised to the apex origin.
   * Omit/null for pages that should carry no canonical (e.g. search results). */
  canonicalPath?: string | null;
  /** og:url path when it is not the canonical: a photo's own address. */
  ogUrlPath?: string | null;
  /** og:title (usually the album or photo title). */
  ogTitle?: string | null;
  /** og:image: a site-relative image path (absolutised) or an absolute URL. Omit when none. */
  ogImage?: string | null;
  /** og:type; defaults to 'website'. */
  ogType?: "website" | "article";
  /** `<meta name="robots">`, e.g. 'noindex, follow' for search results. Omit to leave indexable. */
  robots?: string | null;
}

function upsertMeta(attr: "name" | "property", key: string, content: string | null | undefined): void {
  const existing = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${CSS.escape(key)}"]`);
  if (content == null || content === "") {
    // Only remove tags this hook created; leave index.html's static tags in place as fallbacks.
    if (existing && existing.dataset.rh === "1") existing.remove();
    return;
  }
  let el = existing;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    el.dataset.rh = "1";
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertCanonical(href: string | null): void {
  const existing = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (href == null) {
    if (existing && existing.dataset.rh === "1") existing.remove();
    return;
  }
  let el = existing;
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    el.dataset.rh = "1";
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/**
 * Sync the document head to the given SEO fields. Runs in the browser only (no-op without `document`).
 */
export function useDocumentHead(opts: DocumentHeadOptions): void {
  const { description, canonicalPath, ogUrlPath, ogTitle, ogImage, ogType = "website", robots } = opts;
  useEffect(() => {
    if (typeof document === "undefined") return;
    const href = canonicalPath != null ? absoluteUrl(toCanonicalPath(canonicalPath)) : null;
    upsertCanonical(href);
    upsertMeta("name", "description", description);
    upsertMeta("name", "robots", robots);
    upsertMeta("property", "og:type", ogType);
    upsertMeta("property", "og:site_name", SITE_NAME);
    upsertMeta("property", "og:title", ogTitle);
    upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:url", ogUrlPath ? absoluteUrl(ogUrlPath) : href);
    upsertMeta("property", "og:image", ogImage ? absoluteUrl(ogImage) : null);
    upsertMeta("name", "twitter:card", ogImage ? "summary_large_image" : null);
  }, [description, canonicalPath, ogUrlPath, ogTitle, ogImage, ogType, robots]);
}
