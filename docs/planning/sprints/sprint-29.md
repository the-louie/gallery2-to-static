# Sprint 29: the app's album grid gets the same picture texts as the static page

**Status:** done (closed 2026-12-25; opened 2026-12-25)
**Current ticket:** none
**Last completed:** T-01 (`done`, commit `b0017c1`)
**Budget:** 1h estimated (band 20–40h; smaller because every other open row waits for a date, the operator or another session)

## Goal
A thumbnail in the app's album grid carries the same describing text as in the static album page ("Fredag, DreamHack Summer 2006, bild 3 av 39"), so the page Google renders and the page it fetches say the same.

## Demo
A test that renders one album in the classic and in the modern grid and compares every thumbnail's `alt` with the text the static page gives the same photo. Not live: it is built on a branch on top of the titles and thumbnails branches.

## Rules
- Branch `seo-19-grid-alt` from `seo-13-thumbnails` (which holds the titles branch, where `photoAltText` is), worktree `/code/lanbilder2/wt/seo-19`. Master is not touched by the code.
- No deploy in this sprint. The titles and thumbnails go live 2026-12-28 (approved); whether this rides with them is the operator's yes or no on the question board.

## Tickets
| ID | Title | Est h | Deps | From | Status | Notes |
|---|---|---:|---|---|---|---|
| T-01 | The describing picture text in the app's album grid | 1 | none | SEO-19 | done | Use `photoAltText` from `shared/pageTitle.ts` for the thumbnails in the classic grid (`MatrixAlbum`) and the modern grid (`ImageThumbnail`), with the file name as the fallback it has today. Done when: a test shows the same `alt` as the static page for one album in both grids; frontend tests, lint, both type checks, build, `check:dist` and `size-check` pass; `ai-design-tells` (a page changed), `qa-testquality`, `qa-secrets`. Landed in `b0017c1` (records) and on the branch `21a7f3f`, `301a874`. Not live: backlog row SEO-24, waits for question board number 171. |

## Scope changes

## Retro
Closed 2026-12-25, the day it opened.

- Shipped: the describing picture text in the classic and the modern album grid (T-01), on the branch `seo-19-grid-alt` (`21a7f3f`, `301a874`); records in `b0017c1`. Not live: the question is on the board as number 171.
- qa: `__doc/code_reviews/20261225-1035_sprint-29-grid-picture-text.md`: no bug, 6 low findings, 2 fixed, 1 a backlog row (the lightbox, SEO-25), 3 left with the reason. Test review: `20261225-1030_grid-picture-text-tests.md`, 8 of 8 deliberate faults caught.
- `ai-design-tells`: nothing to look at: only `alt` and `aria-label` texts changed, in the wording the operator approved for the static pages; no layout, colour or visible copy.
- Estimates: 1 h estimated, about that.
- Backlog: 9 open rows before, 11 after (SEO-19 done; new: going live SEO-24, the lightbox SEO-25, the share clean-up SHARE-01 from the operator through PM).
- Lesson: a test sample whose photo titles equal their file names stopped working once such titles are replaced (the header sort test). → no new rule: the fix is in the sample with a comment that says why (`301a874`); one case does not make a pattern.
