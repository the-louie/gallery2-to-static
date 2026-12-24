# Test review: titles and picture texts (sprint 24, T-02)

Scope: `shared/pageTitle.ts` (new: `fullYearTitle`, `isFileNameTitle`, `photoLabel`, `photoAltText`, `eventName`,
`homeTitle`; changed: `pageTitle`), the breadcrumb's `searchTitle` in `backend/generate.ts`, the photo page in
`backend/pages.ts`, `useDocumentTitle` and `MatrixPhoto` in the app.
Commands: in `backend/`, `node --no-warnings=ExperimentalWarning pageTitle.test.ts`, `... generate.test.ts`, `npm test`
(41 files), `npm run typecheck`; in `frontend/`, `npm run test:run` (1,695 tests in 122 files), `npm run lint`,
`npm run typecheck`, `npm run typecheck:test`.
Coverage: not measured, the backend tests are plain Node scripts and no coverage tool is installed for them. Judged from
deliberate faults, listed below.

## [QA Architect] Report V1
- Before: `pageTitle` was tested only through the app hook (6 cases) and the generation test. None of the new functions
  existed.
- Required: every title form, the year rule at its boundaries (04, 05, 06, 89, 90 on an import-year album), event
  numbers that must not become years, file-name detection with real shapes from the data, and the same text from the
  static page and the app.

## [Senior Test Engineer] V1
- New `backend/pageTitle.test.ts`, 78 assertions. `generate.test.ts` now derives the expected title and `alt` of every
  album and photo page on its own, and has a case that sets a two-digit name with an agreeing and a disagreeing date.
  `useDocumentTitle.test.tsx` got the full-year and file-name cases, `MatrixPhoto.test.tsx` the new picture texts.
- Why the generation test recomputes the expected text and does not call `pageTitle`: a test that uses the code under
  test to make its expectation passes whatever the code does.

## [QA Architect] Report V2
- Run on real data (2026-12-24 database copy) found two faults the unit tests could not: a photo's `pathComponent` in the
  album files is a whole path, so no title was recognised as a file name; and deep albums ("Fredag" in a photographer's
  album) had titles without the event. Both fixed, with tests (`the file name is the last part of a path`, `eventName`).
- 25 deliberate faults: 22 caught at once. Not caught: the `<=` in the import-year rule (the equal case is already
  handled by the line above, so the code was simplified to `<`), the missing-breadcrumb case (the test page was called
  "Om lanbilder", which contains "bilder"; a second page name added), and the early return for the start page (it gives
  the same text as the normal path while `homeTitle` returns the site name; it becomes testable when the operator has
  picked a wording, in T-05).
- Path ratio in `pageTitle.test.ts`: 40 good path, 38 bad path.

## [Senior Test Engineer] V2
- The two test gaps closed; both former escapes are now caught.

## [QA Architect] Final verdict: approved
- All gates pass. One known untestable line (start page early return), named above.
- A hex day name ("day 0x04") was read as a year in the first real-data run; the rule now needs a word of letters only
  before the digits, with a test.

## Commits
1. `T-02: titles and picture texts in the words people search`
