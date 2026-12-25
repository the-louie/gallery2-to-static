# Code review: sprint 24, the four SEO changes (closing review)

Scope: the functions sprint 24 added or changed, on four branches that are not merged: `seo-11-photo-sitemap`
(`buildSitemap`, `writeSeoFiles`, `sitemapImages`), `seo-12-titles` (`shared/pageTitle.ts`, the breadcrumb builder, the
two page renderers, `useDocumentTitle`, `MatrixPhoto`), `seo-13-thumbnails` (`thumbImg`, `renderAlbumPage`, the
`.static-thumbs` style), `seo-14-structured-data` (`backend/structuredData.ts`, its wiring, the removal effect).

How it ran, and where it departs from the skill: one reviewer agent per branch, with the functions, their seams and the
five goals, and a fifth agent that re-checked the fix commits, two at a time. The mapping and tracing phases were not
run as separate agents, since the Organizer had written the code in the same session and named the call sites in each
prompt. That is a weaker independence than the skill asks for, and it is said here so that nobody reads more into the
verdicts than they hold.

## Ledger

| Function or part | Bugs | Side effects | Functionality | Leakage | Robustness |
|---|---|---|---|---|---|
| `buildSitemap`, `writeSeoFiles` | pass | pass | pass | pass | pass (no byte limit, far from 50 MB) |
| `sitemapImages` | pass | pass | pass after fix | **finding, fixed** | pass |
| `fullYearTitle` | **finding, fixed** | pass | pass | pass | pass (linear on 50,000 characters) |
| `isFileNameTitle`, `photoLabel`, `eventName`, `pageTitle` | pass | pass | pass | pass | pass |
| `photoAltText`, `albumNames` | **finding, fixed** | pass | pass | pass | pass |
| static page and app give the same title | pass | pass | pass | pass | pass (one latent difference, noted) |
| `thumbImg` | pass | pass | pass | pass | pass |
| `renderAlbumPage` lists | **2 findings, fixed**, 1 to backlog | pass | pass | pass | pass after fix |
| `.static-thumbs` style | pass | pass (class used nowhere in the app) | pass | n/a | pass |
| `isoDate` | **finding, fixed** | pass | **finding, fixed** | pass | pass after fix |
| `breadcrumbLd`, `galleryLd`, `photoLd`, `ldScript` | pass | pass | **finding, fixed** | pass | pass |
| `ldCrumbs`, `ldPhoto`, wiring | pass | pass | **finding, fixed** | pass | pass |
| removal effect in `useDocumentTitle` | pass | pass | pass | pass | pass |

## Findings

| Issue | Severity | Description | Suggested fix | Status |
|---|---|---|---|---|
| Hidden photo offered for indexing | medium | An album with only sub-albums listed its highlight in the sitemap, and a highlight may be a hidden photo. | List an album's own photos only. | Fixed, `a6c12df`. Why: a sitemap entry asks a search engine to index the file; showing a hidden photo as an album picture was decided, indexing it was not. |
| Picture listed without a photo page | medium | A photo whose page address is unsafe gets no page but stays in the sitemap. | Accept, or filter. | Accepted: the picture is on the album page, which is the address the entry belongs to. |
| Year after space and apostrophe | medium | "Winter '04" was not written out. | Allow a space and an apostrophe. | Fixed, `b16023d`. |
| Placeholder name in picture text | low | Photos in an untitled album were described as "Album 123, ...". | Do not use the placeholder. | Fixed, `b16023d`. |
| Comment told the plan | low | `homeTitle` said "for now ... sprint 24". | Describe the code. | Fixed, `b16023d`. |
| Sub-album picture with another picture's size | medium | The album file's thumbnail size is the first photo's, the path is the highlight's. | Leave the size out. | Fixed, `102fd09`. Why: a wrong size stretches the picture where the stylesheet is not applied. |
| Picture for a thumbnail not made yet | low | A new photo before the picture run got an image address that answers 404. | Require the known size. | Fixed, `102fd09`. |
| Dead check on sub-albums | low | `thumbnailMissing` is never set on album children. | Remove, and set it in the generator. | Check removed, `102fd09`; the generator part is backlog row SEO-20. |
| Same name read twice | low | A titled photo's alt equals the link text beside it. | Empty alt. | Declined: image search reads the alt, and that is the purpose of the change. |
| No credit on most pictures | medium | Google's image metadata needs a credit; most photos have no photographer. | Credit the site. | Fixed, `7c38f38`: `creditText` is the site's name, no `creator`. The wording is the operator's to confirm. |
| Date as the UTC day | low | A photo taken at 00:30 Swedish time got the day before. | Use the site's time zone. | Fixed, `7c38f38`, then made independent of the locale in `6e24650` after the re-check. |
| Date beyond year 9999 | low | Gave a malformed string. | Return nothing. | Fixed, `7c38f38`. |
| Thumbnail address before it exists | low | As above, in the structured data. | Require the known size. | Fixed, `7c38f38`. |
| Size comment wrong | low | Said 250 bytes a photo, measured 400 to 600. | Correct it. | Fixed, `7c38f38`. |
| Quoted letter before a year | low | "Bild 'B '12" with event year 2012 becomes "Bild 'B 2012". | Accept. | Accepted: needs an agreeing event year and no album has such a name. |
| Photo type filter differs | low | The app counts every non-album as a photo, the shared code only photos; the generator emits only the two types. | One shared predicate. | Not changed; it matters only if a third item type is added. |
| Unusual Unicode forms, digits-only titles | low | Decomposed letters are not matched; "0318" for IMG_0318 counts as a title. | Normalise. | Not changed, no such data. |
| Sitemap `lastmod` is the UTC day | low | Older than this sprint. | Use the same date helper. | Not changed; at most one day's difference. |

Run by the reviewers: the branch test files, and probe scripts for escaping, dates, the regex on long input and real
rendered pages. Read only: schema.org and Google's rules, from the reviewers' knowledge, not from the live documents.

One fault of the review itself: a reviewer agent searched the whole disk for a database copy and loaded the machine
(load 9.4 on 8 cores). The prompt had named no search limits. It was stopped, and prompts now name the folders.
