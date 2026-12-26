/**
 * Equivalence test (Sprint 15 T-04): the one-shot extractor over the fake Gallery 2 tree versus
 * import → SQLite → generateAll, file by file. Thumbnail generation off on both sides (T-05 adds it).
 */
import assert from 'assert';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { runExtraction } from './extract.ts';
import { importG2 } from './importG2.ts';
import { generateAll, writeAllPages } from './generate.ts';
import { ABOUT_PAGES } from '../shared/aboutPages.ts';
import { PageWriter, GENERATED_MARK, renderAlbumPage } from './pages.ts';
import { buildSitemap, canonicalPath } from './seo.ts';
import { getPhotoSlug } from '../shared/photoSlug.ts';
import { updateMedia } from './media.ts';
import sharp from 'sharp';
import { openDb } from './db/db.ts';
import { fakeSql, TREE_CONFIG, writeImages } from './fakeGallery.ts';
import type { Config } from './types.ts';
import { homeTitle, pageTitle, partyIndex } from '../shared/pageTitle.ts';

async function readJson(p: string): Promise<any> {
    return JSON.parse(await fs.readFile(p, 'utf-8'));
}

/** PIN-01: drop the `order` field from an album file's children (root-file equivalence, see below). */
function stripChildOrder(file: { children?: Array<Record<string, unknown>> }): void {
    if (Array.isArray(file.children)) for (const c of file.children) delete c.order;
}

function sortKeys(v: unknown): unknown {
    if (Array.isArray(v)) return v.map(sortKeys);
    if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, sortKeys((v as Record<string, unknown>)[k])]));
    return v;
}

async function run(): Promise<void> {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'generate-'));
    const quiet = { log: console.log, warn: console.warn };
    console.log = () => {};
    console.warn = () => {};
    try {
        const config = { ...TREE_CONFIG, skipThumbnailGeneration: true } as Config;
        const ext = await runExtraction({ sql: fakeSql, config, projectRoot: tmp, verify: false });
        assert.strictEqual(ext.ok, true);
        const expected = path.join(tmp, 'data');

        const db = openDb();
        await importG2({ sql: fakeSql, config, db });
        db.setSetting('album_sort', 'position'); // the extractor's order, for the equivalence
        const out = path.join(tmp, 'gen');
        const r = await generateAll(db, out, new Date('2026-10-26T12:00:00.000Z'));

        const expectedFiles = (await fs.readdir(expected)).filter((f) => f.endsWith('.json')).sort();
        const gotFiles = (await fs.readdir(out)).filter((f) => f.endsWith('.json')).sort();
        assert.deepStrictEqual(gotFiles, expectedFiles, 'same set of files');
        assert.strictEqual(r.albums, expectedFiles.length - 2, 'album files + index + legacy');
        for (const f of expectedFiles) {
            const a = await readJson(path.join(expected, f));
            const b = await readJson(path.join(out, f));
            if (f === 'index.json') { delete a.generatedAt; delete b.generatedAt; }
            // PIN-01 (Sprint 21): the root album's children carry an `order` reflecting recency ordering
            // (and their recency sort), which the legacy extractor predates. Compare the root album file
            // modulo that field; pin01.test.ts covers the ordering itself.
            if (f === '7.json') { stripChildOrder(a); stripChildOrder(b); }
            if (b.metadata) delete b.metadata.previewImage; // newer than the extractor (SEO-04); the page test below covers it
            assert.deepStrictEqual(sortKeys(b), sortKeys(a), `${f} differs`);
        }
        // The LAN party's description reaches the albums below the party (for the description of a shared photo
        // link), and only those: give one party a description, generate again, and read the files.
        {
            const files = await Promise.all(gotFiles.filter((f) => /^\d+\.json$/.test(f)).map((f) => readJson(path.join(out, f))));
            assert.ok(files.every((f) => !('partyDescription' in f.metadata)), 'no party in the made-up gallery has a description yet');
            const below = files.find((f) => f.metadata.breadcrumbPath.length >= 3 && partyIndex(f.metadata.breadcrumbPath) < f.metadata.breadcrumbPath.length - 1);
            assert.ok(below, 'the made-up gallery has an album below its party');
            const trail = below.metadata.breadcrumbPath as Array<{ id: number }>;
            const partyId = trail[partyIndex(below.metadata.breadcrumbPath)]!.id;
            db.run('UPDATE items SET description = ? WHERE id = ?', 'Partyt i [b]Elmia[/b]', partyId);
            const out2 = path.join(tmp, 'gen-party');
            await generateAll(db, out2, new Date('2026-10-26T12:00:00.000Z'));
            assert.strictEqual((await readJson(path.join(out2, `${below.metadata.albumId}.json`))).metadata.partyDescription, 'Partyt i [b]Elmia[/b]', 'as stored; the page makes it plain text');
            const party = await readJson(path.join(out2, `${partyId}.json`));
            assert.ok(!('partyDescription' in party.metadata), 'the party itself has the text as its own description');
            assert.strictEqual(party.metadata.albumDescription, 'Partyt i [b]Elmia[/b]');
            const root = await readJson(path.join(out2, `${trail[0]!.id}.json`));
            assert.ok(!('partyDescription' in root.metadata), 'the root has no party');
            db.run('UPDATE items SET description = NULL WHERE id = ?', partyId);
        }

        const sa = await readJson(path.join(expected, 'search', 'index.json'));
        const sb = await readJson(path.join(out, 'search', 'index.json'));
        delete sa.generatedAt; delete sb.generatedAt;
        sa.items.sort((x: { id: number }, y: { id: number }) => x.id - y.id);
        assert.deepStrictEqual(sortKeys(sb), sortKeys(sa), 'search index differs');

        // key order inside an album file is the extractor's too (byte-for-byte on the fake tree)
        for (const f of expectedFiles) {
            // 7.json: PIN-01 adds the root children's `order` field, so it is no longer byte-identical
            // to the extractor's root file (compared structurally above instead).
            if (f === 'index.json' || f === 'legacy.json' || f === '7.json') continue;
            assert.strictEqual((await fs.readFile(path.join(out, f), 'utf-8')).replace(/\s*"previewImage": ?"[^"]*",/, ''), await fs.readFile(path.join(expected, f), 'utf-8'), `${f} not byte-identical`);
        }
        // album_sort 'title' (default): sub-albums alphabetically before the photos (Swedish collation, numbers in order)
        db.setSetting('album_sort', 'title');
        const sorted = path.join(tmp, 'sorted');
        await generateAll(db, sorted, new Date('2026-10-26T12:00:00.000Z'));
        const dh = await readJson(path.join(sorted, '10.json'));
        assert.deepStrictEqual(dh.children.map((c: { title: string | null; type: string }) => c.title), ['', 'image', 'Lördag', 'Lördag'], 'albums A–Ö first (an empty title sorts first)');

        // photographer (Glitched): emitted on the photo only when it has content
        db.run("UPDATE items SET photographer = 'Lena Foto' WHERE id = 101");
        const withPh = path.join(tmp, 'withph');
        await generateAll(db, withPh, new Date('2026-10-26T12:00:00.000Z'));
        assert.strictEqual((await readJson(path.join(withPh, '11.json'))).children.find((c: { id: number }) => c.id === 101).photographer, 'Lena Foto', 'emitted when set');
        db.run("UPDATE items SET photographer = '   ' WHERE id = 101");
        const noPh = path.join(tmp, 'noph');
        await generateAll(db, noPh, new Date('2026-10-26T12:00:00.000Z'));
        assert.strictEqual('photographer' in (await readJson(path.join(noPh, '11.json'))).children.find((c: { id: number }) => c.id === 101), false, 'omitted when empty/whitespace');

        // owner override (OWNER-01): set on album 10 cascades to its whole subtree (photo 101 is under
        // album 11 under album 10) and to the album's own metadata, trimmed.
        db.run("UPDATE items SET owner_override = '  Glitched ' WHERE id = 10");
        const ownOv = path.join(tmp, 'ownerov');
        await generateAll(db, ownOv, new Date('2026-10-26T12:00:00.000Z'));
        assert.strictEqual((await readJson(path.join(ownOv, '10.json'))).metadata.ownerName, 'Glitched', 'album metadata uses the override');
        assert.strictEqual((await readJson(path.join(ownOv, '11.json'))).children.find((c: { id: number }) => c.id === 101).ownerName, 'Glitched', 'cascades to a descendant photo');
        // a photo's own override (OWNER-02, bulk-settable) wins over the album cascade
        db.run("UPDATE items SET owner_override = 'Anton' WHERE id = 101");
        const photoOv = path.join(tmp, 'photoov');
        await generateAll(db, photoOv, new Date('2026-10-26T12:00:00.000Z'));
        assert.strictEqual((await readJson(path.join(photoOv, '11.json'))).children.find((c: { id: number }) => c.id === 101).ownerName, 'Anton', 'the photo override wins over the album override');
        db.run('UPDATE items SET owner_override = NULL WHERE id IN (10, 101)');

        // ROOTCAUSE-01: a changed run must never leave the index referencing an album with no page. Even
        // when an exported album is not in the dirty set, if it has no file on disk yet (e.g. it was just
        // unhidden) the run backfills it, so every pathIndex entry has a file.
        const rc = path.join(tmp, 'rootcause');
        await generateAll(db, rc, new Date('2026-10-26T12:00:00.000Z'), new Set([10])); // only album 10 "dirty"
        const rcIndex = await readJson(path.join(rc, 'index.json'));
        for (const id of Object.values(rcIndex.pathIndex) as number[]) {
            assert.ok((await readJson(path.join(rc, `${id}.json`))).metadata, `index lists ${id} but has no page`);
        }
        assert.ok((await readJson(path.join(rc, '11.json'))).metadata, 'album 11 backfilled though not in the dirty set');

        // Static pages (SEO, 2026-12-03): every album and photo URL has its own HTML file in the web
        // root, with its own <title> and a canonical link that is exactly its sitemap <loc>.
        const web = path.join(tmp, 'web');
        await fs.mkdir(web);
        const SHELL = '<!DOCTYPE html>\n<html lang="sv">\n  <head>\n    <title>shell title</title>\n    <script type="module" src="/assets/js/index-AAA.js"></script>\n    <meta name="description" content="shell text">\n  </head>\n  <body>\n    <div id="root"></div>\n  </body>\n</html>\n';
        await fs.writeFile(path.join(web, 'index.html'), SHELL);
        const site = { pagesRoot: web, siteUrl: 'https://lanbilder.se', siteName: 'lanbilder.se', siteDescription: 'Alla [b]bilder[/b]' };
        // The start page title: the operator's wording for lanbilder.se, any other site keeps its name.
        assert.strictEqual(homeTitle('lanbilder.se'), 'lanbilder.se: världens största samling lanparty-bilder');
        assert.strictEqual(homeTitle(' Lanbilder.SE '), 'lanbilder.se: världens största samling lanparty-bilder', 'the name is compared without case and outer spaces');
        assert.strictEqual(homeTitle('Gallery'), 'Gallery', 'another site: its own name');
        assert.strictEqual(homeTitle(''), '', 'no name: nothing invented');
        assert.strictEqual(homeTitle('  My   Gallery '), 'My Gallery', 'another site\'s name is tidied as every other title part is');
        assert.strictEqual(pageTitle({ siteName: 'Gallery', albumTitle: 'Gallery', breadcrumb: [{ title: 'Home' }] }), 'Gallery', 'the root album of another site');
        assert.strictEqual(pageTitle({ siteName: 'lanbilder.se', albumTitle: null, breadcrumb: [{ title: 'Home' }], photoTitle: 'IMG_1', isPhoto: true }), 'IMG_1 - lanbilder.se', 'a photo in the root album keeps the short site name');
        assert.strictEqual(pageTitle({ siteName: 'lanbilder.se', albumTitle: null, breadcrumb: null }), 'lanbilder.se', 'a page without an album (search, not found): the site name');
        const titleOf = (html: string): string => /<title>([^<]*)<\/title>/.exec(html)![1]!;
        const canonicalOf = (html: string): string | null => /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1] ?? null;
        const ogOf = (html: string, key: string): string | null => new RegExp(`<meta property="og:${key}" content="([^"]*)"`).exec(html)?.[1] ?? null;
        const pageFile = (p: string): string => path.join(web, ...canonicalPath(p).split('/').filter(Boolean), 'index.html');
        const pw = await PageWriter.open(site);
        assert.ok(pw && pw.full, 'first run: every page');
        const pg = path.join(tmp, 'pg');
        const rp = await generateAll(db, pg, new Date('2026-10-26T12:00:00.000Z'), undefined, pw);
        assert.strictEqual(await fs.readFile(path.join(web, 'shell.html'), 'utf-8'), SHELL, 'the untouched shell is kept as shell.html');
        const pgIndex = await readJson(path.join(pg, 'index.json'));
        // Bad path for the slogan: another site's start page is shared under its own name, and a site
        // without a name gets an empty og:title, never lanbilder.se's slogan.
        const rootFile = await readJson(path.join(pg, `${pgIndex.rootAlbumId}.json`));
        const otherSite = { siteUrl: 'https://example.org', siteName: '  My   Gallery ', siteDescription: '' };
        assert.strictEqual(ogOf(renderAlbumPage(SHELL, otherSite, rootFile, '/'), 'title'), 'My Gallery');
        assert.strictEqual(ogOf(renderAlbumPage(SHELL, { ...otherSite, siteName: '' }, rootFile, '/'), 'title'), '');
        // "Om lanbilder" and the press page (PAGE-01): own title, canonical and text in the raw HTML
        for (const page of ABOUT_PAGES) {
            const html = await fs.readFile(pageFile(page.path), 'utf-8');
            assert.strictEqual(titleOf(html), `${page.title} - lanbilder.se`);
            assert.strictEqual(canonicalOf(html), `https://lanbilder.se${page.path}`);
            for (const b of page.blocks) if (b.type === 'h2') assert.ok(html.includes(`<h2>${b.text}</h2>`), b.text);
        }
        const canonicals = new Set<string>();
        let photoPages = 0;
        const seenLabels = new Set<string>();
        const ogImages = new Map<string, string[]>();
        for (const [p, id] of Object.entries(pgIndex.pathIndex) as Array<[string, number]>) {
            const html = await fs.readFile(pageFile(p), 'utf-8');
            const file = await readJson(path.join(pg, `${id}.json`));
            const albumTitle = file.metadata.albumTitle?.trim() ?? '';
            const trail = file.metadata.breadcrumbPath as Array<{ title: string; searchTitle?: string }>;
            // the names a title uses: the one with the full year where the album file has one (SEO-12)
            const searchName = (c: { title: string; searchTitle?: string } | undefined): string => (c ? (c.searchTitle ?? c.title).trim() : '');
            const own = p === '/' ? '' : searchName(trail[trail.length - 1]);
            const parent = trail.length > 2 ? searchName(trail[trail.length - 2]) : '';
            // the event above the parent: the first album from the top with a number in its name
            const event = searchName(trail.slice(1, -2).find((c) => /\d/.test(searchName(c))));
            const titleFrom = (...parts: string[]): string => [...parts.filter((t, i) => t !== '' && t !== parts[i - 1]), 'lanbilder.se'].join(' - ');
            const expectedTitle = p === '/' ? 'lanbilder.se: världens största samling lanparty-bilder' : titleFrom(own === '' || own.toLowerCase().includes('bilder') ? own : `${own}: bilder`, own === parent ? '' : parent, event);
            assert.strictEqual(titleOf(html), expectedTitle, `title of ${p}`);
            // The title of a shared link (og:title): the start page carries the slogan like its <title>, an album its own name.
            assert.strictEqual(ogOf(html, 'title'), p === '/' ? 'lanbilder.se: världens största samling lanparty-bilder' : albumTitle || 'lanbilder.se', `og:title of ${p}`);
            assert.strictEqual(ogOf(html, 'site_name'), 'lanbilder.se', `og:site_name of ${p}: always the plain site name`);
            if (p === '/') assert.ok(html.includes('<h1>lanbilder.se</h1>'), 'the start page heading stays the site name');
            const canonical = canonicalOf(html);
            assert.strictEqual(canonical, `https://lanbilder.se${canonicalPath(p)}`, `canonical of ${p}: the apex, one trailing slash`);
            canonicals.add(canonical!);
            assert.ok(html.includes('<script type="module" src="/assets/js/index-AAA.js"></script>'), 'the shell\'s scripts stay');
            assert.ok(html.includes(GENERATED_MARK));
            // link previews (SEO-04): the album's picture; a photo page is previewed as that photo
            assert.strictEqual(ogOf(html, 'image'), file.metadata.previewImage ? `https://lanbilder.se${file.metadata.previewImage}` : null, `og:image of ${p}`);
            assert.strictEqual(html.includes('<meta name="twitter:card" content="summary_large_image"'), Boolean(file.metadata.previewImage));
            assert.strictEqual(ogOf(html, 'url'), canonical);
            assert.ok(!html.includes('shell text'), 'the shell description is replaced');
            const photosOnly = file.children.filter((x: { type: string }) => x.type === 'GalleryPhotoItem');
            for (const c of file.children) {
                if (c.type === 'GalleryAlbumItem') {
                    assert.ok(html.includes(`<a href="${canonicalPath(c.path)}">`), `${p} links to sub-album ${c.path}`);
                } else {
                    const slug = getPhotoSlug(c);
                    assert.ok(html.includes(`<a href="${canonicalPath(p)}${slug}">`), `${p} links to photo ${slug}`);
                    const photoHtml = await fs.readFile(path.join(path.dirname(pageFile(p)), slug, 'index.html'), 'utf-8');
                    const baseName = (c.pathComponent ?? '').split('/').pop() ?? '';
                    const fileName = baseName.replace(/\.[^.]*$/, '');
                    const squash = (s: string): string => s.toLowerCase().replace(/[^a-z0-9åäö]/g, '');
                    const isName = squash(c.title ?? '') === '' || squash(c.title ?? '') === squash(fileName) || squash(c.title ?? '') === squash(baseName);
                    const place = `Bild ${photosOnly.indexOf(c) + 1} av ${photosOnly.length}`;
                    const label = isName ? place : (c.title ?? '').trim();
                    assert.strictEqual(titleOf(photoHtml), titleFrom(label, own, parent, event), 'a photo page: its title or its place, album, parent, event, site');
                    const altText = /<img src="[^"]*" alt="([^"]*)"/.exec(photoHtml)?.[1];
                    if (altText !== undefined) assert.strictEqual(altText, (isName ? [own, own === parent ? '' : parent, event, place.toLowerCase()].filter((x) => x !== '').join(', ').replace(/^./, (ch) => ch.toUpperCase()) + (c.photographer ? `, foto: ${c.photographer.trim()}` : '') : label), 'alt: the title, or album, parent and place');
                    seenLabels.add(isName ? 'place' : 'title');
                    assert.strictEqual(canonicalOf(photoHtml), canonical, 'a photo page\'s canonical is its album');
                    assert.ok(photoHtml.includes(`<a href="${canonicalPath(p)}">`), 'a photo page links back to its album');
                    assert.strictEqual(ogOf(photoHtml, 'url'), `https://lanbilder.se${canonicalPath(p)}${slug}`, 'og:url: the photo itself');
                    assert.strictEqual(ogOf(photoHtml, 'image'), `https://lanbilder.se/g2data/${c.resizeUrlPath ? 'resized' : 'albums'}/${c.urlPath.split('/').map(encodeURIComponent).join('/')}`, 'og:image: the 1024px copy when there is one');
                    ogImages.set(p, [...(ogImages.get(p) ?? []), ogOf(photoHtml, 'image')!]);
                    photoPages += 1;
                }
            }
        }
        assert.strictEqual(canonicals.size, Object.keys(pgIndex.pathIndex).length, 'one canonical per album');
        assert.ok(photoPages > 0);
        assert.deepStrictEqual([...seenLabels].sort(), ['place', 'title'], 'the fixture has photos with a real title and photos named as their file');
        assert.deepStrictEqual(rp.pages, { written: canonicals.size + photoPages, removed: 0 });
        // sitemap <loc> = the same canonical URLs
        const locs = [...buildSitemap(rp.sitemap, 'https://lanbilder.se').matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]!);
        assert.deepStrictEqual(locs.sort(), [...canonicals].sort(), 'sitemap <loc> = the pages\' canonical URLs');
        // sitemap pictures: every photo page's preview picture is listed with its album, and nothing else for albums that have photos
        const withPhotos = rp.sitemap.filter((e) => ogImages.has(e.path));
        assert.ok(withPhotos.length > 0, 'the fixture has albums with photos');
        for (const e of withPhotos) assert.deepStrictEqual(e.images?.map((i) => `https://lanbilder.se${i}`), ogImages.get(e.path), `sitemap pictures of ${e.path} = its photo pages' og:image, in page order`);
        assert.strictEqual(withPhotos.reduce((n, e) => n + (e.images?.length ?? 0), 0), photoPages, 'one sitemap picture per photo page');
        for (const e of rp.sitemap.filter((x) => !ogImages.has(x.path))) assert.ok(!('images' in e), `an album without photo pages lists no picture (${e.path})`);
        const rootHtml = await fs.readFile(path.join(web, 'index.html'), 'utf-8');
        assert.ok(rootHtml.includes('<meta name="description" content="Alla bilder" />'), 'the root describes the site, BBCode stripped');
        const notFound = await fs.readFile(path.join(web, '404.html'), 'utf-8');
        assert.ok(notFound.includes('<meta name="robots" content="noindex" data-rh="1" />') && canonicalOf(notFound) === null, '404.html: noindex, no canonical');
        // the next run: the generated index.html is not taken for the shell, and only the changed album is written
        const pw2 = await PageWriter.open(site);
        assert.ok(pw2 && !pw2.full, 'same shell: not a full run');
        const lordag1 = Object.entries(pgIndex.pathIndex as Record<string, number>).find(([, id]) => id === 11)![0];
        db.run("UPDATE items SET title = 'Nytt namn <1>' WHERE id = 101");
        const rp2 = await generateAll(db, pg, new Date('2026-10-26T12:00:00.000Z'), new Set([11]), pw2);
        assert.strictEqual(rp2.pages!.written, 1 + (await readJson(path.join(pg, '11.json'))).children.length, 'album 11 and its photos only');
        const slug101 = getPhotoSlug((await readJson(path.join(pg, '11.json'))).children.find((c: { id: number }) => c.id === 101));
        const page101 = path.join(path.dirname(pageFile(lordag1)), slug101, 'index.html');
        assert.ok(titleOf(await fs.readFile(page101, 'utf-8')).startsWith('Nytt namn &lt;1&gt; - '), 'the new title, escaped');
        // an album's web page: in its metadata and as a link on its static page (WEB-01)
        assert.ok(!('website' in (await readJson(path.join(pg, '11.json'))).metadata), 'omitted when unset');
        db.run("UPDATE items SET website = 'https://example.org/?a=1&b=2' WHERE id = 11");
        await generateAll(db, pg, new Date('2026-10-26T12:00:00.000Z'), new Set([11]), (await PageWriter.open(site))!);
        assert.strictEqual((await readJson(path.join(pg, '11.json'))).metadata.website, 'https://example.org/?a=1&b=2');
        assert.match(await fs.readFile(pageFile(lordag1), 'utf-8'), /<a href="https:\/\/example\.org\/\?a=1&amp;b=2">Läs mer om [^<]* här: https:\/\/example\.org\/\?a=1&amp;b=2<\/a>/);
        db.run('UPDATE items SET website = NULL WHERE id = 11');
        // titles in the words people search (SEO-12): a two-digit year is written out in the album file's
        // breadcrumb when the event date agrees, and the page title uses it; the album's shown name stays
        const before11 = db.get<{ title: string; event_at: number | null }>('SELECT title, event_at FROM items WHERE id = 11')!;
        db.run("UPDATE items SET title = 'DH Winter 04', event_at = ? WHERE id = 11", Date.UTC(2004, 10, 25) / 1000);
        await generateAll(db, pg, new Date('2026-10-26T12:00:00.000Z'), new Set([11]), (await PageWriter.open(site))!);
        const yearFile = await readJson(path.join(pg, '11.json'));
        assert.strictEqual(yearFile.metadata.albumTitle, 'DH Winter 04', 'the shown album name is unchanged');
        assert.deepStrictEqual(yearFile.metadata.breadcrumbPath.map((c: { title: string; searchTitle?: string }) => [c.title, c.searchTitle]), [['Home', undefined], ['Dreamhack', undefined], ['DH Winter 04', 'DH Winter 2004']], 'searchTitle only on the crumb that changes');
        const yearHtml = await fs.readFile(pageFile(lordag1), 'utf-8');
        assert.strictEqual(titleOf(yearHtml), 'DH Winter 2004: bilder - Dreamhack - lanbilder.se', 'the page title has the full year');
        assert.ok(yearHtml.includes('<h1>DH Winter 04</h1>'), 'the heading keeps the album name');
        // the date disagrees with the digits: the name is an event number, nothing is written out
        db.run('UPDATE items SET event_at = ? WHERE id = 11', Date.UTC(2012, 5, 1) / 1000);
        await generateAll(db, pg, new Date('2026-10-26T12:00:00.000Z'), new Set([11]), (await PageWriter.open(site))!);
        assert.ok(!JSON.stringify((await readJson(path.join(pg, '11.json'))).metadata.breadcrumbPath).includes('searchTitle'), 'no searchTitle when the date disagrees');
        assert.strictEqual(titleOf(await fs.readFile(pageFile(lordag1), 'utf-8')), 'DH Winter 04: bilder - Dreamhack - lanbilder.se');
        db.run('UPDATE items SET title = ?, event_at = ? WHERE id = 11', before11.title, before11.event_at);
        // a photo that leaves its album loses its page
        db.run('UPDATE items SET hidden = 1 WHERE id = 101');
        const rp3 = await generateAll(db, pg, new Date('2026-10-26T12:00:00.000Z'), new Set([11]), (await PageWriter.open(site))!);
        assert.ok(rp3.pages!.removed >= 1);
        await assert.rejects(fs.access(page101), 'the hidden photo\'s page is removed');
        db.run('UPDATE items SET hidden = 0 WHERE id = 101');
        // an album that is no longer exported loses its pages, its directory too
        db.run('UPDATE items SET hidden = 1 WHERE id = 11');
        await generateAll(db, pg, new Date('2026-10-26T12:00:00.000Z'), new Set([11]), (await PageWriter.open(site))!);
        await assert.rejects(fs.access(path.dirname(pageFile(lordag1))), 'the hidden album\'s directory is removed');
        db.run('UPDATE items SET hidden = 0 WHERE id = 11');
        // a new frontend build (another shell): every page is written again from it
        await fs.writeFile(path.join(web, 'index.html'), SHELL.replace('index-AAA', 'index-BBB'));
        const pw4 = await PageWriter.open(site);
        assert.ok(pw4 && pw4.full, 'new shell: a full run');
        await generateAll(db, pg, new Date('2026-10-26T12:00:00.000Z'), new Set([10]), pw4);
        assert.ok((await fs.readFile(page101, 'utf-8')).includes('index-BBB'), 'album 11 was not dirty but has the new shell');
        assert.ok((await fs.readFile(path.join(web, 'shell.html'), 'utf-8')).includes('index-BBB'));
        // a changed address (URL-03): the former ones of the album, the albums below it and their photos redirect
        const gen = async (ids: number[]): Promise<void> => { await generateAll(db, pg, new Date('2026-10-26T12:00:00.000Z'), new Set(ids), (await PageWriter.open(site))!); };
        const targetOf = async (p: string): Promise<string | null> => /http-equiv="refresh" content="0; url=([^"]*)"/.exec(await fs.readFile(pageFile(p), 'utf-8'))?.[1] ?? null;
        const seg = (id: number): string => db.get<{ url_segment: string }>('SELECT url_segment FROM items WHERE id = ?', id)!.url_segment;
        const [seg10, seg11] = [seg(10), seg(11)];
        const g2Paths = (await readJson(path.join(pg, 'legacy.json'))).albums;
        const g2Of10 = Object.keys(g2Paths).find((k) => g2Paths[k].replace(/\/$/, '') === `/${seg10}`)!;
        db.run('INSERT INTO legacy_paths (g2_path, item_id) VALUES (?, 10)', `clean:/${seg10}/`);
        db.run("UPDATE items SET url_segment = 'nytt' WHERE id = 10");
        await gen([10, 11, 12, 13]);
        assert.strictEqual(await targetOf(`/${seg10}/`), '/nytt/');
        assert.strictEqual(canonicalOf(await fs.readFile(pageFile(`/${seg10}/`), 'utf-8')), 'https://lanbilder.se/nytt/');
        assert.strictEqual(await targetOf(`/${seg10}/${seg11}/`), `/nytt/${seg11}/`, 'a sub-album');
        assert.strictEqual(await targetOf(`/${seg10}/${seg11}/${slug101}/`), `/nytt/${seg11}/${slug101}`, 'a photo in it');
        assert.strictEqual(await targetOf('/nytt/'), null, 'the new address is the album');
        assert.strictEqual((await readJson(path.join(pg, 'legacy.json'))).albums[g2Of10].replace(/\/$/, ''), '/nytt', 'the old /v/ link still finds it');
        // the sub-album moves too: every combination of old and new goes straight to the present address
        db.run('INSERT INTO legacy_paths (g2_path, item_id) VALUES (?, 11)', `clean:/nytt/${seg11}/`);
        db.run("UPDATE items SET url_segment = 'dag' WHERE id = 11");
        await gen([10, 11]);
        for (const p of [`/${seg10}/${seg11}/`, `/nytt/${seg11}/`, `/${seg10}/dag/`]) assert.strictEqual(await targetOf(p), '/nytt/dag/', p);
        // another album takes the old address: it wins there, the rest keeps redirecting
        db.run('UPDATE items SET url_segment = ? WHERE id = 12', seg11);
        await gen([10, 12]);
        assert.strictEqual(await targetOf(`/nytt/${seg11}/`), null, 'a real album is never replaced by a redirect');
        // a build in a new directory (a deploy) has the redirects as well
        const web2 = path.join(tmp, 'web2');
        await fs.mkdir(web2);
        await fs.writeFile(path.join(web2, 'index.html'), SHELL);
        await writeAllPages(db, (await PageWriter.open({ ...site, pagesRoot: web2 }))!);
        assert.ok((await fs.readFile(path.join(web2, seg10, 'index.html'), 'utf-8')).includes('url=/nytt/"'));
        // a hidden album's old address is gone with it
        db.run('UPDATE items SET hidden = 1 WHERE id = 11');
        await gen([10, 11]);
        await assert.rejects(fs.access(pageFile(`/${seg10}/dag/`)), 'no redirect to a hidden album');
        // without a shell there is no writer (and so no pages)
        assert.strictEqual(await PageWriter.open({ ...site, pagesRoot: path.join(tmp, 'no-web') }), null);
        db.close();

        // With derivatives (T-05): the extractor generates thumbnails and resizes; the media step
        // does the same from the database and the album files still match byte for byte.
        const tmp2 = await fs.mkdtemp(path.join(os.tmpdir(), 'generate-media-'));
        try {
            await writeImages(path.join(tmp2, 'g2/albums'));
            const cfg = { ...TREE_CONFIG } as Config;
            const ext2 = await runExtraction({ sql: fakeSql, config: cfg, projectRoot: tmp2, verify: false });
            assert.strictEqual(ext2.ok, true);
            const db2 = openDb();
            await importG2({ sql: fakeSql, config: cfg, db: db2 });
            db2.setSetting('album_sort', 'position');
            const mediaOpts = {
                albumsRoot: path.join(tmp2, 'g2/albums'), thumbnailsRoot: path.join(tmp2, 'g2/thumbs2'), resizedRoot: path.join(tmp2, 'g2/resized2'),
                thumbOptions: { maxWidth: 400, maxHeight: 400, quality: 80 }, resizeOptions: { maxWidth: 1024, maxHeight: 1024, quality: 85 },
            };
            const m1 = await updateMedia(db2, mediaOpts);
            assert.deepStrictEqual([m1.photos, m1.generated, m1.failed, m1.resized, m1.missing], [5, 4, 1, 1, 0], 'a.jpg b.jpg big.jpg c.png generated, bad.jpg failed, big.jpg resized');
            const out2 = path.join(tmp2, 'gen');
            await generateAll(db2, out2);
            for (const f of (await fs.readdir(path.join(tmp2, 'data'))).filter((n) => /^\d+\.json$/.test(n))) {
                if (f === '7.json') continue; // PIN-01 adds the root children's `order` field (see above)
                // previewImage and an album's thumbnailMissing are newer than the extractor; both are asserted below or in their own tests
                const generated = (await fs.readFile(path.join(out2, f), 'utf-8')).replace(/\s*"previewImage": ?"[^"]*",/, '').replace(/("highlightThumbnailUrlPath": "[^"]*",)\s*"thumbnailMissing": true,/g, '$1');
                assert.strictEqual(generated, await fs.readFile(path.join(tmp2, 'data', f), 'utf-8'), `${f} not byte-identical with derivatives`);
            }
            // An album is marked when the photo that stands for it has a failed thumbnail, and only then.
            const dh = (await readJson(path.join(out2, '10.json'))).children as Array<{ type: string; thumbnailMissing?: boolean; highlightThumbnailUrlPath?: string }>;
            const marked = dh.filter((c) => c.thumbnailMissing);
            assert.deepStrictEqual(marked.map((c) => c.highlightThumbnailUrlPath), ['dreamhack/blank/t__bad.jpg'], 'only the album whose picture is the truncated JPEG is marked');
            assert.ok(dh.filter((c) => c.type === 'GalleryAlbumItem').length > 1, 'and there are other albums beside it, unmarked');
            const l2 = await readJson(path.join(out2, '12.json'));
            assert.strictEqual(l2.children.find((c: { id: number }) => c.id === 107).resizeUrlPath, 'dreamhack/lordag2/big.jpg');
            const bigMeta = await sharp(path.join(tmp2, 'g2/resized2/dreamhack/lordag2/big.jpg')).metadata();
            assert.deepStrictEqual([bigMeta.width, bigMeta.height], [1024, 709]);
            assert.strictEqual((await readJson(path.join(out2, '13.json'))).children[0].thumbnailMissing, true, 'the truncated JPEG');
            // Upscales (operator, 2026-10-26): with `upscale`, the 64x48 photos get a 768px Lanczos copy as their
            // resize; switching it on is not "unchanged", so the skip rule lets them through
            const mUp = await updateMedia(db2, { ...mediaOpts, upscale: { minSize: 768, quality: 85 } });
            assert.deepStrictEqual([mUp.photos, mUp.resized, mUp.generated], [5, 3, 0], 'a.jpg b.jpg c.png upscaled (thumbnails kept), big.jpg and bad.jpg untouched');
            const out3 = path.join(tmp2, 'gen3');
            await generateAll(db2, out3);
            const l3 = await readJson(path.join(out3, '11.json'));
            assert.strictEqual(l3.children.find((c: { id: number }) => c.id === 101).resizeUrlPath, 'dreamhack/lordag1/a.jpg');
            const upMeta = await sharp(path.join(tmp2, 'g2/resized2/dreamhack/lordag1/a.jpg')).metadata();
            assert.deepStrictEqual([upMeta.width, upMeta.height], [768, 576]);
            const mUp2 = await updateMedia(db2, { ...mediaOpts, upscale: { minSize: 768, quality: 85 } });
            assert.deepStrictEqual([mUp2.resized, mUp2.generated], [0, 0], 'second run: nothing to do');
            // second run: everything skipped
            const m2 = await updateMedia(db2, mediaOpts);
            assert.deepStrictEqual([m2.generated, m2.skipped, m2.failed], [0, 5, 0], 'the failed one is skipped too (unchanged file, failure recorded)');
            // a changed file (new mtime/size) is regenerated
            const a = path.join(tmp2, 'g2/albums/dreamhack/lordag1/a.jpg');
            await fs.writeFile(a, await sharp({ create: { width: 80, height: 60, channels: 3, background: { r: 1, g: 2, b: 3 } } }).jpeg().toBuffer());
            const m3 = await updateMedia(db2, mediaOpts);
            assert.strictEqual(m3.generated, 1);
            assert.strictEqual(db2.get<{ thumb_w: number }>('SELECT thumb_w FROM media WHERE item_id = 101')!.thumb_w, 80);
            // The mark follows the photo that is shown. Album 12 has b.jpg (102) first and big.jpg (107).
            // A failed photo that is not shown leaves the album unmarked; as the chosen highlight it marks it.
            assert.strictEqual(db2.get('SELECT 1 AS x FROM highlights WHERE album_id = 12'), undefined, 'the fixture has no chosen highlight for album 12');
            db2.run('UPDATE media SET thumb_failed = 1 WHERE item_id = 107');
            const lordag2In = async (): Promise<{ thumbnailMissing?: boolean }> => {
                await generateAll(db2, out2);
                return (await readJson(path.join(out2, '10.json'))).children.find((c: { id: number }) => c.id === 12);
            };
            assert.strictEqual((await lordag2In()).thumbnailMissing, undefined, 'a failed photo that is not the one shown does not mark the album');
            db2.run('INSERT INTO highlights (album_id, photo_id) VALUES (12, 107)');
            assert.strictEqual((await lordag2In()).thumbnailMissing, true, 'the chosen highlight failed: marked, though the first photo is fine');
            db2.run('DELETE FROM highlights WHERE album_id = 12');
            assert.strictEqual((await lordag2In()).thumbnailMissing, undefined, 'back to the first photo: not marked');
            db2.close();
        } finally {
            await fs.rm(tmp2, { recursive: true, force: true });
        }
    } finally {
        Object.assign(console, quiet);
        await fs.rm(tmp, { recursive: true, force: true });
    }
    console.log('generate equivalence tests passed');
}

run().catch((e) => { console.error(e); process.exit(1); });
