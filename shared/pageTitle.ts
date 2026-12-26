/**
 * The `<title>` of a page (SEO-02, SEO-12): the item, what it is in, and the site, e.g.
 * "Fredag: bilder - DreamHack Summer 2008 - lanbilder.se". One source for the app
 * (`useDocumentTitle`) and the static pages (`backend/pages.ts`), so a crawler sees the same title
 * with and without JavaScript.
 *
 * The titles use the words people type into a search engine: the full year where an album name ends
 * in a two-digit one ("DreamHack Winter 04" is searched as "dreamhack winter 2004"), the word
 * "bilder" on album pages, and the event on photo pages whose own title is only a file name.
 * Only titles and picture texts are built here. The album names shown on the pages do not change.
 */

/** One step of an album's breadcrumb, as the album files carry it. */
export interface TitleCrumb {
    title: string;
    /** The album's name with the full year, set by the generator only where it differs from `title`. */
    searchTitle?: string;
}

export interface PageTitleInput {
    siteName: string;
    /** The album's own title; null/empty when it has none. */
    albumTitle?: string | null;
    /** The album's breadcrumb, root first, the album itself last. */
    breadcrumb?: ReadonlyArray<TitleCrumb> | null;
    /** Set on a photo's page: the photo's title, or its `photoLabel` when the title is a file name. */
    photoTitle?: string | null;
    isPhoto?: boolean;
}

/**
 * The year the Gallery 2 import stamped on every album that existed then. An album dated in this
 * year may be older than its date says, so its name is the better witness (see `fullYearTitle`).
 */
export const IMPORT_YEAR = 2005;

/** The oldest event on the site is from 1997; two-digit endings from 90 up are read as 19xx. */
const FIRST_OLD_YEAR = 90;

/**
 * A name that ends in a word of letters only, an optional space, an optional apostrophe, and
 * exactly two digits ("Winter 04", "Winter'04", "Winter '04"). The word may not hold digits itself:
 * "day 0x05" is a hexadecimal number, not a year.
 */
const RE_TWO_DIGIT_END = /^((?:.*[^\p{L}\p{N}])?\p{L}+) ?['’]?(\d{2})$/u;

/**
 * An album name with its two-digit year written out: "DreamHack Winter 04" gives "DreamHack Winter
 * 2004". Two digits at the end of a name are often not a year but the number of the event
 * ("Birdie 12" was held in 2002), so the name changes only when the album's date agrees:
 * the event year ends in the same two digits, or the album carries the import year and the digits
 * are a year before it (00 to 04, or 90 to 99). Anything else comes back unchanged.
 */
export function fullYearTitle(title: string, eventYear: number | null | undefined): string {
    const m = RE_TWO_DIGIT_END.exec(title.trim());
    if (!m) return title;
    const digits = Number(m[2]);
    let year: number | null = null;
    if (eventYear && Number.isInteger(eventYear) && eventYear % 100 === digits) year = eventYear;
    // the import year's own digits are already caught by the line above
    else if (eventYear === IMPORT_YEAR && digits < IMPORT_YEAR % 100) year = 2000 + digits;
    else if (eventYear === IMPORT_YEAR && digits >= FIRST_OLD_YEAR) year = 1900 + digits;
    return year === null ? title : `${m[1]} ${year}`;
}

function letters(s: string): string {
    return s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

/**
 * True when a photo's title says nothing a file name does not: it is empty, or it is the file's
 * name with or without the extension, whatever the spaces, underscores and case ("IMG 0318" for
 * `IMG_0318.JPG`). `fileName` may be a path, as a photo's `pathComponent` is in the album files
 * (`dreamhack/dhw04/IMG_0318.JPG`); only its last part is the file's name.
 */
export function isFileNameTitle(title: string | null | undefined, fileName: string | null | undefined): boolean {
    const t = letters(title ?? '');
    if (t === '') return true;
    const file = (fileName ?? '').split('/').pop() ?? '';
    return t === letters(file) || t === letters(file.replace(/\.[^.]*$/, ''));
}

/** A photo as these functions read it (a `Child` of an album file). */
export interface TitlePhoto {
    id: number;
    type: string;
    title: string | null;
    pathComponent: string | null;
    photographer?: string | null;
}

/** An album file as these functions read it. */
export interface TitleAlbum {
    metadata: { albumTitle?: string | null; albumDescription?: string | null; partyDescription?: string | null; breadcrumbPath?: ReadonlyArray<TitleCrumb> };
    children: ReadonlyArray<TitlePhoto>;
}

/** "Bild 12 av 340": the photo's place among the album's photos, or "" when it is not one of them. */
function photoPlace(album: TitleAlbum, photo: TitlePhoto): string {
    const photos = album.children.filter((c) => c.type === 'GalleryPhotoItem');
    const index = photos.findIndex((c) => c.id === photo.id);
    return index < 0 ? '' : `Bild ${index + 1} av ${photos.length}`;
}

/**
 * The first part of a photo page's title: the photo's own title, or its place in the album when the
 * title is only a file name (nobody searches for "IMG_0318").
 */
export function photoLabel(album: TitleAlbum, photo: TitlePhoto): string {
    const own = photo.title?.replace(/\s+/g, ' ').trim() ?? '';
    if (!isFileNameTitle(own, photo.pathComponent)) return own;
    return photoPlace(album, photo) || own;
}

const crumbName = (c: TitleCrumb): string => (c.searchTitle ?? c.title).replace(/\s+/g, ' ').trim();

/**
 * The event an album belongs to, when the album and its parent do not already name it: the first
 * album from the top whose name holds a number ("DreamHack Summer 2006", "Birdie 13", "A-LAN #29").
 * A day album three levels down ("Fredag" in a photographer's album) would otherwise have a title
 * without the one word people search for. Null when there is no such album above the parent.
 */
export function eventName(breadcrumb: ReadonlyArray<TitleCrumb> | null | undefined): string | null {
    const above = (breadcrumb ?? []).slice(1, -2);
    const event = above.find((c) => /\d/.test(crumbName(c)));
    return event ? crumbName(event) : null;
}

/** The album, its parent and its event as a search engine should read them, innermost first; the root is left out. */
function albumNames(album: TitleAlbum): string[] {
    const trail = album.metadata.breadcrumbPath ?? [];
    const names = trail.slice(1).slice(-2).reverse().map(crumbName);
    // An album without a title has a placeholder in its breadcrumb step ("Album 123"); it is no name.
    if (trail.length > 1 && album.metadata.albumTitle !== undefined && !album.metadata.albumTitle?.trim()) names[0] = '';
    if (names.length === 0 && trail.length !== 1 && album.metadata.albumTitle?.trim()) names.push(album.metadata.albumTitle.trim());
    const event = eventName(trail);
    if (event) names.push(event);
    return names.filter((n, i) => n !== '' && n.toLowerCase() !== names[i - 1]?.toLowerCase());
}

/**
 * The text of a photo's `alt` attribute. A photo with a real title keeps it. One whose title is a
 * file name is described by where it was taken: "Fredag, DreamHack Summer 2008, bild 12 av 340"
 * (album, its parent, the event when those two do not name it, the photo's place),
 * with ", foto: <name>" when the photographer is known.
 */
export function photoAltText(album: TitleAlbum, photo: TitlePhoto): string {
    const own = photo.title?.replace(/\s+/g, ' ').trim() ?? '';
    if (!isFileNameTitle(own, photo.pathComponent)) return own;
    const place = photoPlace(album, photo);
    const parts = [...albumNames(album), ...(place ? [place.charAt(0).toLowerCase() + place.slice(1)] : [])];
    if (parts.length === 0) return own;
    const by = photo.photographer?.replace(/\s+/g, ' ').trim();
    if (by) parts.push(`foto: ${by}`);
    const text = parts.join(', ');
    return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Which step of a breadcrumb (root first, the album last) is the LAN party the album belongs to: the first
 * album from the top whose name holds a number ("DreamHack Summer 2006", "Birdie 13"), the album itself
 * included; when no name holds a number, the top album below the root. -1 for the root alone.
 */
export function partyIndex(breadcrumb: ReadonlyArray<TitleCrumb> | null | undefined): number {
    const trail = breadcrumb ?? [];
    if (trail.length < 2) return -1;
    const numbered = trail.findIndex((c, i) => i > 0 && /\d/.test(crumbName(c)));
    return numbered > 0 ? numbered : 1;
}

/**
 * The LAN party's description for an album below the party: `descriptions` holds the description of each
 * breadcrumb step, in the same order. Null when the album is the party itself (its own description is the
 * party's), when the party has none, and for the root.
 */
export function partyDescriptionAbove(breadcrumb: ReadonlyArray<TitleCrumb> | null | undefined, descriptions: ReadonlyArray<string | null | undefined>): string | null {
    const at = partyIndex(breadcrumb);
    if (at < 0 || at >= (breadcrumb ?? []).length - 1) return null;
    return descriptions[at]?.trim() ? descriptions[at]! : null;
}

/**
 * What a shared link to a photo shows (the operator's choice of 2026-12-26: "description text + the lanparty
 * description for seo purposes"). This function is the one place that decides which text is the title and
 * which the description, for the share tags and the structured data alike.
 *
 * A photo whose title is only a file name: the title is the describing text of `photoAltText` ("Fredag,
 * DreamHack Summer 2008, bild 12 av 340"), since a long title is cut off where links are shown; the
 * description is the LAN party's description (`partyDescription`, or the album's own when the album is the
 * party or the party has none). A photo with a real title keeps it, and `description` is null: the page
 * keeps the description it has. Descriptions come back as stored; the caller makes them plain text.
 */
export function photoShare(album: TitleAlbum, photo: TitlePhoto): { title: string; description: string | null } {
    const own = photo.title?.replace(/\s+/g, ' ').trim() ?? '';
    if (!isFileNameTitle(own, photo.pathComponent)) return { title: own, description: null };
    const described = photoAltText(album, photo); // the file name itself when there is nothing to describe the photo with
    const party = album.metadata.partyDescription?.trim() || album.metadata.albumDescription?.trim() || null;
    return { title: described, description: party };
}

/** The site this start page title belongs to; another site built from this code keeps its own name. */
const HOME_TITLE_SITE = 'lanbilder.se';
/** The site's own words since 2005, chosen by the operator as the start page title (2026-12-24). */
const HOME_TITLE = 'lanbilder.se: världens största samling lanparty-bilder';

/**
 * The title of the start page. The one place to change it, for the static page and the app at once.
 */
export function homeTitle(siteName: string): string {
    const name = siteName.replace(/\s+/g, ' ').trim();
    return name.toLowerCase() === HOME_TITLE_SITE ? HOME_TITLE : name;
}

/** The word that says what an album page holds, in the site's language. */
const PICTURES_WORD = 'bilder';

export function pageTitle({ siteName, albumTitle, breadcrumb, photoTitle, isPhoto = false }: PageTitleInput): string {
    const trail = breadcrumb ?? [];
    const isRoot = trail.length === 1;
    if (isRoot && !isPhoto) return homeTitle(siteName);
    const own = trail.length > 1 ? trail[trail.length - 1]! : null;
    const album = isRoot ? null : (own?.searchTitle ?? albumTitle);
    // the root's crumb is the site itself, which already ends the title
    const parentCrumb = trail.length > 2 ? trail[trail.length - 2]! : null;
    const parent = parentCrumb ? (parentCrumb.searchTitle ?? parentCrumb.title) : null;
    const clean = (raw: string | null | undefined): string => raw?.replace(/\s+/g, ' ').trim() ?? '';
    const parts: string[] = [];
    const event = eventName(trail);
    for (const raw of [...(isPhoto ? [photoTitle, album, parent, event] : [album, parent, event]), siteName]) {
        const part = clean(raw);
        if (part && part.toLowerCase() !== parts[parts.length - 1]?.toLowerCase()) parts.push(part);
    }
    // an album in the tree says that it holds pictures; a page without a breadcrumb (about, press) does not
    if (!isPhoto && own && clean(album) && parts.length > 1 && !parts[0]!.toLowerCase().includes(PICTURES_WORD)) parts[0] = `${parts[0]}: ${PICTURES_WORD}`;
    return parts.join(' - ');
}
