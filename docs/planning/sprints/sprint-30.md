# Sprint 30: the session's files on the share in its own folder, and the lightbox picture text

**Status:** in progress (opened 2026-12-25)
**Current ticket:** T-02 (`in-progress`, the describing picture text on the lightbox's full picture)
**Last completed:** T-01 (`done`, commit `fecb3bb`)
**Budget:** 3h estimated (band 20–40h; smaller because every other open row waits for a date, the operator or another session)

## Goal
Everything this session keeps on the share lies under `/srv/share/lanbilder/`, with no path left pointing at an old place; and the modern photo view's picture has the same describing text as the static photo page, on the branch.

## Demo
`ls /srv/share/lanbilder/` shows the project folders and a README; a search of the repo and the vault for the old folder names finds only paths that exist. A test shows the lightbox picture's `alt` equal to the static photo page's.

## Rules
- The share: the operator 2026-12-25 through PM, "Tell all sessions to clean up their own files on the share, and later we ll review what is abandoned"; steps in `/code/__project_manager/louie/share-cleanup-order.md`. Move with `mv -n`, delete nothing, leave other sessions' files and secrets alone.
- The lightbox change is built on `seo-19-grid-alt`, not deployed.

## Tickets
| ID | Title | Est h | Deps | From | Status | Notes |
|---|---|---:|---|---|---|---|
| T-01 | Move this session's files on the share | 2 | none | SHARE-01 | done | Find every use of `lanbilder-about`, `lanbilder-logo-candidates`, `lanbilder-seo` and of a `lanbilder2` folder in the share's root (repo, vault, memory, question board, skills, timers); move the three folders to `/srv/share/lanbilder/<project>/`; correct the paths; write `/srv/share/lanbilder/README.md`. Done when: the three sources are gone, no file names an old path that does not exist, PM has the 3-line answer. Landed in `fecb3bb`: 651 files, 44.8 MB moved, 16 files corrected, README written; no code changed, nothing live to check beyond the paths. |
| T-02 | The describing picture text on the lightbox's full picture | 1 | none | SEO-25 | in-progress | `Lightbox.tsx` `altText` uses `photoAltText` when the album is known. Done when: a test shows the same `alt` as the static photo page for a file-name title and a real title; all frontend gates pass; `qa-testquality`, `qa-secrets`. Not live (rides with SEO-24 if the operator says yes). |

## Scope changes

## Retro
