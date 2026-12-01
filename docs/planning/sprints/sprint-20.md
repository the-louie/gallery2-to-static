# Sprint 20: go-live rehearsal and cutover of lanbilder.se

**Status:** in progress (opened 2026-10-26, operator: "run sprint 20")
**Current ticket:** T-08 (T-06 done 2026-12-01)
**Last completed:** T-09 (`done` — commit `0c42f7b`)

**Goal:** lanbilder.se and www.lanbilder.se are served by the new site on lanbilder2 through its tunnel, with everything that must be true before and after the switch checked, written down and rehearsed, and a rollback that takes one command.

**Demo:** `cutover.py cutover lanbilder.se` succeeds (its own 15–90 s check keeps the old records otherwise); from outside, 20 URLs answer as expected on https://lanbilder.se/ (root, an album, a photo, an old Gallery 2 URL redirect, a 402 for an old image link, data and thumbnails, the view beacon, the statistics script); the admin site shows the public thumbnails from lanbilder.se; the test hostnames are gone; the old site still reachable on `lanbilder2-test.phetast.nu` for a week as the reference.

**Verified before planning:** origin and www both answer 200 today (www is a CNAME to the apex, served directly, no redirect); lanbilder2's old-site vhost holds `lanbilder.se www.lanbilder.se lanbilder2-test.phetast.nu`, the new vhost only `lanbilder-new.phetast.nu`; `cutover.py` SITES already maps lanbilder.se to the lanbilder2 tunnel with rollback; SSH keyboard-interactive is off, password login still on, one root key; 44 GB free, 2 nightly backups so far, 60,911 original files on the copy (the 2020 backup matched the copy exactly in Sprint 11, and the old site is static).

| # | Ticket | Backlog | Est | Deps | Status | Acceptance / Notes |
|---|---|---|---|---|---|---|
| T-01 | Pre-flight checks | – | 2h | – | done | read-only comparison of the origin's image tree against the copy (file count + sizes by directory via the rsync daemon used for the copy, dry run, no deletes); test-site smoke (mobilecheck 66/66, beacon, stats proxy, admin healthz); backups present; the `generation_runs` of the last 24 h ok; disk; a note of every finding in the runbook. Landed in `04f224e` |
| T-02 | Production builds staged | – | 1h | – | done | frontend `dist` (Sentry environment production, site name, banner vars unchanged) and admin UI (`VITE_PUBLIC_SITE=https://lanbilder.se`) built from master and staged on lanbilder2 as `dist.go` / `admin-ui.go`, swapped at go-live. Landed in `a9b8af8` |
| T-03 | nginx vhosts for the switch | – | 2h | T-01 | done | staged copies: `lanbilder-new` gains `lanbilder.se www.lanbilder.se` (www served as today, no redirect), the old-site vhost keeps only `lanbilder2-test.phetast.nu`; `nginx -t` on the staged files; a `go.sh` on lanbilder2 that swaps the two files, reloads nginx, and a `back.sh` that restores them (both tested on the test hostnames first). Landed in `8c61d0c`. Landed in `907cbee` |
| T-04 | Cutover runbook | – | 2h | T-02, T-03 | in-progress | `/srv/share/lanbilder2/cutover-runbook.txt`: the order (vhost swap → `cutover.py cutover lanbilder.se` → dist/admin swap → verification list → watch), the 20 verification URLs with expected answers, the rollback (`back.sh` + `cutover.py rollback lanbilder.se`), what stays off until a week later (test hostnames), who does what; dry-run of every command except the DNS change. Landed in `ac72459` |
| T-05 | Go-live | – | 2h | T-04 + the operator's word | done | run the runbook; verify from outside (this machine and a phone); watch the nginx and service logs 15 min; Plausible shows lanbilder.se page views; ESXi todo updated; the old origin left untouched (read-only). Landed in `ff68a04` |
| T-06 | After go-live | – | 2h | T-05 | done | **Done 2026-12-01 03:05–03:10:** quiet day checked (0 × 5xx in 37,743 nginx lines, nightly publish ok); `lanbilder-new.phetast.nu` removed from the tunnel ingress, the phetast.nu DNS and the `lanbilder-new` server_name (backups on the share + `.bak-20261201`; lanbilder.se 200, /api/event 202); `lanbilder2-test.phetast.nu` was already gone from DNS and ingress; the old-site link `sites-enabled/lanbilder.se` left in place (operator's call); SSH password + keyboard-interactive login off (`05-hardening.conf`, fresh key login checked, password refused); the `claude` MySQL user and `.my.cnf` no longer exist on the dev machine (session scratch cleared, no MySQL server here); MySQL password rotation passed to the operator; `cutover.py` SITES comment updated. Original scope: after one quiet day: remove `lanbilder-new.phetast.nu` and `lanbilder2-test.phetast.nu` from the tunnel ingress and DNS (the old-site vhost may stay disabled for the record); SSH password login off on lanbilder2 (key login confirmed 2026-10-26); drop the `claude` MySQL user on the dev machine and delete the local `.my.cnf`; operator rotates the MySQL password the origin's `config.py` leaks; `cutover.py` SITES note |
| T-07 | ~~Uptime check for lanbilder.se~~ | TODO FUTURE UPTIME-01 | – | – | dropped | operator 2026-10-26: reuse the Healthchecks system, cron on lanbilder2 checks its services and pings `hc.phetast.nu`; **waits until after go-live** (TODO.md FUTURE) |
| T-08 | Retro, docs, prune | – | 1h | T-01..T-06 | todo | sprint retro; CLAUDE.md and user guide 06 say the site is live on lanbilder2; `db-runbook`/`admin-runbook` final; TODO prune |
| T-09 | Published-tree retention | – | 1h | – | done | operator 2026-10-29 ("do both, and then the cleanup"): `publishImages` leaves a 58,538-symlink `published.prev-<stamp>` tree every night (5.7 M inodes free on the data disk ⇒ ~100 nights). (1) `promoteStagingDir` gets `keepPrevious`; the published tree keeps only the newest previous (data/ unchanged, still keeps all). (2) An identical rebuilt tree is discarded instead of rotated. Tests in `outputDir.test.ts` + `publishImages.test.ts`; deploy backend; remove the three existing prev trees on lanbilder2. **Proof 2026-10-29:** commit `0c42f7b`; 36/36 backend tests; deployed to lanbilder2 (tests pass there, admin restarted, `publishImages.ts` run as lanbilder → "tree unchanged (57149 images)", 74 s); three prev trees removed, inodes 28 % → 25 % |

Total ≈ 12h (plus the quiet day before T-06).

## Open points for the operator
- The go-live moment (T-05 runs on your word; it takes about ten minutes, no visible downtime: DNS moves from the origin to the tunnel with automatic rollback).
- ~~T-06: confirm that your key login to lanbilder2 works before password login is turned off.~~ confirmed 2026-10-26 (kjelle3 key, login + su to root work).

## Retro
(filled at sprint end)

## Demo notes
(filled at sprint end)
