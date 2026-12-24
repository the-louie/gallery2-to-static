/**
 * The `<title>` of a page (SEO-02): the item, what it is in, and the site, e.g.
 * "Fredag - DreamHack Summer 08 - lanbilder.se". One source for the app (`useDocumentTitle`) and the
 * static pages (`backend/pages.ts`), so a crawler sees the same title with and without JavaScript.
 */
export interface PageTitleInput {
    siteName: string;
    /** The album's own title; null/empty when it has none. */
    albumTitle?: string | null;
    /** The album's breadcrumb, root first, the album itself last. */
    breadcrumb?: ReadonlyArray<{ title: string }> | null;
    /** Set on a photo's page: the photo's title (its album then takes the parent's place). */
    photoTitle?: string | null;
    isPhoto?: boolean;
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

export function pageTitle({ siteName, albumTitle, breadcrumb, photoTitle, isPhoto = false }: PageTitleInput): string {
    const trail = breadcrumb ?? [];
    const isRoot = trail.length === 1;
    if (isRoot && !isPhoto) return homeTitle(siteName);
    const album = isRoot ? null : albumTitle;
    // the root's crumb is the site itself, which already ends the title
    const parent = trail.length > 2 ? trail[trail.length - 2]!.title : null;
    const parts: string[] = [];
    for (const raw of [...(isPhoto ? [photoTitle, album] : [album, parent]), siteName]) {
        const part = raw?.replace(/\s+/g, ' ').trim();
        if (part && part.toLowerCase() !== parts[parts.length - 1]?.toLowerCase()) parts.push(part);
    }
    return parts.join(' - ');
}
