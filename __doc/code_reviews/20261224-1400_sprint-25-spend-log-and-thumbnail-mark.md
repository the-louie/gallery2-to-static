# Code review: sprint 25, the spend log and the album thumbnail mark (closing review)

Scope: `buy()` and `book()` in `scripts/seo/dfs.py` (commit `448f325`), and the album mark in `buildAlbumFile` with its
use in the two page renderers (commit `2666190` on `seo-13-thumbnails`). One reviewer agent for both changes, with the
exit paths and seams named in its prompt and its searches limited to the project folder; the mapping and tracing
phases were not run as separate agents, because both changes are a few lines in functions reviewed in sprints 23
and 24.

## Ledger

| Function or part | Bugs | Side effects | Functionality | Leakage | Robustness |
|---|---|---|---|---|---|
| `buy()`, every exit path | **finding, fixed** | pass | **finding, fixed** | pass | pass |
| `book()` | pass | pass (removes only the file this run made, under the lock) | pass | pass | pass |
| `spent()`, `guard()` with negative lines | pass | pass | pass | pass | pass |
| album mark in `buildAlbumFile` | pass | pass (the app does not read it on albums) | pass | pass | pass |
| `renderAlbumPage`, `renderPhotoPage` | pass | pass | pass | pass | nit, fixed |
| regex in the generator test | pass (hides the album field only) | n/a | pass | n/a | pass |

## Findings

| Issue | Severity | Description | Suggested fix | Status |
|---|---|---|---|---|
| Two lines could sum 0.0001 off | low | Each line was rounded to four decimals by itself. | Work in whole 0.0001 units. | Fixed, `1195b8f`. Why: the file is the budget's only record, and it must not drift low. |
| "Never too little" said too much | low | Holds only while the estimate covers the cost. | Reword. | Fixed, `1195b8f`: the header and the comment now say so. |
| Correction printed as "cost" | low | "cost -0.0100 USD" after a settled call. | Label it. | Fixed, `1195b8f`: "logged". |
| Photo page checked one size | nit | The album page checks both. | Check both. | Fixed, `136fc75` on the branch. |
| Thumbnail not made yet on an album | known | Not marked. | None. | Accepted: the picture step runs before the files are written. |

Run by the reviewer: the script's tests and a rounding sweep. Read only: both diffs and the app's three readers of the
mark. The backend and frontend suites for the second change were run by the Organizer (42 of 42, 1,695).
