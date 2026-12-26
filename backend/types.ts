export interface Child {
    id: number;
    type: string;
    hasChildren: boolean;
    title: string | null;
    description: string | null;
    pathComponent: string | null;
    timestamp: number | null;
    width: number | null;
    height: number | null;
    thumb_width: number | null;
    thumb_height: number | null;
    /**
     * Order weight for sorting items within their parent album. Lower values appear first. Only present when item has explicit ordering configured in Gallery 2.
     */
    order?: number | null;
    /**
     * Gallery 2 view count (g2_ItemAttributesMap.g_viewCount) at export time. Only present when Gallery 2 has one.
     */
    viewCount?: number | null;
    /**
     * Albums only: number of items directly in the album (hidden sub-albums excluded), for the classic theme's "Size: N items".
     */
    childCount?: number;
    /**
     * Relative URL path for full-size image (pathComponent-based, e.g. album/subalbum/photo.jpg).
     */
    urlPath?: string | null;
    /**
     * Relative path (same as urlPath) of the export's 1024px resize for the photo page (PRIO-THEME-05),
     * served under the resized root, or of the upscaled copy of a small photo (config upscaleMinSize).
     * Absent when the photo needs neither, or no resize was made.
     */
    resizeUrlPath?: string | null;
    /**
     * Thumbnail path component extracted from the first photo in the album.
     * Only present for albums (GalleryAlbumItem) that contain photos.
     */
    thumbnailPathComponent?: string | null;
    /**
     * Relative URL path for album thumbnail (pathComponent-based dir + thumb-prefixed filename).
     */
    thumbnailUrlPath?: string | null;
    /**
     * True when the photo is kept but no thumbnail could be generated (source cannot be decoded,
     * LOGIC-12/LOGIC-31): the frontend shows a placeholder instead of requesting a missing file.
     * On an album: the photo that stands for it has no thumbnail file (it could not be made).
     */
    thumbnailMissing?: boolean;
    /**
     * Thumbnail URL path. For GalleryPhotoItem: pathComponent-based dir + thumb-prefixed filename.
     * For GalleryAlbumItem: thumbnail path of the album's highlight image (first-descendant).
     */
    highlightThumbnailUrlPath?: string | null;
    /**
     * ID of the photo used as the album thumbnail.
     * Only present for albums (GalleryAlbumItem) that contain photos.
     */
    thumbnailPhotoId?: number | null;
    /**
     * Thumbnail width extracted from the first photo in the album.
     * Only present for albums (GalleryAlbumItem) that contain photos.
     */
    thumbnailWidth?: number | null;
    /**
     * Thumbnail height extracted from the first photo in the album.
     * Only present for albums (GalleryAlbumItem) that contain photos.
     */
    thumbnailHeight?: number | null;
    /**
     * Highlight image URL for album children (same as metadata.highlightImageUrl for that album).
     * Only present for albums (GalleryAlbumItem) when a highlight can be resolved. Enables parent to display it in child-album lists.
     */
    highlightImageUrl?: string | null;
    /**
     * Total number of GalleryPhotoItem descendants in this album's subtree (exported tree only).
     * Only present for albums (GalleryAlbumItem). Omitted for root in metadata; present on child albums in parent's children.
     */
    totalDescendantImageCount?: number | null;
    /**
     * Items (photos and exported sub-albums) in this album's subtree: Gallery 2's "(N items total)" (PRIO-THEME-04).
     */
    totalDescendantCount?: number | null;
    /**
     * Owner display name resolved from Item.ownerId → User.fullName (trimmed; never the login name). Null when the user is missing or has no full name.
     */
    ownerName?: string | null;
    /**
     * Item summary from Gallery 2 (distinct from description). Null when not set.
     */
    summary?: string | null;
    /**
     * Photos only: the photographer's name, shown on the public photo page ("Fotograf:"). Set by the
     * admin (our first hosting customer, Glitched, requires the credit). Emitted only when non-empty,
     * so the public page shows the line only when it has content.
     */
    photographer?: string | null;
    /**
     * Path-based URL path for this album (path-based routing). Only present for albums (GalleryAlbumItem) when backend emits path-based URLs.
     */
    path?: string | null;
    /**
     * THEME-ALBUM-01: albums only — the effective skin name (nearest ancestor-or-self `items.skin`), so
     * the root list can render the album's decorative skin background. Emitted only when the album has a skin.
     */
    skin?: string | null;
    /**
     * FEATURED-01: root-level albums only — true when the album is flagged featured, so the root list
     * renders it in the top "Featured" section. Emitted only when featured.
     */
    featured?: boolean;
    /** Albums only: the event's own web page (WEB-01), http(s), linked in album lists. Omitted when unset. */
    website?: string | null;
}

/**
 * Breadcrumb item representing a single level in the navigation hierarchy
 */
export interface BreadcrumbItem {
    /** Unique identifier for the album */
    id: number;
    /** Display title for the breadcrumb (raw, not decoded) */
    title: string;
    /** URL path for navigation */
    path: string;
    /**
     * The album's name with its two-digit year written out ("DreamHack Winter 2004"), for page titles
     * and picture texts only (shared/pageTitle.ts). Present only where it differs from `title`.
     */
    searchTitle?: string;
}

/**
 * Album metadata embedded in each album JSON file.
 * Matches the shape produced by getAlbumInfo and consumed by the frontend.
 */
export interface AlbumMetadata {
    albumId: number;
    albumTitle: string | null;
    albumDescription: string | null;
    /** The event's own web page (WEB-01), http(s); omitted when unset. */
    website?: string | null;
    albumTimestamp: number | null;
    ownerName: string | null;
    /** Breadcrumb path from root to this album */
    breadcrumbPath?: BreadcrumbItem[];
    /**
     * Highlight image URL for the album (recursive first-image fallback; no highlightId in schema).
     * Uses pathComponent-based relative path.
     */
    highlightImageUrl?: string | null;
    /**
     * Picture for link previews (og:image, SEO-04): the highlight's 1024px copy, or its original when
     * there is no copy; for the root the first featured album's. Encoded, from the site root
     * (`/g2data/resized/…`). Omitted when the album has no photo.
     */
    previewImage?: string | null;
    /**
     * The description of the LAN party the album belongs to (`partyIndex` in shared/pageTitle.ts), for the
     * description of a shared photo link. Present only when the party is an album above this one and has a
     * description; an album that is the party itself has it as `albumDescription`.
     */
    partyDescription?: string | null;
    /**
     * Total number of GalleryPhotoItem descendants in this album's subtree (exported tree only).
     * Omitted for root album; set for non-root albums so frontend can show "X images total".
     */
    totalDescendantImageCount?: number | null;
    /** Items (photos and exported sub-albums) below the album; Gallery 2's descendentCount (PRIO-THEME-04). */
    totalDescendantCount?: number | null;
    /**
     * THEME-ALBUM-01: the effective skin name for this album (nearest ancestor-or-self `items.skin`),
     * looked up in skins.json by the frontend. Omitted when the album has no skin.
     */
    skin?: string | null;
    /**
     * THEME-ALBUM-01: true when THIS album directly sets the skin (not merely inherits it). The frontend
     * shows the skin's logo in place of the title only on the owning album, so sub-albums keep their own
     * titles. Omitted when false.
     */
    skinOwned?: boolean;
}

/**
 * The highlight photo Gallery 2 chose for an album (PRIO-THEME-02): the photo id and the albums
 * between the album and the photo, top first (empty when the photo is a direct child).
 */
export interface AlbumHighlight {
    photoId: number;
    chain: Array<{ id: number; pathComponent: string | null; title: string | null }>;
}

/**
 * Album JSON file structure: metadata for the album plus its children.
 */
export interface AlbumFile {
    metadata: AlbumMetadata;
    children: Child[];
}

interface MysqlSettings {
    host: string;
    user: string;
    password?: string;
    database: string;
    port?: number;
}

interface GallerySettings {
    tablePrefix: string;
    columnPrefix: string;
}

export interface Config {
    mysqlSettings: MysqlSettings;
    gallerySettings: GallerySettings;
    thumbPrefix: string;
    rootId?: number;
    ignoreAlbums?: Array<string | number>;
    /** Single items (photos) to leave out of the export, by Gallery 2 ID (SEC-18). */
    ignoreItems?: Array<string | number>;
    onlyAlbums?: Array<string>;
    /** Symlink tree of the exported full-size images only, served at /g2data/albums/ (publishImages.ts, SEC-18). */
    publishedAlbumsRoot?: string;
    /** If true (default), verify image paths after extraction; requires image-config.json baseUrl. */
    verifyImagePaths?: boolean;
    /** Override path to image-config.json (default: frontend/public/image-config.json). */
    imageConfigPath?: string;
    /** Timeout in ms per image URL fetch (default 10000). */
    verifyTimeoutMs?: number;
    /** Max concurrent HTTP requests during verification (default 5). */
    verifyConcurrency?: number;
    /** Path to full-size images (relative to project root). Default: frontend/public/g2data/albums */
    albumsRoot?: string;
    /** Path to thumbnails output (relative to project root). Default: frontend/public/g2data/thumbnails */
    thumbnailsRoot?: string;
    /** Skip thumbnail generation when true (e.g. pre-generated thumbnails). Default: false */
    skipThumbnailGeneration?: boolean;
    /** Max width for generated thumbnails. Default: 400 */
    thumbnailMaxWidth?: number;
    /** Max height for generated thumbnails. Default: 400 */
    thumbnailMaxHeight?: number;
    /** JPEG quality for thumbnails (1-100). Default: 80 */
    thumbnailQuality?: number;
    /** Where the 1024px photo-page resizes go (relative to project root). Default: frontend/public/g2data/resized */
    resizedRoot?: string;
    /** Longest side of the photo-page resize; photos no larger get none. Default: 1024 (lanbilder.se's Gallery 2 setting) */
    resizeMaxSize?: number;
    /** JPEG quality of the resizes (1-100). Default: 85 */
    resizeQuality?: number;
    /**
     * Photos whose longest side is below this get an UPSCALED photo-page copy (Lanczos3) with this
     * longest side, so a tiny 1997 original is not shown smaller than its thumbnail (operator,
     * 2026-10-26). Unset: no upscales. lanbilder2: 768 (Gallery 2's old photo-page width).
     */
    upscaleMinSize?: number;
    /** Max concurrent thumbnail generations. Default: 5 */
    thumbnailConcurrency?: number;
    /**
     * Override for layout-header-description (site description shown in header).
     * When absent, empty string, false, or null, the backend extracts from the database (root album description).
     */
    layoutHeaderDescriptionOverride?: string | null;
    /**
     * Canonical site origin for SEO files (sitemap.xml <loc>, robots.txt Sitemap line), e.g.
     * "https://lanbilder.se" (no trailing slash, the apex; www 301s to it). When unset, a run skips
     * writing sitemap.xml / robots.txt.
     */
    siteUrl?: string;
    /**
     * The served web root (dist) where sitemap.xml and robots.txt are written, relative to the project
     * root or absolute. Default: frontend/dist. These files must sit at the site root, not under /data/.
     */
    webRoot?: string;
    /**
     * The served web root (the frontend's dist) where the static HTML pages are written, one per album
     * and photo (backend/pages.ts), relative to the project root or absolute. It must hold the built
     * index.html. When unset (or `siteUrl` is unset), no pages are written.
     */
    pagesRoot?: string;
}
