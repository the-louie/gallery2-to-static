# TODO

Backlog rebuilt 2026-10-25 from a colleague's review list, after verifying every claim
against the code at `61c80e6`. Numbering continues the existing `SEC-`/`LOGIC-`/`ARCH-`
series (see `.claude/plans/`); `BUILD-`, `PERF-` and `TEST-` are new prefixes.

**Verification summary:** 8 of 10 "must fix" items confirmed as described, 2 confirmed
with a materially different mechanism (#7, #8), 1 understated by a wide margin (#1).
The reported test failures (214/1249) could **not** be reproduced — see TEST-01.

---

## Open now

Rows added 2026-12-24. SEO-10 is workable; the three OPS rows wait (added and refined after the backup check; details in `/srv/share/datorer-hemma/hosting/lanbilder2.md`, section "Backup check 2026-12-24"). No row can be worked today.

- **SEO-10: SEO analysis with DataForSEO, first step toward better visibility on Google** (operator 2026-12-24). Goal: know where lanbilder.se stands on Google in Sweden for the terms below and what to change, as a report with proposed backlog rows. **Budget: 5 USD in total until 2027-01-31** (operator: "use it wisly"); every paid call is logged with its cost in `docs/seo/dataforseo-spend.md`, and no call is made that would pass 5.00. The account is the paid one meshcore uses (pointer in the access index, `/srv/share/datorer-hemma/access/access-api-tokens.md`; the login is never copied here). Terms: lanparty, retro, dreamhack, glitched; the 10 most searched LAN parties that have albums; this session's own suggestions.
  - **SEO-10a: access and price list.** Ask the meshcore session how they call the API (endpoints, location and language codes for Sweden, price per call, how the balance is read) and read DataForSEO's price page. Done when: `docs/seo/dataforseo-spend.md` holds the price per call type and a spending plan that sums to at most 5 USD. Costs nothing. Est 30 min.
  - **SEO-10b: the term list.** From the database: every LAN party (top-level album) by name, with spelling variants people search for ("dreamhack winter 2004", "dhw04"); plus the four given terms and suggestions (for example "lan bilder", "lanparty bilder", "dreamhack bilder", "datorfestival", "lan 2003"). Done when: one file with the candidate terms, each tied to the page that should rank for it. Costs nothing. Est 1 h.
  - **SEO-10c: search volumes (paid).** One batch for all candidate terms, Sweden, Swedish. Pick the 10 most searched LAN parties from it. Done when: volumes are saved and the 10 are named. Depends on 10a, 10b.
  - **SEO-10d: Google results (paid).** For the given terms, the 10 LAN parties and the best suggestions: the first 100 results from Sweden; where lanbilder.se stands, who stands above and with what kind of page. Done when: one table, term / volume / our position / our page / the top 3. Depends on 10c.
  - **SEO-10e: the report.** Findings together with Search Console (2026-12-15: 5 of 33 sampled pages indexed, 20 impressions in 12 days) and the proposed changes as new backlog rows, in order of expected gain. Done when: the report is on the share and the operator has the short version. Depends on 10d. Est 2 h.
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
