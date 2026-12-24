# Sprint 25: the two small rows that wait for nobody

**Status:** done (closed 2026-12-24; opened 2026-12-24)
**Current ticket:** none (both tickets done)
**Last completed:** T-02 (`done`, commit `2666190` on `seo-13-thumbnails`)
**Budget:** 2h estimated (band 20–40h; smaller because every other open row waits for the operator or a date)

## Goal
The DataForSEO script cannot undercount a paid call that is interrupted, and the static album page shows no picture that answers 404.

## Demo
Two test runs the operator can repeat: `python3 -W error scripts/seo/test_dfs.py` with a test that interrupts a paid call and finds the estimate in the spend file, and `node --no-warnings=ExperimentalWarning albumPagePictures.test.ts` on the thumbnails branch with a failed highlight thumbnail giving a plain link.

## Rules
- No paid DataForSEO call (4.43 USD left, kept for the re-measure). The tests block the network.
- T-02 is committed on the branch `seo-13-thumbnails` (worktree `/code/lanbilder2/wt/seo-13`); it goes live with that branch's deploy row, on the operator's yes.
- Gates and commit rules as in sprint 24.

## Tickets
| ID | Title | Est h | Deps | From | Status | Notes |
|---|---|---|---|---|---|---|
| T-01 | Book the estimate before a paid call | 1 | – | SEO-18 | done | `scripts/seo/dfs.py`, `buy()`: the call is wrapped in `except Exception`, so Ctrl-C or a kill during the call leaves a possibly paid call out of `docs/seo/dataforseo-spend.tsv` (the pending note still stops a second payment). Write the full estimate to the spend file before the call and a correction line (settled cost minus estimate) after it, so an interruption can only overcount. Reference: the blog session's `post()` in `/code/misc/blog/texts/louie.se/seo/dfs.py` (read only). Acceptance: a test that raises `KeyboardInterrupt` in the fake call finds the estimate in the spend file; the sum after a normal call equals the settled cost; all tests pass with `-W error`. Landed in `448f325`: 55 tests, 6 of 6 deliberate faults caught, coverage 98.6 %; nothing to deploy (run by hand here). |
| T-02 | No picture for a sub-album whose highlight thumbnail failed | 1 | – | SEO-20 | done | `backend/generate.ts` `buildAlbumFile`: set `thumbnailMissing` on an album child when its highlight's `media` row is failed or has no thumbnail; `backend/pages.ts`: `renderAlbumPage` gives such a sub-album a plain link, and `renderPhotoPage`'s fallback picture is used only for a made thumbnail. Check that the app treats the flag on albums as it does on photos (it reads `thumbnailMissing` for the fallback order). Acceptance: tests for both places; backend and frontend gates pass; not live (rides on the thumbnails deploy row). Landed in `2666190` on `seo-13-thumbnails`: backend 42/42, frontend 1,695, 7 of 8 deliberate faults caught; only failed thumbnails are marked (the picture step runs before the files are written). Not live: waits for the operator's yes to the thumbnails deploy (SEO-13 row). |

## Scope changes

## Retro
Closing review: `__doc/code_reviews/20261224-1400_sprint-25-spend-log-and-thumbnail-mark.md`. No high or medium finding;
3 low and 1 nit, all fixed (`1195b8f`, and `136fc75` on the thumbnails branch).

Shipped:
- T-01 the DataForSEO script counts a call's estimate before it pays; 56 tests. Nothing to deploy.
- T-02 a sub-album whose standing photo has a failed thumbnail gets a plain link. On `seo-13-thumbnails`, not live.

Not shipped: nothing. Estimate: 2 h planned, 2 of 2 tickets closed.

Backlog: no new row. Every open row now waits for the operator, a date or a merge.

Lesson of sprint 24 checked (search limits in agent prompts): the one agent of this sprint had them and kept to them.
lessons: none
