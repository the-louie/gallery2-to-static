# Test review: the share description without the standing request for details (Sprint 34 T-04)

Scope: `withoutDetailsRequest` and `plainText` in `shared/plainText.ts`, the last fallback of the photo page's
description in `backend/pages.ts`, and the head descriptions of the app's album and photo pages. Tests:
`backend/bbcode.test.ts`, `backend/structuredData.test.ts`, `frontend/src/pages/AlbumDetailPage.test.tsx`,
`frontend/src/pages/ImageDetailPage.test.tsx`. Branch `seo-14-structured-data`.

## [QA Architect] First review

Commands: `npm test` in `backend/` (47 of 47 files), `npm run test:run` in `frontend/` (1,727 tests in 122 files),
`node --experimental-test-coverage --test bbcode.test.ts structuredData.test.ts` (`shared/plainText.ts`: lines 100 %,
branches 100 %, functions 100 %), `break-check.py` with 7 planted faults in the shared function and the static page
(7 of 7 caught) and 3 in the two app pages (3 of 3 caught: the album page back to the raw description, the photo page
back to the stored title, the photo page without `plainText`).

Against the real data: the sentence has one wording in the database copy, on 132 of 341 described albums, always last,
after ". " (127) or "). " (5), and no album is described by the sentence alone. Trial pages from the copy: 0 of
58,724 page heads hold it, 0 descriptions are empty.

Findings: the tests used the one real wording and its near misses, but not (1) the sentence twice in a text, (2) a
full stop glued to the mail address with a sentence after it, (3) the request inside markup, (4) an album page whose
whole description is the request. Good and bad paths were 8 to 6.

## [Senior Test Engineer] First round

The four cases were added: (1) to (3) in `bbcode.test.ts`, (4) in `structuredData.test.ts`, where the album page must
then show the same description as an album without one, and not an empty field. No code had to change for them.

## [QA Architect] Second review

Run again: both backend files pass, type check 0. Looked for and not found: a way for the pattern to eat text that
is not the request (it starts only at the full opening words, and stops at the address or the end of that sentence);
a difference between the static page and the app (both call `plainText`, and the planted faults that broke either
side were caught); slow matching on a long text (the pattern has one lazy run without nesting). One limit is by
design and stated here: a request in another wording is not cut, since none exists in the data; a new wording would
show in seo's reading of the pages, not in a test.

## Verdict

Approved. Tests for this change: 21 assertions in the backend, 3 app tests. Coverage of `shared/plainText.ts` 100 %.
Planted faults caught: 10 of 10. Two cycles.

## Commits

1. `83ebaba` T-04: the standing request for more details leaves the page head
2. the commit that holds this report: T-04: test, four deeper cases of the standing request
