# Test review: pictures in the sitemap (sprint 24, T-01)

Scope: the code this ticket changed, `buildSitemap` and `writeSeoFiles` in `backend/seo.ts`, and the new `sitemapImages`
in `backend/generate.ts`. Commands: `node --no-warnings=ExperimentalWarning seo.test.ts`, `... sitemapImages.test.ts`,
`... generate.test.ts`, `npm test` (41 files) and `npm run typecheck`, all in `backend/`.
Coverage: not measured. The backend tests are plain Node scripts and no coverage tool is installed for them. It is
judged from the path list below and from breaking the code on purpose.

## [QA Architect] Report V1
- Before: `seo.test.ts` had 13 assertions for the sitemap, none about pictures (the feature did not exist).
- Required: pictures inside the right `url` element, joined to the base and XML-escaped; an empty or missing list adds
  nothing; only site-relative paths; duplicates collapsed; the limit of 1,000 per page at the boundary; the full
  generation test must tie the sitemap pictures to the photo pages actually written.

## [Senior Test Engineer] V1
- 14 new assertions in `seo.test.ts`, 4 in `generate.test.ts`. The generation test compares each album's sitemap
  pictures with the `og:image` of its photo pages, in page order, so the sitemap cannot list a picture that has no
  page, or miss one that has.
- Why the boundary test has two cases: exactly 1,000 must be kept whole and 1,001 must be cut to 1,000, and the cut
  must keep the first ones. A single "many pictures" case would pass with an off-by-one limit.

## [QA Architect] Report V2
- Run: all pass, typecheck clean.
- False-positive check, seven deliberate faults: limit off by one (caught), scheme-relative path accepted (caught),
  picture address not XML-escaped (caught), duplicates kept (caught), pictures dropped from the entries (caught),
  **an album with one photo listing its highlight instead (not caught)**, **the original always chosen over the 1024 px
  copy (not caught)**. The fixture's albums all have several photos and the comparison used the same helper as the
  code, so both faults were invisible.
- Path ratio in the new assertions: 10 good path, 8 bad path.

## [Senior Test Engineer] V2
- New file `sitemapImages.test.ts`, 7 assertions on hand-made albums: resized copy or original, one photo is enough,
  highlight only for an album without photos, nothing to show, a photo without a file path, two photos sharing a page
  address. The two escaped faults and a third (photo without path kept) are now caught.

## [QA Architect] Final verdict: approved
- 41 of 41 backend test files pass. Paths and their tests: pictures rendered (seo), none (seo), foreign paths (seo),
  duplicates (seo), limit at and over (seo), duplicate page (seo), per-album list (sitemapImages, 7 cases), whole run
  against real pages (generate).
- Real data, 2026-12-24 database copy: 1,395 addresses, 57,654 pictures, 7.8 MB, at most 662 pictures on one page,
  parses as XML with both namespaces.

## Commits
1. `T-01: pictures in the sitemap`
