# Static HTML pages (SEO)

Since 2026-12-03 the generator writes one HTML file per album and per photo into the served web
root (`backend/pages.ts`). Reason: Search Console showed 0 of 1,391 sitemap URLs indexed, because the
raw HTML of every URL was the same app shell (same `<title>`, no canonical, no links) and unknown
URLs answered 200.


## The start page title

`homeTitle(siteName)` in `shared/pageTitle.ts` gives the start page's title, for the static page (`renderAlbumPage` for
the root album) and the app (`pageTitle`) alike. For lanbilder.se it is "lanbilder.se: världens största samling
lanparty-bilder", the operator's choice of 2026-12-24 among three proposals; any other site name is used as it is.
Every other page still ends with the short site name.

## Before a change to the pages is called done

Unit tests do not see what the real data holds. For every change to the generated pages, sitemap, titles or head tags
(lesson of sprint 24, where this found faults in three of four changes):

1. Generate from a copy of the live database into a scratch folder (`generateAll` with a `PageWriter`, about 10 seconds
   for all 58,000 pages) and count what was written against what was expected.
2. Read five generated pages of different kinds: the start page, an event album, a day album three levels down, a photo
   with a real title, a photo named as its file.
3. Open one album page in headless Chrome at 1440 and 390 px with the scripts held back 3 seconds, and once with
   JavaScript off: that is what a visitor on a slow connection and a crawler see.
4. Before proposing that an address be added to the sitemap, read the page's canonical link. A sitemap lists canonical
   addresses only; a photo page's canonical is its album.
5. Remove the generated copy afterwards (it is about 300 MB).

## What is written

In `pagesRoot` (config.json; on lanbilder2 `frontend/dist`):

| File | URL | Content |
|---|---|---|
| `index.html` | `/` | the root album |
| `<album path>/index.html` | `/<album path>/` | title, description, links to sub-albums and photos |
| `<album path>/<slug>/index.html` | `/<album path>/<slug>` | photo title, the 1024px picture, previous/next |
| `404.html` | nginx `error_page 404` | the shell with `noindex` |
| `shell.html` | app-only routes (`/search`, `/album/<id>`, `/main.php`, `/v/…`) | the untouched build shell |
| `.pages-manifest.json` | not served | what was written, to remove stale pages |

`<title>` is the item, what it is in, and the site ("Fredag - DreamHack Summer 08 - lanbilder.se"), from
`shared/pageTitle.ts`, which the app uses too (`useDocumentTitle`); `<h1>` and `og:title` keep the item's
own title (a photo whose title is only a file name is the exception for `og:title`, see below). A change of format needs a higher `PAGES_VERSION` in `backend/pages.ts`.

A shared link to a photo (operator 2026-12-26, "description text + the lanparty description for seo purposes"): when
the photo's title is only a file name, `og:title` and the `name` in the structured data are the describing text that is
also the picture's `alt` ("Fredag, jMn, DreamHack Summer 2006, bild 12 av 340"), and the description (`description`,
`og:description`, the photo's `description` in the structured data) is the LAN party's description (the album's own when the album is the party or the party has none). A photo with a real
title keeps title and description. `photoShare` in `shared/pageTitle.ts` is the one place that decides which text goes
where. The party is the first album from the top whose name holds a number, else the top album (`partyIndex`); the
generator puts its description in the album files below it as `metadata.partyDescription`; a new title, description
or event date of an album (not of the root) marks every album below it for the next `--changed` run (`updateAlbum`). The
app sets the same texts when it takes over the page (`ImageDetailPage`); both make descriptions plain text with
`plainText` in `shared/plainText.ts`. `plainText` also leaves out the standing request for more details that ends 132 album
descriptions ("Om du har fler detaljer eller mer information tas det gärna emot, maila till …"): it stays in the
description printed on the page (the app's, and the static album page's `<p>`, which uses `shownText`: one line of at most 300 characters, so 13 long descriptions end before the sentence there) and is cut from `<meta name="description">`, `og:description` and the structured
data (seo session 2026-12-28). When nothing is left for a photo page, its describing text is the description. `<h1>` stays the stored title.

Every page is the built shell (the build's `index.html`) with its own `<title>`, meta description,
`<link rel="canonical">` and Open Graph tags, and the links inside `#root`. The app replaces `#root`
when it starts. Titles and canonicals are the ones the app sets at runtime (`MatrixFrame`,
`useDocumentHead`): an album's canonical is `https://lanbilder.se/<path>/`, a photo's canonical is its
album. Link previews (Open Graph): `og:image` is the album's highlight (the start page: the first featured
album's) or the linked photo, as the 1024px copy when there is one; a photo's `og:url` is its own
address, not the album's. A page with a picture also has
`twitter:card` = `summary_large_image`; X takes the rest from the Open Graph tags. Cloudflare Hotlink Protection blocks pictures shown
from other sites' pages; a Configuration Rule exempts `/g2data/resized/` only, so a highlight without a 1024px
copy stays blank in browser-based preview testers. The sitemap `<loc>` values come from the same `canonicalPath()` (`backend/seo.ts`).
The photo slug is shared code (`shared/photoSlug.ts`), so the file sits at the URL the app links to.

## Changed addresses (URL-03)

When an admin forces a new address on a published album, the old one is kept in `legacy_paths` (`clean:/old/path/`).
Every run writes a small redirect page (immediate `refresh` + canonical, answered 200, not a 301) at each former
address of the album, the albums below it and their present photos (`oldAlbumPaths`, `writeRedirects`). An album or
photo that now has such an address wins. The manifest lists them (`redirects`), so stale ones are removed.

## When

- `generate.ts --all`: every page.
- `generate.ts --changed` / `--fold-views` and the admin service: the pages of the albums whose data
  file is written, and every page when the shell changed (new frontend build) or the manifest is missing.
- `generate.ts pages [--pages-root <dir>]`: every page, no data files, no database writes.

No `pagesRoot` or no `siteUrl` in config.json: no pages (the default).

## Frontend deploy

The pages hold the build's hashed asset names, so a new build needs new pages **before** it goes
live. After the rsync into `dist.new`, and before the swap:

```sh
cd /mnt/storage/lanbilder-app/backend
runuser -u lanbilder -- node --no-warnings=ExperimentalWarning generate.ts pages \
  --db /mnt/storage/lanbilder-app/db/gallery.sqlite --pages-root /mnt/storage/lanbilder-app/frontend/dist.new
```

`--db` is required on the VM: without it (and without `GALLERY_DB`) the generator opens an empty
`backend/db/gallery.sqlite` and writes 0 pages. A relative `--pages-root` is resolved from the project
root (`/mnt/storage/lanbilder-app`), not from `backend/`. Expect `pages: 58609 written` (the number of
albums + photos + 1).

58,609 pages take about 76 s on lanbilder2 and 466 MB (2026-12-03). A swap without this step leaves the site
without album pages (404) until the next generator run.

## nginx

`deploy/nginx-lanbilder-new-static-pages.diff` (against the live `lanbilder-new` vhost of 2026-12-03):
`try_files $uri $uri/index.html =404`, `error_page 404 /404.html`, and one location that keeps the
app-only routes at 200. Apply it only when the pages exist. Do not write pages under the old
`try_files $uri $uri/ /index.html`: nginx would then 301 every photo URL to a trailing slash.

## Titles and picture texts in the words people search (SEO-12)

All of it is in `shared/pageTitle.ts`, used by the static pages (`backend/pages.ts`) and the app (`useDocumentTitle`,
`MatrixPhoto`), so both give the same text. The names shown on the pages do not change.

- **Full year.** "DreamHack Winter 04" is searched as "dreamhack winter 2004". `fullYearTitle` writes the year out only
  when the album's event date agrees with the two digits, because two digits are often the number of the event
  ("Birdie 12"). Albums dated 2005 are import dates, so for them 00 to 04 and 90 to 99 are read as years. The generator
  stores the result as `searchTitle` on the breadcrumb step, only where it differs from `title` (37 albums in the
  2026-12-24 data; 853 of 1,393 album pages have such a step in their trail).
- **Album title:** `<album>: bilder - <parent> - <event> - <site>`. The event is the first album from the top with a
  number in its name, added when the album and its parent do not name it ("Fredag: bilder - jMn - DreamHack Summer 2006 -
  lanbilder.se").
- **Photo title and `alt`.** A photo whose title is only its file name (51,000 of 57,322) is titled by its place,
  "Bild 12 av 340 - <album> - <parent> - <event> - <site>", and its `alt` is "<album>, <parent>, <event>, bild 12 av 340",
  with ", foto: <name>" when the photographer is set. A photo with a real title keeps it.
- **Start page:** `homeTitle()`, see "The start page title".

## Thumbnails in the album pages (SEO-13)

An album page lists its sub-albums and photos as `<ul class="static-thumbs">`, each link with its thumbnail as a real
`<img>` (`thumbImg` in `backend/pages.ts`): lazy loading, width and height when both are known, and for photos the
describing `alt` from `shared/pageTitle.ts`. A sub-album's picture has an empty `alt`, because its name is the link text
beside it. A sub-album's picture has no width and height (the album file's size is that of the album's first photo, not always the highlight). A photo whose thumbnail failed or is not made yet keeps its plain link. So does a sub-album whose
standing photo (the chosen highlight, else its first photo) has a failed thumbnail: the generator marks it
`thumbnailMissing` in the album file. The photo page's own picture is the 1024px copy, else the thumbnail when it is made. An album with more than 500 photos
(`BIG_ALBUM_PHOTOS`) shows the first 200 as pictures and the rest as links. With the 2026-12-24 data: 57,232 thumbnails
on 1,393 album pages, the largest page 128 KB (431 pictures); the 662-photo album is 77 KB.

`frontend/src/styles/global.css` lays `.static-thumbs` out as a wrapping grid of 150 px cells. That is what a visitor
sees in the moment before the app has loaded, and what a browser without JavaScript shows.

## Pictures in the sitemap

`sitemap.xml` lists every album page once, and with it the pictures its photo pages show, as `<image:image>` entries
(Google's image sitemap extension; `sitemapImages` in `backend/generate.ts`, `buildSitemap` in `backend/seo.ts`). Photo
pages are not listed as addresses: their canonical link is the album, and a sitemap holds canonical addresses only. Each
picture is the file the photo page offers as preview (the 1024 px copy, else the original). An album without photos of
its own lists none: a highlight may be a hidden photo, and one that is not hidden is listed with its own album. At most 1,000 pictures per page are written, which is what Google reads; the largest album
has 662. With the 2026-12-24 data the file holds 1,395 addresses and 57,321 pictures in 7.8 MB, far below the 50 MB limit
of one sitemap file.

## Structured data (SEO-14)

Every album and photo page carries one `<script type="application/ld+json" data-ld="1">` in its head
(`backend/structuredData.ts`, called from `renderAlbumPage` and `renderPhotoPage`):

- **Album page:** an `ImageGallery` (name, canonical address, description, preview picture, the site as `isPartOf`) with
  its first 50 photos as `ImageObject` in `associatedMedia` (`GALLERY_MAX_PHOTOS`; a photo is about 600 bytes), and a
  `BreadcrumbList`. The start page has the gallery only: a breadcrumb of one step is left out.
- **Photo page:** an `ImageObject` (page address, the picture file, thumbnail, `creator` when the photographer is set, `creditText` (the photographer, else "Via <site name>", the operator's wording of 2026-12-24: it says where the picture is published, not who took it; the site is in no creator or copyright field; a credit is there because
  Google's image metadata needs a credit), `dateCreated` as the Swedish calendar day) with its album as `isPartOf`, and a `BreadcrumbList` that ends in the photo. A
  photo page's canonical link is its album, so a search engine may read the album page's block and not this one.
- What is not known is left out, never written as null. `<`, `>` and `&` are written as `\u` escapes, so a title cannot
  end the script element.
- The app removes the block when the visitor moves to another page (`useDocumentTitle`); it describes the page they
  arrived on, and the app writes none of its own.

With the 2026-12-24 data: 58,713 pages with a block, 1,475 bytes on average, the largest 31 KB. After a deploy, test one
album and one photo address in Google's Rich Results test.

