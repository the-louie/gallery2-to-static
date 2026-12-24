# Test review: thumbnails in the static album pages (sprint 24, T-03)

Scope: `thumbImg` (new) and `renderAlbumPage` (changed) in `backend/pages.ts`, and the `.static-thumbs` rules in
`frontend/src/styles/global.css`.
Commands: in `backend/`, `node --no-warnings=ExperimentalWarning albumPagePictures.test.ts`, `npm test` (42 files),
`npm run typecheck`; in `frontend/`, `npm run test:run` (1,695 tests), `npm run lint`, `npm run build`,
`npm run check:dist`, `npm run size-check`. Coverage: not measured (no coverage tool for the backend's plain Node
tests), judged from deliberate faults.

## [QA Architect] Report V1
- Before: `renderAlbumPage` had no test of its own, only the generation test, which checks links and head tags.
- Required: the picture inside the right link, escaped `alt` and path, no element without a file, no size unless both
  numbers are usable, and the big-album limit at 500 and 501 photos.

## [Senior Test Engineer] V1
- New `backend/albumPagePictures.test.ts`, 30 assertions on hand-made albums. The size cases run as a table (missing,
  zero, negative, fractional, not a number), because a wrong size would distort every picture on the page.

## [QA Architect] Report V2
- 12 deliberate faults, all caught: limit `>=`, index off by one, the missing-thumbnail flag ignored for photos and for
  sub-albums, the highlight fallback removed, empty path accepted, zero accepted as a size, fractions accepted, one-sided
  size, unescaped `alt`, unencoded path, slug used as `alt`.
- The first run failed for a reason worth knowing: photo page addresses are lower case (`/heffa08/img_1`), the test
  fixture expected the file's case. The fixture was wrong, not the code.
- Path ratio: 14 good path, 16 bad path.
- Rendered check, headless Chrome, 1440 and 390 px, generated from the 2026-12-24 database copy: with scripts held back
  3 seconds the page first showed a column of 400 px pictures, then jumped to the app's grid. Not acceptable, and no
  unit test can see it.

## [Senior Test Engineer] V2
- The lists got the class `static-thumbs` and a grid style in the global stylesheet (linked from the head, so it applies
  before any script). Re-rendered: a grid of 150 px cells before the app loads, the app's grid after, 0 layout shifts
  recorded, 39 thumbnail requests for 39 photos (the static pictures cause no second download).

## [QA Architect] Final verdict: approved
- All gates pass. Largest album page 128 KB (limit 300 KB). Without JavaScript all 39 of 39 pictures load.
- Not covered by an automated test: the stylesheet rules (checked by screenshot only).
- One console error in the local check comes from the test server answering a script address under `/js/` with the
  page; on the live server that address is a real script. Not from this change.

## Design tells (ai-design-tells)
Scan of `frontend/src/styles`: no hit in the added rules (the hits are older, in `modern.css`). The static view is a
plain grid with the album's own names, no added decoration.

## Commits
1. `T-03: thumbnails as real pictures in the static album pages`
