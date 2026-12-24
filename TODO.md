# TODO

Backlog rebuilt 2026-10-25 from a colleague's review list, after verifying every claim
against the code at `61c80e6`. Numbering continues the existing `SEC-`/`LOGIC-`/`ARCH-`
series (see `.claude/plans/`); `BUILD-`, `PERF-` and `TEST-` are new prefixes.

**Verification summary:** 8 of 10 "must fix" items confirmed as described, 2 confirmed
with a materially different mechanism (#7, #8), 1 understated by a wide margin (#1).
The reported test failures (214/1249) could **not** be reproduced — see TEST-01.

---

## Open now

Last grooming 2026-12-24 (sprint 24 planned): one refinement pass, no change to the rows left here; five SEO rows (photo sitemap, titles, thumbnails, structured data, Glitched texts) were pulled into sprint 24 (`docs/planning/sprints/sprint-24.md`) and are built on one branch each, nothing live without the operator's yes. Order of what is left: the two SEO rows wait for the operator or a date; the three OPS rows wait (details in `/srv/share/datorer-hemma/hosting/lanbilder2.md`, section "Backup check 2026-12-24"). Source of the SEO rows: `/srv/share/hosting/lanbilder2/seo-analysis-2026-12-24.md`.

- **SEO-11: deploy the pictures in the sitemap.** Built and tested, not live: branch `seo-11-photo-sitemap` (worktree `/code/lanbilder2/wt/seo-11`, commit `1dda861`). Each album page in `sitemap.xml` lists its pictures (1,395 addresses, 57,654 pictures, 7.8 MB with the 2026-12-24 data). Deploy: merge the branch, copy `backend/seo.ts` and `backend/generate.ts` to the VM, restart `lanbilder-admin`, run the generator's sitemap step, check `https://lanbilder.se/sitemap.xml` (parses, picture count), then resubmit the sitemap in Search Console. With the `go-live` skill. Waits for: the operator's yes (asked through PM 2026-12-24).
- **SEO-12: deploy the titles and picture texts.** Built and tested, not live: branch `seo-12-titles` (worktree `/code/lanbilder2/wt/seo-12`, commit `9601b94`). Album titles get the full year, "bilder" and the event ("DreamHack Winter 2004: bilder - DreamHack - lanbilder.se"); 51,000 of 57,322 photos, whose title is only a file name, get "Bild 12 av 340 - <album> - <event>" as title and a describing `alt`. Deploy: merge the branch, frontend build, copy `shared/pageTitle.ts`, `backend/generate.ts`, `backend/pages.ts`, `backend/types.ts` to the VM, restart `lanbilder-admin`, `generate.ts --all` (every album file gains the breadcrumb field), check three live pages. With the `go-live` skill. The start page title stays "lanbilder.se" until the operator picks one of the three proposals (sprint 24 T-05). Waits for: the operator's yes (asked through PM 2026-12-24).
- **SEO-13: deploy the thumbnails in the static album pages.** Built and tested, not live: branch `seo-13-thumbnails` (worktree `/code/lanbilder2/wt/seo-13`, commit `7f821cb`), built on the titles branch, so it goes live together with or after the titles (SEO-12), never before. 57,232 thumbnails on 1,393 album pages, largest page 128 KB. Deploy: merge, frontend build (the grid style is in the stylesheet), copy `backend/pages.ts` to the VM, restart `lanbilder-admin`, `generate.ts pages` (every page is written again), check an album page with scripts off and on. With the `go-live` skill. Waits for: the operator's yes (asked through PM 2026-12-24).
- **SEO-14: deploy the structured data.** Built and tested, not live: branch `seo-14-structured-data` (worktree `/code/lanbilder2/wt/seo-14`, commit `7fedc14`), independent of the other three. Album pages carry an `ImageGallery` with their first 50 photos, photo pages an `ImageObject`, both a `BreadcrumbList` (58,713 pages, 1.5 KB on average). Deploy: merge (if the thumbnails branch is merged too, set `PAGES_VERSION` to 6), frontend build (the app removes the block on navigation), copy `backend/structuredData.ts` and `backend/pages.ts` to the VM, restart `lanbilder-admin`, `generate.ts pages`, then test one album and one photo address in Google's Rich Results test. With the `go-live` skill. Waits for: the operator's yes (asked through PM 2026-12-24).
- **SEO-15: put the chosen start page title and the approved Glitched texts on the site.** The proposals are in `/srv/share/hosting/lanbilder2/seo-texts-to-approve-2026-12-24.md`: three start page titles (A recommended), summary and description for `/glitched/`, `/glitched/glitched_2025/` and `/glitched/glitched_2026/`, and one data fault found on the way (the event date of "Glitched 2025" is 2025-11-13 in the database, the event was 13–16 June 2025). When answered: the title goes into `homeTitle()` in `shared/pageTitle.ts` on the titles branch (with a test for the start page), the texts and the date into the admin. Est 1 h. Waits for: the operator's choice and approval (sent to PM for the interview list 2026-12-24).
- **SEO-19: the describing picture text in the app's album grid too.** The static album page gives each thumbnail the text "Fredag, DreamHack Summer 2006, bild 3 av 39"; the app's grid (classic `MatrixAlbum`, modern `ImageThumbnail`) still uses the file name as `alt`, so Google's rendered view and the static view differ. Use `photoAltText` from `shared/pageTitle.ts` in both. Done when: the grid's pictures have the same `alt` as the static page for one album, in a test. Depends on SEO-12 being merged. Source: Sprint 24 T-03. Est 1 h.
- **SEO-18: book the estimate before a paid call in `scripts/seo/dfs.py`.** Found by the blog session's review, confirmed by PM 2026-12-24: `buy()` catches `Exception` around the call, so Ctrl-C or a killed process during the call leaves a possibly paid call out of the spend file (the pending note still stops a second payment, but the sum is too low). Fix as in blog's `/code/misc/blog/texts/louie.se/seo/dfs.py`, `post()`: write the full estimate to the spend file before the call and a correction line after it, so an interruption can only overcount. Done when: a test that raises `KeyboardInterrupt` in the fake call finds the estimate in the spend file. Due before the next paid call (the re-measure, SEO-17). Est 1 h.
- **SEO-16: ask organisers to link to their albums.** Sites that rank 1st for their own names and are alive: glitched.se, qhlan.org, wonderbase.se (check the others in the "Web page" field). Waits for: the operator (their contacts; this session drafts the mail on request). Est 1 h for the draft and the list.
- **SEO-17: measure again.** The same 77 terms (`docs/seo/serp-terms-20261224.txt`) with `scripts/seo/dfs.py`, about 0.48 USD of the 4.43 USD left (limit 5.00 USD until 2027-01-31), compared with `docs/seo/positions-20261224.tsv`, plus Search Console's index figures. Waits for: the date 2027-01-25, or four weeks after SEO-11 to SEO-13 are live if that is later and the operator extends the date.
- **OPS-01: check that the photo archive reached fs7.** Waits for: the date 2026-12-25 (the nightly sync runs 03:00–05:00, only if fs7 is on). `sha256sum /mnt/backup/backup/vm-lanbilder2/originals-new-since-20261027-taken-20261224.tar` must equal the value in `/mnt/hdd/backup/vm-lanbilder2/SHA256SUMS` (starts `97687f3d`). Done when: the two values are equal and PM is told; if the file is not there, say so and check again the next day. Est 10 min.
- **OPS-02: a nightly copy of the database and new photo originals off the VM.** Waits for: the operator (asked through PM 2026-12-24: yes or no, and where a file with 3 admin e-mail addresses and IP addresses may be stored), then the hosting session, which builds it next to the Plausible backup on the monitor container. State today: the nightly job copies the database to the same disk (`/mnt/storage/backup/`); the only copies off the VM are the full copy of 2026-10-28 with its delta of 2026-11-11 on fs7, the 237 originals copied by hand on 2026-12-24 and one database copy of 2026-12-24 in `/home/claude/lanbilder-db-copy/` (700). Done when: a copy from last night exists off the VM, a restore test of it passes (`integrity_check` ok, item count equal to live) and a missed night raises an alert. This session's part: the restore test and the notes. Est 1 h for that part.
- **OPS-03: delete the old database copies on the VM.** Waits for: the operator's word typed in this session's window (a deletion). 32 files `/mnt/storage/backup/.pruned-gallery-*.sqlite` (about 0.5 GB, 18 MB more every night): the nightly script renames copies older than the newest 30 and never removes them. Two parts: delete the 32 files; change `deploy/nightly.sh` so it deletes instead of renaming (code change plus copying the script to the VM, which is a deploy). Done when: `ls -a /mnt/storage/backup | grep -c pruned` gives 0 the morning after a nightly run. Est 30 min.

Parked rows: FUTURE, below.

## P0 — Blocks all other work

Nothing below this line can be validated until the build runs.

## P1 — Must be fixed before anything is published

## P2 — Correctness and cost

## P3 — Quality, hygiene and latent bugs

## Added 2026-10-25: second pass of the review, verified at `c750fbf`

These come from the full review (`code-review-rc1.md`, items B1–B16 and C), which was written
against the older `9790743`. Each one was re-checked against `c750fbf`; only items that are still
open are listed here. The items already fixed are at the end of "Not reproduced / no action".

### P1 additions

### P2 additions

### P3 additions

## Not reproduced / no action

- **"No XSS path and no committed secrets"** — confirmed for secrets. `backend/config.json`
  is ignored at `.gitignore:1`, has never appeared in any of the 228 commits
  (`git log --all -- backend/config.json` is empty), and no `.env`/secret/credential file is
  tracked among the 375 tracked files. Note the file does hold a plaintext password on disk,
  which is why SEC-14's `mysql2` advisory matters.
- **"214 of 1249 tests fail"** — see TEST-01. Not reproducible; please confirm the source.
- **Already fixed at `c750fbf` (from the second pass, no action):**
  - stale album response after fast back/forward: `useAlbumData` `requestIdRef` (LOGIC-01);
  - thumbnail path traversal: `validateNoTraversal` (SEC-05) and component checks (SEC-11);
  - `/album/7abc` accepted: strict `/^\d+$/` in `routeParams.ts`;
  - raw `ownerId` in the output: rows are now mapped field by field (LOGIC-05), `ownerId` is not emitted.
- **Per-album themes for paths with é/æ/ø** (was "not re-verified"): checked 2026-10-25 (Sprint 11 T-02): all 1,389 `pathIndex` keys are ASCII (titles are transliterated), so a percent-encoded `location.pathname` (BrowserRouter) cannot miss a key.

## BEFORE GO-LIVE (operator 2026-10-26: "lift FUT tasks to before go-alive so we are ready to add new albums")

Operator, 2026-10-25, lifted 2026-10-26: **all five rows ship before lanbilder.se switches** to the new
site (interview 2026-10-26, decision 1: "All five rows"). The notes under each row are first answers
to the questions asked; the **Decisions** blocks are the operator's rulings from the interview.

## FUTURE (after go-live, operator 2026-10-26: "we wait with this")

- **AUTH-FUT-01: Discord as a login provider** — operator 2026-12-03: "skip discord for now" (2026-10-26: wanted, not now). Access has no built-in Discord provider and Discord is OAuth2, not OIDC, so the route is a Cloudflare Worker that wraps Discord OAuth as an OIDC provider (open-source `discord-oidc-worker`: 1 Worker, 1 KV namespace, a Discord application with scope `identify email`, client secret as a Worker secret), added in Access as a generic OIDC provider on the "lanbilder admin" and "lanbilder statistics" applications. Admin service unchanged (reads the e-mail claim; invite-only by e-mail applies, so the Discord account needs a verified e-mail). Est 2–3 h. Done when: a Discord account whose verified e-mail is on the admin's user list can log in to the admin through the Access login page, and one that is not on the list lands on "Not invited". Before starting, check again that Access still has no built-in Discord provider (not rechecked at the refinement 2026-12-21; Cloudflare's docs name generic OIDC as the route for providers that are not listed). Needs the operator: the Discord application and its client secret (new credential: add a row in the vault's access index).
- **BOT-01: Detect and slow down bot crawling** — parked, operator 2026-12-03: "wait on bot". Start none of the four parts below unasked. Trigger was Sentry LANBILDER-6 (2026-11-11): a crawler on Tencent Cloud (43.172/43.173.x, outdated Chrome user agents, 27,702 requests since 01 Nov on old `/v/…` links) that runs the SPA's JavaScript. Research report: `/srv/share/hosting/lanbilder2/Bot crawling mitigation options.md`.
  - **Live today (checked 2026-12-21):** 2 of the Free plan's 5 Cloudflare custom rules are in use, both from 2026-11-26 and both for page loads only (`/data/`, `/g2data/`, `/assets/`, `/api/`, `/js/` and verified bots are exempt): rule 1 a visible challenge for six cloud networks (among them Tencent AS132203 and AS45090), empty user agents and script clients, with the home address exempt since 2026-12-18; rule 2 an invisible JS challenge for the swarm profile. Bot Fight Mode is on and stays on (operator 2026-12-19: "keep on"). GPTBot and ClaudeBot user agents get 403, a browser user agent 200; robots.txt is Cloudflare-managed. Plausible is filtered in nginx since 2026-11-21 (`/etc/nginx/conf.d/stats-bot-filter.conf`, rules in `/etc/nginx/stats-bot-rules.map`, 14 lines). The token in `/srv/share/hosting/tunnel-cutover/.token` can edit the custom rules. nginx on the VM has `secure_link` built in and no njs.
  - **Operator decisions 2026-11-12 that still stand:** no per-IP or per-ASN rate limits and no outdated-Chrome flagging in nginx (LAN parties put many real users behind one address); no tarpits; proof-of-work gate (Anubis/go-away) only if real problems appear. The decision against Bot Fight Mode was replaced by "keep on" (2026-12-19). The Cloudflare rule on the Tencent networks was done on 2026-11-26 in another form (see `TODO-done.md`); what is left of it is BOT-01d.
  - **BOT-01a: token on the album data.** The SPA gets a short-lived HMAC token and sends it in a request **header** (not in the address, so the Cloudflare cache stays whole) with every `/data/*.json` fetch; nginx rejects requests without a valid one. Bound to an address prefix, not one IP (mobile, IPv6). Files: `frontend/src/utils/dataLoader.ts` (the two `fetch(url)` calls), a token route in `backend/server.ts`, nginx `location /data/` in the `lanbilder-new` site (through the hosting session; `secure_link` reads the address, so a header token needs a `map` or njs: settle this first). Known limit: a crawler that runs the JavaScript gets a token too. Done when: on a test host a `/data/7.json` request without the header gets 403 and the site works in three themes, old `/v/…` links and Gallery 2 links still open, and Googlebot's and Bingbot's verified requests still get 200. Est 1 day; needs the operator's word for the deploy and the nginx change.
  - **BOT-01b: honeypot.** Trap entries in the `/data/` index that the SPA never shows, plus a hidden link; a request for one is logged with the client address (`CF-Connecting-IP`). First 7 days: log only. Then the operator decides on a short automatic ban. Depends on nothing else here. Done when: a request for a trap address shows in a log line of its own with the real client address, and a week of the log holds no real visitor (checked against Plausible). Est 3 h plus the week of watching.
  - **BOT-01c: keep bot noise out of Sentry.** No filter exists (`frontend/src/utils/sentryClient.ts` has no `beforeSend` or `ignoreErrors`). Drop events from the user agents rule 1 already challenges (HeadlessChrome, script clients) before they are sent. Done when: a headless-Chrome visit that throws an error sends no event (unit test on the filter), and a normal browser's error still does. Est 2 h; frontend deploy needs the operator's word.
  - **BOT-01d: decide block or challenge for the app's own paths.** The 2026-11-12 decision was to block `/data/*` and `/v/*` for the Tencent networks; the 2026-11-26 rules exempt `/data/` on purpose so the app's fetches are never challenged. Open question for the operator when this is unparked: block `/data/` for the six cloud networks (a third rule), or leave it as it is. Input for it: 7 days of Cloudflare firewall events and the nginx log for those networks. Done when: the operator has ruled and, if "block", the rule is live and a request from outside those networks still gets 200 on `/data/7.json`. Est 1 h.
