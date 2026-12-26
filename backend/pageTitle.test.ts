/**
 * Unit tests for shared/pageTitle.ts: page titles and picture texts in the words people search.
 */

import assert from 'assert';
import { eventName, partyDescriptionAbove, partyIndex, photoShare, fullYearTitle, homeTitle, isFileNameTitle, pageTitle, photoAltText, photoLabel, IMPORT_YEAR, type TitleAlbum, type TitlePhoto } from '../shared/pageTitle.ts';

const photo = (id: number, title: string | null, pathComponent: string | null, photographer?: string): TitlePhoto => ({ id, type: 'GalleryPhotoItem', title, pathComponent, ...(photographer ? { photographer } : {}) });
const sub = { id: 99, type: 'GalleryAlbumItem', title: 'Crew', pathComponent: 'crew' };
const crumbs = (...names: Array<string | [string, string]>) => names.map((n) => (typeof n === 'string' ? { title: n } : { title: n[0], searchTitle: n[1] }));

function run(): void {
  // --- fullYearTitle: the year is written out only when the album's date agrees with the name ---
  assert.strictEqual(fullYearTitle('DreamHack Winter 08', 2008), 'DreamHack Winter 2008', 'event year ends in the same digits');
  assert.strictEqual(fullYearTitle('DreamHack Winter 04', IMPORT_YEAR), 'DreamHack Winter 2004', 'import-year album, digits before the import');
  assert.strictEqual(fullYearTitle('DreamHack 97', IMPORT_YEAR), 'DreamHack 1997', 'import-year album, digits from the nineties');
  assert.strictEqual(fullYearTitle("DigitalChaos'05", 2005), 'DigitalChaos 2005', 'an apostrophe before the digits');
  assert.strictEqual(fullYearTitle('RawLab05', 2005), 'RawLab 2005', 'no space before the digits');
  assert.strictEqual(fullYearTitle("DreamHack Winter '04", 2004), 'DreamHack Winter 2004', 'a space and an apostrophe before the digits');
  assert.strictEqual(fullYearTitle('DreamHack Winter ’04', 2004), 'DreamHack Winter 2004', 'a typographic apostrophe');
  assert.strictEqual(fullYearTitle("DreamHack Winter ''04", 2004), "DreamHack Winter ''04", 'two apostrophes are not a year mark');
  assert.strictEqual(fullYearTitle('DreamHack Winter  04', 2004), 'DreamHack Winter  04', 'two spaces are left alone');
  assert.strictEqual(fullYearTitle('DreamHack Skellefteå 08', 2008), 'DreamHack Skellefteå 2008', 'Swedish letters count as letters');
  // boundaries of the import rule: 05 and 90 are years, 06 and 89 are not
  assert.strictEqual(fullYearTitle('X 04', IMPORT_YEAR), 'X 2004', '04 is the last year before the import');
  assert.strictEqual(fullYearTitle('X 05', IMPORT_YEAR), 'X 2005', '05 is the import year itself');
  assert.strictEqual(fullYearTitle('X 06', IMPORT_YEAR), 'X 06', '06 is after the import, so it is not a year');
  assert.strictEqual(fullYearTitle('X 90', IMPORT_YEAR), 'X 1990', '90 is the first year read as 19xx');
  assert.strictEqual(fullYearTitle('X 89', IMPORT_YEAR), 'X 89', '89 is left alone');
  assert.strictEqual(fullYearTitle('X 00', IMPORT_YEAR), 'X 2000', '00 is the year 2000');
  // bad path: two digits that are the number of the event, or no year at all, stay as they are
  assert.strictEqual(fullYearTitle('Birdie 12', IMPORT_YEAR), 'Birdie 12', 'an event number on an import-year album');
  assert.strictEqual(fullYearTitle('Drome 16', 2012), 'Drome 16', 'an event number that disagrees with the date');
  assert.strictEqual(fullYearTitle('Bunkerlan 02', 2006), 'Bunkerlan 02', 'only the import year gets the benefit of the doubt');
  assert.strictEqual(fullYearTitle('DreamHack Winter 04', null), 'DreamHack Winter 04', 'no date, no change');
  assert.strictEqual(fullYearTitle('DreamHack Winter 04', undefined), 'DreamHack Winter 04', 'undefined date, no change');
  assert.strictEqual(fullYearTitle('DreamHack Winter 04', 2004.5), 'DreamHack Winter 04', 'a date that is not a whole year');
  assert.strictEqual(fullYearTitle('050731 - day 0x04', IMPORT_YEAR), '050731 - day 0x04', 'a hexadecimal day number');
  assert.strictEqual(fullYearTitle('A-LAN #29', 2029), 'A-LAN #29', 'a numbered event');
  assert.strictEqual(fullYearTitle('2004-04-07', 2007), '2004-04-07', 'a date');
  assert.strictEqual(fullYearTitle('Fredag 25/11', 2011), 'Fredag 25/11', 'a day and month');
  assert.strictEqual(fullYearTitle('DreamHack Winter 2004', 2004), 'DreamHack Winter 2004', 'already a full year');
  assert.strictEqual(fullYearTitle('CG-Lan 3', 2003), 'CG-Lan 3', 'one digit');
  assert.strictEqual(fullYearTitle('04', 2004), '04', 'digits only');
  assert.strictEqual(fullYearTitle('', 2004), '', 'empty');

  // --- isFileNameTitle ---
  assert.ok(isFileNameTitle('IMG_0318', 'IMG_0318.JPG'), 'the name without its extension');
  assert.ok(isFileNameTitle('img 0318.jpg', 'IMG_0318.JPG'), 'spaces for underscores, other case, with extension');
  assert.ok(isFileNameTitle('DHW06 005 (Medium)', 'DHW06 005 _Medium_.jpg'), 'brackets for underscores');
  assert.ok(isFileNameTitle('', 'a.jpg') && isFileNameTitle(null, 'a.jpg') && isFileNameTitle(undefined, null) && isFileNameTitle(' _ ', 'a.jpg'), 'no title at all');
  assert.ok(isFileNameTitle('IMG_0318.JPG', 'dreamhack/dhw04/IMG_0318.JPG'), 'the file name is the last part of a path');
  assert.ok(!isFileNameTitle('dreamhack dhw04 IMG_0318', 'dreamhack/dhw04/IMG_0318.JPG'), 'the whole path is not the file name');
  assert.ok(!isFileNameTitle('dhw04', 'dreamhack/dhw04/'), 'a path that ends in a slash has no file name');
  assert.ok(!isFileNameTitle('Louie vid scenen', 'IMG_0318.JPG'), 'a real title');
  assert.ok(!isFileNameTitle('IMG_0318 scenen', 'IMG_0318.JPG'), 'a file name with words added is a title');
  assert.ok(!isFileNameTitle('Scenen', null), 'a title and no file name');

  // --- photoLabel and photoAltText ---
  const album: TitleAlbum = {
    metadata: { albumTitle: 'Fredag', breadcrumbPath: crumbs('Home', 'DreamHack', ['DreamHack Summer 08', 'DreamHack Summer 2008'], 'Fredag') },
    children: [sub, photo(1, 'IMG_0001', 'dreamhack/dhs08/fredag/IMG_0001.JPG'), photo(2, 'Louie  vid scenen', 'IMG_0002.JPG'), photo(3, null, 'IMG_0003.JPG', ' Edwin  Vikman ')],
  };
  assert.strictEqual(photoLabel(album, album.children[1]!), 'Bild 1 av 3', 'a file-name title becomes the place among the photos (the sub-album is not counted)');
  assert.strictEqual(photoLabel(album, album.children[2]!), 'Louie vid scenen', 'a real title is kept, spaces collapsed');
  assert.strictEqual(photoLabel(album, album.children[3]!), 'Bild 3 av 3', 'the last photo');
  assert.strictEqual(photoLabel(album, photo(77, 'IMG_0077', 'IMG_0077.JPG')), 'IMG_0077', 'a photo that is not in the album keeps what it has');
  assert.strictEqual(photoLabel(album, photo(78, null, null)), '', 'nothing known gives nothing (the caller falls back to the slug)');
  assert.strictEqual(photoAltText(album, album.children[1]!), 'Fredag, DreamHack Summer 2008, bild 1 av 3', 'album, its parent with the full year, the place');
  assert.strictEqual(photoAltText(album, album.children[2]!), 'Louie vid scenen', 'a real title is the alt text');
  assert.strictEqual(photoAltText(album, album.children[3]!), 'Fredag, DreamHack Summer 2008, bild 3 av 3, foto: Edwin Vikman', 'with the photographer');
  // an event album directly under the root: no parent to name
  const top: TitleAlbum = { metadata: { albumTitle: 'HEFFA', breadcrumbPath: crumbs('Home', 'HEFFA') }, children: [photo(1, 'a', 'a.jpg')] };
  assert.strictEqual(photoAltText(top, top.children[0]!), 'HEFFA, bild 1 av 1', 'the root is never named');
  // album and parent with the same name are said once
  const same: TitleAlbum = { metadata: { albumTitle: 'Birdie', breadcrumbPath: crumbs('Home', 'Birdie', 'birdie') }, children: [photo(1, '', 'a.jpg')] };
  assert.strictEqual(photoAltText(same, same.children[0]!), 'Birdie, bild 1 av 1', 'a repeated name is dropped');
  // bad path: the root album, an album without breadcrumb, a photo from elsewhere
  const root: TitleAlbum = { metadata: { albumTitle: 'lanbilder.se', breadcrumbPath: crumbs('Home') }, children: [photo(1, 'x', 'x.jpg')] };
  assert.strictEqual(photoAltText(root, root.children[0]!), 'Bild 1 av 1', 'a photo in the root has only its place');
  const bare: TitleAlbum = { metadata: { albumTitle: 'Lösa bilder' }, children: [photo(1, 'x', 'x.jpg')] };
  assert.strictEqual(photoAltText(bare, bare.children[0]!), 'Lösa bilder, bild 1 av 1', 'no breadcrumb: the album title');
  assert.strictEqual(photoAltText({ metadata: {}, children: [] }, photo(5, 'x', 'x.jpg')), 'x', 'nothing to describe it with: the title as it is');
  // an album without a title: its breadcrumb step holds a placeholder, which is not a name to show
  for (const none of [null, '', '  ']) {
    const untitled: TitleAlbum = { metadata: { albumTitle: none, breadcrumbPath: crumbs('Home', 'Dinet', 'Album 123') }, children: [photo(1, 'a', 'x/a.jpg')] };
    assert.strictEqual(photoAltText(untitled, untitled.children[0]!), 'Dinet, bild 1 av 1', `an untitled album (${JSON.stringify(none)}) is not named by its placeholder`);
  }
  assert.strictEqual(photoAltText({ metadata: {}, children: [] }, photo(5, null, null)), '', 'nothing at all: empty, never "undefined"');

  // --- eventName: the event above an album's parent ---
  const deep = crumbs('Home', 'DreamHack', ['DreamHack Summer 06', 'DreamHack Summer 2006'], 'Crewbilder', 'jMn', 'Fredag');
  assert.strictEqual(eventName(deep), 'DreamHack Summer 2006', 'the first album from the top with a number, by its full-year name');
  assert.strictEqual(eventName(crumbs('Home', 'Demoparties', 'Birdie', 'Birdie 13', 'dinet', '2004-04-07')), 'Birdie 13', 'an event number marks an event too');
  assert.strictEqual(eventName(crumbs('Home', 'DreamHack', 'DreamHack Summer 2006', 'Fredag')), null, 'the parent is the event: nothing to add');
  assert.strictEqual(eventName(crumbs('Home', 'DreamHack', 'DreamHack Summer 2006')), null, 'the album is the event');
  assert.strictEqual(eventName(crumbs('Home', 'Lan', 'Crew', 'Anna', 'Fredag')), null, 'no album with a number above');
  assert.strictEqual(eventName(crumbs('Home 2', 'A', 'B', 'C')), null, 'the root is never the event');
  assert.strictEqual(eventName(crumbs('Home')), null, 'the root');
  assert.strictEqual(eventName(null), null, 'no breadcrumb');
  assert.strictEqual(eventName([]), null, 'an empty breadcrumb');
  const deepAlbum: TitleAlbum = { metadata: { albumTitle: 'Fredag', breadcrumbPath: deep }, children: [photo(1, 'IMG_1', 'x/IMG_1.jpg')] };
  assert.strictEqual(photoAltText(deepAlbum, deepAlbum.children[0]!), 'Fredag, jMn, DreamHack Summer 2006, bild 1 av 1', 'the alt text names the event');

  // --- partyIndex: which breadcrumb step is the LAN party ---
  assert.strictEqual(partyIndex(deep), 2, 'the first album from the top with a number in its name');
  assert.strictEqual(partyIndex(crumbs('Home', 'Demoparties', 'Birdie', 'Birdie 13', 'dinet')), 3, 'an event number marks the party');
  assert.strictEqual(partyIndex(crumbs('Home', 'DreamHack', 'DreamHack Summer 2006')), 2, 'the album itself can be the party');
  assert.strictEqual(partyIndex(crumbs('Home', ['Dreamhack Winter 04', 'Dreamhack Winter 2004'], 'Fredag')), 1, 'a party directly below the root');
  assert.strictEqual(partyIndex(crumbs('Home', 'Lan', 'Crew', 'Anna')), 1, 'no name with a number: the top album');
  assert.strictEqual(partyIndex(crumbs('Home 2', 'A', 'B')), 1, 'a number in the root does not make the root a party');
  assert.strictEqual(partyIndex(crumbs('Home 2', 'A', 'B 2006', 'C')), 2, 'and does not hide a numbered album below it');
  assert.strictEqual(partyIndex(crumbs('Home', 'A')), 1, 'a top album');
  assert.strictEqual(partyIndex(crumbs('Home')), -1, 'the root alone has no party');
  assert.strictEqual(partyIndex(null), -1, 'no breadcrumb');
  assert.strictEqual(partyIndex([]), -1, 'an empty breadcrumb');

  // --- partyDescriptionAbove: the party's description, for an album below it ---
  assert.strictEqual(partyDescriptionAbove(deep, [null, 'All DreamHack', 'DHS06 in Elmia', null, 'by jMn', 'the Friday']), 'DHS06 in Elmia', 'the party step, not the top album and not the album itself');
  assert.strictEqual(partyDescriptionAbove(crumbs('Home', 'DreamHack', 'DreamHack Summer 2006'), [null, 'All DreamHack', 'DHS06 in Elmia']), null, 'the album is the party: it has the text as its own description');
  assert.strictEqual(partyDescriptionAbove(deep, [null, 'All DreamHack', null, null, null, null]), null, 'a party without a description gives nothing, never the album above it');
  assert.strictEqual(partyDescriptionAbove(deep, [null, null, '  \n ', null, null, null]), null, 'only spaces is no description');
  assert.strictEqual(partyDescriptionAbove(deep, []), null, 'no descriptions at all');
  assert.strictEqual(partyDescriptionAbove(crumbs('Home'), ['The site']), null, 'the root');
  assert.strictEqual(partyDescriptionAbove(null, ['x']), null, 'no breadcrumb');
  assert.strictEqual(partyDescriptionAbove(crumbs('Home', 'Lan', 'Crew'), [null, 'A small lan', null]), 'A small lan', 'no numbered name: the top album is the party');

  // --- photoShare: what a shared link to a photo shows ---
  {
    const meta = { albumTitle: 'Fredag', albumDescription: 'Fredagens bilder', partyDescription: 'DHS06 in Elmia', breadcrumbPath: deep };
    const album: TitleAlbum = { metadata: meta, children: [photo(1, 'IMG_1', 'x/IMG_1.jpg'), photo(2, 'Vinnarna på scen', 'x/IMG_2.jpg'), photo(3, 'IMG_3.JPG', 'x/IMG_3.JPG', 'Anna')] };
    assert.deepStrictEqual(photoShare(album, album.children[0]!), { title: 'Fredag, jMn, DreamHack Summer 2006, bild 1 av 3', description: 'DHS06 in Elmia' }, 'a file-name title: the describing text, and the party described');
    assert.deepStrictEqual(photoShare(album, album.children[1]!), { title: 'Vinnarna på scen', description: null }, 'a real title stays, and the page keeps its description');
    assert.deepStrictEqual(photoShare(album, album.children[2]!), { title: 'Fredag, jMn, DreamHack Summer 2006, bild 3 av 3, foto: Anna', description: 'DHS06 in Elmia' }, 'the photographer is named in the title when known');
    // the album is the party, or the party has no description: the album's own description
    const own: TitleAlbum = { metadata: { ...meta, partyDescription: undefined }, children: album.children };
    assert.strictEqual(photoShare(own, own.children[0]!).description, 'Fredagens bilder');
    const blank: TitleAlbum = { metadata: { ...meta, partyDescription: '  ' }, children: album.children };
    assert.strictEqual(photoShare(blank, blank.children[0]!).description, 'Fredagens bilder', 'only spaces is no description');
    // bad path: neither has one: null, so the page falls back as before
    const none: TitleAlbum = { metadata: { albumTitle: 'Fredag', albumDescription: null, breadcrumbPath: deep }, children: album.children };
    assert.strictEqual(photoShare(none, none.children[0]!).description, null);
    // bad path: nothing to describe the photo with: the file name stays the title, never an empty one
    assert.deepStrictEqual(photoShare({ metadata: {}, children: [] }, photo(9, 'IMG_9', 'IMG_9.jpg')), { title: 'IMG_9', description: null });
    assert.deepStrictEqual(photoShare({ metadata: {}, children: [] }, photo(9, null, null)), { title: '', description: null }, 'no title at all: empty, never "undefined" or "null"');
    assert.deepStrictEqual(photoShare(album, photo(8, '  Två   ord ', 'x/a.jpg')), { title: 'Två ord', description: null }, 'spaces in a real title are tidied');
  }

  // --- homeTitle and pageTitle ---
  assert.strictEqual(pageTitle({ siteName: 'lanbilder.se', albumTitle: 'Fredag', breadcrumb: deep }), 'Fredag: bilder - jMn - DreamHack Summer 2006 - lanbilder.se', 'a deep album: album, parent, event, site');
  assert.strictEqual(pageTitle({ siteName: 'lanbilder.se', albumTitle: 'Fredag', breadcrumb: deep, photoTitle: 'Bild 1 av 1', isPhoto: true }), 'Bild 1 av 1 - Fredag - jMn - DreamHack Summer 2006 - lanbilder.se', 'a deep photo: label, album, parent, event, site');
  assert.strictEqual(homeTitle('lanbilder.se'), 'lanbilder.se: världens största samling lanparty-bilder', 'the start page title the operator chose');
  assert.strictEqual(homeTitle('Gallery'), 'Gallery', 'another site keeps its name');
  const t = (o: Partial<Parameters<typeof pageTitle>[0]>): string => pageTitle({ siteName: 'lanbilder.se', ...o });
  assert.strictEqual(t({ albumTitle: 'lanbilder.se', breadcrumb: crumbs('Home') }), 'lanbilder.se: världens största samling lanparty-bilder', 'the root album');
  assert.strictEqual(t({}), 'lanbilder.se', 'a page that is neither album nor photo');
  assert.strictEqual(t({ albumTitle: 'Logotyper och press' }), 'Logotyper och press - lanbilder.se', 'a page without breadcrumb is not called "bilder"');
  assert.strictEqual(t({ albumTitle: 'Om lanbilder' }), 'Om lanbilder - lanbilder.se', 'the about page');
  assert.strictEqual(t({ albumTitle: 'DreamHack', breadcrumb: crumbs('Home', 'DreamHack') }), 'DreamHack: bilder - lanbilder.se', 'a top album');
  assert.strictEqual(
    t({ albumTitle: 'DreamHack Winter 04', breadcrumb: crumbs('Home', 'DreamHack', ['DreamHack Winter 04', 'DreamHack Winter 2004']) }),
    'DreamHack Winter 2004: bilder - DreamHack - lanbilder.se',
    'an event: full year, "bilder", its series',
  );
  assert.strictEqual(
    t({ albumTitle: 'Fredag', breadcrumb: crumbs('Home', 'DreamHack', ['DreamHack Summer 08', 'DreamHack Summer 2008'], 'Fredag') }),
    'Fredag: bilder - DreamHack Summer 2008 - lanbilder.se',
    'a day album: the parent with the full year',
  );
  assert.strictEqual(t({ albumTitle: 'Crewbilder', breadcrumb: crumbs('Home', 'X', 'Crewbilder') }), 'Crewbilder - X - lanbilder.se', 'a name that already says "bilder" does not say it twice');
  assert.strictEqual(t({ albumTitle: 'Birdie', breadcrumb: crumbs('Home', 'birdie', 'Birdie') }), 'Birdie: bilder - lanbilder.se', 'an album named as its parent names it once');
  assert.strictEqual(t({ albumTitle: '  Fre\n dag ', breadcrumb: crumbs('Home', 'A', ' Fre  dag ') }), 'Fre dag: bilder - A - lanbilder.se', 'white space collapsed');
  assert.strictEqual(
    t({ albumTitle: 'Fredag', breadcrumb: crumbs('Home', 'DreamHack', ['DreamHack Summer 08', 'DreamHack Summer 2008'], 'Fredag'), photoTitle: 'Bild 1 av 3', isPhoto: true }),
    'Bild 1 av 3 - Fredag - DreamHack Summer 2008 - lanbilder.se',
    'a photo: label, album, parent, site',
  );
  assert.strictEqual(t({ albumTitle: 'HEFFA', breadcrumb: crumbs('Home', 'HEFFA'), photoTitle: 'heffa', isPhoto: true }), 'heffa - lanbilder.se', 'a photo named as its album says it once');
  assert.strictEqual(t({ albumTitle: null, breadcrumb: crumbs('Home'), photoTitle: 'Bild 1 av 1', isPhoto: true }), 'Bild 1 av 1 - lanbilder.se', 'a photo in the root');
  assert.strictEqual(t({ albumTitle: 'A', breadcrumb: crumbs('Home', 'A'), photoTitle: null, isPhoto: true }), 'A - lanbilder.se', 'a photo without any label');
  assert.strictEqual(t({ albumTitle: '', breadcrumb: null }), 'lanbilder.se', 'an empty album title');

  console.log('pageTitle tests passed');
}

run();
