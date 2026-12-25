# Test review: no picture for a sub-album whose thumbnail failed (sprint 25, T-02)

Scope: the album mark in `buildAlbumFile` (`backend/generate.ts`), its use in `renderAlbumPage`, and the fallback
picture in `renderPhotoPage` (`backend/pages.ts`). Tests: `backend/generate.test.ts`, `backend/albumPagePictures.test.ts`.
Commands: `npm test` in `backend/` (42 of 42 files pass), `npm run test:run` in `frontend/` (1,695 pass), both type
checks. Line coverage is not measured, the backend tests are plain scripts without a coverage tool; the paths are
listed below with the test that covers each.

## [QA Architect] First review
The generator's byte comparison against the old extractor failed at once on the new field, which showed that the
fixture already holds the case (an album whose only photo is a truncated JPEG). It proved the mark is written, but
nothing asserted where, and nothing covered the page side or the photo page's picture.

## [Senior Test Engineer] First round
The comparison now leaves the new field out, as it does for `previewImage`, and a direct assertion says that exactly
one album in the fixture is marked and that others beside it are not. Page tests: a marked sub-album gets a plain link
with its count, a mark set to false changes nothing. The photo page: the 1024px copy, else a made thumbnail, and no
picture for a failed thumbnail, a thumbnail without a size, or no path.

## [QA Architect] Second review
Undoing each behaviour showed one gap: taking the chosen highlight out of the decision was not caught, since no
fixture album had a highlight that differed from its first photo. A test now fails the second photo of an album (not
marked), makes it the chosen highlight (marked), and removes the highlight (not marked).

## [QA Architect] Verdict
Approved. 7 of 8 deliberate faults are caught. The one that is not, reading the first photo further down before the
album's own first photo, gives the same photo whenever the album has photos of its own in this data, so no test can
tell the two apart. Paths and tests: mark set (fixture album), mark absent (the other albums), highlight wins (new
test), page without picture (marked), page with picture (unmarked and false), photo page with copy, with thumbnail,
and three ways without. Good path 5, bad path 6.

Deliberately not covered: a thumbnail that is not made yet on an album. The generator always runs the picture step
before it writes the files, so that state does not reach a page; a failed thumbnail is the state that stays.
