# Sprint 32: do the published pictures say where they were taken?

**Status:** done (closed 2026-12-26)
**Current ticket:** none
**Last completed:** T-01 (`done`, 0 real positions in 155,605 published files)
**Budget:** 7h estimated (band 20–40h; smaller because every other open row waits for a date, the operator or another session)

## Goal
We know, with a number, whether any picture or video that lanbilder.se publishes carries the GPS position where it was taken, and what other personal details (serial numbers, names) the files hold.

## Demo
A count per published size (originals, 1024px copies, thumbnails): files read, files with a position in EXIF or XMP, videos, and how many carry a camera serial number or an owner or artist name. If any position is found: a question on the board with the number and the options, and nothing changed.

## Source
PM 2026-12-25, after louie.se was found to have 956 public files with a position since 2020 (fixed there on the operator's yes for louie.se only): "check whether photos or videos that lanbilder.se publishes contain the GPS position where they were taken", as a backlog row and a ticket; read only, at low priority on the disk; "If you find any, change nothing yet".

## Rules
- Read only on the VM, with `nice` and `ionice -c3`; nothing is written there. No picture is changed, no cache cleared.
- The files hold personal details: the result is counts and album paths, never positions, names or serial numbers themselves.

## Tickets
| ID | Title | Est h | Deps | From | Status | Notes |
|---|---|---:|---|---|---|---|
| T-01 | Count published files with a GPS position | 3 | none | PRIV-01 | done | Done 2026-12-26: 0 real positions in 155,605 files; numbers in the done log; question 283 on the board (PRIV-02). No code added (exiftool on the VM did the reading), so no test review. Original plan: A small reader in the repo (`scripts/privacy/`, standard library only, with tests) that walks a file's metadata blocks: GPS in EXIF (a GPS block with a latitude), GPS in XMP, position text in videos; also camera serial number and owner or artist name. Run on the VM over every published file of every size, read only; a sample read in full to see whether anything hides behind the first picture. Check in the code what the upload pipeline and the 1024px and thumbnail makers keep. Done when: the counts are in the done log and sent to PM; with a find, the question is on the board. |
| T-02 | Make the branch for Monday's deploy ready | 1.5 | none | SEO-27 | done | Landed in `052e982` (branch `seo-19-grid-alt`); gates and trial pages in the done log. Merge only, no new code, so no test review. Free. Merge master (47 commits ahead of the branch) into `seo-19-grid-alt` (worktree `/code/lanbilder2/wt/seo-19`, head `dbac3a9`, holds `seo-12-titles` and `seo-13-thumbnails`); if `backend/pages.ts` conflicts on the `ogTitle` line, keep both (the start page's share title from master and the titles from the branch). The removal of `scripts/seo/` on master stays. Then every gate: backend `npm test` and `npm run typecheck`; frontend `npm run test:run`, `lint`, `typecheck`, `typecheck:test`, `build`, `check:dist`, `size-check`; and a trial `generate.ts pages` against the local database copy into a scratch folder (page version 6; one album page and one photo page read: new title, thumbnails, start page share title unchanged). Done when: the branch holds master, all gates pass, the trial pages are right. No deploy. Est 1.5 h. Source: PM's row check 2026-12-25. |
| T-03 | Write Monday's deploy steps and the way back, send them to hosting and seo | 0.5 | T-02 | SEO-29 | done | Written in this file (section "Deploy of 2026-12-28"), sent to hosting; seo is suspended, its text went to PM. Landed with this ticket's close commit. Free, after SEO-27. The `go-live` skill asks for the way back in writing, sent to every party named in it before the day. Steps from the deploy how-to (`/srv/share/datorer-hemma/howto/hosting/howto-lanbilder2-deploy-frontend.md`) for this deploy: which backend and shared files change on the VM (from the diff of the ready branch against what is live), backups, `generate.ts --all`, the checks from outside, the sign that means "go back" and until when; what hosting sees (Cloudflare cache, the nightly job at 04:10) and what seo needs (the time, and its address sample first). In the sprint file's notes, not a new document. Done when: both sessions have the text. Est 30 min. Source: PM's row check 2026-12-25. |
| T-04 | Put the structured data on top of the titles branch | 1.5 | T-02 | SEO-28 | done | Landed in `bebd2db` (branch `seo-14-structured-data`). Merge with two resolved conflicts, no new code or tests: 5 deliberate faults, 4 caught, the fifth is the version constant (details in the done log). Free, after SEO-27. Merge the ready `seo-19-grid-alt` into `seo-14-structured-data` (worktree `/code/lanbilder2/wt/seo-14`, head `58ad66f`, 66 commits behind master); conflicts expected in `backend/pages.ts` and `docs/architecture/static-pages.md`; `PAGES_VERSION` becomes 7. Then the same gates as SEO-27 and a trial `generate.ts pages` (an album page and a photo page carry titles, thumbnails and one valid JSON-LD block each). Done when: the branch holds the titles branch and master, all gates pass, the trial pages are right. No deploy (2027-01-02, SEO-14). Est 1.5 h. Source: PM's row check 2026-12-25. |
| T-05 | A restore test for the nightly database copy, as a script | 0.5 | none | OPS-05 | done | Landed in the commit `T-05: a restore test for the nightly database copy`. It became `backend/restoreTest.ts` (not `deploy/restore-test.mjs`): the backend's test runner and type check cover it there. Test review: `__doc/code_reviews/20261225-2240_restore-test-tests.md`. Not in use yet: the run on the real copy is OPS-02. Free (PM 2026-12-25 22:36: the script can be written and tried today on the copy in `/home/claude/lanbilder-db-copy/`). `deploy/restore-test.mjs` (Node, as the rest of `deploy/` runs on the VM; `node:sqlite`): opens the newest `gallery-*.sqlite` in a folder given as argument (read only), runs `integrity_check`, counts the items and compares with a number given as argument (when given), and ends with a clear exit code: 0 ok, 1 damaged or count differs, 2 no copy found, 3 the newest copy is older than a day, so hosting's job alarm can use it. With tests (good and bad paths, made-up databases). Done when: tests pass and a run on the local copy prints ok with its item count. The run on hosting's real copy stays in OPS-02. |

## Scope changes

- 2026-12-25 22:29: T-02, T-03 and T-04 added. PM's row check found that the dated deploys of 2026-12-28 and 2027-01-02 have parts that need no date: merging, testing, building, and writing the way back. PM relayed the operator's rule that a row waits only if nothing useful in it can be done, and asked for them now. Budget 3 h to 6.5 h. No deploy in this sprint.
- 2026-12-25 22:36: T-05 added. PM: the restore test of the nightly copy (OPS-02) can be written and tried today; split off as OPS-05. Budget 6.5 h to 7 h.

## Retro

Closed 2026-12-26. Closing review: `__doc/code_reviews/20261226-1000_sprint-32-restore-test.md` (three reviewers, 14 findings: 3 medium and 9 low fixed, 2 low accepted; fixes in `T-05: fix …`).

Shipped:
- T-01: 155,605 published files read; 0 real GPS positions (31 empty ones in one album); 21,563 originals with a camera serial number, 20,746 with a name field; copies and thumbnails carry nothing. Nothing changed; the choice of what to remove is board question 283 (PRIV-02).
- T-02: `seo-19-grid-alt` holds master (`052e982`), all gates pass, trial pages right. For the deploy of 2026-12-28.
- T-03: the deploy steps and the way back for 2026-12-28, in this file; hosting read them ("it is fine to go").
- T-04: `seo-14-structured-data` holds the titles branch (`bebd2db`), page version 7, all gates pass. For the deploy of 2027-01-02.
- T-05: `backend/restoreTest.ts`, the restore test for nightly database copies, 102 assertions.
- Outside the tickets: hosting confirmed the handover (HAND-01 done, the rest is HAND-03); two photos without a file ending checked, nothing needed (BUG-07 dropped).

Not shipped: nothing. Nothing was deployed, as planned.

Estimates: 7 h planned; T-01 took about 1.5 h of work and 21 h of scanning (estimated 3 h: the read ran at 1 to 5 files a second at the lowest disk priority, and the first pass was tied to the session and had to be moved to a job of its own). T-02 to T-05 were close to their estimates; the closing review of T-05 added about 1 h.

What changed in the backlog: every waiting row carries `WAITS (...)` or `PARKED (...)`; new rows PRIV-02 (question 283), SEO-30 (question 238), HAND-03 (2026-12-29).

Lessons:
- Lesson: the sub-skills were followed from the text in a compaction summary and not called (PM, relaying the operator, 2026-12-25); my own fault loop then reported 5 of 5 faults caught against a test file that did not exist. → session memory `invoke-skills-with-skill-tool.md`; the rule itself is already in the global CLAUDE.md and in `qa-testquality` (break-check.py), so no second rule.
- Lesson: SQLite's integrity check calls a copy without its last 100 bytes "ok" (found by a test that failed for an unexpected reason). → a check in the script and tests in `backend/restoreTest.test.ts` (length must equal page count times page size); sent to PM for the sessions that test backups.
- Noted, no new rule: "nothing free" was wrong on 2026-12-25 (four tickets were found in rows that waited as a whole). The rule is new review 5 in `backlog-refinement` and PM's `rowcheck.py`; a long read on the server belongs in a job of its own from the start (keep state in files and timers, global CLAUDE.md), which the first scan was not.

Old lessons checked (Sprint 31): none repeated.

## State at suspension (2026-12-25 17:10)

T-01 is `blocked` on the scan's result; the scan runs on without the session.

- Method changed: `exiftool` 13.25 on the VM (already installed there) reads every file, not a reader of our own in `scripts/privacy/`. No code is added to the repo.
- First scan (in the session, 12:03 to 16:55, stopped): 49,176 originals read. Result file `/home/claude/lanbilder-gps-scan/part1.txt`.
- Rest (106,429 files: 8,146 originals, 40,900 copies at 1024 px, 57,383 thumbnails, 4 of them without a file ending) runs as the user unit `lanbilder-gps-scan.service` on claude-host (`systemd-run --user`, script `/home/claude/lanbilder-gps-scan/scan-rest.sh`), read only, `nice 19` and `ionice -c3` on the VM. It writes `part2.txt` and, when all are read, `DONE.txt` with the counts in the same folder.
- So far: 31 files have a GPS field, all in `dreamhack/dhs10/nayya_001`, and all 31 hold the empty position 0, 0. No real position found.
- Code read: `backend/upload.ts` removes the GPS block of new uploads with exiftool and keeps the other EXIF fields; a position stored only in XMP would stay. `backend/generateThumbnail.ts` and the resize step do not ask sharp to keep metadata.
- When `DONE.txt` is there: check it says "complete" (else read `err2.txt` and scan the missing files); count per tree the files with a position (fields 2 to 4 of a line), and for each one check on the VM whether the position is 0, 0 (print counts only, never a position); count serial numbers (fields 5 to 7) and names (fields 8 to 12); sample 200 originals without `-fast`. Then the done log (`TODO-done.md`, PRIV-01), the numbers to PM, and the retro. A real position found: change nothing, put the question on the board with the number and the options; a fix needs Cloudflare's cache cleared (through hosting).
- After the close (done 2026-12-26): the scratchpad copy is removed; `/home/claude/lanbilder-gps-scan/` keeps `part1.txt`, `part2.txt`, `pub.txt` (one line per file, flags only) for PRIV-02, and goes when that row closes.

## Deploy of 2026-12-28: steps and way back (T-03, written 2026-12-25)

What goes live: new page titles, small pictures in the static album pages, picture texts in the app. From branch `seo-19-grid-alt` (head `052e982` on 2026-12-25; merge master into it again on the day if master has moved, and run the gates again). Approval: operator through PM 2026-12-24 ("All, days apart", "lanbilder does it without asking again") and "171 y" (2026-12-25).

Not before: the seo session says it has saved Google's address sample for lanbilder.se (it starts 09:45). Not during the nightly job (04:10 to about 04:20).

Checked 2026-12-25: the server's `shared/pageTitle.ts`, `backend/generate.ts`, `backend/pages.ts`, `backend/types.ts` equal master (md5); 35.9 GB free, a build is 468 MB; pages and album data are not cached at Cloudflare (`cache-control: no-cache`, `cf-cache-status: DYNAMIC`), so no cache has to be cleared; the uptime check reads status codes and `/healthz`, no title; `backend/config.json` there has `pagesRoot` = the live `frontend/dist`.

Steps (how-to `/srv/share/datorer-hemma/howto/hosting/howto-lanbilder2-deploy-frontend.md`; `S` = `ssh -F /srv/share/hosting/ssh/claude-sshcfg-20261112.txt lanbilder2`):

1. Values to compare with: the live JS file name, the titles of `/`, `/hazard/` and one photo page, the count of `index.html` files in `dist`, the last lines of the `lanbilder-admin` log.
2. Build in the worktree: `VITE_SENTRY_RELEASE=lanbilder@<short head> npm run build`, `check:dist`, `size-check`.
3. Backup on the VM, stamp `<S>` = date and time: folder `/mnt/storage/lanbilder-app/backup-<S>-titles/` with the four files above; a database copy `/mnt/storage/backup/manual-<S>-pre-titles.sqlite` made with the admin service stopped for the seconds the copy takes, or with `VACUUM INTO` through node; read both back (md5 of the files, `integrity_check` of the copy).
4. Copy the four files to the VM, owner `lanbilder`.
5. `rsync` the build to `frontend/dist.new`, owner `lanbilder`; `generate.ts pages --db /mnt/storage/lanbilder-app/db/gallery.sqlite --pages-root /mnt/storage/lanbilder-app/frontend/dist.new`: expect about 58,700 pages written (58,714 from the copy of 2026-12-24). Read one album page and one photo page in `dist.new` before the swap.
6. Swap: `mv dist dist.prev-<S>; mv dist.new dist`. Restart `lanbilder-admin`, `/healthz` ok.
7. `generate.ts --all --db …` (album data gains the optional `searchTitle`; it also writes the pages in the live `dist` again, with the same content). Between 6 and 7 the app shows titles without the full year; nothing breaks, the field is optional.
8. From outside: the how-to's checks (JS name, 200 for `/`, the JS file and `/data/index.json`, 404 for `/finns-inte`); `/hazard/` title is "Hazard: bilder - lanbilder.se"; one album page has `<img` thumbnails with scripts off; one photo page "Bild n av m - …"; the start page's title and share title unchanged; `/sitemap.xml` 200 with the same address count; headless Chrome at 1440 and 390 px on the start page, one album and one photo, 0 console errors, the grid pictures carry the describing text.
9. Watch 30 minutes: `lanbilder-admin` log, uptime check, Sentry. The next morning: the nightly job's first run with the new files (exit 0, pages written, 0 errors).
10. Tell the seo session the time. Record in the ticket. Backlog row for removing the safety copies (the operator's typed word).

Go back when: a check in step 8 fails and is not fixed in 15 minutes, or new errors appear in the log or Sentry during the watch. Decide within 60 minutes of the swap; the way back stays possible while `dist.prev-<S>` and the backup folder exist.

Way back (about 5 minutes, nothing is lost: the database's structure does not change, view counts go on):

1. Copy the four files back from `backup-<S>-titles/`, owner `lanbilder`.
2. `cd /mnt/storage/lanbilder-app/frontend && mv dist dist.bad-<S> && mv dist.prev-<S> dist`.
3. Restart `lanbilder-admin`, `/healthz` ok.
4. `generate.ts --all --db …` with the old files (album data and pages as before).
5. The checks of step 8 with the old values from step 1.
6. The database copy is needed only if step 7 of the deploy damaged data; restoring it loses the view counts and admin changes made since the copy.

From hosting's answer (2026-12-25 about 22:37, "it is fine to go"): it only reads on the VM that day and after this deploy is done; no reboot, no Plausible update, and the first nightly copy to fs7 does not start on Monday. A network cable is moved in the home rack some time on Monday, so claude-host may lose its connection for a moment: start the rsync, both `generate.ts` runs and the swap so that they go on without the ssh session (on the VM with `systemd-run` or `nohup` and a log). On Tuesday 2026-12-29 the jump server restarts 10:00 to about 12:00: read the nightly job's log before 10:00. After the watch, tell hosting the time of the restart of `lanbilder-admin`.

Who else is touched: hosting (owner of the VM's timers from its confirmation on Monday): the nightly job runs `generate.ts --fold-views` with the changed files from the night after; nothing changes in nginx, Cloudflare, Plausible or the timers. seo: titles of about 58,700 pages change at once.
