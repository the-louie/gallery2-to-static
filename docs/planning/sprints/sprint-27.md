# Sprint 27: the old database copies go, and the start page's share title gets the slogan

**Status:** in progress (opened 2026-12-24)
**Current ticket:** none (both tickets done)
**Last completed:** T-02 (`done`, commit `6202c8d`)
**Budget:** 3h estimated (band 20–40h; smaller because every other open row waits for a date or for someone else)

## Goal
The two things the operator said yes to on 2026-12-24 are done on lanbilder.se: the 32 old database copies are gone and the nightly job deletes old copies itself, and a shared link to the start page shows the slogan as its title.

## Demo
On the VM: `ls -a /mnt/storage/backup | grep -c pruned` gives 0, and the 30 newest nightly copies are still there. From outside: the start page's `og:title` is "lanbilder.se: världens största samling lanparty-bilder", in the static page and after the app has started.

## Approval
The operator, typed in this session's window 2026-12-24, answering three numbered questions:
- "Delete the 32 old database copies on the VM (about 0.5 GB, growing 18 MB a night), and let the nightly script delete instead of rename from now on? Needs your word typed here." → "1 yes"
- "Should I draft the mail asking organisers (glitched.se, qhlan.org, wonderbase.se) to link to their albums?" → "2 no" (row dropped, `TODO-done.md`)
- "The start page's share title (`og:title`) still says only \"lanbilder.se\". Should it get the slogan too?" → "3 yes"

## Rules
- The deletion covers exactly the files `/mnt/storage/backup/.pruned-gallery-*.sqlite` (32 files, 525 MB, counted 2026-12-24). Nothing else in that folder is touched: not the 30 nightly copies, not `manual-20261224-1445-pre-seo.sqlite`, not the two `pre-migration` folders.
- Every deploy with the `go-live` skill.
- No nginx or Cloudflare change, no paid DataForSEO call.

## Tickets
| ID | Title | Est h | Deps | From | Status | Notes |
|---|---|---|---|---|---|---|
| T-01 | The nightly job deletes old database copies; the 32 old ones are deleted | 1 | – | OPS-03 | done | Landed in `e314cb7`; fix `10ee42b` after the closing review (the newest copies are chosen by name, on the VM since 18:08, md5 `3c388a15`). Live 2026-12-24 18:05, approval "1 yes" (typed by the operator). Script on the VM has the repo's md5 (`67047fc9`), the old one is beside it as `nightly.sh.prev-20261224-1805` (way back: move it into place; the 32 deleted files cannot come back, by the operator's word). Checked: 0 `pruned` files (32 before, 525 MB freed), 29 nightly copies, hand-made copies and `pre-migration` folders untouched, the clean-up would delete 0 files tonight, the newest copy passes `integrity_check` (58,909 items). Backend 42/42, 6 of 6 deliberate faults caught, report `__doc/code_reviews/20261224-1810_nightly-prune-tests.md`. Differs from the row: only `gallery-YYYYMMDD-HHMM.sqlite` names count, so the hand-made `gallery-pre-louie-owner-…` copy is never deleted. First real run 2026-12-25 04:13, checked with the fs7 check (OPS-01); removing the old script is in OPS-04. Original text: `deploy/nightly.sh` line 13 renames copies older than the newest 30 to `.pruned-…` and never removes them. Change it to delete them (`rm -f --`), keep the count of 30. A test that runs the script's pruning against a temporary folder (31+ fake copies: the newest 30 stay, the rest are gone, other files untouched). Copy the script to `/mnt/storage/lanbilder-app/deploy/nightly.sh` on the VM (same md5 as the repo today, `ff7cca7c`), keeping the old one beside it. Delete the 32 `.pruned-gallery-*.sqlite` files. Done when: the count of `pruned` in the folder is 0, 30 `gallery-*.sqlite` remain, the newest of them passes `integrity_check`; the check "0 the morning after a nightly run" is noted with its result on 2026-12-25 (together with the fs7 check, OPS-01). |
| T-02 | The start page's share title carries the slogan, live | 2 | – | SEO-23 (new, operator 2026-12-24) | done | Landed in `6202c8d` (code), `0108130` (records), `3aeb693` (comment fix). Live 2026-12-24 18:05, approval "3 yes" (typed by the operator). Repo `6202c8d`, frontend `index-BFbkDax7.js` (before: `index-BreZP0iy.js`, `og:title` "lanbilder.se"). Checked from outside: raw HTML and headless Chrome at 1440 and 390 px show the slogan as `og:title`, 0 errors; `/hazard/` keeps "Hazard"; `og:site_name` and `<h1>` unchanged; 7 addresses answer as before (200, one 404), admin host 302, service active. No database change, so no new database copy (n/a). Way back: move `frontend/dist.prev-20261224-180534` into place, copy the two files back from `backup-20261224-1805-share-title/`, restart `lanbilder-admin`, about 1 minute, nothing lost; not tried on live. Limit: an album address answering 404 or a wrong title, until the log watch ends. Removing the kept copies is in OPS-04. `ai-design-tells`: n/a, only a meta tag changed, nothing visible. Tests: backend 42/42, frontend 1,695, all gates, 4 of 4 deliberate faults caught, report `__doc/code_reviews/20261224-1815_start-page-share-title-tests.md`. Original text: Today `og:title` of the start page is the site name: `backend/pages.ts` `albumTitle` (root) and `frontend/src/pages/HomePage.tsx` `ogTitle: siteName`. Use `homeTitle(siteName)` from `shared/pageTitle.ts` for `og:title` in both; the page's `<h1>` and `og:site_name` stay "lanbilder.se"; another site name gets its own name as before. Tests: static root page and the app's start page carry the slogan in `og:title`; an album page's `og:title` is unchanged; another site name unchanged. All gates. Deploy with `go-live`: frontend build and `backend/pages.ts` to the VM, pages written again, checked from outside (raw HTML and headless Chrome), a share preview check. Done when: live and checked. |

## Scope changes
None.

## Retro
(at close)
