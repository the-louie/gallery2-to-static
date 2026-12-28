# Classic theme = Gallery 2 Matrix, as lanbilder.se ran it in 2006

Paths below that begin with `/srv/share/hosting/lanbilder2/inspo/` are inside the archive `lanbilder2-inspo-20261228.tar` since 2026-12-28 (see `docs/orig-page/README.md`).

Spec for THEME-01 (Sprint 11). The default theme (`classic`) reproduces Gallery 2.0's **Matrix** theme as lanbilder.se served it, 1:1, with the leave-outs below. The light and dark themes keep their own layout.

**Template** for every album page, the root included (operator, 2026-10-25): `docs/orig-page/2006/dhphotos.html` (DreamHack Winter 05 › Battlefrag.com, 287 photos). Photo page: `docs/orig-page/2006/photo-CIMG0053_.html`. CSS: `docs/orig-page/2006/matrix-theme.css`. Sources and the other captures: `docs/orig-page/README.md`.

## Page structure (top to bottom)

```
#gallery (padding 8px, white)
├─ #gsNavBar  (border top+bottom 1px #ccc)
│   ├─ .gbSystemLinks (float right)        ← Login / Register: LEFT OUT (see below)
│   └─ .gbBreadCrumb  "lanbilder.se » DreamHack » DreamHack Winter 05 » Battlefrag.com"
└─ table 100%: [ #gsSidebarCol | content ]
    ├─ #gsSidebar (175px, border-right 1px #ccc)
    │   ├─ search block: text box "Search the Gallery" (size 18) + "Advanced Search" (icon)
    │   ├─ item links: "View Slideshow", "View Slideshow (Fullscreen)" (icons)   ← "Add Comment" LEFT OUT
    │   └─ peer list: h3 parent title; "1. DH-Photo" … "6. G3", "...", "18. mave"; current = bold #0b6cff, not a link
    └─ #gsContent (border 1px #ccc where gbBlock borders apply)
        ├─ .gbBlock.gcBackground1: [ h2 title + description | 30%: Date / Owner / Size: N items ]
        ├─ .gbBlock.gcBackground2.gbNavigator: first/previous (left) … next/last (right)
        ├─ .gbBlock: table#gsThumbMatrix, 3 columns × 4 rows (width 33% each)
        │     cell: thumbnail (150px box) / bold title / "Date: 26/11/2005" / "Views: 1074"
        ├─ navigator again
        └─ #gsPages.gbBlock.gcBackground1: "Page: 1 2 3 4 5 6 ... 24" (current unlinked)
#gsFooter: badges XHTML 1.0, Gallery 2, "Unpossible" (80×15 each)
```

Photo page: same frame. Header block: h2 photo title | 30%: Date, Owner, "Fotograf:" (PHOTOG-01, only when set), "Size:" select (we have one size), "Full size: 1200x1600" link. The thumbnail grid cell (MatrixThumbMatrix) also shows "Fotograf:" under the Date when the photo has one. Navigator, `#gsImageView` with the image (Gallery 2 showed a 768px resize), navigator. Sidebar peer list lists the album's photos ("1. CIMG0053_.JPG" … "287. CIMG0056h.JPG").

## Peer list

Ported from Gallery 2.3.2 (`utils/matrixPeers.ts`): the window of `core.LoadPeers` with the theme's windowSize 6 (the current peer with neighbours to six entries, widened when it touches an end, plus the first and the last; "..." for a gap) and `entitytruncate:14` for titles (cut to 11 characters at a word boundary, then "..."). An album lists its siblings under the parent's title; a photo lists its album's items. Checked against both 2006 pages (`inspo/screens/t05-sidebar-compare.png`).

## Values (from `matrix-theme.css`)

| What | Value |
|---|---|
| Base font | `#gallery`: Verdana, Arial, Helvetica, sans-serif; 62.5% (10px); colour #333; background #fff |
| Headings h2/h3/h4, `.giTitle` | "Trebuchet MS", Arial, Verdana, Helvetica; 1.3em (13px) bold; margin 0 |
| Links | bold, no underline, #6b8cb7; hover underline #f4560f; active #f9c190 |
| Backgrounds | `.gcBackground1` #eee, `.gcBackground2` #e7e7e7 |
| Borders | `.gcBorder1` 0 solid #ccc (each block sets the widths) |
| `.gbBlock` | padding 0.7em; border-bottom 1px (inherits #ccc) |
| `#gallery` | padding 8px |
| Nav bar | border top + bottom 1px; breadcrumb 1.1em (11px) bold, padding 4px 8px; each item after the first: 14px left padding with `icon_path_separator.gif` (10×10 "»") |
| System links | float right, padding 4px 6px, items 0 4px |
| Sidebar | 175px wide, border-right 1px, overflow hidden; column `width: 1%` |
| Sidebar links | search "Advanced Search": block, padding 3px; item links block, padding 3px, 22px left padding for the 20×16 icon; peer list links block, padding 3px |
| `.giDescription` | 1.1em (11px), line-height 1.4em |
| `.giInfo` | 0.9em (9px), #888; each `span.summary` on its own line |
| Item cell | `td.giItemCell`: padding 1em, centered |
| Navigator | next/last float right (`text-align: right` when there is no previous); links get 27px padding with the 27×11 arrow gifs (`nav_first/prev/next/last.gif`) |
| Pager | `#gsPages span`: padding 0 0.3em |
| Thumbnails | 150×150 centre-cropped squares from Gallery 2's `squarethumb` module (57,741 of 58,574 thumbnails; 630 plain `thumbnail|150/200/250`, 1 hand crop) | ours are 300px for 2× screens, cropped to a 150px square with `object-fit: cover` (same centre crop) |
| Date format | `DD/MM/YYYY` ("Date: 26/11/2005"; operator, 2026-10-26. The 2006 captures are mixed: dhphotos and the photo page show `11/26/2005`, the root and dhw05 pages `17/11/2005`) |
| Items per page | 12 (3 columns × 4 rows), the site's Matrix setting (287 items → 24 pages) |

Assets (`frontend/src/assets/matrix/`, all under 1.3 KB, so Vite inlines them into the CSS; no image file reaches `dist/`): the 2006 files, byte-identical to Gallery 2.3.2's: `icon_path_separator.gif`, `nav_first|prev|next|last.gif` (themes/matrix/images), `advanced_search.gif`, `view_slideshow.gif`, `view_fullscreen_slideshow.gif` (icon pack paularmstrongdesigns), footer badges `xhtml10.png`, `gallery.gif`, `g2-unpossible.png`. Gallery 2 © the Gallery project, GPL-2.0. The CSS is written for this app from the values above, not copied.

## Left out (operator, 2026-10-25)

- Login / Register links (nav bar, right). Notes for the future below.
- "Add Comment" (sidebar item links): there are no comments.
- The ad banner text in the header ("Ju fler som klickar på bannern…", "Varför har vi reklam på Sidan?") and AdSense; `#gsHeader` is empty, so it is left out.
- The "About us" block below the footer.
- Template bug: the peer list on `dhw05.html` has no line breaks and overflows; long titles wrap here.

## Login / Register (for later, FUT-02)

Operator: "create detailed notes about the login/register links, we will need it in the future update."

- **Place:** `#gsNavBar .gbSystemLinks`, floated right on the breadcrumb line, padding 4px 6px; each link a `span.block-core-SystemLink` with 0 4px padding. Same style as the breadcrumb: 11px bold, link colour #6b8cb7, hover #f4560f underlined. Order: "Login", "Register".
- **Gallery 2.0 targets** (from `dhphotos.html`): `main.php?g2_view=core.UserAdmin&g2_subView=core.UserLogin&g2_return=<this page>&g2_returnName=album` and `main.php?g2_view=core.UserAdmin&g2_subView=register.UserSelfRegistration&g2_return=<this page>&g2_returnName=album`. Gallery 2 returned to `g2_return` after login. Session in `g2_GALLERYSID` (URL or cookie).
- **Logged in,** Gallery 2 showed "Your Account" (`core.UserAdmin`, `core.UserPreferences`) and "Logout" (`core.Logout`) in the same place, and the sidebar item-link block gained the album actions the user was allowed (as in `/srv/share/hosting/lanbilder2/inspo/gallery2_theme/107388-81263-i_rc.jpg`: edit album, add album, delete album, move album, set as highlight, edit permissions, edit captions, add items, delete items, reorder items, RSS feeds), each with its icon from the same icon pack.
- **New design (FUT-02):** the public site keeps them hidden. On the admin hostname the same two places render: "Login" goes to the Cloudflare Access login and back to the same page; "Register" becomes a request-access link (no self-registration). After login: "Your account" and "Logout"; item links show only what the user's album delegation allows.

## Phones

Gallery 2 had no small-screen layout. Below 700px wide (`@media (max-width: 699px)` in the Matrix CSS files): the sidebar moves under the content, the matrix drops to 2 columns (the table body becomes one wrapping flex row and the `tr`s `display: contents`, so cells flow 2 per line with no orphan third cell — S13 T-05), the album/photo header stacks, the smallest text (`.giInfo`) is 12px, the search box and size select are 44px tall with 16px text (no iOS zoom), and nav/pager/sidebar links are 44px tap targets. Long URLs in descriptions wrap (`overflow-wrap: anywhere`; one widened the search page to 548px).

**Checked 2026-10-25 (Sprint 11 T-11)** with `scratchpad/mobilecheck.cjs` (puppeteer device presets): iPhone SE, iPhone 15 Pro, Pixel 5, Galaxy S8, iPad Mini, each portrait and landscape, and a 320px viewport; pages: root, album page 1 and 24, photo, search, an old `/v/` URL. Per page: no horizontal scroll, no image wider than the viewport, no console errors; on phones also tap targets ≥ 44px, text ≥ 12px, sidebar below the content. **66/66 pass.** Screenshots and `results.json`: `/srv/share/hosting/lanbilder2/inspo/screens/mobile/`. Tablets (≥ 700px) get the desktop layout with the 2006 sizes (9px info text), as intended.

## HTML and HTTP headers like the old site (Sprint 11 T-12)

Operator, 2026-10-25: make it less obvious that the site is a reproduction. Compared `docs/orig-page/2006/*.html` heads and the 2006 response headers (the Wayback `id_` copy keeps them as `X-Archive-Orig-*`) with lanbilder-new.

| What | 2006 | Now | How |
|---|---|---|---|
| Doctype | XHTML 1.0 Strict | same | `frontend/index.html` (browsers render it in standards mode) |
| Charset meta | `<meta http-equiv="Content-Type" content="text/html; charset=UTF-8"/>` | same | `index.html` |
| `<title>` | item title; `lanbilder.se` on the root | same | `index.html` `%VITE_SITE_NAME%`, then `MatrixFrame` sets `document.title` per page |
| `<meta name="description">`, `keywords` | the 2006 texts on album/photo pages | the same texts on every page | `VITE_META_DESCRIPTION`, `VITE_META_KEYWORDS` (`.env.production.local`), `siteMetaPlugin` in `vite.config.ts` |
| `<body class="gallery">`, `<div id="gallery">` | yes | yes | `index.html`, `MatrixFrame` |
| `Content-Type` | `text/html; charset=UTF-8` | same | nginx `charset UTF-8` |
| `X-Powered-By` | `PHP/5.0.4` | same | nginx `add_header` (in every `location` that has `add_header`, since nginx does not inherit them) |
| `Server` | `Apache/2.0.54 (FreeBSD) PHP/5.0.4` | `cloudflare` | **cannot match**: Cloudflare overwrites it on every proxied response; its header rules cannot set it |
| `Set-Cookie: GALLERYSID` | session cookie | none | left out: no sessions, and a cookie would need consent handling |
| Cloudflare's own | — | `cf-ray`, `cf-cache-status`, `alt-svc`, `nel`/`report-to` | operator, zone-wide: NEL and HTTP/3 can be switched off in the Cloudflare zone; `cf-ray` cannot |
| Viewport meta, `modulepreload`/asset links, `<div id="root">` | — | present | needed by the phone layout and the app |
| `X-Content-Type-Options: nosniff`, `Cache-Control: no-cache` on HTML | — | kept | security and deploy hygiene outweigh the tell |
| Icons/theme CSS as separate files | `icons.css`, `theme.css` | one bundled stylesheet | not worth splitting |

## Status after Sprint 11 T-10 (2026-10-25)

Deployed on the test host. Side-by-side with the 2006 captures at 1280px (`/srv/share/hosting/lanbilder2/inspo/screens/t07-compare.png`, `t08-compare.png`): the album and photo pages have the same blocks at the same positions. Differences seen, for T-13 (`PRIO-THEME` rows) and T-11:

| # | Where | 2006 | Now | Note |
|---|---|---|---|---|
| 1 | Matrix rows | 225px per row | same (223px rows, document 1118px on both) | fixed in T-13: `.gbBlock` borders and the footer padding |
| 2 | Root page | Classic list layout | Matrix layout | by decision (operator): the template applies to every album |
| 3 | Root "Owner" | "Gallery Administrator" | "Gallery Administrator" | Sprint 12 T-05 (operator decision) |
| 4 | Album cells | Gallery 2's chosen highlight, 150×150 | the same chosen highlight (Sprint 12 T-01: the album's thumbnail derivative chain in the DB); all 10 albums of the 2006 root page show the same photo now | — |
| 5 | Album cell "Size" | "9 items (878 items total)" | "9 items (873 items total)" | fixed in Sprint 12 T-03: the total counts photos and sub-albums (`totalDescendantCount`); the DB holds 867 photos + 9 albums under DH-Photo today, 3 photos are not exported, and 2006's 878 reflects the data of 2006 |
| 6 | Nav bar | Login / Register right | — | left out (operator) |
| 7 | Sidebar | "Add Comment" | — | left out (operator) |
| 8 | Header / below footer | ad text, About us | — | left out (operator) |
| 9 | Phone (390px) | n/a | 2 columns, 66/66 device checks pass | fixed in T-11 |

## Measured comparison (Sprint 11 T-13, 2026-10-25)

`scratchpad/compare.cjs` (copy in `/srv/share/hosting/lanbilder2/inspo/screens/compare/`) renders the 2006 Wayback page and the new page in the same Chrome at 1280px and 1920px, removes the 2006 ads / Login / Add Comment / About (left out by decision), measures every Gallery 2 block (position, size, 10 computed style properties) and writes screenshots, a 50% overlay, a diff image and `index.html` with the results.

| Page | 1280px | 1920px |
|---|---|---|
| Album, page 1 (dhphotos 2006-02-08 vs battlefrag.com) | 0 block differences; document 1118px on both; 0.2% of pixels differ (the photos and view counts) | same, 0.1% |
| Album, page 2 (2006-02-15) | 0 block differences; 1118px on both; 0.2% | — |
| Photo (CIMG0053_.JPG, 2006-02-15) | 0 block differences above the image; the 2006 capture's photo is a broken 92×16 image, so everything below sits 1024px higher there | same |

Found and fixed in T-13: the 1px rule under content blocks (`border-style` was inherited from a wrapper the 2006 page did not have), the footer's 4px padding, and that Gallery 2's photo page has **no** rules under its blocks (`photo.tpl` gives `#gsContent` no `gcBorder1` class). The search box uses the browser's default `Arial` like the 2006 page. Both sides render with the machine's fonts (Verdana → DejaVu Sans here; the operator's Windows browser shows real Verdana on both).

What still differs is data and export logic, now backlog rows **PRIO-THEME-01..05** in `TODO.md`: owner "Unknown" vs "Gallery Administrator", the album highlight picked by Gallery 2, Gallery 2's thumbnail crops, "(N items total)" counting sub-albums, and a 1024px resize for photo pages instead of the scaled original.

## Sprint 12 (2026-10-25): the data behind the look

- Album highlights are Gallery 2's own (`getAlbumHighlight`, T-01): the 10 albums on the 2006 root page (`docs/orig-page/2006/main.html`, derivative ids resolved through the DB) show the same photos now, 10/10.
- Thumbnails: Gallery 2's were `squarethumb` centre crops (T-02); ours are the same crop.
- "(N items total)" counts photos and sub-albums (T-03); "Owner: Gallery Administrator" stays (T-05).
- Photo pages serve the export's 1024px resize like Gallery 2's `scale|1024` derivative (T-04), the original on `?size=full`. Small originals (longest side under 768px) are shown upscaled to 768px (the export's Lanczos copy, `upscaleMinSize`; the browser scales when none exists), so a thumbnail click never shows a smaller picture (operator, 2026-10-26).
- Search results show BBCode-free text (T-06); the banner slot above the nav bar carries the glitched.se banner (T-09); DHW07 "Inofficiella" is ignored and 404 on the old site (T-08).

### Measured again after Sprint 12 (T-07, 2026-10-25 late)

Same method as T-13 (`compare.cjs`, 1280px): album page 1 and the photo page have **no block differences** except the sidebar being 32px taller (the "Theme: modern" block the operator asked for, T-10); document height 1118px on both for the album. The banner slot above the nav bar (T-09) is removed on both sides before measuring, like the 2006 ad block; an empty slot takes no height. The root page's 10 album highlights match the 2006 root page 10/10 (T-01). The photo page serves the 1024px resize (175 KB for CIMG0053_.JPG instead of the 1.7 MB original). The modern light/dark redesign (T-11) is scoped to those themes and leaves these measurements unchanged.


## Sprint 13 (2026-10-26): operator QA round

- **Phones:** the thumbnail cells flow 2 per line over the whole matrix (T-05; the per-row flex layout left every third cell alone).
- **`classic-list` theme (T-09, QA-09):** the root album as the 2013 list — Gallery 2's Classic theme `album.tpl` with `columns = 1`, `showSubalbums`, all albums on one page (`MatrixAlbumList`; CSS values from `themes/classic/theme.css`: `td.giAlbumCell { padding: 1em; text-align: center; width: 1% }`, `td.tree ul { list-style: none; margin: 0 0 0 8px; padding: 0 }`, `h4` 1.3em bold). The Classic theme's page frame differs from Matrix's (no peer list, a `gbSystemLinks` row); the list theme keeps the Matrix frame so the other pages stay identical. Measured against the 2013 page in T-10.
- **Switching (T-10; since 2026-10-26 a plain `<select>`: Classic preselected, Modern: Dark, Modern: Light):** the sidebar's bottom block had "Theme: modern" and "Theme: classic list" (in `classic-list`: "Theme: classic"); the modern header dropdown lists all four themes. The block is now two 24px buttons, so the sidebar is 56px taller than the 2006 one (was 32px, Sprint 12 T-07) — by design.
- **Measured against the 2013 root page (T-10):** `compare.cjs 1280 … classic-list` on https://web.archive.org/web/20130410092639/http://www.lanbilder.se/main.php (ad `<center>`, Login/Register and the RSS link removed before measuring; report `/srv/share/hosting/lanbilder2/inspo/screens/compare-2013/index.html`). Rows: same y and height (172px) for every album present on both pages, thumbnail cell identical, "Album: title" / description / info and the tree heading and links at the same y (after setting the 2013 `h4` margin of 0.5em). Remaining differences, all explained: the tree column is 7px narrower (its width is content-driven, the sub-album names differ after 2013), the sidebar is 119px taller (the 2013 Classic sidebar had only the item links: no search block, no peer list, no theme block), no "Page: 1" block (no pager by decision), and the page is 102px shorter (44 root albums now vs 45 in 2013, and different sub-album counts).

## Sprint 14 (2026-10-26): one classic theme (THEME-02)

Operator: "remove the classic (non-list) theme, only one classic theme should remain". The `classic` theme's root album is now the 2013 list (`MatrixAlbum list`), `classic-list` is gone (registry, `themes.css`, context, sidebar toggle); a stored `classic-list` preference maps to `classic`. The sidebar theme block is back to one button, so the sidebar is 32px taller than the 2006 one as in Sprint 12 T-07. Row 2 of the status table above ("Root page: Classic list layout vs Matrix layout, by decision") is therefore resolved the other way: the root is the Classic list layout again, as in 2006 and 2013.

## GRID-01 (2026-11-26): width-driven thumbnail grid, no pager

Operator: "modern screens are a lot wider than legacy ones — make the available width dictate the number of columns and let the images flow freely; allow 10 rows instead of 4." The non-list album grid (`MatrixThumbMatrix`) is no longer Gallery 2's fixed 3-column `<table>` (rows of three, 12 per page): it is now a CSS grid, `grid-template-columns: repeat(auto-fill, minmax(140px, 1fr))`, flowing as many columns as the viewport fits (dense, by operator choice), and **all items are on one page** — the pager and navigator are removed (`MATRIX_PER_PAGE`/`parsePage`/`pageHref`/`jumpRange` stay only for `legacyG2` URL handling). Thumbnails are lazy-loaded, so a large album is one scrolling page. The phone layout no longer needs its table-flow override (auto-fill drops to ~2 columns at phone width on its own). This supersedes the "3 columns × 4 rows / 12 per page" descriptions above and the pixel-for-pixel 2006 match of the thumbnail grid. The 2013 root list (`MatrixAlbumList`) is unchanged. The modern light/dark grid (`AlbumGrid`, react-virtuoso) was already responsive and is left as is.
