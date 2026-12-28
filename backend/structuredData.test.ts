/**
 * Unit tests for the structured data builders (schema.org JSON-LD) and the script element.
 */

import assert from 'assert';
import { GALLERY_MAX_PHOTOS, breadcrumbLd, galleryLd, isoDate, ldScript, photoLd, type LdPhoto } from './structuredData.ts';
import { renderAlbumPage, renderPhotoPage, photoSlugs, type SiteInfo } from './pages.ts';
import type { AlbumFile, Child } from './types.ts';

const S = 'https://lanbilder.se';
const p = (n: number, extra: Partial<LdPhoto> = {}): LdPhoto => ({ name: `Bild ${n}`, url: `${S}/a/b${n}`, contentUrl: `${S}/g2data/resized/a/b${n}.jpg`, ...extra });
/** What the browser reads back from the element: the text between the tags, parsed. */
const parsed = (html: string): unknown => JSON.parse(/^<script type="application\/ld\+json" data-ld="1">([\s\S]*)<\/script>$/.exec(html)![1]!);

function run(): void {
  // --- isoDate ---
  assert.strictEqual(isoDate(1132995297), '2005-11-26', 'a Unix time as a date');
  assert.strictEqual(isoDate(1), '1970-01-01', 'the smallest time that counts');
  // the Swedish day, not the UTC day: 22:30 UTC on 30 June is 00:30 on 1 July in Sweden (summer time)
  assert.strictEqual(isoDate(Date.UTC(2006, 5, 30, 22, 30) / 1000), '2006-07-01', 'a summer night belongs to the Swedish day');
  assert.strictEqual(isoDate(Date.UTC(2006, 11, 31, 22, 59) / 1000), '2006-12-31', 'winter time is one hour ahead: 23:59 Swedish time');
  assert.strictEqual(isoDate(Date.UTC(2006, 11, 31, 23, 0) / 1000), '2007-01-01', 'and 00:00 on new year\'s day');
  assert.strictEqual(isoDate(Date.UTC(9999, 11, 30) / 1000), '9999-12-30', 'the last four-digit year');
  for (const bad of [0, -5, NaN, Infinity, null, undefined, 9e15, 8.64e12, Date.UTC(10000, 0, 2) / 1000, '1132995297' as unknown as number]) assert.strictEqual(isoDate(bad), null, `no date for ${String(bad)}`);

  // --- breadcrumbLd ---
  const bc = breadcrumbLd([{ name: 'lanbilder.se', url: `${S}/` }, { name: ' DreamHack \n Winter ', url: `${S}/dreamhack/` }]);
  assert.deepStrictEqual(bc, {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'lanbilder.se', item: `${S}/` },
      { '@type': 'ListItem', position: 2, name: 'DreamHack Winter', item: `${S}/dreamhack/` },
    ],
  }, 'positions from 1, names with white space collapsed');
  // bad path: a list that names only the start page, or nothing, is left out
  assert.strictEqual(breadcrumbLd([{ name: 'lanbilder.se', url: `${S}/` }]), null, 'one step');
  assert.strictEqual(breadcrumbLd([]), null, 'no steps');
  assert.strictEqual(breadcrumbLd([{ name: 'a', url: `${S}/` }, { name: '  ', url: `${S}/x/` }]), null, 'a step without a name does not count');
  assert.strictEqual(breadcrumbLd([{ name: 'a', url: `${S}/` }, { name: 'b', url: '' }]), null, 'a step without an address does not count');
  const skipped = breadcrumbLd([{ name: 'a', url: `${S}/` }, { name: '', url: `${S}/x/` }, { name: 'c', url: `${S}/x/c/` }]) as { itemListElement: Array<{ position: number; name: string }> };
  assert.deepStrictEqual(skipped.itemListElement.map((e) => [e.position, e.name]), [[1, 'a'], [2, 'c']], 'positions stay 1, 2 when a nameless step is dropped');

  // --- galleryLd ---
  const g = galleryLd({ name: 'Glitched 2026', url: `${S}/glitched/glitched_2026/`, description: 'Bilder från Glitched', image: `${S}/g2data/resized/x.jpg`, siteName: 'lanbilder.se', siteUrl: `${S}/`, photos: [p(1, { thumbnailUrl: `${S}/t/1.jpg`, creator: ' Edwin  Vikman ', timestamp: 1781395200 }), p(2)] });
  assert.deepStrictEqual(g, {
    '@context': 'https://schema.org',
    '@type': 'ImageGallery',
    name: 'Glitched 2026',
    url: `${S}/glitched/glitched_2026/`,
    description: 'Bilder från Glitched',
    image: `${S}/g2data/resized/x.jpg`,
    isPartOf: { '@type': 'WebSite', name: 'lanbilder.se', url: `${S}/` },
    associatedMedia: [
      { '@type': 'ImageObject', name: 'Bild 1', url: `${S}/a/b1`, contentUrl: `${S}/g2data/resized/a/b1.jpg`, thumbnailUrl: `${S}/t/1.jpg`, creator: { '@type': 'Person', name: 'Edwin Vikman' }, creditText: 'Edwin Vikman', dateCreated: '2026-06-14' },
      { '@type': 'ImageObject', name: 'Bild 2', url: `${S}/a/b2`, contentUrl: `${S}/g2data/resized/a/b2.jpg` },
    ],
  }, 'a gallery with every field, and a photo with only the required ones');
  // credit: the photographer when known, else the fallback (the site), and never a Person made of the site
  const credited = galleryLd({ name: 'x', url: 'u', siteName: 's', siteUrl: 'su', photos: [p(1, { credit: ' lanbilder.se ' }), p(2, { creator: 'Anna', credit: 'lanbilder.se' }), p(3, { creator: '  ', credit: '  ' })] }).associatedMedia as Array<Record<string, unknown>>;
  assert.strictEqual(credited[0]!.creditText, 'lanbilder.se', 'no photographer: the fallback credit');
  assert.ok(!('creator' in credited[0]!), 'the fallback is not a creator');
  assert.strictEqual(credited[1]!.creditText, 'Anna', 'the photographer wins over the fallback');
  assert.ok(!('creditText' in credited[2]!) && !('creator' in credited[2]!), 'nobody to credit: no field');
  // bad path: what is not known is left out, never written as null or an empty string
  const bare = galleryLd({ name: 'Tom', url: `${S}/tom/`, description: '  ', image: null, siteName: 'lanbilder.se', siteUrl: `${S}/`, photos: [] });
  assert.deepStrictEqual(Object.keys(bare), ['@context', '@type', 'name', 'url', 'isPartOf'], 'no description, image or photos');
  const noExtras = galleryLd({ name: 'x', url: 'u', siteName: 's', siteUrl: 'su', photos: [p(1, { thumbnailUrl: null, creator: '  ', timestamp: 0 })] });
  assert.deepStrictEqual(Object.keys((noExtras.associatedMedia as object[])[0]!), ['@type', 'name', 'url', 'contentUrl'], 'no thumbnail, creator or date when they are empty');
  assert.ok(!JSON.stringify(noExtras).includes('null'), 'no null in the output');
  // boundary: exactly the maximum is kept, one more is cut, the first ones stay
  const many = (n: number): LdPhoto[] => Array.from({ length: n }, (_, i) => p(i + 1));
  assert.strictEqual((galleryLd({ name: 'x', url: 'u', siteName: 's', siteUrl: 'su', photos: many(GALLERY_MAX_PHOTOS) }).associatedMedia as unknown[]).length, GALLERY_MAX_PHOTOS, 'the maximum');
  const cut = galleryLd({ name: 'x', url: 'u', siteName: 's', siteUrl: 'su', photos: many(GALLERY_MAX_PHOTOS + 1) }).associatedMedia as Array<{ name: string }>;
  assert.strictEqual(cut.length, GALLERY_MAX_PHOTOS, 'one over the maximum is cut');
  assert.strictEqual(cut[cut.length - 1]!.name, `Bild ${GALLERY_MAX_PHOTOS}`, 'the first ones are kept');

  // --- photoLd ---
  assert.deepStrictEqual(photoLd(p(3, { creator: 'Anna' }), { name: 'Fredag', url: `${S}/a/` }), {
    '@context': 'https://schema.org', '@type': 'ImageObject', name: 'Bild 3', url: `${S}/a/b3`, contentUrl: `${S}/g2data/resized/a/b3.jpg`,
    creator: { '@type': 'Person', name: 'Anna' }, creditText: 'Anna', isPartOf: { '@type': 'ImageGallery', name: 'Fredag', url: `${S}/a/` },
  }, 'a photo and its album');

  // --- ldScript ---
  assert.strictEqual(ldScript([]), '', 'nothing to say, no element');
  assert.strictEqual(ldScript([null, null]), '', 'only empty parts, no element');
  assert.deepStrictEqual(parsed(ldScript([g])), g, 'one object is written as itself');
  assert.deepStrictEqual(parsed(ldScript([g, null, bc])), [g, bc], 'several objects as a list, empty ones left out');
  // bad path: text that would break out of the element or the script
  const nasty = { '@type': 'Thing', name: '</script><script>alert(1)</script> & <!-- \u2028\u2029 "quoted" \\ å' };
  const html = ldScript([nasty]);
  assert.strictEqual((html.match(/<\/script>/g) ?? []).length, 1, 'the only closing tag is the element\'s own');
  assert.ok(!/[<>&]/.test(html.slice(html.indexOf('>') + 1, html.lastIndexOf('<'))), 'no <, > or & inside the element');
  assert.ok(!/[\u2028\u2029]/.test(html), 'line separators are escaped');
  assert.deepStrictEqual(parsed(html), nasty, 'and the text reads back unchanged');

  // --- in the pages: an album page and a photo page ---
  const SHELL = '<!doctype html><html><head><title>x</title></head><body><div id="root"></div></body></html>';
  const site = { siteName: 'lanbilder.se', siteUrl: S, siteDescription: 'Bilder' } as SiteInfo;
  const child = (n: number, extra: Record<string, unknown> = {}): Child => ({ id: n, type: 'GalleryPhotoItem', title: `P ${n}`, pathComponent: `x/p${n}.jpg`, urlPath: `x/p ${n}.jpg`, resizeUrlPath: `x/p ${n}.jpg`, thumbnailUrlPath: `x/t__p${n}.jpg`, thumb_width: 150, thumb_height: 100, timestamp: 1132995297, ...extra }) as unknown as Child;
  const file = {
    metadata: { albumId: 2, albumTitle: 'Fre</script>dag', albumDescription: 'Fredagens bilder', previewImage: '/g2data/resized/x/p%201.jpg', breadcrumbPath: [{ id: 7, title: 'Home', path: '/' }, { id: 1, title: 'DH', path: '/dh' }, { id: 2, title: 'Fre</script>dag', path: '/dh/fredag' }] },
    children: [child(1, { photographer: 'Anna' }), child(2, { thumbnailMissing: true }), child(3, { urlPath: null }), child(4, { thumb_width: null, thumb_height: null })],
  } as unknown as AlbumFile;
  const ldOf = (page: string): Array<Record<string, any>> => {
    const all = page.match(/<script type="application\/ld\+json" data-ld="1">[\s\S]*?<\/script>/g) ?? [];
    assert.strictEqual(all.length, 1, 'exactly one structured data element');
    assert.ok(page.indexOf(all[0]!) < page.indexOf('</head>'), 'it is in the head');
    return parsed(all[0]!) as Array<Record<string, any>>;
  };
  const albumPage = renderAlbumPage(SHELL, site, file, '/dh/fredag');
  const [gallery, crumbs] = ldOf(albumPage);
  assert.strictEqual(gallery!['@type'], 'ImageGallery');
  assert.strictEqual(gallery!.name, 'Fre</script>dag', 'the album name survives a closing tag in it');
  assert.strictEqual(gallery!.url, `${S}/dh/fredag/`, 'the canonical address');
  assert.strictEqual(gallery!.image, `${S}/g2data/resized/x/p%201.jpg`);
  assert.strictEqual(gallery!.description, 'Fredagens bilder');
  assert.deepStrictEqual(gallery!.associatedMedia.map((m: { url: string }) => m.url), [`${S}/dh/fredag/p1`, `${S}/dh/fredag/p2`, `${S}/dh/fredag/p4`], 'the photos that have a file, at their page addresses');
  assert.ok(!('thumbnailUrl' in gallery!.associatedMedia[2]), 'a thumbnail that is not made yet is not named');
  assert.strictEqual(gallery!.associatedMedia[0].contentUrl, `${S}/g2data/resized/x/p%201.jpg`, 'the 1024 px copy, URL-encoded');
  assert.strictEqual(gallery!.associatedMedia[0].thumbnailUrl, `${S}/g2data/thumbnails/x/t__p1.jpg`);
  assert.strictEqual(gallery!.associatedMedia[0].creator.name, 'Anna');
  assert.ok(!('thumbnailUrl' in gallery!.associatedMedia[1]), 'a failed thumbnail is not named');
  assert.strictEqual(gallery!.associatedMedia[1].creditText, 'Via lanbilder.se', 'a photo without photographer says where it is published');
  for (const field of ['creator', 'copyrightHolder', 'copyrightNotice', 'author', 'publisher']) assert.ok(!(field in gallery!.associatedMedia[1]), `the site is not put in ${field}`);
  assert.strictEqual(gallery!.associatedMedia[0].creditText, 'Anna');
  assert.deepStrictEqual(crumbs!.itemListElement.map((e: { name: string; item: string }) => [e.name, e.item]), [['lanbilder.se', `${S}/`], ['DH', `${S}/dh/`], ['Fre</script>dag', `${S}/dh/fredag/`]], 'the breadcrumb: the root as the site, canonical addresses');
  const slugs = photoSlugs(file);
  const [image, photoCrumbs] = ldOf(renderPhotoPage(SHELL, site, file, '/dh/fredag', slugs, 0));
  assert.strictEqual(image!['@type'], 'ImageObject');
  assert.strictEqual(image!.url, `${S}/dh/fredag/p1`);
  assert.strictEqual(image!.dateCreated, '2005-11-26');
  assert.deepStrictEqual(image!.isPartOf, { '@type': 'ImageGallery', name: 'Fre</script>dag', url: `${S}/dh/fredag/` });
  assert.strictEqual(photoCrumbs!.itemListElement.length, 4, 'the photo is the last breadcrumb step');
  assert.strictEqual(photoCrumbs!.itemListElement[3].item, `${S}/dh/fredag/p1`);
  const ogOf = (page: string, prop: string): string | undefined => new RegExp(`<meta property="og:${prop}" content="([^"]*)"`).exec(page)?.[1];
  // "P 1" is the file name p1.jpg written apart, so it counts as a file-name title: the name describes the
  // picture, and with no party above the album the description is the album's own. The closing tag in the
  // album's name stays whole in the structured data and is escaped in the share tag
  assert.strictEqual(image!.name, 'Fre</script>dag, DH, bild 1 av 4, foto: Anna');
  assert.strictEqual(image!.description, 'Fredagens bilder');
  const firstPage = renderPhotoPage(SHELL, site, file, '/dh/fredag', slugs, 0);
  assert.strictEqual(ogOf(firstPage, 'title'), 'Fre&lt;/script&gt;dag, DH, bild 1 av 4, foto: Anna');
  assert.strictEqual(ogOf(firstPage, 'description'), 'Fredagens bilder');
  // A photo whose title is only its file name: the describing text is the share title and the name, the LAN
  // party's description is the description, in the share tags and the structured data alike
  const partyFile = {
    metadata: { ...file.metadata, partyDescription: 'DreamHack [b]Winter[/b] 2005\ni Elmia', breadcrumbPath: [{ id: 7, title: 'Home', path: '/' }, { id: 1, title: 'DH 05', searchTitle: 'DH 2005', path: '/dh' }, { id: 2, title: 'Fredag', path: '/dh/fredag' }], albumTitle: 'Fredag' },
    children: [child(1, { title: 'p1', pathComponent: 'p1.jpg', photographer: 'Anna' }), child(2, { title: 'p2.jpg', pathComponent: 'p2.jpg' }), child(3, { title: 'Scenen', pathComponent: 'p3.jpg' })],
  } as unknown as AlbumFile;
  const partySlugs = photoSlugs(partyFile);
  const shared = renderPhotoPage(SHELL, site, partyFile, '/dh/fredag', partySlugs, 0);
  assert.strictEqual(ogOf(shared, 'title'), 'Fredag, DH 2005, bild 1 av 3, foto: Anna');
  assert.strictEqual(ogOf(shared, 'description'), 'DreamHack Winter 2005 i Elmia', 'the party described, as plain text on one line');
  assert.ok(shared.includes('<meta name="description" content="DreamHack Winter 2005 i Elmia" />'), 'the page description is the same text');
  assert.ok(shared.includes('<h1>p1</h1>'), 'the heading on the page is still the stored title');
  const [sharedLd] = ldOf(shared);
  assert.strictEqual(sharedLd!.name, 'Fredag, DH 2005, bild 1 av 3, foto: Anna');
  assert.strictEqual(sharedLd!.description, 'DreamHack Winter 2005 i Elmia');
  // the same album's photo with a real title keeps title and the album's description
  const titled = renderPhotoPage(SHELL, site, partyFile, '/dh/fredag', partySlugs, 2);
  assert.strictEqual(ogOf(titled, 'title'), 'Scenen');
  assert.strictEqual(ogOf(titled, 'description'), 'Fredagens bilder');
  assert.ok(!('description' in ldOf(titled)[0]!));
  // the album page lists its photos by the same names
  const [partyGallery] = ldOf(renderAlbumPage(SHELL, site, partyFile, '/dh/fredag'));
  assert.deepStrictEqual(partyGallery!.associatedMedia.map((m: { name: string }) => m.name), ['Fredag, DH 2005, bild 1 av 3, foto: Anna', 'Fredag, DH 2005, bild 2 av 3', 'Scenen']);
  assert.ok(partyGallery!.associatedMedia.every((m: object) => !('description' in m)), 'the party description is not repeated for every photo of an album page');
  // bad path: no party description and no album description: the describing text stands in (never the bare file
  // name, never an empty field), and the structured data has none
  const bareFile = { ...partyFile, metadata: { ...partyFile.metadata, partyDescription: undefined, albumDescription: null } } as unknown as AlbumFile;
  const barePage = renderPhotoPage(SHELL, site, bareFile, '/dh/fredag', partySlugs, 0);
  assert.strictEqual(ogOf(barePage, 'description'), 'Fredag, DH 2005, bild 1 av 3, foto: Anna', 'the describing text, then the site');
  assert.ok(!('description' in ldOf(barePage)[0]!));
  // The standing request for more details stays on the page and leaves the head (seo session 2026-12-28): the
  // party's text without it, in the tags and the structured data; the album page's own tags too
  const REQUEST = 'Om du har fler detaljer eller mer information tas det gärna emot, maila till info@example.com';
  const asking = { ...partyFile, metadata: { ...partyFile.metadata, partyDescription: `DreamHack Summer 2005 i Elmia. ${REQUEST}`, albumDescription: `Fredagens bilder. ${REQUEST}` } } as unknown as AlbumFile;
  const askingPage = renderPhotoPage(SHELL, site, asking, '/dh/fredag', partySlugs, 0);
  assert.strictEqual(ogOf(askingPage, 'description'), 'DreamHack Summer 2005 i Elmia.');
  assert.strictEqual(ldOf(askingPage)[0]!.description, 'DreamHack Summer 2005 i Elmia.');
  const askingAlbum = renderAlbumPage(SHELL, site, asking, '/dh/fredag');
  assert.strictEqual(ogOf(askingAlbum, 'description'), 'Fredagens bilder.');
  // and it stays on the album page itself, where a visitor can act on it
  assert.ok(askingAlbum.slice(askingAlbum.indexOf('</head>')).includes(`<p>Fredagens bilder. ${REQUEST}</p>`), 'the request is still in the body');
  for (const page of [askingPage, askingAlbum]) assert.ok(!page.slice(0, page.indexOf('</head>')).includes('maila till') && page.includes('</head>'), 'no request anywhere in the head');
  // bad path: an album whose whole description is the request: the album page falls back to the site's text,
  // as an album without a description does
  const onlyAskingAlbum = renderAlbumPage(SHELL, site, { ...partyFile, metadata: { ...partyFile.metadata, albumDescription: REQUEST } } as unknown as AlbumFile, '/dh/fredag');
  assert.strictEqual(ogOf(onlyAskingAlbum, 'description'), ogOf(renderAlbumPage(SHELL, site, { ...partyFile, metadata: { ...partyFile.metadata, albumDescription: null } } as unknown as AlbumFile, '/dh/fredag'), 'description'));
  assert.ok(ogOf(onlyAskingAlbum, 'description'), 'and that is not empty');
  // bad path: the request is all a party has: the album's own text is next, and with none the describing text
  const onlyAsking = { ...partyFile, metadata: { ...partyFile.metadata, partyDescription: REQUEST, albumDescription: REQUEST } } as unknown as AlbumFile;
  const onlyAskingPage = renderPhotoPage(SHELL, site, onlyAsking, '/dh/fredag', partySlugs, 0);
  assert.strictEqual(ogOf(onlyAskingPage, 'description'), 'Fredag, DH 2005, bild 1 av 3, foto: Anna', 'never an empty field, never the request alone');
  assert.ok(!('description' in ldOf(onlyAskingPage)[0]!));
  // bad path: a party description that is only markup is no description: the album's own is used, in the tags
  // and in the structured data alike
  const hollow = { ...partyFile, metadata: { ...partyFile.metadata, partyDescription: '[b][/b]' } } as unknown as AlbumFile;
  const hollowPage = renderPhotoPage(SHELL, site, hollow, '/dh/fredag', partySlugs, 0);
  assert.strictEqual(ogOf(hollowPage, 'description'), 'Fredagens bilder');
  assert.strictEqual(ldOf(hollowPage)[0]!.description, 'Fredagens bilder');
  // bad path: markup in the party description cannot leave the tag or the script element
  const sharp = { ...partyFile, metadata: { ...partyFile.metadata, partyDescription: 'A "quote" </script><b>x</b> & more' } } as unknown as AlbumFile;
  const sharpPage = renderPhotoPage(SHELL, site, sharp, '/dh/fredag', partySlugs, 0);
  assert.strictEqual(ldOf(sharpPage)[0]!.description, 'A "quote" </script><b>x</b> & more', 'the text survives whole inside the structured data');
  assert.ok(!/content="[^"]*<\/script>/.test(sharpPage) && sharpPage.includes('&quot;quote&quot;'), 'and is escaped in the meta tags');
  // bad path: a site without a name gives no credit line, not the bare word "Via"
  const [nameless] = ldOf(renderPhotoPage(SHELL, { ...site, siteName: ' ' }, file, '/dh/fredag', slugs, 1));
  assert.ok(!('creditText' in nameless!), 'no site name: no credit line');
  // a photo without a photographer credits the site on its own page too, and names no creator
  const [plain] = ldOf(renderPhotoPage(SHELL, site, file, '/dh/fredag', slugs, 1));
  assert.strictEqual(plain!.creditText, 'Via lanbilder.se', 'the same line on the photo page');
  for (const field of ['copyrightHolder', 'copyrightNotice', 'author', 'publisher']) assert.ok(!(field in plain!), `the site is not put in ${field}`);
  assert.ok(!('creator' in plain!), 'and no creator is named');
  // bad path: a photo without a picture file has a page with the breadcrumb only
  const lone = ldOf(renderPhotoPage(SHELL, site, file, '/dh/fredag', slugs, 2)) as unknown as Record<string, any>;
  assert.strictEqual(lone['@type'], 'BreadcrumbList', 'no ImageObject without a file');
  // the root album: a gallery, and no breadcrumb (it would have one step)
  const rootFile = { metadata: { albumId: 7, albumTitle: 'Lanbilder', breadcrumbPath: [{ id: 7, title: 'Home', path: '/' }] }, children: [] } as unknown as AlbumFile;
  const rootLd = ldOf(renderAlbumPage(SHELL, site, rootFile, '/')) as unknown as Record<string, any>;
  assert.strictEqual(rootLd['@type'], 'ImageGallery');
  assert.strictEqual(rootLd.url, `${S}/`);
  assert.strictEqual(rootLd.name, 'lanbilder.se');

  console.log('structuredData tests passed');
}

run();
