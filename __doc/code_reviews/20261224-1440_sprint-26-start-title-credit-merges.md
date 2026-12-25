# Code review: sprint 26, the start page title, the credit line and two merges (closing review)

Scope: `homeTitle` and its two uses (commit `918f0c1`, live since 2026-12-24 14:31), the fallback credit on
`seo-14-structured-data`, and the hand-resolved merges of master into `seo-12-titles` (`d8560bc`) and of that into
`seo-13-thumbnails`. One reviewer agent, searches limited to the project folder. The sitemap code that went live was
reviewed in sprint 24 and is not reviewed again.

## Ledger

| Function or part | Bugs | Side effects | Functionality | Leakage | Robustness |
|---|---|---|---|---|---|
| `homeTitle`, start page branch of `pageTitle` | pass | finding, fixed | pass (only the start page gets the long title) | pass | pass |
| root title in `renderAlbumPage` | pass | pass (og:title keeps the short name) | pass (same title as the app, no flicker) | pass | pass |
| fallback credit in `ldPhoto` | pass | pass | pass (both places, no creator or copyright field) | pass | finding, fixed |
| merges into the titles and thumbnails branches | pass (no lost hunk) | n/a | pass | n/a | pass |

## Findings

| Issue | Severity | Description | Suggested fix | Status |
|---|---|---|---|---|
| Another site's start title not tidied | low | `homeTitle` returned the name with its spaces as given; before, the title was whitespace-normalised. No effect on lanbilder.se. | Normalise in both branches. | Fixed, `003996d`. Why: the change must not alter any other site built from this code. |
| Credit "Via" without a name | low | An unset site name gave the bare word. | No credit line then. | Fixed, `58ad66f` on the branch. |
| No app test for a photo in the root album | low | Only the backend test covered it. | Add it. | Fixed, `003996d`. |
| og:title of the start page | note | Still the short site name. | None. | Left: the operator chose the title Google shows; what a shared link shows was not asked. |

Run by the reviewer: the generator, title, sitemap and structured data tests on the branches. Read only: the app's
title hook and its test. Run by the Organizer after the fixes: backend 41 of 41 on master and on the branch, the
frontend suite (1,692), lint and both type checks.
