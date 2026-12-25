# Sprint 29: the app's album grid gets the same picture texts as the static page

**Status:** in progress (opened 2026-12-25)
**Current ticket:** T-01 (`in-progress`, the describing picture text in the app's album grid)
**Last completed:** none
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
| T-01 | The describing picture text in the app's album grid | 1 | none | SEO-19 | in-progress | Use `photoAltText` from `shared/pageTitle.ts` for the thumbnails in the classic grid (`MatrixAlbum`) and the modern grid (`ImageThumbnail`), with the file name as the fallback it has today. Done when: a test shows the same `alt` as the static page for one album in both grids; frontend tests, lint, both type checks, build, `check:dist` and `size-check` pass; `ai-design-tells` (a page changed), `qa-testquality`, `qa-secrets`. |

## Scope changes

## Retro
