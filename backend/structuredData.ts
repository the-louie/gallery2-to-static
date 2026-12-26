/**
 * Structured data (schema.org, as JSON-LD) for the static pages: what the page is, in a form a
 * search engine reads without guessing. An album page is an `ImageGallery`, a photo page an
 * `ImageObject`, and both carry a `BreadcrumbList`.
 *
 * Pure builders. The callers in pages.ts give absolute URLs and plain text; nothing here reads
 * files or knows the site's paths. `ldScript` turns the objects into the one script element.
 */

const CONTEXT = 'https://schema.org';

/** Photos listed inside an album's `ImageGallery`. Each one adds 400 to 600 bytes to the page. */
export const GALLERY_MAX_PHOTOS = 50;

export interface LdCrumb {
    name: string;
    /** Absolute URL of the album. */
    url: string;
}

export interface LdPhoto {
    name: string;
    /** What the picture is from, such as the LAN party's description; left out when empty. Set on a photo's own page only. */
    description?: string | null;
    /** Absolute URL of the photo's page. */
    url: string;
    /** Absolute URL of the picture file shown on the photo's page. */
    contentUrl: string;
    /** Absolute URL of the thumbnail; left out when there is none. */
    thumbnailUrl?: string | null;
    /** The photographer's name; left out when unknown. */
    creator?: string | null;
    /** The credit line when the photographer is unknown, such as "Via lanbilder.se": where the picture is published, not who took it. */
    credit?: string | null;
    /** Unix seconds; left out when missing or not a real date. */
    timestamp?: number | null;
}

export interface LdGallery {
    name: string;
    url: string;
    description?: string | null;
    /** Absolute URL of the album's preview picture. */
    image?: string | null;
    siteName: string;
    siteUrl: string;
    photos: LdPhoto[];
}

type Ld = Record<string, unknown>;

const text = (s: string | null | undefined): string => (s ?? '').replace(/\s+/g, ' ').trim();

/** The site's time zone: a photo taken at 00:30 on a Swedish summer night belongs to that day, not the UTC day before. */
const SITE_TIME_ZONE = 'Europe/Stockholm';
/** Year, month and day in the site's time zone; read as parts, so the result does not depend on a locale's date pattern. */
const DATE_PARTS = new Intl.DateTimeFormat('en-US', { timeZone: SITE_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });

/** The Swedish calendar date of a Unix time as YYYY-MM-DD, or null when it is not a usable time. */
export function isoDate(seconds: number | null | undefined): string | null {
    if (typeof seconds !== 'number' || seconds <= 0) return null;
    // a time that is not a number of seconds (NaN, infinite, beyond the calendar) gives an invalid date
    const d = new Date(seconds * 1000);
    if (Number.isNaN(d.getTime())) return null;
    const part = (type: 'year' | 'month' | 'day'): string => DATE_PARTS.formatToParts(d).find((p) => p.type === type)?.value ?? '';
    const date = `${part('year')}-${part('month')}-${part('day')}`;
    // a year of more or fewer than four digits is no date a reader of the page could mean
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null;
}

/**
 * The page's place in the album tree. Null for fewer than two steps: a list with only the start
 * page says nothing, and Google reports a one-step list as an error.
 */
export function breadcrumbLd(crumbs: LdCrumb[]): Ld | null {
    const steps = crumbs.filter((c) => text(c.name) !== '' && c.url !== '');
    if (steps.length < 2) return null;
    return {
        '@context': CONTEXT,
        '@type': 'BreadcrumbList',
        itemListElement: steps.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: text(c.name), item: c.url })),
    };
}

/** One photo, without `@context` (the caller nests it or adds the context). */
function imageObject(p: LdPhoto): Ld {
    const out: Ld = { '@type': 'ImageObject', name: text(p.name), url: p.url, contentUrl: p.contentUrl };
    const description = text(p.description);
    if (description) out.description = description;
    if (p.thumbnailUrl) out.thumbnailUrl = p.thumbnailUrl;
    // Google's image metadata needs a credit. Without a known photographer the line says where the
    // picture is published; the site is never put in a field that means creator or copyright owner.
    const creator = text(p.creator);
    if (creator) out.creator = { '@type': 'Person', name: creator };
    const credit = creator || text(p.credit);
    if (credit) out.creditText = credit;
    const date = isoDate(p.timestamp);
    if (date) out.dateCreated = date;
    return out;
}

/** An album page: the gallery, the site it belongs to, and its first `GALLERY_MAX_PHOTOS` photos. */
export function galleryLd(g: LdGallery): Ld {
    const out: Ld = { '@context': CONTEXT, '@type': 'ImageGallery', name: text(g.name), url: g.url };
    const description = text(g.description);
    if (description) out.description = description;
    if (g.image) out.image = g.image;
    out.isPartOf = { '@type': 'WebSite', name: text(g.siteName), url: g.siteUrl };
    const photos = g.photos.slice(0, GALLERY_MAX_PHOTOS).map(imageObject);
    if (photos.length > 0) out.associatedMedia = photos;
    return out;
}

/** A photo page: the picture and the album it is part of. */
export function photoLd(p: LdPhoto, album: { name: string; url: string }): Ld {
    return { '@context': CONTEXT, ...imageObject(p), isPartOf: { '@type': 'ImageGallery', name: text(album.name), url: album.url } };
}

/**
 * The script element for a page's head, or '' when there is nothing to say. `<`, `>` and `&` are
 * written as \u escapes, so a title that holds `</script>` cannot end the element, and the two
 * line separators JavaScript does not allow in a string are escaped as well. `data-ld` marks the
 * element for the app, which removes it when the visitor moves to another page.
 */
export function ldScript(items: Array<Ld | null>): string {
    const real = items.filter((i): i is Ld => i !== null);
    if (real.length === 0) return '';
    const json = JSON.stringify(real.length === 1 ? real[0] : real)
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e')
        .replace(/&/g, '\\u0026')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');
    return `<script type="application/ld+json" data-ld="1">${json}</script>`;
}
