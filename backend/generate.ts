/**
 * Generator: the SQLite data master → the static files the SPA reads (FUT-01, Sprint 15 T-04;
 * docs/architecture/data-master.md "Generation contract"). Produces the same files, with the same
 * fields, as the one-shot extractor did (`extract.ts`): `data/<albumId>.json` per exported album,
 * `data/index.json`, `data/legacy.json`, `data/search/index.json`. Thumbnail/resize facts come from
 * the `media` table (Sprint 15 T-05); without a row a photo has no thumbnail size and no resize.
 *
 * An album is exported when it is not hidden, not deleted, has no hidden/deleted ancestor, and has
 * at least one visible photo below it (as the extractor's albumsWithImageDescendants).
 */
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import type { Db } from './db/db.ts';
import type { AlbumFile, AlbumMetadata, BreadcrumbItem, Child } from './types.ts';
import { buildPathsFromPathComponent } from './pathResolution.ts';
import { decodeHtmlEntities } from '../shared/decodeHtmlEntities.ts';
import { Tree, type ItemRow } from './tree.ts';
import { pinnedRank, PINNED_ALBUM_TITLES } from '../shared/albumOrder.ts';
import { updateMedia, type MediaOptions } from './media.ts';
import { canonicalPath, writeSeoFiles, type SitemapEntry } from './seo.ts';
import { fullYearTitle, partyDescriptionAbove } from '../shared/pageTitle.ts';
import { PageWriter, photoPreviewImage, photoSlugs, type PagesResult } from './pages.ts';
import { ABOUT_PAGES, ABOUT_SITE_NAME } from '../shared/aboutPages.ts';

export { Tree, type ItemRow, type MediaRow } from './tree.ts';

const ROOT_ALBUM_CHILD_DESCRIPTION_MAX_WORDS = 20;

function firstPhoto(list: ItemRow[]): ItemRow | null {
    return list.find((c) => c.type === 'photo') ?? null;
}

/** The first visible photo below an album: direct photos first, then sub-albums in order (as the extractor). */
function firstPhotoRecursive(t: Tree, albumId: number): { photo: ItemRow; album: number } | null {
    const kids = t.kids(albumId);
    const p = firstPhoto(kids);
    if (p) return { photo: p, album: albumId };
    for (const c of kids) {
        if (c.type === 'album' && c.path_component !== '') {
            const r = firstPhotoRecursive(t, c.id);
            if (r) return r;
        }
    }
    return null;
}

/** Gallery 2's / the user's chosen highlight when its photo and the albums between are visible. */
function chosenHighlight(t: Tree, albumId: number): { photo: ItemRow; album: number } | null {
    const photoId = t.highlights.get(albumId);
    if (photoId === undefined) return null;
    const photo = t.byId.get(photoId) ?? t.hiddenPhotos.get(photoId);
    if (!photo || photo.type !== 'photo' || !photo.path_component || photo.parent_id === null) return null;
    // the photo must sit in the album or below it
    for (let a = t.byId.get(photo.parent_id); a; a = a.parent_id === null ? undefined : t.byId.get(a.parent_id)) {
        if (a.id === albumId) return { photo, album: photo.parent_id };
        if (!a.path_component) return null;
    }
    return null;
}

function highlightPaths(t: Tree, r: { photo: ItemRow; album: number }): { urlPath: string; thumbnailUrlPath: string } {
    return buildPathsFromPathComponent([...t.g2Chain(r.album), r.photo.path_component], t.thumbPrefix);
}

/** The album's picture for link previews (SEO-04); the root shows its first featured album's. */
function previewImage(t: Tree, albumId: number): string | null {
    const featured = albumId === t.rootId ? t.listed(albumId).filter((c) => c.type === 'album' && c.featured === 1).map((c) => c.id) : [];
    for (const id of [...featured, albumId]) {
        const hl = chosenHighlight(t, id) ?? firstPhotoRecursive(t, id);
        if (!hl) continue;
        const m = t.media.get(hl.photo.id);
        return photoPreviewImage(highlightPaths(t, hl).urlPath, Boolean(m?.resize_at) && !m?.thumb_failed);
    }
    return null;
}

function truncateDescriptionToWords(text: string, maxWords: number): string {
    const words = text.trim().split(/\s+/).filter((w) => w.length > 0);
    if (words.length <= maxWords) return text;
    return words.slice(0, maxWords).join(' ') + '...';
}

/**
 * The Child as sqlUtils.getChildren produced it, before the extractor's additions. `ownerName` is the
 * effective owner (OWNER-01: an album owner override cascades down), passed in by the caller which has
 * the tree.
 */
function baseChild(r: ItemRow, ownerName: string | null): Child {
    const c: Child = {
        id: r.id,
        type: r.type === 'album' ? 'GalleryAlbumItem' : 'GalleryPhotoItem',
        hasChildren: r.type === 'album',
        title: r.title,
        description: r.description,
        pathComponent: r.path_component === '' ? null : r.path_component,
        timestamp: r.event_at,
        width: r.width,
        height: r.height,
        thumb_width: r.thumb_width,
        thumb_height: r.thumb_height,
        ownerName,
        summary: r.summary,
    };
    if (r.order_weight != null) c.order = r.order_weight;
    if (r.view_count != null) c.viewCount = r.view_count;
    // Emit the photographer credit only when it has content, so the public page shows the line only
    // when set (empty/hidden by default; Glitched, 2026-11).
    if (r.photographer != null && r.photographer.trim() !== '') c.photographer = r.photographer;
    if (r.type === 'album' && r.website) c.website = r.website;
    return c;
}

/** Descendant counts of an exported album: visible photos below, and photos + exported albums below. */
function counts(t: Tree, albumId: number, memo: Map<number, { images: number; items: number }>): { images: number; items: number } {
    const hit = memo.get(albumId);
    if (hit) return hit;
    let images = 0, items = 0;
    for (const c of t.listed(albumId)) {
        if (c.type === 'photo') { images += 1; items += 1; }
        else { const sub = counts(t, c.id, memo); images += sub.images; items += 1 + sub.items; }
    }
    const out = { images, items };
    memo.set(albumId, out);
    return out;
}

export interface SearchIndexItem {
    id: number;
    type: 'GalleryAlbumItem' | 'GalleryPhotoItem';
    title: string;
    description?: string;
    parentId?: number;
    pathComponent: string;
    ancestors?: string;
    path?: string;
}

/** Builds one exported album's file (and its children's search entries). */
/**
 * PIN-01: the root album's children, ordered so newly-updated albums rise to the top. Pinned titles
 * (Internationella, Demoparties) stay first in their fixed order; the rest are ordered by the newest day
 * a photo was added below them (`Tree.latestUploadDay`), newest first, with same-day albums (notably the
 * whole import-day archive) keeping their incoming order. `order` is set to the final index so the
 * modern root list's default 'order-asc' sort matches the array order the classic list renders. Root
 * only; also applies the root child-description truncation.
 */
function orderRootChildren(t: Tree, children: Child[]): Child[] {
    const truncated = children.map((c) =>
        c.type === 'GalleryAlbumItem' && c.description != null && c.description.trim().length > 0
            ? { ...c, description: truncateDescriptionToWords(c.description, ROOT_ALBUM_CHILD_DESCRIPTION_MAX_WORDS) }
            : c,
    );
    // FEATURED-01: featured albums keep their normal position here (pins, then recency) and ALSO carry
    // the `featured` flag — the frontend shows them both in a top "Featured" section and in their usual
    // spot in the main list.
    const isPinned = (c: Child): boolean => pinnedRank(c.title) < PINNED_ALBUM_TITLES.length;
    const pinned = truncated.filter(isPinned);
    const rest = truncated
        .filter((c) => !isPinned(c))
        .map((c, i) => ({ c, i, day: t.latestUploadDay(c.id) ?? '' }))
        .sort((a, b) => (a.day === b.day ? a.i - b.i : a.day < b.day ? 1 : -1))
        .map((x) => x.c);
    return [...pinned, ...rest].map((c, i) => ({ ...c, order: i }));
}

export function buildAlbumFile(t: Tree, albumId: number, memo = new Map<number, { images: number; items: number }>()): { file: AlbumFile; search: SearchIndexItem[]; legacyPhotos: Array<[number, number]> } {
    const album = t.byId.get(albumId)!;
    const isRoot = albumId === t.rootId;
    const chain = t.g2Chain(albumId);
    const uipath = t.uipath(albumId);
    const currentPath = t.urlPath(albumId);
    const search: SearchIndexItem[] = [];
    const legacyPhotos: Array<[number, number]> = [];

    const children: Child[] = t.listed(albumId).map((r) => {
        if (r.type === 'photo') {
            legacyPhotos.push([r.id, albumId]);
            const fullChain = [...chain, r.path_component];
            const { urlPath, thumbnailUrlPath } = buildPathsFromPathComponent(fullChain, t.thumbPrefix);
            const m = t.media.get(r.id);
            const thumbFailed = Boolean(m?.thumb_failed);
            const hasThumb = Boolean(m?.thumb_at) && !thumbFailed;
            return {
                ...baseChild(r, t.effectiveOwner(r)),
                thumb_width: hasThumb ? m!.thumb_w : null,
                thumb_height: hasThumb ? m!.thumb_h : null,
                ...(m?.resize_at && !thumbFailed ? { resizeUrlPath: urlPath } : {}),
                ...(thumbFailed ? { thumbnailMissing: true } : {}),
                pathComponent: fullChain.join('/'),
                urlPath,
                thumbnailUrlPath,
                highlightThumbnailUrlPath: thumbnailUrlPath,
            };
        }
        // a sub-album
        const childPath = t.urlPath(r.id);
        const childSkin = t.effectiveSkin(r);
        const childFeatured = r.featured === 1;
        const chosen = chosenHighlight(t, r.id);
        const hl = chosen ?? firstPhotoRecursive(t, r.id);
        const hlPaths = hl ? highlightPaths(t, hl) : null;
        const highlightSpread: { highlightImageUrl?: string; highlightThumbnailUrlPath?: string } = {};
        if (hlPaths) { highlightSpread.highlightImageUrl = hlPaths.urlPath; highlightSpread.highlightThumbnailUrlPath = hlPaths.thumbnailUrlPath; }
        const c = counts(t, r.id, memo);
        const countSpread = { totalDescendantImageCount: c.images, totalDescendantCount: c.items };
        const childCount = t.listed(r.id).length;
        const direct = firstPhoto(t.kids(r.id));
        // The photo whose thumbnail stands for the album: the chosen highlight, else the album's own
        // first photo, else the first photo further down. When its thumbnail could not be made, the
        // album is marked, as the photo itself is, so that a page does not ask for a file that is not there.
        const shown = chosen?.photo ?? direct ?? hl?.photo;
        const missingSpread = shown && t.media.get(shown.id)?.thumb_failed ? { thumbnailMissing: true } : {};
        search.push(searchItem(t, r, albumId, uipath, childPath));
        if (direct) {
            const { thumbnailUrlPath } = buildPathsFromPathComponent([...chain, r.path_component, direct.path_component], t.thumbPrefix);
            // the extractor copied the first photo's Gallery 2 derivative size here, not the generated thumbnail's
            return {
                ...baseChild(r, t.effectiveOwner(r)),
                path: childPath,
                thumbnailPathComponent: [...chain, r.path_component, direct.path_component].join('/'),
                thumbnailPhotoId: direct.id,
                thumbnailWidth: direct.thumb_width,
                thumbnailHeight: direct.thumb_height,
                thumbnailUrlPath: chosen && hlPaths ? hlPaths.thumbnailUrlPath : thumbnailUrlPath,
                ...highlightSpread,
                ...missingSpread,
                ...countSpread,
                childCount,
                ...(childSkin ? { skin: childSkin } : {}),
                ...(childFeatured ? { featured: true } : {}),
            };
        }
        return {
            ...baseChild(r, t.effectiveOwner(r)),
            path: childPath,
            ...(chosen && hlPaths ? { thumbnailUrlPath: hlPaths.thumbnailUrlPath } : {}),
            ...highlightSpread,
            ...missingSpread,
            ...countSpread,
            childCount,
            ...(childSkin ? { skin: childSkin } : {}),
            ...(childFeatured ? { featured: true } : {}),
        };
    });

    const childrenForFile = isRoot ? orderRootChildren(t, children) : children;

    const breadcrumbPath: BreadcrumbItem[] = [...t.ancestors(albumId), album].map((a) => {
        const title = a.id === t.rootId ? 'Home' : (a.title ?? `Album ${a.id}`);
        const searchTitle = a.id === t.rootId ? title : fullYearTitle(title, a.event_at && a.event_at > 0 ? new Date(a.event_at * 1000).getUTCFullYear() : null);
        return { id: a.id, title, path: t.urlPath(a.id), ...(searchTitle !== title ? { searchTitle } : {}) };
    });
    const metadata: AlbumMetadata = {
        albumId,
        albumTitle: album.title,
        albumDescription: album.description,
        albumTimestamp: album.event_at,
        ownerName: t.effectiveOwner(album),
        breadcrumbPath,
    };
    const own = chosenHighlight(t, albumId) ?? firstPhotoRecursive(t, albumId);
    if (own) metadata.highlightImageUrl = highlightPaths(t, own).urlPath;
    const partyDescription = partyDescriptionAbove(breadcrumbPath, [...t.ancestors(albumId), album].map((a) => a.description));
    if (partyDescription) metadata.partyDescription = partyDescription;
    const preview = previewImage(t, albumId);
    if (preview) metadata.previewImage = preview;
    // THEME-ALBUM-01: the album's effective skin (nearest ancestor-or-self), emitted only when set.
    const albumSkin = t.effectiveSkin(album);
    if (albumSkin) metadata.skin = albumSkin;
    if (album.website) metadata.website = album.website;
    if (album.skin != null && album.skin.trim() !== '') metadata.skinOwned = true;
    if (!isRoot) {
        const c = counts(t, albumId, memo);
        metadata.totalDescendantImageCount = c.images;
        metadata.totalDescendantCount = c.items;
    }
    return { file: { metadata, children: childrenForFile }, search, legacyPhotos };
}

function searchItem(t: Tree, album: ItemRow, parentId: number, parentUipath: string[], childPath: string): SearchIndexItem {
    const item: SearchIndexItem = { id: album.id, type: 'GalleryAlbumItem', title: album.title ?? '', pathComponent: album.path_component };
    if (album.description && album.description.trim().length > 0) item.description = album.description;
    item.parentId = parentId;
    if (parentUipath.length > 1) item.ancestors = parentUipath.slice(1).join('/');
    item.path = childPath;
    return item;
}

export interface GenerateAllResult {
    /** album files written */
    albums: number;
    /** album files moved to .removed/ (no longer exported) */
    removed: number;
    pathIndex: Map<string, number>;
    /** Every exported album's path, lastmod and pictures, for sitemap.xml (always complete, even on a changed run). */
    sitemap: SitemapEntry[];
    /** Static HTML pages written / removed (backend/pages.ts); absent when the run had no page writer. */
    pages?: PagesResult;
}

/** Atomic file write: temp file in the same directory, then rename. */
async function writeAtomic(file: string, text: string): Promise<void> {
    const tmp = `${file}.tmp-${process.pid}`;
    await fs.writeFile(tmp, text);
    await fs.rename(tmp, file);
}

/** Whether a path exists (used by the changed run to backfill a missing album page; ROOTCAUSE-01). */
async function fileExists(file: string): Promise<boolean> {
    try {
        await fs.access(file);
        return true;
    } catch {
        return false;
    }
}

/**
 * Writes the static files into `dataDir`. With `onlyAlbums` (the changed-branch run) only those
 * album files are written and album files of albums that stopped being exported are moved to
 * `.removed/`; index.json, legacy.json and the search index are always rebuilt from the whole
 * tree (they are cheap and must stay complete).
 *
 * With `pages` (backend/pages.ts) the static HTML page of each album written here, and of its photos,
 * is written too; every album's when the writer says the shell changed (`pages.full`).
 */
export async function generateAll(db: Db, dataDir: string, now: Date = new Date(), onlyAlbums?: Set<number>, pages?: PageWriter | null): Promise<GenerateAllResult> {
    const t = new Tree(db);
    await fs.mkdir(path.join(dataDir, 'search'), { recursive: true });
    let removed = 0;
    if (onlyAlbums) {
        for (const id of onlyAlbums) {
            if (t.exported.has(id)) continue;
            const file = path.join(dataDir, `${id}.json`);
            try {
                await fs.mkdir(path.join(dataDir, '.removed'), { recursive: true });
                await fs.rename(file, path.join(dataDir, '.removed', `${id}.json`));
                removed += 1;
            } catch (err) {
                if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
            }
        }
    }
    const memo = new Map<number, { images: number; items: number }>();
    const search = new Map<number, SearchIndexItem>();
    const pathIndex = new Map<string, number>();
    const sitemap: SitemapEntry[] = [];
    const legacyAlbums = new Map<string, string>();
    const legacyPhotos = new Map<number, number>();
    const legacyG2 = new Map<number, string>(db.all<{ g2_path: string; item_id: number }>("SELECT g2_path, item_id FROM legacy_paths WHERE g2_path NOT LIKE 'clean:%'").map((r) => [r.item_id, r.g2_path]));
    let albums = 0;
    for (const id of t.exported) {
        const { file, search: s, legacyPhotos: lp } = buildAlbumFile(t, id, memo);
        const dest = path.join(dataDir, `${id}.json`);
        // A changed run writes the dirty albums' files; index.json below always lists every exported
        // album, so an exported album that is NOT dirty but has NO file on disk (e.g. just unhidden, or
        // it was dirty while hidden so its page was never written, or it was waiting out the settle
        // window on an earlier run) would be listed in the index with no page behind it — a 404
        // (ROOTCAUSE-01). Write it too, so the index never references a missing page.
        const write = !onlyAlbums || onlyAlbums.has(id) || !(await fileExists(dest));
        if (pages && (write || pages.full || !pages.has(id))) await pages.writeAlbum(id, t.urlPath(id), file);
        if (write) {
            await writeAtomic(dest, JSON.stringify(file, null, 2));
            albums += 1;
            // the album has been public: its URL segment is locked from now on (invariant 4)
            db.run('UPDATE items SET url_locked_at = ? WHERE id = ? AND url_locked_at IS NULL', now.toISOString(), id);
        }
        for (const item of s) search.set(item.id, item);
        for (const [photo, album] of lp) legacyPhotos.set(photo, album);
        const p = t.urlPath(id);
        pathIndex.set(p, id);
        // sitemap lastmod: the album's event date (stable, meaningful for an archive); omitted when unknown
        const ev = t.byId.get(id)?.event_at ?? null;
        const lastmod = ev && ev > 0 ? new Date(ev * 1000).toISOString().slice(0, 10) : undefined;
        const images = sitemapImages(file);
        sitemap.push({ path: p, ...(lastmod ? { lastmod } : {}), ...(images.length > 0 ? { images } : {}) });
        legacyAlbums.set(legacyG2.get(id) ?? t.g2Chain(id).join('/'), p);
    }
    if (db.setting('site_name') === ABOUT_SITE_NAME) for (const page of ABOUT_PAGES) sitemap.push({ path: page.path });
    const items = [...search.values()].sort((a, b) => a.id - b.id);
    await writeAtomic(path.join(dataDir, 'search', 'index.json'), JSON.stringify({ version: 1, generatedAt: now.toISOString(), itemCount: items.length, items }, null, 2));
    const rootTs = db.setting('root_timestamp');
    const indexData = {
        rootAlbumId: t.rootId,
        rootAlbumFile: `${t.rootId}.json`,
        siteName: db.setting('site_name'),
        siteDescription: siteDescription(db),
        generatedAt: now.toISOString(),
        pathIndex: Object.fromEntries([...pathIndex.entries()]),
        metadata: {
            rootAlbumId: t.rootId,
            rootAlbumTitle: db.setting('site_name'),
            rootAlbumDescription: db.setting('site_description'),
            rootAlbumTimestamp: rootTs === null ? null : Number(rootTs),
        },
    };
    await writeAtomic(path.join(dataDir, 'index.json'), JSON.stringify(indexData, null, 2));
    await writeAtomic(path.join(dataDir, 'legacy.json'), JSON.stringify({ albums: Object.fromEntries(legacyAlbums), photoAlbum: Object.fromEntries(legacyPhotos) }));
    const pagesResult = pages ? await pages.finish(t.exported, oldAlbumPaths(db, t)) : undefined;
    return { albums, removed, pathIndex, sitemap, ...(pagesResult ? { pages: pagesResult } : {}) };
}

/**
 * The pictures an album page shows, for the sitemap: each of the album's own photos, as the same
 * file its photo page offers as preview (the 1024px copy, else the original).
 *
 * An album that holds only sub-albums lists nothing. Its highlight is not used, because a
 * highlight may be a hidden photo (it may be shown as the album's picture, but a sitemap entry
 * asks a search engine to index the file), and a highlight that is not hidden is already listed
 * with the album it belongs to.
 */
export function sitemapImages(file: AlbumFile): string[] {
    return photoSlugs(file)
        .filter(({ photo }) => Boolean(photo.urlPath))
        .map(({ photo }) => photoPreviewImage(photo.urlPath!, Boolean(photo.resizeUrlPath)));
}

/** The site description as index.json carries it (the override setting wins). */
function siteDescription(db: Db): string {
    const override = db.setting('site_description_override');
    return decodeHtmlEntities(override && override.trim() ? override.trim() : (db.setting('site_description') ?? ''));
}

/**
 * The former public paths of the exported albums (URL-03): `legacy_paths` rows `clean:/old/path/`, written
 * when an admin changes the address of a published album, and the same change seen from every album
 * below it. The present path is not among them.
 */
export function oldAlbumPaths(db: Db, t: Tree): Map<number, string[]> {
    const recorded = new Map<number, string[]>();
    for (const r of db.all<{ p: string; item_id: number }>("SELECT substr(g2_path, 7) AS p, item_id FROM legacy_paths WHERE g2_path LIKE 'clean:%' ORDER BY g2_path")) {
        recorded.set(r.item_id, [...(recorded.get(r.item_id) ?? []), r.p]);
    }
    const out = new Map<number, string[]>();
    if (recorded.size === 0) return out;
    const memo = new Map<number, Set<string>>();
    // every path the album has had, the present one included
    const all = (id: number): Set<string> => {
        const known = memo.get(id);
        if (known) return known;
        const paths = new Set([canonicalPath(t.urlPath(id))]);
        memo.set(id, paths);
        if (id === t.rootId) return paths;
        const row = t.byId.get(id)!;
        const own = recorded.get(id) ?? [];
        const segments = new Set([row.url_segment, ...own.map((p) => p.split('/').filter(Boolean).pop() ?? '')].filter(Boolean));
        for (const parent of all(row.parent_id!)) for (const s of segments) paths.add(`${parent}${s}/`);
        for (const p of own) paths.add(canonicalPath(p));
        return paths;
    };
    for (const id of t.exported) {
        const now = canonicalPath(t.urlPath(id));
        const old = [...all(id)].filter((p) => p !== now);
        if (old.length > 0) out.set(id, old);
    }
    return out;
}

/**
 * The page writer for a run, or null when static pages are off (`pagesRoot` or `siteUrl` not set in
 * config.json) or the pages root has no usable shell.
 */
export async function openPages(db: Db, config: import('./types.ts').Config, projectRoot: string, log?: (l: string) => void, pagesRootOverride?: string): Promise<PageWriter | null> {
    const root = pagesRootOverride ?? config.pagesRoot;
    if (!root || !config.siteUrl) return null;
    return PageWriter.open({
        pagesRoot: path.resolve(projectRoot, root),
        siteUrl: config.siteUrl,
        siteName: db.setting('site_name') ?? '',
        siteDescription: siteDescription(db),
        log,
    });
}

/**
 * Writes every album's and photo's static page from the database, without touching the data files
 * or the database. For a new frontend build (`generate.ts pages --pages-root <dist.new>`, before the
 * swap) and for a run that finds the shell changed while nothing is dirty.
 */
export async function writeAllPages(db: Db, pages: PageWriter): Promise<PagesResult> {
    const t = new Tree(db);
    const memo = new Map<number, { images: number; items: number }>();
    for (const id of t.exported) await pages.writeAlbum(id, t.urlPath(id), buildAlbumFile(t, id, memo).file);
    return pages.finish(t.exported, oldAlbumPaths(db, t));
}

/**
 * Folds the view counter's pending counts into the items (FUT-01 decision: counters keep counting);
 * the update trigger marks the albums dirty, so the next changed run shows the new numbers.
 * Returns the number of items updated.
 */
export function foldViewCounts(db: Db): number {
    return db.transaction(() => {
        const n = db.run(`UPDATE items SET view_count = COALESCE(view_count, 0) + (SELECT pending FROM view_counts v WHERE v.item_id = items.id)
            WHERE id IN (SELECT item_id FROM view_counts WHERE pending > 0)`).changes;
        db.run("UPDATE view_counts SET pending = 0, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE pending > 0");
        return n;
    });
}

/** The dirty albums plus every ancestor up to the root (counts and highlights change up the chain). */
export function dirtyWithAncestors(db: Db, ids?: number[]): Set<number> {
    const dirty = ids ?? db.all<{ album_id: number }>('SELECT album_id FROM dirty_albums').map((r) => r.album_id);
    const out = new Set<number>();
    for (const id of dirty) {
        let cur: number | null = id;
        while (cur !== null && !out.has(cur)) {
            out.add(cur);
            const row: { parent_id: number | null } | undefined = db.get<{ parent_id: number | null }>('SELECT parent_id FROM items WHERE id = ?', cur);
            cur = row ? row.parent_id : null;
        }
    }
    return out;
}

/**
 * The changed-branch run: derivatives for the dirty albums' photos, their album files (+ancestors),
 * the always-complete index/legacy/search files, then the dirty rows that existed at the start are
 * cleared and the run recorded, in one transaction. Returns null when nothing was dirty.
 */
export interface ChangedOptions {
    /**
     * Operator, 2026-10-26: publish only albums whose last change (the album row or any child) is
     * older than this, so a finished album goes out while someone keeps working on another one.
     * 0 = everything dirty (the nightly run, "Publish now").
     */
    settleMs?: number;
}

export async function generateChanged(db: Db, dataDir: string, media?: Omit<MediaOptions, 'albumIds'>, now: Date = new Date(), opts: ChangedOptions = {}, pages?: PageWriter | null): Promise<(GenerateAllResult & { dirty: number; waiting: number }) | null> {
    const settle = opts.settleMs ?? 0;
    const cutoff = new Date(now.getTime() - settle).toISOString();
    const all = db.all<{ album_id: number; since: string }>('SELECT album_id, since FROM dirty_albums');
    const dirtyRows = settle > 0
        ? all.filter((r) => !db.get('SELECT 1 FROM items i WHERE (i.id = ? OR i.parent_id = ?) AND i.changed_at > ?', r.album_id, r.album_id, cutoff))
        : all;
    const waiting = all.length - dirtyRows.length;
    if (dirtyRows.length === 0) {
        // nothing to publish, but a new frontend build (another shell) still needs its pages
        if (pages?.full) await writeAllPages(db, pages);
        return null;
    }
    const albums = dirtyWithAncestors(db, dirtyRows.map((r) => r.album_id));
    const runId = db.run("INSERT INTO generation_runs (mode, started_at, albums) VALUES ('changed', ?, ?)", now.toISOString(), albums.size).lastInsertRowid;
    if (media) await updateMedia(db, { ...media, albumIds: albums });
    const result = await generateAll(db, dataDir, now, albums, pages);
    db.transaction(() => {
        for (const r of dirtyRows) db.run('DELETE FROM dirty_albums WHERE album_id = ? AND since = ?', r.album_id, r.since);
        db.run('UPDATE generation_runs SET finished_at = ?, ok = 1 WHERE id = ?', new Date().toISOString(), runId);
    });
    return { ...result, dirty: dirtyRows.length, waiting };
}

/** The paths and image options a run needs, from config.json (relative to the project root). */
export function runtimePaths(config: import('./types.ts').Config, projectRoot: string, log?: (l: string) => void): {
    dataDir: string; albumsRoot: string; publishedRoot: string; webRoot: string; media: MediaOptions;
} {
    const albumsRoot = path.join(projectRoot, config.albumsRoot ?? 'frontend/public/g2data/albums');
    return {
        dataDir: path.join(projectRoot, 'data'),
        albumsRoot,
        publishedRoot: path.join(projectRoot, config.publishedAlbumsRoot ?? 'frontend/public/g2data/published'),
        webRoot: path.resolve(projectRoot, config.webRoot ?? 'frontend/dist'),
        media: {
            albumsRoot,
            thumbnailsRoot: path.join(projectRoot, config.thumbnailsRoot ?? 'frontend/public/g2data/thumbnails'),
            resizedRoot: path.join(projectRoot, config.resizedRoot ?? 'frontend/public/g2data/resized'),
            thumbOptions: { maxWidth: config.thumbnailMaxWidth ?? 400, maxHeight: config.thumbnailMaxHeight ?? 400, quality: config.thumbnailQuality ?? 80 },
            resizeOptions: { maxWidth: config.resizeMaxSize ?? 1024, maxHeight: config.resizeMaxSize ?? 1024, quality: config.resizeQuality ?? 85 },
            ...(config.upscaleMinSize ? { upscale: { minSize: config.upscaleMinSize, quality: config.resizeQuality ?? 85 } } : {}),
            concurrency: config.thumbnailConcurrency ?? 5,
            log,
        },
    };
}

/** What the admin service runs after a change: the changed branches, then the published link tree. */
export async function regenerateChanged(db: Db, config: import('./types.ts').Config, projectRoot: string, log?: (l: string) => void, opts: ChangedOptions = {}): Promise<{ dirty: number; waiting: number } | null> {
    const { publishImages } = await import('./publishImages.ts');
    const p = runtimePaths(config, projectRoot, log);
    const r = await generateChanged(db, p.dataDir, p.media, new Date(), opts, await openPages(db, config, projectRoot, log));
    if (r) await publishImages(p.dataDir, p.albumsRoot, p.publishedRoot);
    // sitemap.xml / robots.txt always list every exported album; refresh them when anything changed
    if (r && config.siteUrl) await writeSeoFiles(p.webRoot, config.siteUrl, r.sitemap);
    return r ? { dirty: r.dirty, waiting: r.waiting } : null;
}

// CLI: node --no-warnings=ExperimentalWarning generate.ts --all | --changed | --fold-views | images | pages [--db <file>] [--no-images] [--no-publish] [--pages-root <dir>]
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
    const [{ openDb }, { publishImages }, { runStamp, prepareStagingDir, promoteStagingDir }, fsSync] = await Promise.all([
        import('./db/db.ts'), import('./publishImages.ts'), import('./outputDir.ts'), import('node:fs'),
    ]);
    const args = process.argv.slice(2);
    const mode = args.find((a) => a === '--all' || a === '--changed' || a === 'images' || a === 'pages' || a === '--fold-views');
    if (!mode) {
        console.error('usage: generate.ts --all | --changed | --fold-views | images | pages [--db <file>] [--no-images] [--no-publish] [--pages-root <dir>]');
        process.exit(2);
    }
    const projectRoot = path.join(import.meta.dirname, '..');
    const config = JSON.parse(fsSync.readFileSync(path.join(import.meta.dirname, 'config.json'), 'utf-8')) as import('./types.ts').Config;
    const dbFile = args.includes('--db') ? args[args.indexOf('--db') + 1]! : (process.env.GALLERY_DB ?? path.join(import.meta.dirname, 'db', 'gallery.sqlite'));
    const db = openDb(dbFile);
    const { dataDir, albumsRoot, publishedRoot, webRoot, media } = runtimePaths(config, projectRoot, (l) => console.warn(l));
    const writeSeo = async (entries: SitemapEntry[]): Promise<void> => {
        if (!config.siteUrl) {
            console.warn('siteUrl not set in config.json: skipping sitemap.xml / robots.txt');
            return;
        }
        const { sitemapUrls, sitemapImages: pictures } = await writeSeoFiles(webRoot, config.siteUrl, entries);
        console.log(`seo: wrote sitemap.xml (${sitemapUrls} urls, ${pictures} pictures) + robots.txt to ${webRoot}`);
    };
    const pagesRootArg = args.includes('--pages-root') ? args[args.indexOf('--pages-root') + 1] : undefined;
    const pageWriter = (): Promise<PageWriter | null> => openPages(db, config, projectRoot, (l) => console.warn(l), pagesRootArg);
    const logPages = (r?: PagesResult): void => { if (r) console.log(`pages: ${r.written} written, ${r.removed} removed`); };
    const t0 = Date.now();
    try {
        if (mode === 'pages') {
            // static HTML only (a new frontend build, before its swap): no data files, no database writes
            const pages = await pageWriter();
            if (!pages) {
                console.error('pages: nothing written (set pagesRoot + siteUrl in config.json or pass --pages-root; the directory needs the built index.html)');
                process.exitCode = 1;
            } else logPages(await writeAllPages(db, pages));
        } else if (mode === 'images') {
            const r = await updateMedia(db, media);
            console.log('media:', r);
        } else if (mode === '--all') {
            const stamp = runStamp();
            const runId = db.run("INSERT INTO generation_runs (mode, started_at) VALUES ('all', ?)", new Date().toISOString()).lastInsertRowid;
            if (!args.includes('--no-images')) console.log('media:', await updateMedia(db, media));
            const staging = await prepareStagingDir(dataDir, stamp);
            const r = await generateAll(db, staging, undefined, undefined, await pageWriter());
            logPages(r.pages);
            const previous = await promoteStagingDir(dataDir, staging, stamp);
            db.transaction(() => {
                db.run('DELETE FROM dirty_albums');
                db.run('UPDATE generation_runs SET finished_at = ?, ok = 1, albums = ? WHERE id = ?', new Date().toISOString(), r.albums, runId);
            });
            console.log(`generated ${r.albums} albums into ${dataDir}${previous ? ` (previous kept as ${previous})` : ''}`);
            await writeSeo(r.sitemap);
        } else {
            if (mode === '--fold-views') console.log(`view counts folded into ${foldViewCounts(db)} items`);
            const r = await generateChanged(db, dataDir, args.includes('--no-images') ? undefined : media, undefined, undefined, await pageWriter());
            logPages(r?.pages);
            console.log(r ? `changed: ${r.dirty} dirty albums -> ${r.albums} files written, ${r.removed} removed` : 'nothing changed');
            if (r) await writeSeo(r.sitemap);
        }
        if (mode !== 'images' && mode !== 'pages' && !args.includes('--no-publish')) {
            const p = await publishImages(dataDir, albumsRoot, publishedRoot);
            console.log(`published ${p.linked} images${p.unchanged ? ' (tree unchanged)' : p.previous ? ` (previous tree kept as ${p.previous}, older ones pruned)` : ''}${p.missing.length ? `, ${p.missing.length} missing` : ''}`);
        }
        console.log(`done in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    } finally {
        db.close();
    }
}
