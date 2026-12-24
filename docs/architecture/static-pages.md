# Static HTML pages (SEO)

Since 2026-12-03 the generator writes one HTML file per album and per photo into the served web
root (`backend/pages.ts`). Reason: Search Console showed 0 of 1,391 sitemap URLs indexed, because the
raw HTML of every URL was the same app shell (same `<title>`, no canonical, no links) and unknown
URLs answered 200.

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
own title. A change of format needs a higher `PAGES_VERSION` in `backend/pages.ts`.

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

