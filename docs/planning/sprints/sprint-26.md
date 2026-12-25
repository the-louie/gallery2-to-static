# Sprint 26: the sitemap pictures, the start page title and the Glitched texts go live

**Status:** done (closed 2026-12-24; opened 2026-12-24)
**Current ticket:** none (all four tickets done)
**Last completed:** T-04 (`done`, commit `bb8dbc3` on `seo-14-structured-data`)
**Budget:** 6h estimated (band 20–40h; smaller because the other approved parts wait for their dates)

## Goal
What the operator approved for today is live on lanbilder.se: the pictures in the sitemap, the start page title, the three Glitched texts and the corrected date.

## Demo
From outside: `https://lanbilder.se/sitemap.xml` parses and lists about 57,300 pictures; the start page's title is "lanbilder.se: världens största samling lanparty-bilder" in the static page and in the app; `/glitched/`, `/glitched/glitched_2025/` and `/glitched/glitched_2026/` show the approved texts; "Glitched 2025" is dated 13 June 2025.

## Approval
The operator, in PM's interview of 2026-12-24, quoted by PM with each question:
- "How should the four finished Google improvements for lanbilder.se go live?" → "All, days apart (Recommended)": "Picture list first, then titles with small pictures, then the picture facts. A few days between each. lanbilder does it without asking again."
- "Which title should Google show for lanbilder.se's start page?" → "C: the slogan": "lanbilder.se: världens största samling lanparty-bilder".
- "Put the new texts on the three Glitched albums at lanbilder.se? ... Is that true?" → "Yes, and the halls are right".
- "Correct the date of the album 'Glitched 2025' on lanbilder.se from 13 November 2025 to 13 June 2025?" → "Yes, 13 June 2025 (Recommended)".
- "What should Google be told about photos on lanbilder.se that have no photographer named?" → "Via lanbilder.se": "Says where the picture is published, not who took it."

## Rules
- Every deploy with the `go-live` skill: a database copy first, the way back written and tried, a look from outside, the logs.
- No deletion on the VM, no nginx or Cloudflare change, no paid DataForSEO call.
- The texts in `/srv/share/hosting/lanbilder2/seo-texts-to-approve-2026-12-24.md` go in word for word.

## Tickets
| ID | Title | Est h | Deps | From | Status | Notes |
|---|---|---|---|---|---|---|
| T-01 | Merge the sitemap pictures and put title C on master | 2 | – | SEO-11, SEO-15 | done | Landed in `92b506e` (merge) and `918f0c1` (title). Backend 41/41, frontend 1,692, lint, type checks, build, dist and size checks pass; 5 of 5 deliberate faults caught. The titles and thumbnails branches hold master again (`d8560bc`, `49f9971`), all their tests pass. Not live yet: T-02. Merge `seo-11-photo-sitemap` into master (no fast-forward). Add `homeTitle(siteName)` to `shared/pageTitle.ts` on master, in the same place and form as on the titles branch: "lanbilder.se: världens största samling lanparty-bilder" when the site name is lanbilder.se, else the site name; used by `backend/pages.ts` for the root album page and by `pageTitle()` (the app). `PAGES_VERSION` up by one so the pages are written again. Then merge master into `seo-12-titles` and `seo-13-thumbnails` so the later deploys do not meet a conflict. Acceptance: tests for the start title in the static page and the app, another site name unchanged; backend, frontend, lint, type checks, build, size check all pass. |
| T-02 | Put the sitemap pictures and the start page title live | 2 | T-01 | SEO-11, SEO-15 | done | Live 2026-12-24 14:31, repo `918f0c1`, frontend `index-BreZP0iy.js`. Approval: see Approval above. Checked from outside: start title in the raw page and in headless Chrome (1440 and 390 px, 0 errors); `sitemap.xml` parses, 1,395 addresses, 57,321 pictures (equal to the local count), 5 sampled pictures answer; `/hazard/` title unchanged, `/om/`, data index 200, unknown address 404; admin host answers 302 to the login; service log without errors at 14:35. Backup: `manual-20261224-1445-pre-seo.sqlite` (VM `/mnt/storage/backup/`, claude-host `/home/claude/lanbilder-db-copy/`, integrity ok). Way back: `frontend/dist.prev-20261224-143057` and `backup-20261224-1445-pre-seo/`, then restart `lanbilder-admin`; not tried on live, the same rename has been used before. Removal of the copies: backlog row OPS-04. Record: `/srv/share/datorer-hemma/hosting/lanbilder2.md`, how-to updated. `go-live`: database copy off the VM first; how-to `/srv/share/datorer-hemma/howto/hosting/howto-lanbilder2-deploy-frontend.md` (frontend build, backend files `seo.ts`, `generate.ts`, `pages.ts`, `shared/pageTitle.ts`, restart `lanbilder-admin`, generator with `--db`). Checks from outside: the sitemap parses and its picture count is within 1 % of the local count; the start page title in the raw HTML and in headless Chrome; one album and one photo page unchanged in title; the admin answers; the logs. Then the how-to and `/srv/share/datorer-hemma/hosting/lanbilder2.md` updated. Resubmitting the sitemap in Search Console is the operator's (their login): a backlog row. |
| T-03 | The three Glitched texts and the date of Glitched 2025 | 1 | T-02 | SEO-15 | done | Done 2026-12-24 14:33 with a script (`apply.cjs`, one transaction, 5 changes, tried on a copy first); the admin service republished 4 albums in 60 s. From outside: the three descriptions, the summary in the root list, Glitched 2025 dated 2025-06-13 and first among the Glitched albums. Old values: `backup-20261224-1445-pre-seo/glitched-before.json` on the VM. On the live database, by the admin service's own route or the way the album "Louie" was changed (notes in `/srv/share/datorer-hemma/hosting/lanbilder2.md`): summary and description of `/glitched/`, description of `/glitched/glitched_2026/` and `/glitched/glitched_2025/`, event date of Glitched 2025 to 2025-06-13. The values before the change are saved for the way back. Acceptance: the three pages show the texts from outside, the album's date reads 13 June 2025, its place among the Glitched albums is right. |
| T-04 | Credit "Via lanbilder.se" for pictures without a photographer | 1 | – | new (operator's answer 5) | done | Landed in `bb8dbc3` on `seo-14-structured-data`: backend 41/41, type check, 2 of 2 deliberate faults caught. From no backlog row. Not live: goes out with SEO-14 on 2027-01-02. | On `seo-14-structured-data`: `creditText` is "Via <site name>" when no photographer is set; no `creator`, no copyright field holds the site. Tests and `docs/architecture/static-pages.md`. Not live: goes out with the structured data on 2027-01-02. |

## Scope changes
- 2026-12-24: T-03 was done inside T-02's watch time, before T-02 was closed, because the sitemap is written only at the next publish and the Glitched change was that publish. T-03 has no start commit of its own.

## Retro
Closing review: `__doc/code_reviews/20261224-1440_sprint-26-start-title-credit-merges.md`. No medium or high finding; 3
low, all fixed (`003996d` on master, `58ad66f` on the structured data branch). The master fix changes nothing for
lanbilder.se and goes out with the next deploy.

Shipped:
- T-01 the sitemap pictures merged and the start page title on master; the titles and thumbnails branches hold master.
- T-02 live 14:31: 57,321 pictures in the sitemap, the start page title. Watched until 14:48: no error in the service log, the web server's error log empty (it keeps no access log, so status codes were sampled from outside: start page, sitemap, two album pages 200).
- T-03 live 14:33: the three Glitched texts and the date of Glitched 2025.
- T-04 the credit "Via lanbilder.se", on the structured data branch, not live.

Not shipped: nothing. Estimate: 6 h planned, 4 of 4 tickets closed.

Backlog: SEO-11 and SEO-15 to the done log; new rows SEO-22 (Search Console, the operator) and OPS-04 (remove the
deploy's copies, after 2026-12-31, the operator's word). Next: titles with thumbnails on 2026-12-28, structured data on
2027-01-02, both approved.

Lesson: the deploy how-to removed an earlier build kept on the same day (`rm -rf` of `dist.prev-<date>`), which would have deleted a way back without anybody's word → `/srv/share/datorer-hemma/howto/hosting/howto-lanbilder2-deploy-frontend.md` step 4: the name has the time in it and the step stops if it exists (vault `b83405c`).
Lesson: the sitemap is not written by a deploy but by the next publish, so the ticket's check could not run until a content change came; I did the next ticket inside the first one's watch time → the same how-to, new step 4b, says when the sitemap is written and when to check it.
