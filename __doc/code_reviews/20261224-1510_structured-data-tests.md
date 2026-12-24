# Test review: structured data (sprint 24, T-04)

Scope: `backend/structuredData.ts` (new), its use in `backend/pages.ts` (`renderPage`, `renderAlbumPage`,
`renderPhotoPage`, two new helpers), and the removal of the block on navigation in
`frontend/src/hooks/useDocumentTitle.ts`.
Commands: in `backend/`, `node --no-warnings=ExperimentalWarning structuredData.test.ts`, `npm test` (41 files),
`npm run typecheck`; in `frontend/`, `npm run test:run` (1,695 tests), `npm run lint`, `npm run typecheck`,
`npm run typecheck:test`. Coverage: not measured (no coverage tool for the backend's plain Node tests), judged from
deliberate faults.

## [QA Architect] Report V1
- Before: nothing, the feature is new.
- Required: exact objects for each type, nothing written for unknown values, the photo limit at 50 and 51, a title that
  holds `</script>`, the block read back from real rendered pages (album, photo, photo without a file, start page).

## [Senior Test Engineer] V1
- New `backend/structuredData.test.ts`, 48 assertions. The escape test reads the element the way a browser does (the
  text between the tags, parsed as JSON) and compares it with the input, so it proves both that nothing breaks out and
  that nothing is lost. Three tests in `useDocumentTitle.test.tsx` for the removal, one of them with a second script
  element that must stay.

## [QA Architect] Report V2
- 24 deliberate faults, 23 caught. Not caught: removing the "is it a finite number" check in the date helper. The
  invalid-date check after it gives the same answer for every input, so the first check was dead code and was removed.
- Lint found a naming rule for the ref in the hook; renamed.
- The first run of the page tests failed because the test expected `p_1` as a photo's address where the site gives
  `p1`. The test was wrong.
- Path ratio: 25 good path, 23 bad path.

## [Senior Test Engineer] V2
- Dead check removed, with a comment saying which line handles those inputs. A fault in that line is caught.

## [QA Architect] Final verdict: approved
- All gates pass. Real data (2026-12-24 database copy): 58,713 pages carry a block, every one parses as JSON, 0 pages
  with more than one block; 1,393 `ImageGallery`, 57,320 `ImageObject`, 58,712 `BreadcrumbList`.
- Not checked here: Google's Rich Results test, which needs the pages on a public address. It is in the deploy row.
- "Validates against schema.org's types" was done as exact-object comparisons against the properties schema.org lists
  for these types, read from memory, not against a downloaded schema.

## Commits
1. `T-04: structured data`
