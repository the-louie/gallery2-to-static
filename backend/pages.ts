/**
 * Static HTML pages for crawlers (SEO, 2026-12-03): one file per album and per photo in the served
 * web root, so the raw HTML of every URL has its own `<title>`, meta description, canonical link and
 * plain `<a>` links, and nginx can answer unknown URLs with a real 404.
 *
 * Why: the SPA shell is the same for every route, so Google saw 1,391 copies of one page and
 * indexed none of the sitemap (Search Console check 2026-12-03).
 *
 * Each page is the built SPA shell (`shell.html`, a copy of the build's `index.html`) with the head
 * filled in and the links placed inside `#root`. The app replaces the contents of `#root` when it
 * starts (`createRoot`), so browsers see the app and crawlers see the links.
 *
 * Layout in `pagesRoot` (the served dist directory):
 *   index.html                        the root album
 *   <album path>/index.html           an album          URL /<album path>/
 *   <album path>/<slug>/index.html    a photo           URL /<album path>/<slug>
 *   om/index.html, om/press/index.html  "Om lanbilder" and the press page (shared/aboutPages.ts)
 *   404.html                          the shell with `noindex`; nginx `error_page 404`
 *   shell.html                        the untouched shell (also served for app-only routes)
 *   .pages-manifest.json              what was written, to remove stale pages
 *
 * A photo page's canonical is its album (as the app's head manager does: a photo page is thin).
 * The pages embed the shell's hashed asset names, so a new build needs every page written again:
 * the manifest stores a hash of the shell, and `PageWriter.full` says when it changed.
 */
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { createHash } from 'node:crypto';
import type { AlbumFile, Child } from './types.ts';
import { canonicalPath } from './seo.ts';
import { stripBBCode } from './bbcode.ts';
import { getPhotoSlug } from '../shared/photoSlug.ts';
import { homeTitle, pageTitle, photoAltText, photoLabel, photoShare } from '../shared/pageTitle.ts';
import { breadcrumbLd, galleryLd, ldScript, photoLd, type LdCrumb, type LdPhoto } from './structuredData.ts';
import { websiteLead } from '../shared/websiteLead.ts';
import { ABOUT_PAGES, ABOUT_SITE_NAME, LOGO_GROUPS, aboutPhotoSrc, inlineParts, type AboutBlock, type AboutPage } from '../shared/aboutPages.ts';

/** In every generated page; tells a generated index.html from the build's untouched shell. */
export const GENERATED_MARK = '<!-- lanbilder-pages -->';
/** Bump when the page markup changes, so the next run writes every page again. */
const PAGES_VERSION = 8;
const MANIFEST = '.pages-manifest.json';
const ROOT_SLOT = '<div id="root"></div>';
const DESCRIPTION_MAX = 300;
/** An album page with more photos than this shows only its first `THUMBS_IN_BIG_ALBUM` as pictures. */
export const BIG_ALBUM_PHOTOS = 500;
/** Pictures on the page of an album above `BIG_ALBUM_PHOTOS`; its other photos are plain links. */
export const THUMBS_IN_BIG_ALBUM = 200;

/**
 * First path segments an album page must not use: directories of the build and nginx locations,
 * and the app's own routes. An album there is skipped with a warning (none exist, 2026-12-03).
 */
export const RESERVED_SEGMENTS = new Set([
    'assets', 'skins', 'data', 'g2data', 'api', 'js', 'vu04lg',
    'search', 'rss', 'slideshow', 'slideshow-fullscreen', 'not-found', 'v', 'album', 'image', 'om', 'logo',
]);

export function escapeHtml(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** A URL path with each segment percent-encoded (the slashes stay). */
export function encodePath(p: string): string {
    return p.split('/').map(encodeURIComponent).join('/');
}

/** A photo as a link-preview picture: the 1024px copy (about 100 KB; originals reach 10 MB), else the original. */
export function photoPreviewImage(urlPath: string, hasResize: boolean): string {
    return `/g2data/${hasResize ? 'resized' : 'albums'}/${encodePath(urlPath)}`;
}

/** Plain one-line text for a meta description: BBCode and line breaks out, cut at a word. */
export function plainText(s: string | null | undefined, max = DESCRIPTION_MAX): string {
    const text = stripBBCode(s ?? '').replace(/\s+/g, ' ').trim();
    if (text.length <= max) return text;
    const cut = text.slice(0, max);
    const space = cut.lastIndexOf(' ');
    return `${(space > max / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

export interface SiteInfo {
    /** Canonical origin without a trailing slash, e.g. https://lanbilder.se */
    siteUrl: string;
    siteName: string;
    siteDescription: string;
}

export interface PageHead {
    /** `<title>`: shared/pageTitle.ts, as the app sets it */
    title: string;
    /** og:title: the item's own title, or for a photo whose title is only a file name its describing text (og:site_name is a tag of its own); default `title` */
    ogTitle?: string;
    description: string;
    /** Absolute canonical URL; null for the 404 page. */
    canonical: string | null;
    /** og:url when it is not the canonical: a photo's own address, so a shared photo previews as itself. */
    ogUrl?: string;
    /** Absolute image URL for og:image. */
    ogImage?: string | null;
    /** `<meta name="robots">`, e.g. 'noindex'. */
    robots?: string | null;
    /** The page's structured data: the script element from `ldScript`, or ''. */
    structuredData?: string;
}

/** True when the HTML can carry a page: it has a title, a head end and the empty root element. */
export function isUsableShell(html: string): boolean {
    return /<title>[\s\S]*?<\/title>/i.test(html) && /<\/head>/i.test(html) && html.includes(ROOT_SLOT);
}

/**
 * The shell with the page's head and body. The tags the app's head manager (useDocumentHead) also
 * sets carry `data-rh="1"`, so it updates or removes them when the visitor moves to another route.
 */
export function renderPage(shell: string, site: SiteInfo, head: PageHead, body: string): string {
    const meta = (attr: 'name' | 'property', key: string, content: string): string =>
        `    <meta ${attr}="${key}" content="${escapeHtml(content)}" data-rh="1" />\n`;
    const description = `<meta name="description" content="${escapeHtml(head.description)}" />`;
    let extra = `    ${GENERATED_MARK}\n`;
    if (head.canonical) extra += `    <link rel="canonical" href="${escapeHtml(head.canonical)}" data-rh="1" />\n`;
    if (head.robots) extra += meta('name', 'robots', head.robots);
    extra += meta('property', 'og:type', 'website');
    extra += meta('property', 'og:site_name', site.siteName);
    extra += meta('property', 'og:title', head.ogTitle ?? head.title);
    extra += meta('property', 'og:description', head.description);
    const ogUrl = head.ogUrl ?? head.canonical;
    if (ogUrl) extra += meta('property', 'og:url', ogUrl);
    if (head.ogImage) {
        extra += meta('property', 'og:image', head.ogImage);
        extra += meta('name', 'twitter:card', 'summary_large_image'); // X reads the rest from the og: tags
    }
    if (head.structuredData) extra += `    ${head.structuredData}\n`;

    let html = shell.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeHtml(head.title)}</title>`);
    if (/<meta\s+name="description"[^>]*>/i.test(html)) html = html.replace(/<meta\s+name="description"[^>]*>/i, () => description);
    else extra = `    ${description}\n${extra}`;
    html = html.replace(/[ \t]*<\/head>/i, () => `${extra}  </head>`);
    return html.replace(ROOT_SLOT, () => `<div id="root">${body}</div>`);
}

function albumHref(p: string): string {
    return encodePath(canonicalPath(p));
}

function crumbs(site: SiteInfo, trail: Array<{ title: string; path: string }>): string {
    if (trail.length === 0) return '';
    const links = trail.map((c, i) => `<a href="${escapeHtml(albumHref(c.path))}">${escapeHtml(i === 0 ? site.siteName : c.title)}</a>`);
    return `<p>${links.join(' &raquo; ')}</p>`;
}

/** The photos of an album with the slug each page gets; a slug taken by a sub-album or an earlier photo is skipped. */
export function photoSlugs(file: AlbumFile): Array<{ photo: Child; slug: string }> {
    const taken = new Set<string>(['index.html']);
    for (const c of file.children) {
        if (c.type === 'GalleryAlbumItem' && c.path) taken.add(c.path.replace(/\/+$/, '').split('/').pop() ?? '');
    }
    const out: Array<{ photo: Child; slug: string }> = [];
    for (const c of file.children) {
        if (c.type !== 'GalleryPhotoItem') continue;
        const slug = getPhotoSlug(c);
        if (taken.has(slug)) continue;
        taken.add(slug);
        out.push({ photo: c, slug });
    }
    return out;
}

/** The breadcrumb as structured data steps: the root under the site's name, every album at its canonical URL. */
function ldCrumbs(site: SiteInfo, trail: Array<{ title: string; path: string }>): LdCrumb[] {
    return trail.map((c, i) => ({ name: i === 0 ? site.siteName : c.title, url: site.siteUrl + albumHref(c.path) }));
}

/** A photo as structured data; null when it has no picture file to point at. */
function ldPhoto(site: SiteInfo, base: string, file: AlbumFile, photo: Child, slug: string): LdPhoto | null {
    if (!photo.urlPath) return null;
    return {
        name: photoShare(file, photo).title || slug,
        url: site.siteUrl + base + encodeURIComponent(slug),
        contentUrl: site.siteUrl + photoPreviewImage(photo.urlPath, Boolean(photo.resizeUrlPath)),
        // a thumbnail exists when its size is known: the generator sets the size only for a made, unfailed one
        thumbnailUrl: photo.thumbnailUrlPath && !photo.thumbnailMissing && photo.thumb_width != null ? `${site.siteUrl}/g2data/thumbnails/${encodePath(photo.thumbnailUrlPath)}` : null,
        creator: photo.photographer,
        credit: site.siteName.trim() ? `Via ${site.siteName.trim()}` : null,
        timestamp: photo.timestamp,
    };
}

/**
 * A thumbnail as an `<img>` for an album page, so a search engine sees a gallery and not a list of
 * links. Lazy loading keeps a visitor's browser from fetching hundreds of pictures before the app
 * takes the page over; width and height are set only when both are known whole numbers. Empty when
 * the item has no thumbnail file.
 */
export function thumbImg(thumbnailUrlPath: string | null | undefined, alt: string, width: number | null | undefined, height: number | null | undefined): string {
    if (!thumbnailUrlPath) return '';
    const whole = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isInteger(n) && n > 0;
    const size = whole(width) && whole(height) ? ` width="${width}" height="${height}"` : '';
    return `<img src="/g2data/thumbnails/${escapeHtml(encodePath(thumbnailUrlPath))}" alt="${escapeHtml(alt)}"${size} loading="lazy" decoding="async" />`;
}

function albumTitle(site: SiteInfo, file: AlbumFile, isRoot: boolean): string {
    // the album's own title (heading, og:title as the app sets it); the site name for the root, whose
    // og:title is the start page title instead (homeTitle, see renderAlbumPage)
    return isRoot ? site.siteName : (file.metadata.albumTitle?.trim() || site.siteName);
}

/** An album's page: breadcrumb, title, description, links to its sub-albums and photos. */
export function renderAlbumPage(shell: string, site: SiteInfo, file: AlbumFile, urlPath: string): string {
    const isRoot = canonicalPath(urlPath) === '/';
    const title = albumTitle(site, file, isRoot);
    const ownText = isRoot ? '' : plainText(file.metadata.albumDescription);
    const description = ownText || plainText(site.siteDescription) || site.siteName;
    const base = albumHref(urlPath);
    const albums = file.children.filter((c) => c.type === 'GalleryAlbumItem' && c.path);
    const photos = photoSlugs(file);
    let body = '<div class="static-page">';
    body += crumbs(site, (file.metadata.breadcrumbPath ?? []).slice(0, -1));
    body += `<h1>${escapeHtml(title)}</h1>`;
    body += `<p>${escapeHtml(isRoot ? description : ownText)}</p>`;
    const website = file.metadata.website;
    if (website) body += `<p><a href="${escapeHtml(website)}">${escapeHtml(websiteLead(title))} ${escapeHtml(website)}</a></p>`;
    if (albums.length > 0) {
        body += '<ul class="static-thumbs">';
        for (const a of albums) {
            const n = a.totalDescendantImageCount;
            const name = a.title?.trim() || a.path!;
            // The sub-album's highlight. The alt is empty because the album's name follows as the link text.
            // No size: the album file's thumbnailWidth/Height are those of the album's first photo in
            // Gallery 2, which need not be the highlight, and a wrong size would stretch the picture.
            const img = a.thumbnailMissing ? '' : thumbImg(a.thumbnailUrlPath ?? a.highlightThumbnailUrlPath, '', null, null);
            body += `<li><a href="${escapeHtml(albumHref(a.path!))}">${img}${img ? ' ' : ''}${escapeHtml(name)}</a>${n ? ` (${n} bilder)` : ''}</li>`;
        }
        body += '</ul>';
    }
    if (photos.length > 0) {
        body += '<ul class="static-thumbs">';
        const withPictures = photos.length > BIG_ALBUM_PHOTOS ? THUMBS_IN_BIG_ALBUM : photos.length;
        photos.forEach(({ photo, slug }, i) => {
            const name = photo.title?.trim() || slug;
            // a thumbnail exists when its size is known: the generator sets the size only for a made, unfailed one
            const made = !photo.thumbnailMissing && photo.thumb_width != null && photo.thumb_height != null;
            // The alt stays even when it equals the name beside it (a photo with a real title): image
            // search reads the alt, and a name read twice by a screen reader is the smaller fault.
            const img = i < withPictures && made ? thumbImg(photo.thumbnailUrlPath, photoAltText(file, photo) || slug, photo.thumb_width, photo.thumb_height) : '';
            body += `<li><a href="${escapeHtml(base + encodeURIComponent(slug))}">${img}${img ? ' ' : ''}${escapeHtml(name)}</a></li>`;
        });
        body += '</ul>';
    }
    body += '</div>';
    const head = pageTitle({ siteName: site.siteName, albumTitle: file.metadata.albumTitle, breadcrumb: isRoot ? null : file.metadata.breadcrumbPath });
    const structuredData = ldScript([
        galleryLd({
            name: title, url: site.siteUrl + base, description: isRoot ? description : ownText, image: file.metadata.previewImage ? site.siteUrl + file.metadata.previewImage : null,
            siteName: site.siteName, siteUrl: `${site.siteUrl}/`,
            photos: photos.map(({ photo, slug }) => ldPhoto(site, base, file, photo, slug)).filter((p): p is LdPhoto => p !== null),
        }),
        breadcrumbLd(ldCrumbs(site, file.metadata.breadcrumbPath ?? [])),
    ]);
    return renderPage(shell, site, { title: isRoot ? homeTitle(site.siteName) : head, ogTitle: isRoot ? homeTitle(site.siteName) : title, description, canonical: site.siteUrl + base, ogImage: file.metadata.previewImage ? site.siteUrl + file.metadata.previewImage : null, structuredData }, body);
}

/** A photo's page: breadcrumb, title, the picture, previous/next. Its canonical is the album. */
export function renderPhotoPage(shell: string, site: SiteInfo, file: AlbumFile, urlPath: string, photos: Array<{ photo: Child; slug: string }>, index: number): string {
    const { photo, slug } = photos[index]!;
    const isRoot = canonicalPath(urlPath) === '/';
    const base = albumHref(urlPath);
    const share = photoShare(file, photo);
    const title = share.title || albumTitle(site, file, isRoot);
    // a description that is only markup is no description: the album's own is next in line, as for the tags below
    const partyText = plainText(share.description) || (share.description !== null ? plainText(file.metadata.albumDescription) : '');
    const description = partyText || plainText(file.metadata.albumDescription) || plainText(photo.title) || plainText(site.siteDescription) || site.siteName;
    const src = photo.resizeUrlPath
        ? `/g2data/resized/${encodePath(photo.resizeUrlPath)}`
        : photo.thumbnailUrlPath && !photo.thumbnailMissing && photo.thumb_width != null && photo.thumb_height != null ? `/g2data/thumbnails/${encodePath(photo.thumbnailUrlPath)}` : null;
    let body = '<div class="static-page">';
    body += crumbs(site, file.metadata.breadcrumbPath ?? []);
    body += `<h1>${escapeHtml(photo.title?.trim() || slug)}</h1>`;
    if (src) body += `<p><img src="${escapeHtml(src)}" alt="${escapeHtml(photoAltText(file, photo) || slug)}" /></p>`;
    const nav: string[] = [];
    const prev = photos[index - 1];
    const next = photos[index + 1];
    if (prev) nav.push(`<a rel="prev" href="${escapeHtml(base + encodeURIComponent(prev.slug))}">${escapeHtml(prev.photo.title?.trim() || prev.slug)}</a>`);
    if (next) nav.push(`<a rel="next" href="${escapeHtml(base + encodeURIComponent(next.slug))}">${escapeHtml(next.photo.title?.trim() || next.slug)}</a>`);
    if (nav.length > 0) body += `<p>${nav.join(' | ')}</p>`;
    body += '</div>';
    const ogImage = photo.urlPath ? site.siteUrl + photoPreviewImage(photo.urlPath, Boolean(photo.resizeUrlPath)) : null;
    const head = pageTitle({ siteName: site.siteName, albumTitle: isRoot ? null : file.metadata.albumTitle, breadcrumb: file.metadata.breadcrumbPath, photoTitle: photoLabel(file, photo) || slug, isPhoto: true });
    const ld = ldPhoto(site, base, file, photo, slug);
    const structuredData = ldScript([
        ld ? photoLd({ ...ld, description: partyText || null }, { name: albumTitle(site, file, isRoot), url: site.siteUrl + base }) : null,
        breadcrumbLd([...ldCrumbs(site, file.metadata.breadcrumbPath ?? []), { name: photo.title?.trim() || slug, url: site.siteUrl + base + encodeURIComponent(slug) }]),
    ]);
    return renderPage(shell, site, { title: head, ogTitle: title, description, canonical: site.siteUrl + base, ogUrl: site.siteUrl + base + encodeURIComponent(slug), ogImage, structuredData }, body);
}

function aboutBlock(block: AboutBlock): string {
    const inline = (text: string): string => inlineParts(text)
        .map((part) => (typeof part === 'string' ? escapeHtml(part) : `<a href="${escapeHtml(part.href)}">${escapeHtml(part.label)}</a>`)).join('');
    switch (block.type) {
        case 'h2': return `<h2>${escapeHtml(block.text)}</h2>`;
        case 'lead': case 'p': case 'mark': return `<p>${inline(block.text)}</p>`;
        case 'quote': return `<blockquote><p>${inline(block.text)}</p></blockquote>`;
        case 'photos': case 'downloads':
            return block.photos.map((p) => `<figure><a href="${escapeHtml(p.page)}"><img src="${escapeHtml(aboutPhotoSrc(p))}" alt="${escapeHtml(p.alt)}" loading="lazy" /></a><figcaption>${escapeHtml(p.caption)}. ${escapeHtml(p.credit)}</figcaption></figure>`).join('');
        case 'films': return `<ul>${block.films.map((f) => `<li><a href="https://www.youtube.com/watch?v=${f.id}">${escapeHtml(f.title)}</a></li>`).join('')}</ul>`;
        case 'facts': return `<dl>${block.facts.map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd>`).join('')}</dl>`;
        case 'logos': return LOGO_GROUPS.map((g) => `<h3>${escapeHtml(g.title)}</h3><ul>${g.files.map((f) => `<li><a href="/logo/${f.file}.svg">${escapeHtml(f.label)} (SVG)</a></li>`).join('')}</ul>`).join('');
        case 'snippets': return '';
    }
}

/** "Om lanbilder" or the press page: the same texts as the app shows (PAGE-01). */
export function renderAboutPage(shell: string, site: SiteInfo, page: AboutPage): string {
    const trail = [{ title: site.siteName, path: '/' }, ...ABOUT_PAGES.filter((p) => p !== page && page.path.startsWith(p.path))];
    const body = `<div class="static-page">${crumbs(site, trail)}<h1>${escapeHtml(page.title)}</h1>${page.blocks.map(aboutBlock).join('')}</div>`;
    return renderPage(shell, site, { title: pageTitle({ siteName: site.siteName, albumTitle: page.title }), ogTitle: page.title, description: page.description, canonical: site.siteUrl + page.path, ogImage: site.siteUrl + page.ogImage }, body);
}

/** The page nginx sends with status 404: the shell (the app still starts and shows its own message), not indexed. */
export function renderNotFoundPage(shell: string, site: SiteInfo): string {
    const body = `<div class="static-page"><h1>Sidan finns inte</h1><p><a href="/">${escapeHtml(site.siteName)}</a></p></div>`;
    return renderPage(shell, site, { title: `Sidan finns inte - ${site.siteName}`, description: plainText(site.siteDescription) || site.siteName, canonical: null, robots: 'noindex' }, body);
}

/**
 * A page at an album's or photo's former address that sends the visitor to the present one (URL-03). A
 * static file cannot answer 301; search engines treat an immediate refresh as a permanent redirect.
 */
export function renderRedirectPage(site: SiteInfo, target: string): string {
    const href = escapeHtml(target);
    const abs = escapeHtml(site.siteUrl + target);
    return `<!doctype html>
<html lang="sv">
  <head>
    <meta charset="utf-8" />
    ${GENERATED_MARK}
    <title>${escapeHtml(site.siteName)}</title>
    <link rel="canonical" href="${abs}" />
    <meta http-equiv="refresh" content="0; url=${href}" />
  </head>
  <body><p>Sidan har flyttat: <a href="${href}">${abs}</a></p></body>
</html>
`;
}

interface ManifestAlbum { path: string; slugs: string[] }
interface Manifest { key: string; albums: Record<string, ManifestAlbum>; redirects?: string[] }

async function writeAtomic(file: string, text: string): Promise<void> {
    const tmp = `${file}.tmp-${process.pid}`;
    await fs.writeFile(tmp, text);
    await fs.rename(tmp, file);
}

async function readIfExists(file: string): Promise<string | null> {
    try {
        return await fs.readFile(file, 'utf-8');
    } catch (err) {
        if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
        throw err;
    }
}

/** A segment that is safe as one directory name below the pages root. */
function safeSegment(s: string): boolean {
    return s !== '' && s !== '.' && s !== '..' && !s.includes('/') && !s.includes('\\') && !s.includes('\0') && Buffer.byteLength(s) <= 200;
}

/** The directory segments of an album path ('/' → []); null when a segment is unsafe or reserved. */
function albumSegments(urlPath: string): string[] | null {
    const segs = canonicalPath(urlPath).split('/').filter((s) => s !== '');
    if (!segs.every(safeSegment)) return null;
    if (segs.length > 0 && RESERVED_SEGMENTS.has(segs[0]!)) return null;
    return segs;
}

export interface PageWriterOptions extends SiteInfo {
    /** The served web root (dist) the pages are written into. */
    pagesRoot: string;
    log?: (line: string) => void;
}

export interface PagesResult {
    /** album + photo pages written */
    written: number;
    /** stale album + photo pages removed */
    removed: number;
}

/** Writes the pages of the albums it is given and removes those of albums and photos that are gone. */
export class PageWriter {
    /** True when every page must be written: no manifest yet, or the shell / site texts / markup changed. */
    readonly full: boolean;
    private readonly root: string;
    private readonly site: SiteInfo;
    private readonly shell: string;
    private readonly key: string;
    private readonly albums: Map<number, ManifestAlbum>;
    private readonly stale: ManifestAlbum[] = [];
    /** the previous run's redirect pages, as paths without the trailing slash */
    private readonly oldRedirects: string[];
    private readonly log: (line: string) => void;
    private written = 0;

    private constructor(opts: PageWriterOptions, shell: string, key: string, previous: Manifest | null) {
        this.root = path.resolve(opts.pagesRoot);
        this.site = { siteUrl: opts.siteUrl.replace(/\/+$/, ''), siteName: opts.siteName, siteDescription: opts.siteDescription };
        this.shell = shell;
        this.key = key;
        this.log = opts.log ?? (() => {});
        this.full = !previous || previous.key !== key;
        this.albums = new Map(Object.entries(previous?.albums ?? {}).map(([id, a]) => [Number(id), a]));
        this.oldRedirects = previous?.redirects ?? [];
    }

    /**
     * Opens the pages root. The shell is the build's index.html while that is untouched (then it is
     * copied to shell.html), otherwise shell.html. Returns null, with a warning, when there is no
     * usable shell: the run then writes no pages.
     */
    static async open(opts: PageWriterOptions): Promise<PageWriter | null> {
        const root = path.resolve(opts.pagesRoot);
        const log = opts.log ?? (() => {});
        const index = await readIfExists(path.join(root, 'index.html'));
        let shell = await readIfExists(path.join(root, 'shell.html'));
        if (index !== null && !index.includes(GENERATED_MARK)) {
            // a new build was put here: its index.html is the shell from now on
            if (index !== shell) await writeAtomic(path.join(root, 'shell.html'), index);
            shell = index;
        }
        if (shell === null || !isUsableShell(shell)) {
            log(`pages: no usable shell (index.html / shell.html) in ${root}: no pages written`);
            return null;
        }
        const key = createHash('sha256').update(JSON.stringify([PAGES_VERSION, shell, opts.siteUrl, opts.siteName, opts.siteDescription])).digest('hex');
        let previous: Manifest | null = null;
        const raw = await readIfExists(path.join(root, MANIFEST));
        if (raw !== null) {
            try {
                previous = JSON.parse(raw) as Manifest;
            } catch {
                log(`pages: ${MANIFEST} is not valid JSON: writing every page again`);
            }
        }
        return new PageWriter(opts, shell, key, previous);
    }

    /** Whether the album's pages were written by an earlier run (at any path). */
    has(albumId: number): boolean {
        return this.albums.has(albumId);
    }

    private dir(segs: string[]): string {
        const dir = path.join(this.root, ...segs);
        if (dir !== this.root && !dir.startsWith(this.root + path.sep)) throw new Error(`pages: ${dir} is outside ${this.root}`);
        return dir;
    }

    /** Writes the album's page and its photos' pages; removes the pages of photos no longer in it. */
    async writeAlbum(albumId: number, urlPath: string, file: AlbumFile): Promise<void> {
        const segs = albumSegments(urlPath);
        if (segs === null) {
            this.log(`pages: album ${albumId} at ${urlPath} skipped (reserved or unsafe path)`);
            return;
        }
        const dir = this.dir(segs);
        await fs.mkdir(dir, { recursive: true });
        await writeAtomic(path.join(dir, 'index.html'), renderAlbumPage(this.shell, this.site, file, urlPath));
        this.written += 1;
        const photos = photoSlugs(file);
        const slugs: string[] = [];
        for (let i = 0; i < photos.length; i++) {
            const slug = photos[i]!.slug;
            if (!safeSegment(slug)) {
                this.log(`pages: photo ${photos[i]!.photo.id} in album ${albumId} skipped (unsafe slug)`);
                continue;
            }
            try {
                await fs.mkdir(path.join(dir, slug), { recursive: true });
                await writeAtomic(path.join(dir, slug, 'index.html'), renderPhotoPage(this.shell, this.site, file, urlPath, photos, i));
                slugs.push(slug);
                this.written += 1;
            } catch (err) {
                // one bad name must not stop the run (and with it the publishing of the album data)
                this.log(`pages: photo ${photos[i]!.photo.id} in album ${albumId} not written: ${err instanceof Error ? err.message : String(err)}`);
            }
        }
        const previous = this.albums.get(albumId);
        if (previous) this.stale.push(previous); // finish() removes what the new state no longer has
        this.albums.set(albumId, { path: canonicalPath(urlPath), slugs });
    }

    private async removeFile(file: string): Promise<boolean> {
        try {
            await fs.unlink(file);
            return true;
        } catch (err) {
            if ((err as NodeJS.ErrnoException).code === 'ENOENT') return false;
            throw err;
        }
    }

    /** Removes empty directories from `dir` up to (not including) the pages root. */
    private async pruneEmpty(dir: string): Promise<void> {
        for (let d = dir; d !== this.root && d.startsWith(this.root + path.sep); d = path.dirname(d)) {
            try {
                await fs.rmdir(d);
            } catch {
                return; // not empty (or already gone): stop
            }
        }
    }

    /**
     * Redirect pages at the former paths of moved albums and their photos; a path that an album or a
     * photo has now is left alone. Removes the previous run's that are no longer wanted.
     */
    private async writeRedirects(oldPaths: Map<number, string[]>): Promise<string[]> {
        const taken = new Set<string>();
        for (const a of this.albums.values()) {
            taken.add(a.path.replace(/\/$/, ''));
            for (const slug of a.slugs) taken.add(a.path + slug);
        }
        const wanted = new Map<string, string>();
        for (const [id, paths] of oldPaths) {
            const album = this.albums.get(id);
            if (!album) continue;
            for (const old of paths) {
                if (albumSegments(old) === null) continue;
                const add = (from: string, to: string): void => {
                    if (!taken.has(from) && !wanted.has(from)) wanted.set(from, encodePath(to));
                };
                add(old.replace(/\/$/, ''), album.path);
                for (const slug of album.slugs) add(old + slug, album.path + slug);
            }
        }
        for (const from of this.oldRedirects) {
            const segs = albumSegments(from);
            if (wanted.has(from) || taken.has(from) || segs === null || segs.length === 0) continue;
            await this.removeFile(path.join(this.dir(segs), 'index.html'));
            await this.pruneEmpty(this.dir(segs));
        }
        for (const [from, to] of wanted) {
            const dir = this.dir(from.split('/').filter(Boolean));
            await fs.mkdir(dir, { recursive: true });
            await writeAtomic(path.join(dir, 'index.html'), renderRedirectPage(this.site, to));
        }
        return [...wanted.keys()];
    }

    /**
     * After the albums: removes the pages of albums that are no longer exported or moved, and of
     * photos that left their album; writes 404.html and the manifest. `exported` is every exported
     * album id of this run; `oldPaths` the former paths of moved albums, which get redirect pages.
     */
    async finish(exported: Set<number>, oldPaths: Map<number, string[]> = new Map()): Promise<PagesResult> {
        for (const [id, a] of this.albums) {
            if (!exported.has(id)) {
                this.stale.push(a);
                this.albums.delete(id);
            }
        }
        // what the current state has at each path, so a page another album now owns is kept
        const current = new Map<string, Set<string>>();
        for (const a of this.albums.values()) current.set(a.path, new Set(a.slugs));
        let removed = 0;
        for (const old of this.stale) {
            const segs = albumSegments(old.path);
            if (segs === null) continue;
            const dir = this.dir(segs);
            const keep = current.get(old.path);
            for (const slug of old.slugs) {
                // kept: still a photo of the album here, or the name is a sub-album's directory now
                if (keep?.has(slug) || !safeSegment(slug) || current.has(`${old.path}${slug}/`)) continue;
                if (await this.removeFile(path.join(dir, slug, 'index.html'))) removed += 1;
                await this.pruneEmpty(path.join(dir, slug));
            }
            if (!keep && segs.length > 0) {
                if (await this.removeFile(path.join(dir, 'index.html'))) removed += 1;
                await this.pruneEmpty(dir);
            }
        }
        this.stale.length = 0;
        const redirects = await this.writeRedirects(oldPaths);
        if (this.site.siteName === ABOUT_SITE_NAME) {
            for (const page of ABOUT_PAGES) {
                const dir = this.dir(page.path.split('/').filter(Boolean));
                await fs.mkdir(dir, { recursive: true });
                await writeAtomic(path.join(dir, 'index.html'), renderAboutPage(this.shell, this.site, page));
            }
        }
        await writeAtomic(path.join(this.root, '404.html'), renderNotFoundPage(this.shell, this.site));
        const manifest: Manifest = { key: this.key, albums: Object.fromEntries([...this.albums.entries()].map(([id, a]) => [String(id), a])), redirects };
        await writeAtomic(path.join(this.root, MANIFEST), JSON.stringify(manifest));
        return { written: this.written, removed };
    }
}
