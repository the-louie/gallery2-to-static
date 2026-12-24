# TODO

Backlog rebuilt 2026-10-25 from a colleague's review list, after verifying every claim
against the code at `61c80e6`. Numbering continues the existing `SEC-`/`LOGIC-`/`ARCH-`
series (see `.claude/plans/`); `BUILD-`, `PERF-` and `TEST-` are new prefixes.

**Verification summary:** 8 of 10 "must fix" items confirmed as described, 2 confirmed
with a materially different mechanism (#7, #8), 1 understated by a wide margin (#1).
The reported test failures (214/1249) could **not** be reproduced — see TEST-01.

---

## Open now

Last grooming 2026-12-24 (sprint 27 planned, after the operator's answers typed in the session window: "1 yes", "2 no", "3 yes"): the old database copies (OPS-03) and the start page's share title (SEO-23) went into sprint 27; the organiser mail (SEO-16) was dropped. The titles with the thumbnails wait for 2026-12-28 and the structured data for 2027-01-02, approved, no new question. Order here: the dated deploys first, then what depends on them (SEO-19), then the rows that wait for others.

- **SEO-12: deploy the titles and picture texts.** Built and tested, not live: branch `seo-12-titles` (worktree `/code/lanbilder2/wt/seo-12`, head `d8560bc`, which holds master with the sitemap pictures and the start title). Album titles get the full year, "bilder" and the event ("DreamHack Winter 2004: bilder - DreamHack - lanbilder.se"); 51,000 of 57,322 photos, whose title is only a file name, get "Bild 12 av 340 - <album> - <event>" as title and a describing `alt`. Deploy: merge the branch, frontend build, copy `shared/pageTitle.ts`, `backend/generate.ts`, `backend/pages.ts`, `backend/types.ts` to the VM, restart `lanbilder-admin`, `generate.ts --all` (every album file gains the breadcrumb field), check three live pages. With the `go-live` skill. Approved (operator through PM 2026-12-24: "All, days apart", "lanbilder does it without asking again"). Before the merge, merge master into the branch again (master got a small fix to `homeTitle()` after the branch last took it, `003996d`). Goes live in one deploy with the thumbnails (SEO-13). Waits for: the date 2026-12-28 (a few days after the sitemap pictures of 2026-12-24, so each can be measured alone). Since 2026-12-24 18:05 master also holds the start page's share title (`6202c8d`: `backend/pages.ts` `ogTitle` of the root, `HomePage.tsx`), so the next merge of master into the branch touches the same line of `pages.ts` as the titles do: keep both.
- **SEO-13: deploy the thumbnails in the static album pages.** Built and tested, not live: branch `seo-13-thumbnails` (worktree `/code/lanbilder2/wt/seo-13`, head `49f9971`, which holds the titles branch, master and the failed-thumbnail fix; `PAGES_VERSION` 6), built on the titles branch, so it goes live together with or after the titles (SEO-12), never before. 57,232 thumbnails on 1,393 album pages, largest page 128 KB. Deploy: merge, frontend build (the grid style is in the stylesheet), copy `backend/pages.ts` to the VM, restart `lanbilder-admin`, `generate.ts pages` (every page is written again), check an album page with scripts off and on. With the `go-live` skill. Approved (operator through PM 2026-12-24), in one deploy with the titles (SEO-12). Waits for: the date 2026-12-28.
- **SEO-14: deploy the structured data.** Built and tested, not live: branch `seo-14-structured-data` (worktree `/code/lanbilder2/wt/seo-14`, head `58ad66f`; the credit for pictures without a photographer is "Via lanbilder.se", the operator's choice), independent of the other three. Album pages carry an `ImageGallery` with their first 50 photos, photo pages an `ImageObject`, both a `BreadcrumbList` (58,713 pages, 1.5 KB on average). Deploy: merge (set `PAGES_VERSION` to 7, one above the titles and thumbnails), frontend build (the app removes the block on navigation), copy `backend/structuredData.ts` and `backend/pages.ts` to the VM, restart `lanbilder-admin`, `generate.ts pages`, then test one album and one photo address in Google's Rich Results test. With the `go-live` skill. Approved (operator through PM 2026-12-24). Waits for: the date 2027-01-02 (a few days after the titles and thumbnails).
- **SEO-22: resubmit the sitemap in Search Console.** `https://lanbilder.se/sitemap.xml` lists 57,321 pictures since 2026-12-24 14:34. Google reads it again by itself within days; resubmitting (Search Console, Sitemaps, enter `sitemap.xml`, Submit) makes it sooner and shows "discovered" counts to compare with at the re-measure. Waits for: the operator (their Google login). Est 5 minutes for them. Source: Sprint 26 T-02.
- **SEO-19: the describing picture text in the app's album grid too.** The static album page gives each thumbnail the text "Fredag, DreamHack Summer 2006, bild 3 av 39"; the app's grid (classic `MatrixAlbum`, modern `ImageThumbnail`) still uses the file name as `alt`, so Google's rendered view and the static view differ. Use `photoAltText` from `shared/pageTitle.ts` in both. Done when: the grid's pictures have the same `alt` as the static page for one album, in a test. Depends on SEO-12 being merged. Source: Sprint 24 T-03. Est 1 h.
- **SEO-17: measure again.** The same 77 terms (`docs/seo/serp-terms-20261224.txt`) with `scripts/seo/dfs.py`, about 0.48 USD of the 4.43 USD left (limit 5.00 USD until 2027-01-31), compared with `docs/seo/positions-20261224.tsv`, plus Search Console's index figures. Waits for: the date 2027-01-25, or four weeks after SEO-11 to SEO-13 are live if that is later and the operator extends the date.
- **OPS-01: check that the photo archive reached fs7.** Waits for: the date 2026-12-25 (the nightly sync runs 03:00–05:00, only if fs7 is on). `sha256sum /mnt/backup/backup/vm-lanbilder2/originals-new-since-20261027-taken-20261224.tar` must equal the value in `/mnt/hdd/backup/vm-lanbilder2/SHA256SUMS` (starts `97687f3d`). Done when: the two values are equal and PM is told; if the file is not there, say so and check again the next day. Est 10 min. Same morning (Sprint 27 T-01): after the nightly run of 04:13, `ls -a /mnt/storage/backup | grep -c pruned` on the VM must give 0 and the count of `gallery-YYYYMMDD-HHMM.sqlite` must be 30 (29 on 2026-12-24); note the result in `TODO-done.md`.
- **OPS-02: a nightly copy of the database and new photo originals off the VM.** Waits for: the hosting session, which installs it after Sunday 2026-12-27 (the operator approved the nightly copy to fs7 through PM 2026-12-24). State today: the nightly job copies the database to the same disk (`/mnt/storage/backup/`); the only copies off the VM are the full copy of 2026-10-28 with its delta of 2026-11-11 on fs7, the 237 originals copied by hand on 2026-12-24 and one database copy of 2026-12-24 in `/home/claude/lanbilder-db-copy/` (700). Done when: a copy from last night exists off the VM, a restore test of it passes (`integrity_check` ok, item count equal to live) and a missed night raises an alert. This session's part: the restore test and the notes. Est 1 h for that part.
- **OPS-04: remove the safety copies of the 2026-12-24 deploy.** On the VM: `/mnt/storage/lanbilder-app/backup-20261224-1445-pre-seo/` (4 backend files, old sitemap, old Glitched values), `/mnt/storage/backup/manual-20261224-1445-pre-seo.sqlite` (16 MB, outside the nightly rotation) and, by the how-to's rule of the 3 newest plus 7 days, the older `frontend/dist.prev-*` builds (4 kept now, about 470 MB each). On claude-host: `/home/claude/lanbilder-db-copy/manual-20261224-1445-pre-seo.sqlite`. Waits for: the date 2026-12-31 (a week of running), then the operator's word typed in this session's window (a deletion). Est 15 minutes. Source: Sprint 26 T-02. Also the old nightly script `/mnt/storage/lanbilder-app/deploy/nightly.sh.prev-20261224-1805` (845 bytes, Sprint 27 T-01). And from the share title deploy of 2026-12-24 18:05 (Sprint 27 T-02): `/mnt/storage/lanbilder-app/backup-20261224-1805-share-title/` (the old `pages.ts` and `pageTitle.ts`); there are now 5 `dist.prev-*` builds.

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
