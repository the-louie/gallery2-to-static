/**
 * SEO artefacts written to the web root (not /data/): sitemap.xml and robots.txt.
 *
 * Both are served as real files at the site root (`/sitemap.xml`, `/robots.txt`) ahead of the SPA
 * fallback, so a crawler gets a real sitemap instead of the index.html shell. The sitemap lists the
 * home page plus every exported album at its canonical URL. robots.txt points crawlers at the
 * sitemap; Cloudflare's managed robots block is prepended at the edge when the origin serves a real
 * text/plain robots.txt (it does once this file exists).
 *
 * Pure string builders (`buildSitemap`, `buildRobots`) plus `writeSeoFiles` which does the IO.
 * `baseUrl` is the canonical origin, e.g. `https://lanbilder.se` (no trailing slash); the operator's
 * canonical host (2026-11-26: the apex, www 301s to it). Album paths are normalised to the canonical
 * trailing-slash form the SPA links use (`/dreamhack/`), with `/` for the root.
 */
import * as fs from 'node:fs/promises';
import * as path from 'node:path';

/** sitemaps.org caps a single file at 50,000 URLs / 50 MB; lanbilder.se is ~1.4k albums, far below. */
export const SITEMAP_MAX_URLS = 50000;

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** The canonical URL path of an album for the sitemap and `<link rel="canonical">`: root is '/',
 * every other album gets a single trailing slash (the form the SPA links to; nginx `$uri/` matches). */
export function canonicalPath(urlPath: string): string {
  if (urlPath === '/' || urlPath === '') return '/';
  const trimmed = urlPath.replace(/\/+$/, '');
  return `${trimmed}/`;
}

export interface SitemapEntry {
  /** Album URL path as the generator produced it (e.g. '/' or '/dreamhack' or '/dreamhack/'). */
  path: string;
  /** W3C datetime or date for <lastmod>; omitted when absent. */
  lastmod?: string;
}

/**
 * Build a urlset sitemap. `baseUrl` has no trailing slash; each entry's path is normalised to its
 * canonical trailing-slash form and joined to the base. Entries beyond SITEMAP_MAX_URLS are dropped
 * (lanbilder.se never reaches the cap; a guard, not an index-sitemap split).
 */
export function buildSitemap(entries: SitemapEntry[], baseUrl: string): string {
  const base = baseUrl.replace(/\/+$/, '');
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const e of entries) {
    const loc = base + canonicalPath(e.path);
    if (seen.has(loc)) continue;
    seen.add(loc);
    if (urls.length >= SITEMAP_MAX_URLS) break;
    const lastmod = e.lastmod ? `<lastmod>${escapeXml(e.lastmod)}</lastmod>` : '';
    urls.push(`  <url><loc>${escapeXml(loc)}</loc>${lastmod}</url>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

/** robots.txt: allow everything, point at the sitemap. Cloudflare prepends its managed block at the edge. */
export function buildRobots(baseUrl: string): string {
  const base = baseUrl.replace(/\/+$/, '');
  return `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`;
}

/** Atomic write (temp in same dir, then rename), as generate.ts does for the data files. */
async function writeAtomic(file: string, text: string): Promise<void> {
  const tmp = `${file}.tmp-${process.pid}`;
  await fs.writeFile(tmp, text);
  await fs.rename(tmp, file);
}

/**
 * Write sitemap.xml and robots.txt into `webRoot` (the served dist directory). Call it after a
 * generation run with the run's album paths.
 */
export async function writeSeoFiles(
  webRoot: string,
  baseUrl: string,
  entries: SitemapEntry[],
): Promise<{ sitemapUrls: number }> {
  await fs.mkdir(webRoot, { recursive: true });
  const sitemap = buildSitemap(entries, baseUrl);
  await writeAtomic(path.join(webRoot, 'sitemap.xml'), sitemap);
  await writeAtomic(path.join(webRoot, 'robots.txt'), buildRobots(baseUrl));
  // count the urls we actually emitted (deduped/capped)
  const sitemapUrls = (sitemap.match(/<url>/g) ?? []).length;
  return { sitemapUrls };
}
