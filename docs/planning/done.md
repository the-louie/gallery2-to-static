# Closed backlog rows

Rows pruned from `TODO.md` after each sprint, with the proof they were closed on. Newest first.

## Pruned 2026-12-03 (housekeeping after Sprints 20–22 and the SEO fix)

- ~~**SEO-01: Google indexing: static HTML per album and photo, real 404**~~ — **DONE, deployed 2026-12-03 13:49** (commit `225ff1d`; PM brief, Search Console 0 of 1,391 indexed). 58,609 pages in `frontend/dist`, vhost `try_files $uri $uri/index.html =404`. Verified from outside: own `<title>` + canonical per page, 25 of 25 sampled sitemap URLs 200 with canonical = `<loc>`, unknown URL 404 (noindex), 4 old links 301 with targets 200, old image link 402, `/search` `/album/7` `/main.php` 200. `docs/architecture/static-pages.md`.
- ~~**UPTIME-01: Healthchecks ping from lanbilder2**~~ — **DONE 2026-12-03** (operator: "go on uptime check"). `deploy/uptime.sh` + `lanbilder-uptime.{service,timer}` every 5 min on lanbilder2: nginx vhost, `lanbilder-admin` healthz, cloudflared + one request through Cloudflare, nightly timer + last run. Healthchecks check "lanbilder2 uptime (5 min)" in project "Drift (claude-host)", period 5 min, grace 10 min; first ping received 13:51, status up.

### Operator requests 2026-11-26/27 (Glitched = first hosting customer): all built and live

In priority order, as the operator set them:

1. ~~**PHOTOG-01: per-photo photographer field**~~ — **DONE** (commit `0b26303`). Glitched requires the
   photographer's name shown on each image. Nullable `photographer` column (migration 005); admin edits
   it on one photo and **in bulk via multi-select** (`PATCH /api/photos`, PhotoGrid/PhotoCard); shown on
   the public photo page ("Fotograf:") and the thumbnail caption below the date, only when set. Verified
   live in admin + frontend Lightbox/MatrixPhoto.
1b. ~~**OWNER-01: per-album free-text owner override**~~ — **DONE 2026-11-26** (Sprint 1 of the superloop).
   Nullable `owner_override` on albums (migration 006, recreates the dirty trigger). Effective owner
   resolved at generation (`Tree.effectiveOwner`: nearest ancestor-or-self album override, else the
   account owner) and emitted as `ownerName`, so the frontend needed no change. Admin edits it on the
   album form (`PATCH /api/albums/:id {ownerOverride}`), which marks the whole subtree dirty so the
   cascade regenerates. Decision taken: cascade to subtree (matches intent). Original note: The displayed "Owner:" comes from the uploading account (e.g. the operator), but the
   operator only helps Glitched publish; the album is Glitched's. Add a nullable free-text `owner`
   override on albums that takes precedence over the account-resolved `ownerName` (set "Glitched",
   "Anton", …). Proposed semantics: the override applies to the album and **cascades to the photos in
   its subtree** (each item's effective owner = nearest ancestor-or-self album override, else resolved
   `owner_name`), computed at generation. Distinct from PHOTOG-01 (photographer = who took the shot,
   per photo; owner = who the images belong to, per album). **Confirm:** cascade to subtree vs album
   only. Touches: migration (owner column on items), tree/generate (effective-owner resolution), admin
   UI (album form field), display already uses `ownerName`.

1c. ~~**OWNER-02: bulk per-photo owner override**~~ — **DONE 2026-11-26** (Sprint 4, with UX-01).
   `Tree.effectiveOwner` now honours any item's own override (photo wins over album cascade over
   account); `ownerOverride` added to `updatePhoto` and the bulk `PATCH /api/photos`; PhotoCard has an
   Owner field and the bulk bar a "Set owner on N". No migration (column from 006). Original note:
   selected photos the same way the photographer is bulk-set (the PhotoGrid multi-select bar), and on a
   single photo in its editor. The `owner_override` column already exists on every item (migration 006),
   so no migration: generalise `Tree.effectiveOwner` to honour an item's OWN override (drop the
   album-only check) so a photo-level override wins over the album cascade over the account owner; add
   `ownerOverride` to `updatePhoto` and to the bulk `PATCH /api/photos` body; add an Owner field to
   PhotoCard and the bulk bar. Display is automatic (resolved into `ownerName`). Scheduled after GRID-01.

1d. ~~**UX-01: click the thumbnail to toggle select**~~ — **DONE 2026-11-26** (Sprint 4). In the admin
   PhotoGrid, a writable photo's thumbnail is a toggle button: clicking it selects/deselects the photo
   for the bulk edit (the checkbox stays too). Original note:
   bulk-select is active (at least one photo selected, or a select-mode affordance), a click anywhere on
   a photo's thumbnail toggles its selection — not only the small checkbox. Admin-only UX. Pairs with
   OWNER-02 / the existing photographer bulk edit. Scheduled with OWNER-02.

2. ~~**HILITE-01: highlight selector for subalbum-only albums**~~ — **DONE 2026-11-26** (Sprint 2).
   Admin-only: new `AlbumHighlightPicker` shown on an album with sub-albums and no direct photos (e.g.
   the root), offering each sub-album's current highlight image plus "Default (first photo)". Picking
   calls the existing `PUT /api/albums/:id/highlight` with that sub-album's highlight photo id (any
   descendant photo is accepted). No backend/frontend change. Original note: An album with only sub-albums (e.g. the
   root) auto-picks the first descendant image as its highlight. Add a selector to choose among the
   direct sub-albums' highlight images instead. Backend `setHighlight` already stores any descendant
   photo; the gap is the admin UI (no picker when the album has no direct photos) and perhaps a route
   to list the candidate sub-album highlights.
3. ~~**GRID-01: responsive thumbnail grid**~~ — **DONE 2026-11-26** (Sprint 3). The classic album grid
   (`MatrixThumbMatrix`) is now a width-driven CSS grid (`repeat(auto-fill, minmax(140px,1fr))`, dense)
   instead of the fixed 3-column table, and the classic pager is removed — all items on one page,
   lazy-loaded (operator chose "always flow denser" + "no pager"). Modern grid (react-virtuoso) left
   as-is (already responsive). Doc: `frontend/docs/theme-matrix.md` GRID-01 section. Original note: The thumbnail/album grid uses a fixed
   column count; modern screens are much wider than the 2006 layout. Make the available width dictate
   the number of columns and let the images flow freely (auto-fill/`minmax`, not a fixed count), and
   allow up to **10 rows** per page instead of 4. Scoped before ROOTCAUSE-01. (Clarify which themes:
   classic Matrix grid and/or the modern AlbumGrid; and what the current "4 rows" cap is — pager page
   size vs a visible-rows limit.)
3b. ~~**GRID-01 hotfix: long titles overflowed the dense cells**~~ — **DONE 2026-11-26.** The filename
   titles were wider than the ~140px grid cells and overlapped neighbours (operator screenshot). Grid
   cells get `min-width:0; overflow:hidden` and `.giTitle` gets `overflow-wrap:anywhere` + 1em.

3b2. ~~**GRID-01 hotfix P1: the 2013 root list broke**~~ — **DONE 2026-11-26** (commit `6d8cca9`).
   `MatrixAlbumList` renders `<table class="gsThumbMatrix gsAlbumList">`, so GRID-01's `display:grid` and
   `.giThumbnail{width:100%}` rules collapsed the root list's table and shrank its thumbnails to nothing.
   Scoped every grid rule to `.gsThumbMatrix:not(.gsAlbumList)`. (Caught by the operator, not tests — CSS
   layout isn't covered by the unit tests.)

3c. ~~**TITLE-01: clean photo titles for display**~~ — **DONE 2026-11-26** (operator: drop known file
   suffixes like `.jpg`, replace `_` with space). Frontend display util `displayTitle` applied to photo
   titles in the classic grid, the classic photo page and the modern Lightbox; stored title and URL slug
   unchanged. Albums left alone.

4. ~~**ROOTCAUSE-01: generation can leave a visible album with no page**~~ — **DONE 2026-11-26** (Sprint 5).
   **Root cause:** a `--changed` run rebuilds `index.json`/`pathIndex` from every exported album but
   writes a data file only for the dirty set. Glitched's photos were uploaded while the album was
   hidden, then it was unhidden; during the settle window it was "waiting" (not in the write set), so a
   changed run added its path to the index while never writing its page → the index referenced a page
   that didn't exist (404). **Fix:** in `generateAll`'s changed path, also write an exported album's
   file when it is missing on disk, so the index can never list a page that isn't there (self-heals a
   newly-unhidden or settle-delayed album). Backend-only; test in `generate.test.ts`. Article:
   [[ts-lanbilder-missing-album-page]].
   Original note:
   "Glitched 2025" (70 visible photos, in `index.json`) had no `data/565659.json` and was **not** in
   `dirty_albums`, so `--changed` never wrote it → the public page 404'd. Five albums were in this
   missing-page state (only 565659 was index-reachable). Fixed live by a full `generate.ts --all`
   (it also made the album's 70 resizes for the first time). Root cause not yet found: how does an
   album become visible-with-content without being marked dirty? Fix before the next customer upload so
   it can't recur. Empty albums are fine (verified: 0 of 73 are linked from a parent or in the index).

5. ~~**PIN-01: pin newly-updated albums to the top of the root album**~~ — **DONE, deployed 2026-11-27** (Sprint 21: automatic recency ordering, no pin flag). Original note: Recently-updated
   top-level albums should float to the top of the root listing so visitors see fresh content first.
   Open questions to resolve when picking this up: (a) which listings — the classic 2013 root list
   (`MatrixAlbumList`) and/or the modern `HomePage` root list; (b) what "newly updated" means — a new
   photo upload / the album's latest child `created_at` / the album `changed_at`; (c) automatic recency
   sort vs an explicit admin "pin" flag, and if automatic, how long an album stays near the top; (d)
   whether it reorders only within the root or is a separate "recently updated" strip. Likely touches
   generation (emit a recency/pin signal per root child) + the root-list render + sort. Clarify with the
   operator before building.

6. ~~**THEME-ALBUM-01: per-album themes**~~ — **DONE, live** (Sprint 22: `skins.json` registry + `items.skin`; verified 2026-12-03: `/data/565659.json` carries `skin: glitched`). Original note: First goal: a Glitched-specific
   theme for the Glitched album (Glitched = first hosting customer; album "Glitched 2025" id 565659).
   Start with a design/plan deliverable, not code. A per-album override foundation already exists
   (`frontend/public/album-themes.json` + `THEME_REGISTRY` in `config/themes.ts`, applied via
   `data-theme`), so the plan should cover: how far a custom per-album theme can go on top of that
   (colors/CSS vars only, or custom layout/assets); whether a customer theme is a new registry entry or
   a per-album CSS bundle; how it cascades to subalbums/photo pages; how it interacts with the visitor's
   own theme choice (classic/modern) and the theme dropdown; where the CSS/assets live and how they
   deploy; and an admin story for assigning a theme to an album. Produce the plan, review with the
   operator, then scope the Glitched theme as the first implementation.
   **Includes ROOTBG (decorative / animated backgrounds behind select root albums, merged in 2026-11-27):**
   like Discord's purchasable username "nameplates" (some animated) — select albums in the root listing
   carry a decorative, optionally animated background behind their entry so they stand out. Reference
   (animated GIF of Discord nameplate styles):
   `https://cdn.prod.website-files.com/5f9072399b2640f14d6a2bf4/68016dd5f5b34dc0921d3aac_AD_4nXc_ObfuLYjz97qMQ6gXMA79-FDcHkXUxDnawzsHWaNO8kxAXViQgghd1xAVqwVK-I_kgXP6qrqFoF7aQjG1r3ID4vymyoxqajH7HEDC4J1VxgWs7a5ZFhYtCQZpS8BvkRFx_AjR2Q.gif`.
   The per-album theme plan must cover these backgrounds too: a catalogue (static + animated) vs per-album
   custom art, asset format/size + performance (prefer CSS/APNG/WebP over heavy GIF, respect
   `prefers-reduced-motion`), and how they render in both root listings (classic 2013 `MatrixAlbumList`
   rows vs modern `HomePage` cards) without breaking layout/legibility.

7. ~~**ROOTBG-01: decorative / animated backgrounds behind select root albums**~~ — **MERGED into
   THEME-ALBUM-01** (operator 2026-11-27): the Discord-nameplate-style decorative/animated album
   backgrounds are now a sub-goal of the per-album theme work above, not a separate item.

## Pruned 2026-10-26 (Sprint 19 follow-up): operator comments on the admin site, second round

- ~~**QA3-01: delegate picker searchable**~~ — **CLOSED, verified 2026-10-26:** `admin/src/components/DelegateBox` is a search field with up to 8 matches (name, e-mail, full name), one click delegates.
- ~~**QA3-02: breadcrumb without the initial "Albums"**~~ — **CLOSED, verified 2026-10-26:** `Breadcrumb` starts with the site root's title (lanbilder.se); a user's own root view says "Your albums".
- ~~**QA3-03: no invitation e-mail received**~~ — **CLOSED (by design), 2026-10-26:** no mail exists in the setup; "Add user" only allows the address, the person logs in with it. The Users page says so.
- ~~**QA3-04: Google login missing**~~ — **OPEN for the operator:** Google needs an OAuth client only the operator can create (Google Cloud Console; redirect URI `https://telamon.cloudflareaccess.com/cdn-cgi/access/callback`); client id + secret on the share → Claude adds the Google identity provider to Access and to both applications and turns off the auto-redirect to GitHub.

## Pruned 2026-10-26 (Sprint 19): 10 rows (QA2-01..09, 11)

## Added 2026-10-26 (afternoon): operator comments after the first real albums (admin site)

- ~~**QA2-01: album lists alphabetical**~~ — **CLOSED, verified 2026-10-26 (Sprint 19 T-01):** `backend/tree.ts sortChildren` + `settings.album_sort` (default `title`, Swedish collation): sub-albums alphabetically before photos in the generated data and in `albums.ts getAlbumView`; the admin list sorts the same way. Original row kept for the record: "the list of albums should be alphabetical, both in admin and in classic mode".
- ~~**QA2-02: delegate a new album from the album page**~~ — **CLOSED, verified 2026-10-26 (Sprint 19 T-01):** `admin/src/components/DelegateBox` on the album page (admin): shows the delegates, delegate/undelegate via the existing user routes; the Users page keeps its picker. Original row kept for the record: admin creates in the root, then delegates to a user.
- ~~**QA2-03: upload: show the server steps after the progress bar**~~ — **CLOSED, verified 2026-10-26 (Sprint 19 T-01):** `UploadZone` phase "processing" after the bytes are up ("checking and storing N files on the server…"), then the count and the publish note. Original row kept for the record: the long pause is the server checking and storing the files.
- ~~**QA2-04: thumbnails right after upload**~~ — **CLOSED, verified 2026-10-26 (Sprint 19 T-01):** `backend/upload.ts thumbnailNow`: the thumbnail is generated at upload and recorded in `media`, so `thumbnailUrl` is set in the upload reply (test in `upload.test.ts`). Original row kept for the record: they appear only after the next regeneration; generate at upload.
- ~~**QA2-05: say when the main site updates**~~ — **CLOSED, verified 2026-10-26 (Sprint 19 T-01):** `RegenIndicator` shows "Published hh:mm" / "Waiting N albums (published 1 min after the last change)"; the service ticks every minute and publishes albums quiet for a minute (operator item 5b, `REGEN_TICK_MS`/`REGEN_SETTLE_MS`), "Publish now" skips the wait (`generate-changed.test.ts` settle case). Original row kept for the record: publishing time in the indicator (5 s after the last change, 10–60 s run).
- ~~**QA2-06: breadcrumb duplicates the album name**~~ — **CLOSED, verified 2026-10-26 (Sprint 19 T-01):** `AlbumPage` drops the breadcrumb's last entry when it is the album itself. Original row kept for the record: the page added the current album again.
- ~~**QA2-07: "New album" → "New sub-album"**~~ — **CLOSED, verified 2026-10-26 (Sprint 19 T-01):** `AlbumToolbar`: "New sub-album" inside an album, "New album" at the root. Original row kept for the record: inside an album.
- ~~**QA2-09: sub-albums always before photos; the default highlight is the first direct photo**~~ — **CLOSED, verified 2026-10-26 (Sprint 19 T-01):** `sortChildren` puts albums first in both modes; `generate.ts firstPhotoRecursive` checks direct photos first. Original row kept for the record: operator item 9.
- ~~**QA2-11: hide photos; a hidden photo may still be the album highlight**~~ — **CLOSED, verified 2026-10-26 (Sprint 19 T-01):** `PUT /api/photos/:id/hidden`, Hidden checkbox on the photo card; the generator keeps hidden (not blocked) photos as chosen highlights (`tree.ts hiddenPhotos`, media step thumbnails them); migration 004 `blocked` keeps the Gallery 2 ignore lists out. Original row kept for the record: operator item 11.
- ~~**QA2-08: the effective highlight is marked and has no "Set as highlight" button.**~~ — **CLOSED, verified 2026-10-26 (Sprint 19 T-01):** `AdminItem.currentHighlightPhotoId`; the card shows "highlight" / "highlight (default)" and no button on it. Original row kept for the record: (the title says it all)

## Pruned 2026-10-26 (Sprint 18): 2 rows

### ~~FUT-02: admin can add albums and delegate them; delegated users add subalbums and images~~

**CLOSED, verified 2026-10-26 (Sprint 18):** admin service with Cloudflare Access JWT, TOTP, invite-only users and delegation (Sprint 16), album/photo write routes, the upload pipeline (`backend/upload.ts`: sniffed types, sharp decode, HEIC→JPEG, GPS strip with exiftool, 50 MB/500 MB), highlights, ordering, soft delete/restore, the regeneration queue (`routes/regen.ts`), and the admin UI (`admin/`, served on `82j17zj.phetast.nu` behind the Access assertion check). End to end: `scripts/e2e-admin.mjs` (login → create → upload → publish). **Operator steps left** (`/srv/share/lanbilder2/admin-runbook.txt`): the Access application + IdPs, the tunnel hostname, `/etc/lanbilder-admin.env`, `--invite-admin`. Original row kept for the record:

**Done so far (Sprint 16, merged 2026-10-26):** the `lanbilder-admin` service (`backend/server.ts`, installed on lanbilder2), Cloudflare Access JWT verification (`backend/auth/access.ts`), TOTP + sessions (`auth/totp.ts`, `auth/session.ts`), invite-only users with roles and delegation (`auth/users.ts`, migration 002, `canWrite`), the admin routes (`docs/architecture/admin-service.md`). **Open:** album create/edit/hide/soft-delete routes, uploads (pipeline, HEIC, GPS strip), sub-albums, highlights, the admin UI, wiring `RegenQueue` to `generate.ts --changed`; the operator's Cloudflare Access application on the admin hostname.

An ADMIN creates an album and delegates it to a user; that user can create subalbums and
upload/add images under it. Requirements (operator):
- Authentication **must** be secure: federated login (GitHub / Google / Facebook were named).
- The admin part is **not linked** from the gallery, lives on its **own, not easily guessed
  subdomain**, and its code must **not be served at all** to unauthenticated users (separate build
  and origin, not a hidden route in the public SPA).
- Enforce login in Cloudflare (Access application on the admin hostname), and verify again in our
  backend, independently of Cloudflare, that the authenticated identity is on our own user list,
  without a second login: validate the `Cf-Access-Jwt-Assertion` JWT (signature against the team's
  public keys, `aud`, expiry) and map its subject/email to our user table.
- Authorisation: a user ↔ album table (0..n albums per user, inherited down the subtree); every
  write checks it in the backend.
- MFA, not email-based (token or key): to research. GitHub can require 2FA for members of an
  organisation; Google can enforce it only for Workspace accounts; whether Cloudflare Access can
  require MFA for social logins must be checked. A dependable option is our own WebAuthn/passkey
  step in the admin backend after the Access login.
- Uploads go through the image pipeline (sharp, failOn, size limits, EXIF strip) and into FUT-01's
  database, then trigger a branch regeneration.

**Decisions (interview 2026-10-26):**
- Admin hostname: a random label under **phetast.nu** (proposed `82j17zj.phetast.nu`; own nginx vhost
  on lanbilder2, same tunnel, Cloudflare Access in front).
- Login providers in Access: **GitHub and Google** (Microsoft and Facebook not now; Facebook needs
  Meta business verification).
- Second factor: **our own TOTP step** (authenticator app) in the admin backend after the Access
  login, required every session; the admin can reset a user's secret.
- Accounts: **invite-only by email** — the admin adds the email first (admin UI + the Access policy);
  unknown identities are refused at both walls. Users are keyed by email.
- Delegate rights: **everything inside the delegated subtree** — edit the delegated album's own text
  and date, add/edit/soft-delete any sub-album or image below it, choose highlights. Only the admin
  creates, delegates and un-delegates top-level albums, and only the admin restores or purges
  soft-deleted items (no-delete policy: soft delete = hidden + file moved to a trash area).
- Publishing: **immediate, debounced regeneration** (one run a few seconds after the last change);
  **new albums start hidden** until their creator unticks "hidden"; no publish button.
- Uploads: JPEG/PNG/GIF/WebP kept byte for byte (orientation applied), **GPS tags stripped**, other
  EXIF kept; **HEIC converted to JPEG** (quality 92); 50 MB per file, 500 MB per batch.

### ~~FUT-03: user profiles~~

**CLOSED, verified 2026-10-26 (Sprint 18):** `backend/profile.ts` + `routes/profile.ts`: nickname (unique across users and Gallery 2 owners), optional full name with the show-full-name opt-in (the generator shows it as "Owner:"), picture 256×256 served only through the API, name copied from the Access token at first login; Profile page in the admin UI; `profile.test.ts`. Original row kept for the record:

**Done so far (Sprint 16):** `users` carries `nickname` (unique, may not equal a Gallery 2 owner name: trigger), `full_name`, `show_full_name`. **Open:** profile routes (edit nickname/full name, picture stored by us), copying name/picture at first login, the owner link from `items` to admin users.

Each user has a profile with a nickname and a profile picture. The federated providers usually
supply a display name and a picture (Google: `name`, `picture`; GitHub: `login`, `name`,
`avatar_url`; Facebook: name and picture): check what reaches us through Cloudflare Access (the
JWT, `/cdn-cgi/access/get-identity`) and copy it at first login, editable afterwards. Also worth
having: a stable internal user id (not the email), the linked provider identities, role (admin /
user), the delegated albums, created/last-login timestamps, and an "enabled" flag to lock a user
out without deleting them. Pictures should be stored by us (not hot-linked from the provider).

**Decisions (interview 2026-10-26):**
- Public site shows the **nickname only** as "Owner:"; a user may opt in to showing their full name
  instead. Pictures appear only in the admin UI (stored by us, copied at first login).
- Nicknames are unique and may not collide with the historical Gallery 2 owner names.

## Pruned 2026-10-26 (Sprint 15): 3 rows

### ~~FUT-01: SQLite as the master of the data; regenerate only changed branches~~

**CLOSED, verified 2026-10-26 (Sprint 15 T-07):** `/mnt/storage/lanbilder-app/db/gallery.sqlite` on lanbilder2 (58,648 items, 145 owners, 1,353 highlights, 57,149 media rows) imported from Gallery 2 by `backend/importG2.ts`; `backend/generate.ts --all` regenerated the 1,389 album files, `index.json`, `legacy.json` and the search index (1,388 entries) — the semantic diff against the extractor's output (`/root/datadiff.py` on lanbilder2) shows 0 differences except 42 photo titles that were NUL bytes and are now null; `--changed` after a re-import rewrote only the dirty branches in 57 s; the test site serves the generated files; first backup `/mnt/storage/backup/gallery-20261026-0941.sqlite`. The service (`server.ts`, RegenQueue, view counter endpoint) landed on branch `s16-auth` (Sprint 16, merged); the frontend beacon and the nightly fold are Sprint 15 T-09. Original row kept for the record:

All data in a SQLite database whose schema preserves everything the JSON carries (albums, images,
paths, breadcrumbs, highlight images, descriptions, owners, counts, themes). The database is the
master; the JSON files are generated from it. Every album/image row records when it last changed,
so a run regenerates only the affected branch (the albums on the path from the root to the changed
item, plus their search-index entries) instead of the whole tree.
- First import: from the Gallery 2 extraction (the current backend), then Gallery 2 is retired.
- Changed-at must propagate: a changed image marks its album and every ancestor (counts, highlight)
  dirty. Deletes must be recorded too (tombstones), so stale JSON is reported (see LOGIC-22's
  no-delete policy).
- Fits DECISION-01 either way: the generator writes the same static files.

**Decisions (interview 2026-10-26):**
- Runs on lanbilder2 itself: a Node service on 127.0.0.1 holding the SQLite file, writing the static
  files in place into the directory nginx serves; the operator raises the VM's RAM 3.9 → 8 GB when
  convenient (reboot + manual unlock of the encrypted disk).
- View counters keep counting: a small endpoint on lanbilder2 records page views; the regeneration
  folds the counts into the JSON daily. Old Gallery 2 comments are **not** imported (they stay in the
  Gallery 2 backup only).
- Settled without asking: the originals keep the Gallery 2 directory layout (`g2data/albums/<album
  path>/<file>`; uploads get sanitised file names); an album's URL segment is derived from its title
  and locked once the album has been public; the event date is editable; the highlight defaults to
  the first image and can be chosen.

### ~~FUT-04: audit logging~~

**CLOSED, verified 2026-10-26 (Sprints 16/17, merged into master):** `backend/audit.ts` writes every login, denial, TOTP event, invite, enable/disable, delegation, TOTP reset and failed authorisation to `audit_log` (migration `002-users-audit.sql`, triggers forbid UPDATE/DELETE) and mirrors each row to `db/audit.jsonl` on lanbilder2; `GET /api/admin/audit` (admin only); kept forever, full entries (decision). Tests `backend/audit.test.ts`. Original row kept for the record:

Every user action, login and other event is logged, successful or not: logins and denials (ours
and Cloudflare Access's audit log), album/image create/edit/delete/upload, delegation changes,
profile changes, admin actions, failed authorisation checks. Append-only (writes only, no
updates/deletes from the application), with timestamp, user id, source IP (`CF-Connecting-IP`),
action, target, result. Decide retention and who can read it.

**Decisions (interview 2026-10-26):**
- **Kept forever, full entries** (source address included); **read by the admin only** (admin-UI page
  with export). Settled without asking: an append-only SQLite table (triggers forbid update/delete)
  mirrored to a JSONL file; a daily copy to the operator share is optional, say if wanted.

### ~~FUT-05: privacy-friendly statistics (European)~~

**CLOSED, verified 2026-10-26 (Sprints 16/17, merged into master):** Plausible CE v3.2.1 self-hosted on lanbilder2 (Docker, `/mnt/storage/plausible`, 127.0.0.1:8000, host network because the VM's forward chain drops bridged traffic); the gallery loads it through the same-origin proxy `/js/259wlemz.js` + `/api/event` (`frontend/index.html`, test `indexHtml.test.ts`; nginx vhost on the share); `docs/architecture/statistics.md`. **Operator steps left:** tunnel public hostname `stats.phetast.nu` → 127.0.0.1:80, enable the `stats` nginx vhost, first login, `DISABLE_REGISTRATION=invite_only` (`/srv/share/lanbilder2/stats-runbook.txt`). Original row kept for the record:

Visitor statistics similar to Google Analytics, preferably a European service with a healthier
privacy policy. Candidates to compare: Matomo (France; can be self-hosted), Plausible (EU, Estonia;
has a self-hostable Community Edition), Simple Analytics (Netherlands), Pirsch (Germany). Prefer
cookieless operation (no consent banner) and a self-hosted or EU-hosted instance. Any of them adds a
script/endpoint origin to the CSP (`script-src`, `connect-src`). Cloudflare Web Analytics exists but
is not European.

**Decisions (interview 2026-10-26):**
- **Plausible Community Edition, self-hosted on lanbilder2** (Docker: ClickHouse + PostgreSQL),
  cookieless; needs the RAM raise to 8 GB; one script origin added to the CSP.

## Pruned 2026-10-26 (Sprint 14): 2 rows (THEME-02, BANNER-02)

## Added 2026-10-26 (afternoon): operator follow-up after Sprint 13

- ~~**THEME-02: one classic theme only — the list root**~~ — **CLOSED, verified 2026-10-26 (Sprint 14 T-01):** `frontend/src/pages/HomePage.tsx` renders `<MatrixAlbum list />` for the classic theme; `config/themes.ts` back to three themes; `classic-list` removed from `themes.css`, `ThemeContext` (a stored `classic-list` maps to `classic`, test), the sidebar and the dropdown. Verified on the test site: a browser with `classic-list` stored lands in `classic`, 44 list rows, one theme button.
  Original row kept for the record: operator: "remove the classic (non-list) theme, only one classic theme should remain". The `classic` theme keeps its name (default theme, stored preferences, `album-themes.json`) and shows the root album as the 2013 list (what `classic-list` does now); `classic-list` is removed from the registry, `themes.css`, the context (`isClassicList`), the sidebar toggle and the dropdown; a stored `classic-list` preference maps to `classic`. Docs and tests follow.

- ~~**BANNER-02: the banner survives ad-blockers**~~ — **CLOSED, verified 2026-10-26 (Sprint 14 T-02):** served from nginx `/vu04lg/` (random directory, six 12-character random file names; mapping in `/srv/share/lanbilder2/banner/README.txt`), `frontend/.env.production.local` points at them, the old `/banner/` location is gone. Checked against EasyList: the old `glitched-468x60.jpg` URL matched the `-468x60.` filter; the six new URLs match 0 of 42,977 URL filters, and 0 of 13,619 generic cosmetic rules hide the slot or its ancestors (`MatrixFrame.test.tsx` asserts no banner/ad/size words or width/height attributes in the slot markup). The image loads on the test site (200).
  Original row kept for the record: operator: "the banner is hidden by my ad-blocker due to typical naming, since it's not a 'real' banner can you make the directory and filename random characters, and make sure the html around it doesn't indicate it's a banner either". Today: nginx `/banner/`, files `glitched-970x90@2x.jpg` etc. (EasyList blocks `/banner/` and `NNNxNN` size tokens), markup `#gsHeader` (Gallery 2's own id, fine). Serve the files from a random directory with random file names (no size tokens, no "banner"/"glitched"/"ad" in URL, class, id, alt or env-derived strings in the HTML), keep the operator copies on the share.

## Pruned 2026-10-26 (Sprint 13): 10 rows (QA-00..QA-10, bullet rows moved as one section)

## Added 2026-10-26: operator QA round after Sprint 12 (test site, phone + desktop)

Operator list, 2026-10-26 morning ("0. do the housekeeping and clean up … 10. banners ok"). Each row
verified against the code at `b79dc10` before planning (Sprint 13).

- ~~**QA-00: housekeeping and clean-up**~~ — **CLOSED, done 2026-10-26 (before Sprint 13):** on
  lanbilder2 all but the newest of `data.prev-*` (8 of 9), `frontend/dist.prev-*` (29 of 30) and
  `g2data/published.prev-*` (3 of 4) removed, `/mnt/storage` 65 → 64 GB used; on the build machine
  the 89 Chrome temp directories in `/tmp` owned by this user (634 MB) removed, `/tmp` 1.7 → 1.1 GB.
  Original row kept for the record: "0. do the housekeeping and clean up".
- ~~**QA-01: all thumbnails square**~~ — **CLOSED, verified 2026-10-26 (Sprint 13 T-06):** the classic theme was already square (150×150 `object-fit: cover`); the rectangles were the modern themes' photo tiles, which kept the photo's aspect ratio (`ImageThumbnail.tsx` inline `aspectRatio`), and the 4:3/16:9 album covers. Now `ImageThumbnail.tsx` sets `aspectRatio: 1`, `AlbumCard.css`/`modern.css` `.album-card-thumbnail` 1/1, skeletons 1/1; measured on `/dreamhack/dreamhack_summer_02/ahnberg/` in classic and dark: 0 non-square thumbnails (only the banner and footer badges are rectangles).
  Original row kept for the record: "when clicking around i saw some rectangle, like 003_skateramp.jpg in https://lanbilder-new.phetast.nu/dreamhack/dreamhack_summer_02/ahnberg/". Classic: `MatrixAlbum.css:113` forces 150×150 `object-fit: cover` on `.giThumbnail`, so the rectangle must come from another path (the modern grid, a missing-thumbnail fallback, or the thumbnail file itself). Find it with the album page in both themes; all thumbnails square in all themes.
- ~~**QA-02: modern themes: the album's head image on the root page is a link to the album**~~ — **CLOSED, verified 2026-10-26 (Sprint 13 T-04):** `frontend/src/components/RootAlbumListBlock/RootAlbumListBlock.tsx:95` renders the highlight band as a `Link` to the album (`aria-hidden`, `tabIndex -1`, the block link stays the accessible one); `modern.css` lets clicks reach it through the content layer's padding; test "the background layer links to the album".
  Original row kept for the record: like the "...and more!" link. `RootAlbumListBlock.tsx:95` renders the highlight as a `role="presentation"` background div outside the block link.
- ~~**QA-03: modern themes: more vertical margin above "...and more!"**~~ — **CLOSED, verified 2026-10-26 (Sprint 13 T-03):** `frontend/src/styles/modern.css` `.root-album-list-block-subalbums-more` gets `margin-top: 0.85rem` (the chip rows have a 0.4rem gap); screenshot with T-04's deploy.
  Original row kept for the record: "when there are many sub-albums the '...and more' button is too close to the sub-album buttons". `RootAlbumListBlock.css:269` has `margin-top: auto` and no gap from the list.
- ~~**QA-04: modern themes: the header description is cut off**~~ — **CLOSED, verified 2026-10-26 (Sprint 13 T-02):** `frontend/src/styles/modern.css` `.layout-header-description` has no line clamp any more (wraps, max 72ch) and is shown on phones at 0.74rem; screenshot with T-04's deploy.
  Original row kept for the record: "lanbilder.se är världens största samling lanparty-bilder. Om du vill visa..." `modern.css:333` clamps `.layout-header-description` to one line (`-webkit-line-clamp: 1`).
- ~~**QA-05: classic theme: "Theme: modern" goes to the dark variant**~~ — **CLOSED, verified 2026-10-26 (Sprint 13 T-01):** `frontend/src/components/MatrixSidebar/MatrixSidebar.tsx:133` calls `setTheme('dark')`; test `MatrixSidebar.test.tsx` asserts it.
  Original row kept for the record: `MatrixSidebar.tsx:133` calls `setTheme('light')`.
- ~~**QA-06: classic theme on phones: thumbnails flow two per row without gaps**~~ — **CLOSED, verified 2026-10-26 (Sprint 13 T-05):** `frontend/src/components/MatrixAlbum/MatrixAlbum.css` phone block: `tbody` is the wrapping flex row, `tr { display: contents }`; measured on the test site at 412px (Pixel 9): root, `/dreamhack/` and `/dreamhack/dreamhack_summer_02/ahnberg/` all 2 cells per line (6 lines of 2), no horizontal overflow; 66/66 device checks; screenshots `inspo/screens/qa-s13/classic-pixel9-*.png`.
  Original row kept for the record: Pixel 9 screenshot `inspo/qa/Skärmbild 2026-10-26 074305.png`: every table row of three becomes 2 + 1, the third cell alone on its own line. `MatrixAlbum.css:131` makes each `tr` its own flex row with 50% cells. Fix: let the cells flow as one wrapping row (`tr { display: contents }`), 2 per row at phone widths; root album, sub-album lists and photo lists alike.
- ~~**QA-08: search failure: "Try again" does nothing**~~ — **CLOSED, verified 2026-10-26 (Sprint 13 T-07):** two causes, both reproduced on the test site with Chrome request interception and fixed: (1) `useSearch.ts` swallowed the index-load failure and then cached an empty result list for the query, so every retry hit the cache without a request — the failure now propagates and nothing is cached, `SearchResultsPage.tsx` has a "Try again" button; (2) a route chunk that failed to download (Vite "Unable to preload CSS for …"/"Failed to fetch dynamically imported module") stays failed inside React.lazy, so `ErrorFallback.tsx` "Try Again" reloads the page for such errors (`utils/moduleLoadError.ts`). Both reproductions recover to "Found 100 results".
  Original row kept for the record: "when a search fails (network restarting in this case) the 'try again' button doesn't work". `SearchResultsPage.tsx:95` shows only "Go to Home" on an error, so the button is the ErrorBoundary's "Try Again" (`ErrorFallback.tsx:82`, `resetError`) or the browser's; reproduce with the search index request failing, then make retry re-run the search (and reload the index if its load failed; `searchIndex.ts:121` caches the load).
- ~~**QA-09: alternative classic theme with the 2013 list view on the root album**~~ — **CLOSED, verified 2026-10-26 (Sprint 13 T-10):** theme `classic-list` (`frontend/src/config/themes.ts`), root list `frontend/src/components/MatrixAlbum/MatrixAlbumList.tsx` from the Classic theme's `album.tpl` (columns 1, showSubalbums, all albums, no pager), sidebar toggle "Theme: classic list" / "Theme: classic" (`MatrixSidebar.tsx`), listed in the modern dropdown; footer badges kept (same frame). Measured against the 2013 page at 1280px: every row the same height and position, tree heading/links at the same y; only content-driven and by-decision differences remain (`frontend/docs/theme-matrix.md`, Sprint 13 section).
  Original row kept for the record: "make an alternative classic theme with a list view (all albums, no pagination) for the root album. use the gallery2 code to figure out how it worked. for a visual example see https://web.archive.org/web/20130410092639/http://www.lanbilder.se/main.php … we switched to this list view sometime between 2007-2012 i believe due to the number of albums in the root becoming large and it being hostile-ux to page on the front-page. (keep the three buttons at the bottom from the current implementation (xhtml1.0, gallery 2, unpossible), love them)". The 2013 page is Gallery 2's **Classic** theme (`themes/classic/templates/album.tpl`, extracted to `inspo/gallery2-source/gallery2/themes/classic/`): one table row per album — `giAlbumCell` thumbnail, a cell with "Album: title", description, Date/Size/Views, and a `td.tree` with "Subalbums:" and the sub-album list — with `columns = 1` and all 45 albums on one page ("Page: 1"). New theme `classic-list`: root album in that layout, other pages as `classic`; reachable from the sidebar theme block and the modern theme dropdown; footer badges kept.
- ~~**QA-10: banner in the page, size by window width**~~ — **CLOSED, verified 2026-10-26 (Sprint 13 T-08):** operator update the same morning: "banner should only be in classic theme!" — so no change to the modern themes. The classic `<picture>` (`MatrixFrame.tsx:73`) measured on the test site: 390px@3x and 412px@2.6x → `glitched-468x60@2x.jpg`, 800px → `728x90`, 1024/1280px → `970x90` (`@2x` on a 2x screen), 1920px → `970x90@2x`; light and dark show 0 banner elements.
  Original row kept for the record: "banners ok, include them in the page, use windows size to select a approriate sized banner". The classic frame already has the `<picture>` (468 below 760px, 728, 970 from 1024px; `MatrixFrame.tsx:73`); the modern themes have no banner slot. Show it in every theme and check the chosen file at 390, 800, 1280 and 1920px.

## Pruned 2026-10-25 (Sprint 12): 8 rows

### ~~HIDE-02: DreamHack Winter 07 "Inofficiella" must not be on the new site (operator, 2026-10-25)~~ — **CLOSED, verified 2026-10-25 (Sprint 12 T-08):** album 493032 is empty in the DB (the origin's directory answers 403, the old tree's is empty) and absent from `data/index.json`; `backend/config_example.json` + lanbilder2 `config.json` `ignoreAlbums` hold 493032; old-site vhost `/dreamhack/dreamhack_winter_07/inofficiella/` → 404 (checked through the tunnel). Original row kept for the record:

Operator: "on the original site (lanbilder.se) there is for dreamhack winter 07 some 'inofficial' albums, they should not be on the new site". In `www_lanbilder2` the only DHW07 match is album **493032** "Inofficiella" (`inofficiella`, parent 492497 DreamHack Winter 07), with **no children**, so the new app already leaves it out (no image descendants). The old static tree (`/mnt/storage/lanbilder.se/g2extractor/test4/dreamhack/dreamhack_winter_07/inofficiella/`, the rollback site on lanbilder2) and the origin still have the directory. Do: add 493032 to `ignoreAlbums` (lanbilder2 `backend/config.json` + `config_example.json`) so it stays out whatever the data; nginx 404 for `/dreamhack/dreamhack_winter_07/inofficiella/` on the old-site vhost like `dreamhack_summer_07/inofficial/`; check whether the origin's directory holds photos that the 2020 DB does not know (if so, they are not exported anyway). Only other "inofficial" album in the DB: 362248 (DHS07), already in `ignoreAlbums`.

### ~~BANNER-01: a 2013-style banner for glitched.se/sv (operator, 2026-10-25)~~ — **CLOSED, verified 2026-10-25 (Sprint 12 T-09):** files in `/srv/share/lanbilder2/banner/` (970×90, 728×90, 468×60 at 1× and 2×, two backgrounds, `make-banner.py`, `preview.jpg`), served by nginx at `/banner/` on lanbilder2; `frontend/src/components/MatrixFrame/MatrixFrame.tsx` renders the slot (`#gsHeader`) from `VITE_BANNER_*` (`06-building-deployment.md`), test in `MatrixFrame.test.tsx`. Wording "LÄS MER" and the photo choice are for the operator to confirm. Original row kept for the record:

Operator: "i really like the banner on the site around 2013 can you make one visually similar to the old one at `/srv/share/lanbilder2/inspo/dh-banner.jpg` but for https://glitched.se/sv/ … but make it a bit larger to fit with the modern standards". The 2013 banner: 468×60, a purple-lit DreamHack crowd photo as background, the DREAMHACK logo left in white, a white rounded box with bold black "BOKA NU" right. Make: the same composition for glitched.se — background from one of the operator's photos (full-size files on lanbilder2 under `g2data/albums/`): `dreamhack/dhs07/officiella/sondag/img_8476.jpg` (overview), `dreamhack/dhs07/officiella/fredag/spegelbollen rockar fett.jpg` (mirror ball), `dreamhack/dhw05/dhw05dh/20051124/bild 085.jpg` (hall 1), `dreamhack/dhw05/dhw05dh/20051125/bild 069.jpg` (C hall), `dreamhack/dhw05/dhw05dh/20051125/bild 225.jpg` (D hall 01:00) — the URLs the operator gave are the old site's paths (`/dreamhack/dreamhack_summer_07/officiella/sondag/oversikt___img_8476.jpg`, …). Sizes: 728×90 and 970×90 (today's leaderboard sizes) at 2× for retina, plus a 468×60 for the nostalgic one; dark/purple tint over the photo, "GLITCHED" wordmark left (text to confirm with the operator: what should the right box say instead of "BOKA NU"?), link to https://glitched.se/sv/. Placement in the Matrix theme: `#gsHeader`, where the 2006 site had its banner text, above the nav bar; CSP/`connect-src` untouched (a static image + link). Deliver the PNG/JPEG files to `/srv/share/lanbilder2/banner/` for review before wiring it in.

### ~~PRIO-THEME-01: "Owner: Unknown" where Gallery 2 showed "Gallery Administrator" (Sprint 11 T-13, 2026-10-25)~~ — **CLOSED, verified 2026-10-25 (Sprint 12 T-05; operator decided "Gallery Administrator"):** `backend/ownerDisplayName.ts` `normalizeOwnerDisplayName` no longer maps it; test `ownerDisplayName.test.ts`; data re-exported with T-08. Original row kept for the record:

`backend/ownerDisplayName.ts` `normalizeOwnerDisplayName` maps "Gallery Administrator" to "Unknown"; the 2006 root page showed "Owner: Gallery Administrator". Decide: show the Gallery 2 name (1:1) or keep "Unknown". Seen on the root album header and on every album the admin owned.

### ~~PRIO-THEME-02: album highlight = Gallery 2's chosen highlight, not the first photo (Sprint 11 T-13)~~ — **CLOSED, verified 2026-10-25 (Sprint 12 T-01):** `backend/sqlUtils.ts` `getAlbumHighlight` (recursive CTE over `g2_Derivative`), `backend/extract.ts` `findChosenHighlight` used for `highlightImageUrl` and the cell `thumbnailUrlPath`, first-photo fallback kept for hidden/missing; tests `sqlUtils.test.ts`, `extract.test.ts`. Original row kept for the record:

The export takes the first photo of the subtree as an album's thumbnail (`findFirstPhotoRecursive`, `backend/extract.ts`); Gallery 2 used the highlight the owner picked. The pick is in the database: the album item's thumbnail derivative (`g2_Derivative` row whose `g_id` = the album's `g2_DerivativeImage` id, `g_derivativeSourceId` → the source photo). Join it in `sqlUtils.ts` and prefer it; fall back to the first photo. Root page in 2006 vs now: 9 of 12 cells show a different image.

### ~~PRIO-THEME-03: thumbnails with Gallery 2's crop (Sprint 11 T-13)~~ — **CLOSED (disproved), verified 2026-10-25 (Sprint 12 T-02):** in `www_lanbilder2`, 57,741 of 58,574 thumbnail derivatives are 150×150 from the `squarethumb` module (a centre crop: what `frontend/src/components/MatrixAlbum/MatrixAlbum.css` `.giThumbnail { object-fit: cover }` does), 630 are plain `thumbnail|150/200/250` (non-square), and exactly 1 photo (517094, `IMG_2019.jpg`) has a hand crop. Nothing worth exporting. Original row kept for the record:

The 2006 thumbnails were 150×150 crops made by Gallery 2 (`g2_Derivative.g_derivativeOperations`, e.g. `crop|x,y,w,h;thumbnail|150`, percentages, sometimes chosen by hand). We generate 300px thumbnails of the whole photo and crop them to a square with `object-fit: cover` (centre), so most cells show a slightly different cut. Export the crop operation per photo and apply it in `generateThumbnail.ts` (sharp `extract`), keeping the 2× size.

### ~~PRIO-THEME-04: "(N items total)" should count sub-albums too (Sprint 11 T-13)~~ — **CLOSED, verified 2026-10-25 (Sprint 12 T-03):** `backend/descendantImageCount.ts` `computeAllDescendantCounts` (`items` map), `Child.totalDescendantCount` + `AlbumMetadata.totalDescendantCount` (`types.ts`), `extract.ts`; `frontend/src/components/MatrixAlbum/MatrixThumbMatrix.tsx` and `MatrixAlbum.tsx` show it; tests in both. Original row kept for the record:

Gallery 2's `descendentCount` counted every item below an album; `totalDescendantImageCount` counts photos. 2006: "Size: 9 items (878 items total)"; now "(864 items total)" for DH-Photo (14 sub-albums not counted). Export a `totalDescendantCount` (photos + albums) next to it and show that.

### ~~PRIO-THEME-05: serve a 1024px resize on photo pages, as Gallery 2 did (Sprint 11 T-13)~~ — **CLOSED, verified 2026-10-25 (Sprint 12 T-04):** `backend/extract.ts` (resize via `generateThumbnail` with `resizeOptions`, `Child.resizeUrlPath`, config `resizedRoot`/`resizeMaxSize`/`resizeQuality`), `frontend/src/utils/imageUrl.ts` `getResizedImageUrl`, `components/MatrixPhoto/MatrixPhoto.tsx`; nginx `/g2data/resized/` on lanbilder2; tests `extract.test.ts` (1300×900 → 1024×709, small photo none), `imageUrl.test.ts`, `MatrixPhoto.test.tsx`. Original row kept for the record:

The 2006 photo page served a 768×1024 resized JPEG (`g2_imageViewsIndex=0`, about 100 KB) and linked the original as "Full size". `MatrixPhoto` shows the original scaled to 1024px with CSS (1–2 MB per photo), so the page is slower than the old one on the same photo. Generate the resize in the export (`sharp`, longest side 1024, next to the thumbnail) and use it as the default view; `?size=full` keeps the original.

### ~~SEARCH-01: search results show raw BBCode in descriptions (found 2026-10-25, Sprint 11 T-11)~~ — **CLOSED, verified 2026-10-25 (Sprint 12 T-06):** `frontend/src/utils/bbcode.ts` exports `stripBBCodeTags`; `pages/SearchResultsPage.tsx` strips descriptions and summaries of albums and images before highlighting; test in `SearchResultsPage.test.tsx`. Original row kept for the record:

`frontend/src/pages/SearchResultsPage.tsx:171-176` renders `album.description` through `SearchHighlight` as plain text, so `[url=http://…]here[/url]` and `[b]` show as typed (e.g. album 23281 "DH-Photo"). The album page parses it (`parseBBCodeDecoded`). Fix: strip or parse BBCode for the result text (the search index already carries it stripped for matching?: check `backend/extract.ts` searchItem) and keep highlighting on the stripped text.

## Pruned 2026-10-25 (Sprint 11): 3 rows

### ~~THEME-01: the default ("classic") theme becomes a 1:1 copy of Gallery 2's Matrix theme as lanbilder.se ran it (operator, 2026-10-25)~~ — **CLOSED, verified 2026-10-25 (Sprint 11 T-01..T-10):** `frontend/src/components/MatrixFrame`, `MatrixSidebar`, `MatrixAlbum` (+ `MatrixThumbMatrix`), `MatrixPhoto`; `utils/matrixPeers.ts`, `matrixPaging.ts`, `matrixLocation.ts`; spec and status `frontend/docs/theme-matrix.md`; deployed on lanbilder-new, 1280px side-by-side in `/srv/share/lanbilder2/inspo/screens/t07-compare.png`, `t08-compare.png`. Remaining differences are listed in the doc and become `PRIO-THEME` rows in T-13; phone layout T-11, HTML/headers T-12. Original row kept for the record:

Operator, verbatim: "it is intended to be a 1:1 mimic (with some removed elements in the left sidebar) of the default theme of Menalto Gallery 2 with adaptations for the original lanbilder.se site." Template for **every** album page, the root included: https://web.archive.org/web/20060208090028/http://www.lanbilder.se/v/dreamhack/dhw05/dhphotos/ ("extra good specimen"). The 2006 root (main.php) used the Classic theme's list layout; the operator wants the Matrix layout there too. Known template bug not to copy: the sidebar peer list on `/v/dreamhack/dhw05/` has no line breaks and overflows.
Reference material (`/srv/share/lanbilder2/inspo/`): `wayback-2006/` (raw HTML of main.php, dhw05, dhphotos, a photo page; 2006 `themes/matrix/theme.css`, `classic/theme.css`, `icons.css`, `gallery.gif`), `gallery2-source/` (Gallery 2.3.2 full tarball + sha256 and extracted `themes/matrix`, icon pack, core block templates; 2.0 is no longer on SourceForge, the 2006 CSS differs from 2.3.2 by 139 diff lines), `screens/` (1280px screenshots: `wb-dhphotos.png`, `wb-main.png`, `wb-photo.png`, today's `new-battlefrag.png`).
Measured gap (screenshots, 2026-10-25): today's page has a 70px site title + description header, a theme dropdown, an "Up" button, "/"-separated breadcrumbs in the content area, a sort dropdown, a 4-column justified grid of 234px thumbnails with no captions, every photo of the album on one page (287), no Date/Views per item, no peer list, no pager; the photo opens a lightbox, Gallery 2 opened a photo page.
Template elements: nav bar (breadcrumb "lanbilder.se » DreamHack » … » current", `gcBorder1`); sidebar column (search box "Search the Gallery" + "Advanced Search"; item links "View Slideshow", "View Slideshow (Fullscreen)" with icons; peer list "1. DH-Photo … 6. G3 … 18. mave" with the current album bold and a "..." neck); content: header block (h2 title, description, right 30% "Date: 11/26/2005 / Owner / Size: 287 items"), navigator bar (first/previous, next/last with arrow icons), `gsThumbMatrix` 3 columns × 4 rows, 150px thumbnails, bold title, "Date:" and "Views:" lines, navigator again, pager "Page: 1 2 3 4 5 6 ... 24"; footer badges (XHTML 1.0, Gallery 2, Unpossible). Photo page: same frame, header block with Date/Owner/Size select/"Full size: 1200x1600" link, navigator, the image (768px view), navigator; sidebar peer list of the album's photos.
**Leave out (operator):** Login / Register links, "Add Comment", the ad banner text and AdSense, the "About us" block under the footer.
**Login / Register, for the future (operator: "create detailed notes, we will need it"):** in the nav bar, right-aligned (`gbSystemLinks`, `block-core-SystemLink`), two text links in the link colour, "Login" then "Register", 11px bold like the breadcrumb. Gallery 2.0 targets: `main.php?g2_view=core.UserAdmin&g2_subView=core.UserLogin&g2_return=<current URL>&g2_returnName=album` and `…&g2_subView=register.UserSelfRegistration&…`; after login Gallery 2 returned to `g2_return`. When logged in Gallery 2 showed "Your account" (`core.UserAdmin` / `core.UserPreferences`) and "Logout" (`core.Logout`) in the same place, and the sidebar item links grew the admin entries visible in `inspo/gallery2_theme/107388-81263-i_rc.jpg` (Album bearbeiten, Album hinzufügen, … RSS-Feeds). For FUT-02: keep the two links in the public theme hidden, show them only on the admin hostname, point them at the Cloudflare Access login, return to the page they came from.

### ~~URL-01: clean URLs instead of hash URLs; no PHP-style URLs (operator, 2026-10-25)~~ — **CLOSED, verified 2026-10-25 (Sprint 11 T-02 + T-06):** `frontend/src/main.tsx` BrowserRouter; `utils/albumPath.ts` `withTrailingSlash`, `getPhotoSlug`; `pages/PathResolverPage.tsx` `findPhotoBySlug`; `utils/matrixPaging.ts` `pageHref` (`?page=N`); checked in Chrome on lanbilder-new. Original row kept for the record:

Operator: "one important modernization is the urls, they should not mimic the old php site". Chosen form: `/` root, `/dreamhack/dhw05/dhphotos/` album (today's title-slug paths, trailing slash), `?page=2` page, `/dreamhack/dhw05/dhphotos/<photo slug>` photo, `/search?q=…`. No `#`, no `/v/`, no `main.php`, no session ids. Today: `HashRouter` (`App.tsx`), nginx serves `index.html` for unknown paths already.

_Progress 2026-10-25 (Sprint 11 T-02, T-06): `?page=N` landed with the pager in T-06 (`components/MatrixAlbum`, `utils/matrixPaging.ts`). `BrowserRouter` (`frontend/src/main.tsx`); album links end with `/` (`withTrailingSlash`, `utils/albumPath.ts`); photos `/<album path>/<slug>` (`getPhotoSlug`: file name without extension, dots → `_`; 0 collisions among 57,149 photos), resolved in `PathResolverPage` (`findPhotoBySlug`); hash URLs and `index.html` rewritten before the router (`utils/legacyPathRedirect.ts`). Checked on lanbilder-new in Chrome: album, photo slug, `/#/…`, `/dreamhack/index.html`, unknown slug → 404 page, search links._

### ~~URL-02: old Gallery 2 URLs redirect to the new ones (operator, 2026-10-25)~~ — **CLOSED, verified 2026-10-25 (Sprint 11 T-09):** `backend/extract.ts` writes `data/legacy.json` (Gallery 2 album path → new path, photo id → album id); `frontend/src/utils/legacyG2.ts` `parseLegacyUrl`/`resolveLegacyUrl`; `frontend/src/pages/LegacyRedirectPage.tsx` on `/v/*` and `/main.php` (`App.tsx`); `/d/…` images get 402 from the nginx rule of 2026-10-25 (`snippets`-free: the `\.(jpe?g|…)$` location in `sites-available/lanbilder-new`). Original row kept for the record:

301 for `/v/<G2 path>/` (album), `/v/<G2 path>/<file>.html` (photo), `main.php?g2_itemId=N` and `main.php?g2_view=core.ShowItem&g2_itemId=N`; Gallery 2 path components differ from the new title slugs (`dhw05/dhphotos` vs `dreamhack_winter_05/battlefrag.com`), the export already carries `pathComponent` per item. `/d/<id>-<n>/<file>` image files return 402 like the other old image links. Query noise (`g2_GALLERYSID`, `g2_highlightId`, `g2_page` → `page`) handled.

## Pruned 2026-10-25 (SENTRY-01): 1 rows

### ~~SENTRY-01: create and set up Sentry projects for this application~~ — **CLOSED, verified 2026-10-25:** test event `b2d2a042…` shown in Sentry and *Prevent Storing of IP Addresses* on (operator); DSN build `index-ykQ-xtBK.js` live on lanbilder2. Original row kept for the record: (operator, 2026-10-25, high prio; required before the lanbilder.se cutover)

Operator request, verbatim: "Help me create and set up Sentry projects for this application." Org slug: `telamon-it`; run code: `666248c9ac`. Install (operator, 2026-10-25): `npx @sentry/agent-plugin install telamon-it#666248c9ac` — read what the package does before running it (it is third-party code run with npx). _Progress 2026-10-25: package read (0.4.1: runs `claude plugin install sentry@claude-plugins-official`, then copies the onboarding prompt; crash reports to Sentry unless `--no-telemetry`). Run with `--no-interactive --no-telemetry`: plugin sentry 1.4.0 installed (user scope; skills `sentry-get-started`, `sentry-instrument`, … and the Sentry MCP server `https://mcp.sentry.dev/mcp`). Next: restart Claude Code, authenticate the Sentry MCP (`/mcp`), then run `sentry-get-started` with org `telamon-it`, run code `666248c9ac`._ 

_Progress 2026-10-25 (operator: "include sentry in the website without the plugin"): **frontend integration done, off until a DSN is set.** `frontend/src/utils/errorReporting.ts`: `@sentry/react` 11.9.0 loaded with a dynamic import (`utils/sentryClient.ts` re-exports `init` + `captureException` so the rest tree-shakes; own chunk `sentry-vendor`, 90 KB / 27 KB brotli; initial load unchanged at 123 KB brotli, `vite.config.ts`) only when `VITE_SENTRY_DSN` is set at build; errors only: `dataCollection` with no user info, cookies, headers, bodies, query strings; `tracesSampleRate: 0`, no replay; up to 20 early errors queued. `ErrorBoundary.componentDidCatch` reports with the component stack; `main.tsx` starts it. Tests `errorReporting.test.ts`. Docs: `frontend/docs/user-guides/06-building-deployment.md` (Environment Variables), README. **Still needed:** the Sentry project and its DSN (org `telamon-it`; EU region preferred), *Prevent Storing of IP Addresses* on in the project, then a build with `VITE_SENTRY_DSN` + `VITE_SENTRY_RELEASE` and a test error. Optional: source-map upload (needs an auth token), backend extractor reporting (a manual CLI: low value)._Progress 2026-10-25 (operator gave the DSN, project in org `o1107041`, US ingest): built at `20410d8` with `VITE_SENTRY_DSN` (only in `frontend/.env.production.local`, git-ignored by `.gitignore:14`), `VITE_SENTRY_ENVIRONMENT=production`, `VITE_SENTRY_RELEASE=lanbilder@20410d8`; deployed to lanbilder2 (https://lanbilder-new.phetast.nu/ serves `index-ykQ-xtBK.js`, which holds the DSN); test event sent to the ingest API from lanbilder2: HTTP 200, id `b2d2a04202f54ef89cbbdbbf2c211454`. Not tested: an error raised by the SDK in a browser (needs Chrome). **Still needed (operator):** confirm the event in Sentry, turn on *Prevent Storing of IP Addresses*._ _Scope to settle when scheduled: one project per part (frontend SPA, backend extractor), DSNs kept out of the repo, source maps only from `--mode analyze` builds or uploaded, not shipped (`scripts/check-dist.mjs`), and what is sent (no IPs/PII by default).

## Pruned 2026-10-25 (Sprint 10): 1 rows

### ~~REFAC-01: state reset/sync effects → derived state or keyed components (P3, from LINT-02)~~

**CLOSED, verified 2026-10-25 (Sprint 10 T-01..T-08):** `@eslint-react/set-state-in-effect` is on (`frontend/eslint.config.js` no longer turns it off); lint 0/0. One exemption, with its reason: `frontend/src/contexts/ViewAbortContext.tsx` (the AbortController's lifetime is the effect run; replaced only after an abort). Found and fixed on the way: every fetch started on mount ran twice because the provider swapped its signal after mount (T-07). Progress notes per ticket below. Original row kept for the record:


`@eslint-react/set-state-in-effect` is off (49 hits). The effects reset or sync state when an input changes, or set loading flags before a fetch; each costs one extra render. Files: `hooks/useProgressiveImage.ts` (14), `hooks/useLightbox.ts` (8), `hooks/useSiteMetadata.ts` (6), `hooks/useAlbumData.ts` (4), `components/ImageThumbnail/ImageThumbnail.tsx` (3), `components/SearchBar/SearchBar.tsx` (3), `hooks/useAlbumMetadata.ts`, `hooks/useImageZoom.ts`, `components/FilterPanel/DateRangeFilter.tsx` (2 each), `AlbumCard`, `Lightbox`, `ThemeContext`, `ViewAbortContext`, `PathResolverPage` (1 each). Do it per hook with its tests; turn the rule on at the end. No user-visible bug known.

_Sprint 10 T-01 (2026-10-25): `frontend/src/hooks/useSiteMetadata.ts` takes cached data as the initial state (a later mount renders it on the first render, no loading flash) and no longer resets loading/error at effect start (already the initial state); new `useSiteMetadata.test.ts` (fails on the previous code). 6 hits gone._

_Sprint 10 T-02: `useAlbumMetadata` only copied its `albumProp` into state one render late: removed, `AlbumDetail.tsx` uses `albumPropToUse ?? null` directly (and its test no longer mocks the hook). `useAlbumData`: `id === null` now nulls the returned values directly instead of resetting state in the effect; new test (no render with the previous album's data; fails on the previous code). 6 hits gone._

_Sprint 10 T-03: `AlbumCard` stores the failed URL (a new URL is tried without a reset), `PathResolverPage` stores the failed (attempt, path) key, `useImageZoom` and `DateRangeFilter` adjust state during render when the image size / range changes (React's documented pattern instead of an effect one render late). New tests for the AlbumCard retry and the outside clear of DateRangeFilter. 6 hits gone._

_Sprint 10 T-04: `ImageThumbnail` and `Lightbox` reset their load state during render when the image key changes (the observer disconnect stays an effect, without state); `ImageThumbnail` no longer sets `shouldLoad` when IntersectionObserver is missing (already derived where used); `SearchBar` takes its initial text from the URL and follows location changes during render (the debounce-timer clear stays an effect). Covered by the existing reset/navigation tests. 7 hits gone._

_Sprint 10 T-05: `ThemeContext` clears the album override during render when leaving an album. `ViewAbortContext` keeps its effect on purpose: the AbortController must live exactly as long as the effect run (created in render, StrictMode's double effect would abort it and keep the aborted signal); reason in place, exemption added when the rule goes on (T-08)._

_Sprint 10 T-06: `useLightbox`: `resolvedAlbumPath` is derived (`pathBase ?? null`, no state); album images, current image and album id are synced from props/route during render (they stay state because `openLightbox`/`closeLightbox` set them directly). Existing `useLightbox` tests pass unchanged. 8 hits gone._

_Sprint 10 T-07: `useProgressiveImage` resets its state during render when the image identity or the view signal changes; the effect keeps only the per-image refs and the object-URL release. This exposed a real double run: `ViewAbortProvider` handed out a placeholder signal and swapped it for a live one right after mount, so every fetch started on mount was started again (the `useImagePreload` tests expected doubled counts and blamed StrictMode; the wrapper has none). The provider now creates its AbortController in state, live from the first render, and replaces it only after it was aborted (view change, StrictMode check). New provider tests (the first fails on the previous code); preload test counts corrected (1 per neighbour). 14 hits gone._

## Pruned 2026-10-25 (Sprint 09): 1 rows

### ~~LINT-02: review the @eslint-react rules that are off (Sprint 08 T-02)~~

**CLOSED, verified 2026-10-25 (Sprint 09 T-01..T-04):** `frontend/eslint.config.js` has no @eslint-react rule off without a reason: `web-api-no-leaked-intersection-observer`, `no-context-provider`, `no-use-context`, `naming-convention-ref-name`, `no-array-index-key` on; `use-state` on with `enforceSetterName: false`; `exhaustive-deps` off (duplicates react-hooks); `set-state-in-effect` off with the reason (49 sync/reset/loading effects across 14 files: extra renders, not bugs; refactor tracked as REFAC-01). No real bug found (the IntersectionObserver was disconnected through a ref). Lint 0/0, vitest green. Original row kept for the record:


Moving to ESLint 10 replaced eslint-plugin-react with @eslint-react, whose `recommended-typescript` set adds rules the old set did not have. They fired 75 times and are off in `frontend/eslint.config.js` so the lint coverage stays as before: `set-state-in-effect` 49, `no-array-index-key` 7, `use-state` 5, `no-context-provider` 3, `no-use-context` 3, `naming-convention-ref-name` 2, `web-api-no-leaked-intersection-observer` 1 (`exhaustive-deps` 5 duplicates react-hooks and stays off). Review each: fix real bugs (the leaked IntersectionObserver first), turn the rule on, or keep it off with a reason.

_Sprint 09 T-01 (2026-10-25): IntersectionObserver — no leak (the cleanup disconnected it through `observerRef`; the rule cannot follow the ref). The cleanup now disconnects the instance itself (`frontend/src/components/ImageThumbnail/ImageThumbnail.tsx`), still one disconnect per intersection (existing test); rule on._

_Sprint 09 T-02: `no-context-provider`, `no-use-context` on (`<Ctx value>`, `use(Ctx)` in the 3 contexts); `naming-convention-ref-name` on (`isInitialMountRef`, `optionElementsRef`); `use-state` on with `enforceSetterName: false` (the `setXState` names are deliberate wrappers); SearchBar's unread `query` state removed (one setter ran inside another state updater)._

_Sprint 09 T-03: `no-array-index-key` on. The 7 hits were all correct uses: the two skeletons (fixed placeholder lists) and SearchHighlight (parts rebuilt from text + query each render) carry a one-line exemption with the reason; test files have the rule off (list mocks key by index like Virtuoso)._

## Pruned 2026-10-25 (operator 2026-10-25): 1 rows

### ~~UX-01: show the thumbnail blurred while the full-size image loads (operator, 2026-10-25)~~

**CLOSED, verified 2026-10-25:** the lightbox already drew a blurred thumbnail (`.lightbox-image-thumb`, blur 15px), but at the thumbnail's own size (≤ 400 px) in the middle of the box, so it was not visible as a preview. `frontend/src/components/Lightbox/Lightbox.tsx` now sizes it like the full image (aspect ratio from `image.width/height`, same limits: `min(100%, <width>px, (90vh - 200px) × aspect)`) and keeps it in the flow (`.lightbox-image-thumb-placeholder`, `Lightbox.css`) until the full image is shown, so the box does not jump. Unknown size: unchanged. Tests in `Lightbox.test.tsx`. Not checked in a real browser here (no Chrome without asking): check on https://lanbilder-new.phetast.nu/. Original row kept for the record:

Operator: "Some images take some seconds to load, we should show the thumbnail blurred while loading the fullsize image".

## Pruned 2026-10-25 (operator 2026-10-25): 1 rows

### ~~SEC-18: Gallery 2 has private items outside the blacklist — decide whether to export them (found 2026-10-25 in the real DB)~~

**CLOSED, verified 2026-10-25:** operator: 507799 visible; 99283, 541802 and the 8 single photos hidden. `backend/config_example.json` `ignoreAlbums` [99283, 362248, 541802], new `ignoreItems` [53524, 55006, 56278, 56498, 338946, 367373, 495604, 498851]; `backend/extract.ts` `runExtraction` drops `ignoreItems` from every `getChildren` result (so: not written, not thumbnailed, not album thumbnail, not counted); test `backend/extract.test.ts` (fails on the previous code); docs `frontend/docs/user-guides/02-configuration.md`. Real-DB rerun (data only, 82 s): 0 references to the 11 hidden IDs, 507799 exported. Old static site on lanbilder2: nginx 404 for the hidden albums/photos. Original row kept for the record:


First run against the real DB (`www_lanbilder2`, MySQL 9.4 on the operator's dev machine, read-only transaction, data only, no thumbnails): `runExtraction` OK in 39 s, 1,390 albums, search index 1,389 items, no warnings; blacklist works (99283, 362248: 0 references in `data/`); owner names resolve (129 distinct; "Gallery Administrator" → "Unknown" on 13,266 items; 586 of 587 users have a full name). **But** Gallery 2 permissions (Everybody group id 4 lacks `core.view`, bit 1, in `g2_AccessMap` via `g2_AccessSubscriberMap`) hide more than the blacklist: albums **507799** "DreamHack Summer 08 / Officiella" (84 photos) and **541802** "DreamHack / Officiella bilder / CrewBild" (1 photo) are exported today, plus 8 single hidden photos in public albums (parents 53200, 23342, 23322, 56480, 331404, 493337, 493342, and one in 362248). 99283 is private in G2 too; 362248 "inofficial" is public in G2 but blacklisted. Note: the live static site (2017 export, `test4/dreamhack/dreamhack_summer_08/officiella`, 170 files) already publishes 507799, and also Mobilbilder and inofficial. **Operator 2026-10-25: 507799 visible, 99283 hidden** (99283 already in `ignoreAlbums`; on lanbilder2 nginx `/mobilbilder/` → 404 for the old static site). Still open: 541802 (CrewBild, 1 photo) and the 8 single hidden photos. Original options: (a) honour Gallery 2 view permissions in `SQL_GET_CHILDREN`/`SQL_GET_ALBUM_INFO` plus the blacklist (the SEC-12 fix, ~3h, testable against this DB); (b) add 507799, 541802 to `ignoreAlbums` only (the 8 single photos stay public); (c) export as today. Operator decides.

## Pruned 2026-10-25 (operator 2026-10-25): 1 rows

### ~~CONF-01: put the blacklisted album IDs in `config.ignoreAlbums` before the production extraction (operator, 2026-10-25)~~

**CLOSED 2026-10-25:** operator confirmed the full list is `99283, 362248`; `backend/config_example.json:13` now ships `"ignoreAlbums": [99283, 362248]`, so a `config.json` made from it carries them. After the production extraction, check that neither ID appears under `data/`. Original row kept for the record:


`backend/config_example.json:13` ships `"ignoreAlbums": []`. The review text cites `99283, 362248` from an older config; the operator confirms the full list. Check after extraction: none of the IDs (or their titles) appears in `data/search/index.json` or under `data/`.

## Pruned 2026-10-25 (Sprint 08): 1 rows

### ~~DEPS-01 (remaining): two majors blocked upstream — ESLint 10, TypeScript 7 (operator, 2026-10-25)~~

**CLOSED, verified 2026-10-25 (Sprint 08 T-02, T-03):** ESLint 10.13.0 (T-02, see below). TypeScript 7.0.2: backend `devDependencies.typescript` ^7.0.2, ts-node removed; `backend/package.json` `"type": "module"`, `start`: `node index.ts`, `typecheck`: `tsc -p .`; `backend/runTests.mjs` runs each test with `process.execPath` (Node 22.23 type stripping); `backend/tsconfig.json` nodenext + `allowImportingTsExtensions`, `erasableSyntaxOnly`, `verbatimModuleSyntax`, `noEmit`; relative imports end in `.ts`, `__dirname` → `import.meta.dirname`, `unidecode` is an ESM import; `shared/package.json` `"type": "module"`. Frontend: `typescript7` (npm alias of typescript@^7.0.2) runs `build`, `typecheck`, `typecheck:test` by path (`node node_modules/typescript7/bin/tsc`, since both packages provide a `tsc` bin); `typescript` stays 6.0.3 only for typescript-eslint (peer `<6.1.0`) — drop it when typescript-eslint supports TS 7. Checks: backend 14/14, backend typecheck 0, frontend typecheck/typecheck:test 0 (562 files; a planted type error is reported), lint 0/0, vitest 1487/1487, build + check:dist OK (614 KB), `npm audit` 0 in both. Original row kept for the record:


_Sprint 08 T-02 (2026-10-25): **ESLint 10 done** — eslint 10.13.0, @eslint/js 10.0.1, eslint-plugin-react replaced by @eslint-react/eslint-plugin 5.28.8 (`frontend/eslint.config.js`); new core rule `preserve-caught-error` fixed in `frontend/src/utils/searchIndexLoader.ts` (`cause`, lib `ES2022.Error`). TypeScript 7 open (T-03)._

_Groomed 2026-10-25 (Sprint 04 retro): everything else is on its latest release and `npm audit` is 0 in both folders (see the progress notes below). Open: **eslint 10 / @eslint/js 10** — waits for eslint-plugin-react to support ESLint 10 (7.37.5 supports ≤ 9); **typescript 7** — waits for typescript-eslint (< 6.1.0) and ts-node (needs the JS API; alternative: run the backend with Node's type stripping or tsx instead of ts-node). Recheck both at each sprint start._ Original title: all dependencies on their latest version.

Operator requirement before deploy: every dependency in `frontend/package.json` and
`backend/package.json` (direct and dev) on its latest release, lockfiles regenerated, and
`npm audit` (full, not only `--omit=dev`) clean in both folders. This includes the majors that
SEC-14 and ARCH-08 list:
- frontend: vite 5 → current, vitest 1 → current, eslint 8 → current (flat config),
  `@typescript-eslint` 6 → current, React 18 → 19, react-router 6 → current, `@vitejs/plugin-react`,
  jsdom, Testing Library, size-limit;
- backend: sharp 0.33 → current, mysql2 → current, ts-node/typescript, `@types/node` matching the
  Node major we deploy on (22).

Split per toolchain (build, test, lint, runtime libraries, backend) so each step lands green.
_Progress 2026-10-25 (Sprint 02 T-04): backend runtime libraries done (sharp 0.35.5, mysql2 3.24.6, @types/node 22.20.5). Backend open: typescript (7.x latest; ts-node 10.9.2 needs checking against it) and ts-node._
_Progress 2026-10-25 (Sprint 04 T-01): frontend in-range updates done (Font Awesome 7.3.1 / react-fontawesome 3.5.0, react-virtuoso 4.18.19, react-router-dom 6.30.6, user-event 14.6.8, prettier 3.9.10, @types/react 18.3.31). `npm audit --omit=dev` still 1 moderate: react-router < 7.18 (T-06). dist 488 → 512 KB (Font Awesome)._
_Progress 2026-10-25 (Sprint 04 T-02, with T-03): Vite 8.3.5 (+ @vitejs/plugin-react 6.1.2, rollup-plugin-visualizer 7.1.1), Vitest 5.0.5 (+ coverage-v8, ui), jsdom 30.1.3, @types/jsdom 30; lockfile regenerated. `minify: 'esbuild'` dropped (Vite 8 uses Oxc). Test mocks of `Image`/`IntersectionObserver`/`SearchIndex` changed from arrow functions to `function` (Vitest 3+ constructs mocks with `new`). Build OK, 1468/1468._
_Progress 2026-10-25 (Sprint 04 T-04): @testing-library/react 16.3.3 (+ @testing-library/dom 10.4.2 as explicit peer), jest-dom 7.0.1 (setup and tsconfig.test use `@testing-library/jest-dom/vitest`; tsconfig.test adds `node` types). `src/test/setup.ts` shims a global `jest.advanceTimersByTime` → Vitest's, because Testing Library 10 only detects Jest fake timers (SearchBar's userEvent tests hung). 1468/1468._
_Progress 2026-10-25 (Sprint 04 T-05): React 19.3.1, react-dom 19.3.1, @types/react(-dom) 19.3.0. `JSX` namespace now imported from React (5 files); 2 timer tests wrapped in `act()` (React 19 flushes updates only there). Test-log warnings unchanged vs React 18 (measured on a T-04 worktree: same act()/Router warnings, 435 ThemeProvider etc.). dist 517 → 595 KB (React 19 runtime)._
_Progress 2026-10-25 (Sprint 04 T-06): react-router-dom 7.18.4 (re-exports react-router 7). `npm audit --omit=dev`: **0**. No relative `to`/`navigate` paths in the app, so v7's splat-route resolution change does not apply; the two v7 future-flag warnings are gone from the test log. dist 611 KB._
_Progress 2026-10-25 (Sprint 04 T-07): ESLint 9.39.5 (flat config `eslint.config.js`), typescript-eslint 8.72.0 (replaces the two @typescript-eslint packages), eslint-plugin-react 7.37.5, react-hooks 7.1.1, react-refresh 0.5.7, eslint-config-prettier 10.1.8, globals 17. **ESLint 10 not possible yet:** eslint-plugin-react 7.37.5 (latest) supports ESLint ≤ 9. Remaining full-audit items (14 high: basic-ftp, extract-zip, nanoid, zod 3) all come from size-limit's puppeteer chain (T-09)._
_Progress 2026-10-25 (Sprint 04 T-08): TypeScript 6.0.3 in frontend and backend. **TypeScript 7 (7.0.2, latest) not possible yet:** it is the native compiler and has no classic JS API (`typescript` exports only a version and `unstable/*`); typescript-eslint 8.72 requires `typescript <6.1.0` and ts-node needs the JS API. TS 6 deprecations fixed rather than silenced (frontend `baseUrl` removed; backend `module`/`moduleResolution` `node16`, `types: ["node"]` because TS 6 no longer includes all `@types` by default; the dynamic `import('./generateThumbnail')` became a static import, which `node16` requires)._
_Progress 2026-10-25 (Sprint 04 T-09): size-limit 14.3.0 with `@size-limit/file` 14.3.0 (preset-app dropped: its `@size-limit/time` pulled puppeteer + Chrome and all remaining dev advisories), web-vitals 6.2.3. **Frontend full `npm audit`: 0.** `npm outdated` lists only the two blocked majors: eslint/@eslint/js 10 (eslint-plugin-react) and typescript 7 (typescript-eslint, ts-node). Backend: `@types/node` stays on 22.x on purpose (Node 22 runtime)._
Verify with `npm outdated` (empty) + `npm audit` (0) in both folders, `npm run build`, the full
vitest run and the backend tests. Add `engines` (HYGIENE-01) so the Node version is pinned too.
Supersedes the "can wait" note in ARCH-08 and the version part of SEC-14.

## Pruned 2026-10-25 (Sprint 08): 1 rows

### ~~OWNER-01: owner name = trimmed fullName, else trimmed userName (operator, 2026-10-25)~~

**CLOSED, verified 2026-10-25 (Sprint 08 T-01):** `backend/sqlUtils.ts` selects `fullName as ownerFullName`, `userName as ownerUserName` in both queries; `backend/ownerDisplayName.ts` `resolveOwnerName` returns the trimmed full name, else the trimmed user name, else null; tests in `backend/ownerDisplayName.test.ts` (full, padded, NULL, `''`, spaces, both blank, Gallery Administrator). Not run against MySQL (no DB). Original row kept for the record:

Reverses the SEC-17 privacy choice. `backend/sqlUtils.ts:25,94` select `NULLIF(TRIM(fullName), '')`, so a user without a full name shows no owner. Operator: keep the old fallback to `userName`, but a blank/space-only fullName must also fall back; future logins are not username-based, so userName is a nickname that an optional fullName overrides.

## Pruned 2026-10-25 (operator 2026-10-25): 1 rows

### ~~SEC-12: no Gallery 2 permission check anywhere — private albums are exported~~

**CLOSED, operator answer 2026-10-25:** the old site had no permission-restricted albums; the only private albums were blacklisted ones. The blacklist is `config.ignoreAlbums`: `backend/extract.ts:615` builds the set, `:88,137,291` skip those subtrees in traversal, the image-count pre-pass and the output (search index included, since it is built from the same traversal). Covered by `backend/extract.test.ts` and `backend/descendantImageCount.test.ts:86-101`. Open follow-up: the blacklisted album IDs must be in `config.json` before the production extraction (CONF-01). Original row kept for the record:


**Confirms list item 2.**

All SQL lives in `backend/sqlUtils.ts` and there are exactly four queries.
`SQL_GET_CHILDREN` (`sqlUtils.ts:15-63`) joins eight tables and filters on nothing but:

```sql
WHERE e.g_entityType in ('GalleryAlbumItem', 'GalleryPhotoItem') AND ce.g_parentId = ?
```

A repo-wide search for `g2_PermissionSetMap`, `g2_AccessMap`, `g2_AccessSubscriberMap`,
`g2_UserGroupMap`, `g_isLinkable` and `g_viewedSinceTimestamp` returns **zero hits** in any
`.ts`/`.tsx`/`.json`/`.md` file. The only filtering that exists is a hand-written numeric
blacklist, `config.ignoreAlbums: [99283, 362248]` (applied at `backend/index.ts:276-280`),
and empty-album pruning. (`onlyAlbums` is declared in `types.ts:136` but never read — there
is no allowlist mechanism, live or dead.)

Worse, the output carries nothing the frontend could filter on: neither `Child`
(`types.ts:1-72`), `AlbumMetadata` (`types.ts:90-108`) nor `SearchIndexItem`
(`index.ts:245-254`) has a visibility, ACL or owner-group field. Album titles, descriptions
and full ancestor paths go into `data/search/index.json` unconditionally
(`index.ts:476-490`, written at `:711-719`), so restricted content is not just browsable
but keyword-searchable.

Fix: join the Gallery 2 permission tables in `SQL_GET_CHILDREN` and resolve effective view
permission for the anonymous/"everybody" group, excluding anything that group cannot view.
Re-extraction is required — this cannot be patched in the frontend, because the information
never leaves MySQL. Treat any already-published `data/` output as leaked.

## Pruned 2026-10-25 (Sprint 07): 1 rows

### ~~LINT-01 (remaining): 18 lint warnings — exhaustive-deps 10, only-export-components 8~~

**CLOSED, verified 2026-10-25 (Sprint 07 T-01..T-03):** `npm run lint` (`eslint . --max-warnings 0`) exits 0: 0 errors, 0 warnings (was 117 errors + 15 warnings at the start). CLAUDE.md marks lint and `typecheck:test` as gates. Original row kept for the record:

_Progress 2026-10-25 (Sprint 07 T-01): exhaustive-deps 10 → 0. Fixed (6): Lightbox title memo, DOM-reset and zoom-reset effects, wheel and touch handlers (they name exactly what they use: `imageTitle`, `hasImage`/identity fields, `resetZoom`/`setZoom`/`setPan`/`zoomLevel`), useImageCache `stats` memo (`[cache]`, a stable singleton). Documented as deliberate (4): useProgressiveImage's 3 effects are keyed on image identity fields so re-sorted lists don't restart fetches; useAlbumData's cleanup reads the request counter ref on purpose._

_Original title: 117 lint errors — including 6 real conditional-hook violations. Errors are at 0 since Sprint 06 T-06._

_Progress 2026-10-25 (Sprint 06 T-05): no-unused-vars, no-useless-escape, no-constant-binary-expression, no-empty-object-type at 0 (eslint config: `_`-prefixed names are the project's "deliberately unused" convention; unused `catch (error)` → `catch {`; unused test imports removed; `RE_ILLEGAL` without redundant escapes, same 12,288-char set). Lint now 86: no-explicit-any 68, exhaustive-deps 10, only-export-components 8._
_Progress 2026-10-25 (Sprint 06 T-06): all 68 `no-explicit-any` were in tests/mocks (production code has none); turned off for test files only (`eslint.config.js`). **Lint: 0 errors, 18 warnings** (exhaustive-deps 10, only-export-components 8); `npm run lint` (`--max-warnings 0`) still fails on those: each exhaustive-deps warning needs a look at the effect, not a blind dependency add._

_Progress 2026-10-25 (Sprint 06 T-04): the 6 `rules-of-hooks` errors fixed (`ThemeDropdown.tsx` early return moved below the hooks; new `ThemeDropdown.empty.test.tsx` fails on the old code with a hook-order error). Lint now: 122 {'@typescript-eslint/no-unused-vars': 29, '@typescript-eslint/no-explicit-any': 68, 'react-hooks/exhaustive-deps': 10, 'react-refresh/only-export-components': 8, '@typescript-eslint/no-empty-object-type': 1, 'no-useless-escape': 3, 'no-constant-binary-expression': 3}._

_2026-10-25 (Sprint 04 T-07, ESLint 9 flat config + typescript-eslint 8): 128 problems (110 errors, 18 warnings): no-explicit-any 68, no-unused-vars 29 (v8 also reports unused caught errors), exhaustive-deps 10, only-export-components 8, rules-of-hooks 6, no-useless-escape 3, no-constant-binary-expression 3 (new rule, test file), no-empty-object-type 1 (new rule). Same files and scope as before; the increase is stricter rule versions, not new code._

**Partly confirms the report's "127 errors"** — actual is **117 errors + 15 warnings (132
problems) across 52 files**:

| count | rule |
|---|---|
| 64 | `@typescript-eslint/no-explicit-any` |
| 43 | `@typescript-eslint/no-unused-vars` |
| 10 | `react-hooks/exhaustive-deps` |
| 6 | `react-hooks/rules-of-hooks` |
| 5 | `react-refresh/only-export-components` |

Most are cosmetic, but the 6 `rules-of-hooks` errors are a genuine crash, all in
`frontend/src/components/ThemeDropdown/ThemeDropdown.tsx`: an early `return` for the
"no themes available" case at `:83-99` sits **before** four `useCallback`s (`:102`, `:110`,
`:119`, `:127`), a `useEffect` (`:179`) and a `useLayoutEffect` (`:204`). If
`availableThemes` were ever empty React would throw on hook-order mismatch. Latent today —
`availableThemes` comes from the frozen, non-empty `THEME_REGISTRY` — so the fix is cheap
insurance: move the early return below the hooks.

Do the `rules-of-hooks` fix now; schedule the `any`/unused-vars burn-down with BUILD-01,
since both touch the same fixture-typing problem.

## Pruned 2026-10-25 (Sprint 06): 3 rows

### ~~BUILD-01 (remaining): test-only type errors behind `npm run typecheck:test` (253 → 273 after the Sprint 04 toolchain upgrades)~~

**CLOSED, verified 2026-10-25 (Sprint 06 T-07 + T-08):** `npm run typecheck:test` → **0 errors** (was 343 at the start, 273 before this sprint). T-07: fixtures typed `Album`/`Image`. T-08: swipe tests pass native TouchEvents through `asReact()` and type their callback mocks (`vi.fn<Callback>()`, Vitest 5); touch helpers set `length` with `defineProperty`; error mocks are real `DataLoadError`s (and include `metadata`); throw-only test components typed; `.at()` (ES2022) replaced; FilterContext test variables not narrowed to `null`; stale `@ts-expect-error` removed; `SortState.setOption` type now admits the updater form the hook already supported; vitest-axe's `toHaveNoViolations` declared on Vitest 5's `Matchers`. Tests unchanged in behaviour: 1487/1487. Original row kept for the record:

_Progress 2026-10-25 (Sprint 06 T-07): `src/__mocks__/mockData.ts` fixtures typed as `Album`/`Image` (they were `Child`, so every use as an `Album`/`Image` prop failed): **273 → 89**. Left: useSwipeGesture TouchEvent helpers (62), FilterContext test (6), small ones (21)._

_2026-10-25: Vitest 5 mock types add `Mock<Procedure | Constructable>` errors (22); the rest are the existing fixture typing (`Child` vs `Image`/`Album`, 104+) and `TouchEvent` helper types (39)._

_Groomed 2026-10-25 (Sprint 01 retro): the build part is closed (T-01..T-04, `npm run build` exits 0). What is left is the test-fixture typing (`mockData.ts` `Child` vs `Album`/`Image`), to burn down with LINT-01._ Original title: `npm run build` fails at the type check — 343 errors, not 3.

**PARTLY CLOSED 2026-10-25 (Sprint 01 T-01):** steps 1–2 done: duplicate block removed (`Breadcrumbs.integration.test.tsx` is now 114 lines, its suite collects: 37 tests pass with the other Breadcrumbs file); `tsconfig.json` now covers shipped code only (`npm run build`/`npm run typecheck`: 82 errors, 0 in test files), tests via `tsconfig.test.json` / `npm run typecheck:test` (343). Steps 3–4 open (Sprint 01 T-02..T-04).
**T-02 (2026-10-25):** `vite/client` types added (33× `import.meta.env`); pages/ and contexts/ at 0 errors (`RouteParams` is now a `type`, `PathResolverPage` state `| undefined`, `SearchIndexItem.summary/ownerName` declared). App type-check: 82 → 27.
**T-03 (2026-10-25):** hooks/, utils/, components/ at 0 errors; **`npm run build` exits 0** (step 3 done). Remaining: step 4 + TEST-01 (T-04), and the 256 test-fixture errors behind `npm run typecheck:test`.
**T-04 (2026-10-25):** step 4 done: `App.test.tsx:11` and `RootAlbumListView.test.tsx:11` import from `@/types` (0× TS2307). BUILD-01 is closed for the build; the **253** test-only type errors (`npm run typecheck:test`, mostly `mockData.ts` fixtures) stay open as follow-up, tracked with LINT-01.

**Confirms list item 1, but the scale was understated by 20x.**

`frontend/src/components/Breadcrumbs/Breadcrumbs.integration.test.tsx` contains its entire
set of `describe` blocks **twice**: the outer `describe` closes at line 114, leaving lines
116-215 orphaned at top level with one surplus `});` (`error TS1128` at 215:1 and 215:2).

That parse error was *masking* the rest of the program. With the file truncated to its
first 114 lines, `tsc --noEmit` reports **343 errors across 63 files**:

- 256 errors in test files (dominant cause: `mockData.ts` fixtures typed as `Child`, i.e.
  `type: string`, assigned to the narrowed `Album`/`Image` discriminated-union types —
  170x `TS2322`)
- **87 errors in production source**, worst offenders `pages/SearchResultsPage.tsx` (12),
  `contexts/ThemeContext.tsx` (9), `hooks/useLocalStorage.ts` (7), `pages/PathResolverPage.tsx` (6)
- 2x `TS2307`: `src/App.test.tsx:11` imports `'../../../backend/types'`, a path that does
  not resolve from `src/`

Test files are in scope because `tsconfig.json` sets `"include": ["src", "**/*.{test,spec}.{ts,tsx}"]`
and the tests are colocated under `src/`.

This has been broken since `689c6ce` (2026-01-24, "Move breadcrumb construction to backend
metadata"); **114 commits** have landed on a red build since.

Steps:
1. Delete the duplicated lines 116-215 of `Breadcrumbs.integration.test.tsx` (quick win —
   also unblocks TEST-01).
2. Decide the typecheck policy for tests: either a separate `tsconfig.test.json` so
   `npm run build` type-checks only shipped code, or fix the 256 fixture errors. Recommend
   splitting the config first so the build goes green, then burning down fixture errors
   behind `npm run typecheck:test`.
3. Fix the 87 production-source errors — these are real and ship today.
4. Fix the `backend/types` import path in `App.test.tsx`.

### ~~TEST-03: no end-to-end test of the backend extraction (found 2026-10-25, Sprint 02 T-03)~~

**CLOSED, verified 2026-10-25 (Sprint 06 T-02 + T-03):** `backend/extract.test.ts` runs `runExtraction()` over an in-memory tree (fake `sql`) with real image files in a temp dir: duplicate-named siblings (`/dreamhack/lordag`, `/dreamhack/lordag--12`), a blank title (`album_13`), an album named `image` with child `2005`, an album without images and an ignored album (both not exported), a truncated JPEG (photo kept, `thumbnailMissing`), a PNG (`t__c.png.jpg`, JPEG content, measured `thumb_width`); every album has one path and every parent link resolves to its child; search index written; a second run keeps `data.prev-*`. Mutation check: with the blank-title fallback removed the test fails with the path-index collision. Still needs the real DB for the LOGIC-11 counts on real data. Original row kept for the record:

_Progress 2026-10-25 (Sprint 06 T-02): `main()` and its helpers moved unchanged into `backend/extract.ts`; `runExtraction({ sql, config, projectRoot, verify? })` returns `{ ok, finalDataDir, dataDir }` instead of setting `process.exitCode`; `index.ts` is the 59-line CLI. The end-to-end test is T-03._

`backend/index.ts` runs everything in a top-level IIFE (`index.ts:563`) and `main()` is not exported,
so the tree walk (segments, path index, child links, thumbnails, JSON writing) has no test; Sprint 02
T-03 could only test the pure helpers. Fix: move `main()` and its helpers into a module that takes
the `sql` object as a parameter, keep `index.ts` as the thin CLI, and add a test with a fake `sql`
(an in-memory tree with duplicate-named siblings, blank titles, a hidden album, a truncated JPEG) that
runs the whole extraction into a temp dir and asserts on the JSON and `index.json`. Also lets the
LOGIC-11 counts (6 bad links / 7 unreachable albums) be re-measured once the real DB is available.

### ~~LOGIC-32: old lanbilder.se path URLs open the home page, not the album (found 2026-10-25, Sprint 05 T-09)~~

**CLOSED, verified 2026-10-25 (Sprint 06 T-01):** `frontend/src/utils/legacyPathRedirect.ts` `legacyPathToHash` + `main.tsx`: before the router mounts, a path other than `/` (or `…/index.html`) without a `#/` hash is replaced by `/#<path><search>` (`history.replaceState`, no reload); PathResolverPage resolves it. Tests: old shapes (`/dreamhack/dreamhack_97/martin_ojes/`, `/badalan/badalan_v1.0/`, percent-encoded Nordic, `index.html`, query), root and app URLs untouched, jsdom location → `#/dreamhack/dreamhack_97/`. Docs: 06-building-deployment (nginx fallback, real 404s for `/data/`, `/g2data/`, `/assets/`), README. Not yet tried in a real browser against the lanbilder2 nginx (needs the deploy). Original row kept for the record:

The app runs under `HashRouter` (`frontend/src/main.tsx:13`), so its album URLs are
`/#/dreamhack/dreamhack_97/...`. Every existing link and search-engine entry for lanbilder.se is a
path URL (`/dreamhack/dreamhack_97/martin_ojes/`). With an nginx fallback to `index.html` such a request
loads the app, but the router reads the (empty) hash and shows the home page; without the fallback it
is a 404. The earlier review's "album folders will probably keep working" did not account for the
hash router. Fix (works on any host, incl. a later Cloudflare Pages move, DECISION-01): before the
router mounts, if `location.pathname` is not `/` (or `/index.html`) and there is no `#/` hash,
`history.replaceState` to `/#<pathname><search>`, so PathResolverPage resolves it (trailing slash
and percent-encoding are already handled there). Test with the old URL shapes in
`docs/dev-notes` / the 59 GB tree (`/dreamhack/dreamhack_97/martin_ojes/`, Nordic names). nginx then
needs `try_files $uri $uri/ /index.html` for non-asset paths (and real 404s for `/data/`, `/g2data/`,
`/assets/`). Must be done before the cutover.

## Pruned 2026-10-25 (Sprint 05 (pre-retro)): 10 rows

### ~~ARCH-07: two ineffective `vite.config.ts` settings~~

**CLOSED, verified 2026-10-25 (Sprint 05 T-08):** `chunkSizeWarningLimit` moved to `build` (no warning; it was ignored inside `rollupOptions`); `manualChunks` matches package directories (`/node_modules/(react-router|react-router-dom)/` before `/node_modules/(react|react-dom|scheduler)/`), so `router-vendor` now exists (index.html preloads it) and other packages containing "react" no longer land in `react-vendor`. size-limit's initial-load entry includes `router-vendor-*`; still passes. Original row kept for the record:

Minor, noticed while verifying BUILD-02/03:

1. `chunkSizeWarningLimit: 500` is at `vite.config.ts:120`, nested inside `rollupOptions`
   instead of `build`. Rollup rejects it outright — the build prints
   `Unknown input options: chunkSizeWarningLimit` and the setting does nothing.
2. `manualChunks` (`:97-115`) tests `id.includes('react')` before `id.includes('react-router')`,
   so router code lands in `react-vendor` and the `router-vendor` chunk never materialises as
   intended. Also matches any `node_modules` path containing the substring "react".

---

### ~~DECISION-01: hosting model — Cloudflare Pages + image server, or one nginx host (needs operator)~~

**DECIDED 2026-10-25 (operator):** start **self-hosted on lanbilder2** for both the JS application and the images (nginx behind the Cloudflare tunnel). A later move (e.g. frontend on Cloudflare Pages, images elsewhere) is not ruled out, so keep the code working for both: fixed same-origin `/g2data/` paths today, images outside `dist/` (BUILD-02). Original row kept for the record:

Operator, 2026-10-25: the code was written for the frontend on **Cloudflare Pages** (load speed)
with the **images on a second server**; feasibility was never finished. The current plan in
`/code/misc/hosting` deploys everything on **lanbilder2** (nginx behind a Cloudflare tunnel). Several
code choices follow from the Pages idea (HashRouter, fixed `/g2data` paths, JSON shipped as static
files) and work on either model. Points to settle before deploy:
- Pages limits (as of writing: 20,000 files per deployment, 25 MiB per file): `dist/` + `data/`
  (~1,400 JSON) fits; the 60,851 images and thumbnails do not, so they need an image origin either way.
- Same-origin vs. a separate image host: `IMAGE_BASE_URL`/`THUMBNAIL_BASE_URL` are fixed `/g2data/…`
  today, so a second host means a Cloudflare route/Worker in front, or making the base URL
  configurable (and CSP `img-src` gets that host).
- Old lanbilder.se direct image links need a server that can serve the legacy tree (nginx can; Pages
  cannot serve 57 GB).

Until decided, tickets keep both models working (e.g. BUILD-02 serves `/g2data/` outside `dist/`).

### ~~LOGIC-31: a photo kept without a thumbnail shows the grid's error state (found 2026-10-25, Sprint 02 T-05)~~

**CLOSED, verified 2026-10-25 (Sprint 05 T-07):** the backend sets `thumbnailMissing: true` on a photo whose thumbnail failed (`index.ts`, new optional field in `types.ts`); `ImageThumbnail.tsx` in grid mode then fetches nothing and shows a "No preview" placeholder (still clickable; the lightbox loads the full image). Test: placeholder shown, no `<img>`, hook disabled, click works. Not testable end to end without TEST-03. Original row kept for the record:

Since LOGIC-12 the backend keeps a photo whose thumbnail could not be generated, but the frontend
builds every photo's thumbnail URL from `urlPath` (`frontend/src/utils/imageUrl.ts:178`
`getImageUrl(image, true)`), not from `thumbnailUrlPath`/`thumb_width`. Such a photo requests a
non-existent `/g2data/thumbnails/.../t__x.jpg` (404) and shows the error tile; the lightbox works.
Fix: emit a flag (or `thumbnailUrlPath: null`) from the backend for these photos and show a
placeholder (or the downscaled full image) instead of the error state.

### ~~LOGIC-24: image URLs are not encoded per segment~~

**CLOSED, verified 2026-10-25 (Sprint 05 T-01):** `frontend/src/utils/imageUrl.ts` encodes each path segment (`encodePathSegments` / `toUrlPath`) in every image, thumbnail and album-highlight URL; `backend/verifyImagePaths.ts` builds URLs the same way and its local check decodes each segment before the traversal check (an encoded `%2e%2e` or `%2F` is still rejected). Tests: `#`, `?`, `%`, space, å/ö in names (frontend, decoded name round-trips) and encoded URL → file on disk, raw `%` rejected, encoded traversal rejected (backend). nginx decodes `%XX` before mapping to files, so the encoded URLs serve the original names. Original row kept for the record:

`frontend/src/utils/imageUrl.ts:178` (`getImageUrl`) and `backend/pathResolution.ts` join raw
`pathComponent`s. There is no `encodeURIComponent` anywhere in either. A filename containing
`#`, `?` or `%` gives a broken URL: `#` cuts the path, `%xx` is decoded to another file. The
backend's local verify uses `fs.realpath` on the raw path, so it reports "ok". Fix: encode each
segment when building URLs. Grep the real file list (`backend/all-lanbilder-files.txt`) for
`[#?%]` to see how many are affected.

### ~~SEC-15: BBCode parse is quadratic, with no length or depth cap~~

**CLOSED, verified 2026-10-25 (Sprint 05 T-02):** `frontend/src/utils/bbcode.ts` `parseBBCode` does not parse input over `BBCODE_MAX_INPUT_LENGTH` (8192 chars) or with more than `BBCODE_MAX_TAGS` (500) `[`; such text is shown with the BBCode tags stripped. Tests: `[b]`×16000 → `"x"` in < 1 s (was 7.6 s), over-long input stripped, normal BBCode still parsed, boundary at 500/501. Original row kept for the record:

`frontend/src/utils/bbcode.ts` (`parseBBCode` at `:581`) has no input length or nesting limit. For
each open tag it scans to the end and re-parses the nested content: `[b]`×16000 renders in 7.6 s,
×4000 in 0.5 s (measured at `9790743`, the parser is unchanged in this respect). The content is
frozen, so this is low risk. Fix: cap the input (e.g. 8 KB) and the depth (e.g. 20), falling back
to plain text.

### ~~LOGIC-27: nested links in the root album list~~

**CLOSED, verified 2026-10-25 (Sprint 05 T-03):** `parseBBCode` has a `links` option (default true); `RootAlbumListBlock.tsx` passes `links: false` for the title and description (inside the block `<Link>`) and for subalbum titles (inside their own links), so `[url]` renders as text there. Per the design note (20260126-1300), the description's URL is shown as the separate website link outside the block link; it now falls back to the description when the summary has no URL, so no link is lost. Tests: no `a a` in the block; description text kept, its URL only outside the block link; `links:false` vs default in `bbcode.test.tsx`. The old test that asserted an anchor inside the description (pre-dating the block link) was updated. Original row kept for the record:

`components/RootAlbumListBlock/RootAlbumListBlock.tsx:105-132`: the album description is rendered
with `parseBBCodeDecoded` **inside** the block-level `<Link>`, so any `[url]` in a description
gives `<a>` inside `<a>`. That is invalid HTML: the click goes to the inner link or the outer one
depending on the browser, and it triggers React hydration warnings. Fix: render the description
outside the link, or strip links (`[url]` → text) in this view.

### ~~SEC-16: `url("…")` escaping in the album block is incomplete~~

**CLOSED, verified 2026-10-25 (Sprint 05 T-04):** new `frontend/src/utils/cssUrl.ts` escapes backslash (first), double quote and CR/LF/FF (CSS hex escapes) before wrapping in `url("…")`; `RootAlbumListBlock.tsx` uses it. Since T-01 the highlight URL is also percent-encoded per segment, which already removes `"`, `\\` and newlines from file names. Tests `cssUrl.test.ts` (quote-breakout, newlines, jsdom parse does not pick up an injected declaration). Original row kept for the record:

`RootAlbumListBlock.tsx:87` escapes only `"`: `url("${highlightImageUrl.replace(/"/g, '\\"')}")`.
A path containing `\"` or a newline breaks out of `url()`. It needs a crafted Gallery 2 filename,
and a strict CSP blocks external images, so this is low risk. Fix: `encodeURI` the path (or
`CSS.escape`), or pass it as a CSS custom property.

### ~~LOGIC-28: album named `image` with a numeric child is unreachable~~

**CLOSED, verified 2026-10-25 (Sprint 05 T-05):** `frontend/src/pages/PathResolverPage.tsx` looks the full path up in the path index first; only if no album has that path is `/…/image/<id>` read as an image. Tests: `/fester/image/2005` with an album at that path → album 12; without → image 2005 of `/fester`; the out-of-range-id test now expects exactly one lookup (the full path). The index is cached (PERF-02), so the extra lookup costs no request. Original row kept for the record:

`pages/PathResolverPage.tsx:16,39`: `IMAGE_PATH_RE = /\/image\/(\d+)$/` is checked before the
path index, so `/x/image/2005` (album "image", sub-album "2005") is read as image 2005 in album
`/x`. Fix: look up the full path in `pathIndex` first; use the image regex only if that misses.

### ~~LOGIC-30: thumbnails are always JPEG but keep the source extension~~

**CLOSED, verified 2026-10-25 (Sprint 05 T-06):** `thumbnailFileName(prefix, name)` in `backend/pathResolution.ts` and (same rule) `frontend/src/utils/imageUrl.ts`: JPEG sources keep their name (`t__photo.jpg`, so existing thumbnails stay valid), other sources get `.jpg` appended (`t__anim.gif.jpg`), which also prevents `a.png`/`a.jpg` colliding. Used for the generated file (`buildPathsFromPathComponent`), backend verification URLs and frontend thumbnail URLs. Thumbnails stay JPEG (PNG transparency on a JPEG background, GIF first frame): keeping alpha/animation would be a format change, not done. Tests both sides. Original row kept for the record:

`backend/generateThumbnail.ts:69` `.jpeg(...)` is used for every source, while the destination
keeps the original name (`t__photo.png`, `t__anim.gif`). PNG transparency turns black, GIF
animation is lost, and the server sends `image/png` for JPEG bytes (browsers sniff it, but
`nosniff` plus a strict MIME check can break it). Fix: write `.jpg` thumbnails and record the path,
or keep the format (`.png()`/`.webp()` for alpha).

### ~~HYGIENE-01: repo and package tidy-up~~

**CLOSED, verified 2026-10-25 (Sprint 05 T-09):** removed the root `package-lock.json` stub, `report_fail_20260130.md` (4.6 MB) and the empty `report_20260130.md`; `.gitignore` adds `report_*.md`, `deviation-report_*.md` (the backend writes these to the root) and `frontend/coverage`. The `public/` extras no longer ship since BUILD-02's allowlist (`check:dist`), so they stay where the backend and docs expect them. Backend `typescript` declared since Sprint 04 T-08. `"engines": { "node": ">=22.23.4" }` in both `package.json`s (the first 22.x with the Brotli fix, SEC-18). README "How" now has install/extract, build, deploy and release-check steps. Original row kept for the record:

- Delete the root `package-lock.json` stub (97 bytes, there is no root `package.json`),
  `report_fail_20260130.md` (4.6 MB) and the empty `report_20260130.md`. Add `report_*.md` and
  `frontend/coverage` to `.gitignore`.
- `frontend/public/` still ships `*.example*`, `image-config.json` (frontend never reads it) and
  `IMAGES-LOCAL.md` into `dist/`: move them out of `public/`.
- Backend: add `typescript` to `devDependencies` (today it arrives only as ts-node's peer).
  Add `"engines": { "node": ">=22" }` to both `package.json`s.
- README: add `npm ci` in both folders and the frontend build/deploy steps (the current README
  only shows the backend run).

## Pruned 2026-10-25 (Sprint 04): 3 rows

### ~~DOCS-01: README links to `__docs/`, which is not in the repository (operator, 2026-10-25; before deploy)~~

**CLOSED, verified 2026-10-25 (Sprint 04 T-11):** `README.md` Browser Support paragraph rephrased to stand on its own (the `__docs/browser-support.md` link removed; the graceful-degradation sentence now gives the concrete case). `frontend/docs/architecture.md`: all 12 `../__docs/` links replaced with links that exist (Backend Usage guide, `backend/index.ts`, `types.ts`, `sqlUtils.ts`, README; all checked); "React 18+" → React 19. `docs/orig-page/README.md` and `theme.css` say the screenshots and site capture are kept outside the repository. `grep __docs` over README, CLAUDE.md, frontend/docs, docs/orig-page: none. Left as they are: 4 historical `docs/dev-notes/` files (session notes, not user docs). Original row kept for the record:

`README.md` ("Browser Support") points to [`__docs/browser-support.md`](__docs/browser-support.md);
`__docs` is git-ignored (`.gitignore`) and private, so the link is dead for anyone else. Rephrase
the paragraph so it stands on its own and remove the reference (check the rest of the README and
`frontend/docs/` for other `__docs` links at the same time).
_Found 2026-10-25: also `frontend/docs/architecture.md` (10 links to `../__docs/architecture.md`, `data-flow.md`, `types.md`, `overview.md`), `docs/orig-page/README.md`, and 4 files in `docs/dev-notes/` (historical notes; decide whether to leave them)._

### ~~SEC-18: no Brotli decoder vulnerable to CVE-2026-111497 is shipped or used (operator, 2026-10-25)~~

**CLOSED for the repository, verified 2026-10-25 (Sprint 04 T-10):** `scripts/check-brotli.mjs` (exit 1 on a finding) checks and prints each item:
1. Node v22.23.4: the fixed 22.x release (sweep doc: ≥ 22.23.4 / 24.22.1 / 26.12.1); `process.versions.brotli` stays `1.1.0`, as expected for the backport.
2. sharp-libvips 1.3.4 (linux-x64, linuxmusl-x64): no brotli in `versions.json`; its build script builds FreeType with `-Dbrotli=disabled` (`build/posix.sh` at tag v1.3.4, line 255). The `WOFF2` string in `libvips-cpp.so` is a format name, there is no decoder.
3. No brotli npm package in either lockfile; since T-09 size-limit no longer pulls puppeteer/Chrome.
4. `frontend/dist`: 28 files, no `.br`, no `.wasm`, no Brotli decoder in the JS.
5. lanbilder2: `libbrotli1 1.1.0-2+deb13u1` (fixed). Node, nginx and cloudflared are not installed there yet: rerun the script on lanbilder2 after they are.
**Finding outside the repo:** this dev/build machine has `libbrotli1 1.1.0-2+b7` (< `1.1.0-2+deb13u1`; apt candidate is the same, so its package lists are stale): needs `apt-get update && apt-get install --only-upgrade libbrotli1` by someone with root. Node does not use the system library, so the build output is unaffected; curl and other system tools on this host are.
Original row kept for the record:

CVE-2026-111497 is in Google's C Brotli decoder 1.0.3–1.2.0 (fixed 1.0.10, 1.1.1, 1.2.1); see
`/srv/share/brotli-cve-2026-111497-phetast.md`. Neither lockfile has a brotli npm package today
(no `node_modules/*brotli*` in either `package-lock.json`), so the decoder can only come in
through the runtimes and native libraries. Check each place and record the version:
1. **Node.js** used for the backend run and the build (bundles brotli; `process.versions.brotli`):
   must be a release with the fix. Note: Node 22.23.4 here reports `process.versions.brotli` = `1.1.0`,
   so the version string alone does not prove the fix (Node may backport without bumping it):
   confirm against the Node security release notes for CVE-2026-111497.
2. **sharp/libvips bundle** (`@img/sharp-libvips-*`, `versions.json`): libvips, libheif, librsvg,
   fonts/woff2 — confirm whether any of them links or bundles brotli, and its version after DEPS-01.
   _2026-10-25 (Sprint 02 T-04): sharp 0.35.5 `sharp.versions` lists no brotli (aom, archive, cairo, cgif, exif, expat, ffi, fontconfig, freetype 2.14.3, fribidi, glib, harfbuzz, heif, highway, imagequant, lcms, mozjpeg, pango, pixman, png, rsvg, tiff, uhdr, vips, webp, xml2, zlib-ng). Still to check: whether the bundled freetype was built with WOFF2 (brotli) — `strings`/`ldd` on `libvips-cpp.so`._
3. **Build and dev tools** that decompress (Vite's compressed-size report, size-limit, puppeteer's
   Chrome download): Node's zlib, so item 1 covers them; list anything that bundles its own copy.
4. **The shipped `dist/`**: no WASM or JS Brotli decoder in the bundle (grep the build output), and
   no `.br` files that need a server-side decoder.
5. **Serving host (lanbilder2)**: nginx serves static files, and the Brotli *encoder* module is fine.
   Confirm `libbrotli1` is Debian 13's fixed `1.1.0-2+deb13u1` or newer, and that cloudflared/curl
   on the host link a fixed version.

Done = each item has a recorded version that is fixed, or proof that no decoder is present. Add a
check script (e.g. `scripts/check-brotli.mjs`) that prints `process.versions.brotli` and greps
`dist/` and the lockfiles, so the release checklist can rerun it.

### ~~BUILD-04: `size-limit` patterns don't match the build~~

**CLOSED, verified 2026-10-25 (Sprint 04 T-09):** `frontend/package.json` `size-limit`: one entry per real chunk name (initial load = `index-*` + `rolldown-runtime-*` + `react-vendor-*` + `vendor-*`, `Lightbox-*`, 5 route chunks, total). `@size-limit/preset-app` (which adds the puppeteer/Chrome timing step) replaced by `@size-limit/file`. `npx size-limit` exits 0: initial 120.95 KB, Lightbox 4.9 KB, routes 0.8–4.2 KB, total 147.2 KB (brotli). Original row kept for the record:

`frontend/package.json:9-24`: `dist/assets/js/lightbox*.js` matches no file (Vite names it
`Lightbox-<hash>.js`, and the case differs), and `*-*.js` matches every chunk and size-limit adds
them up (118 KB brotli vs the 50 KB "per chunk" limit). The check fails because of the globs, not
the bundle. Fix the globs (one entry per named chunk). Note: `size-limit` starts headless Chrome
(puppeteer) for its timing step. Run it with `--why`/without the time plugin, or only in CI.

## Pruned 2026-10-25 (Sprint 03): 5 rows

### ~~LOGIC-14: image search results link to a "Legacy Route Not Supported" page~~

**CLOSED, verified 2026-10-25 (Sprint 03 T-09):** `frontend/src/pages/SearchResultsPage.tsx` links image results to `/album/${parentId}/image/${id}` (legacy `/image/:id` only if an item had no `parentId`, which the backend always sets). Test: photo result with `parentId: 55` → `href="/album/55/image/2"`. Still latent until photos are indexed. Original row kept for the record:

**Partly confirms list item 8 — the dead end is real, but it is unreachable today, so this is latent, not live.**

`frontend/src/pages/SearchResultsPage.tsx:219` builds `<Link to={`/image/${image.id}`}>` for
every `GalleryPhotoItem` — compare the album branch at `:160`, which correctly uses
`album.path`. The route exists (`App.tsx:60`), so it is not a 404; it resolves to an explicit
dead end. `ImageDetailPage.tsx:53-55` sets `albumId: null` for the legacy `:id` param and
`:172-186` renders "Legacy Route Not Supported — The legacy image route requires album
context", with only a "Go to Home" button. No album data loads, no lightbox renders.

"Every image search result leads to a dead end" overstates it only because **there are no
image search results**: all 1,389 entries in `public/data/search/index.json` are
`GalleryAlbumItem` (0 photos), so the Images section at `:203` never renders. The whole
Images UI and the `GalleryPhotoItem` type already ship, though, so this breaks the day
photos are indexed.

Fix: `SearchIndexItem` already carries `parentId` (`searchIndex.ts:46-63`) — the correct
`/album/${parentId}/image/${image.id}` is constructible from data on hand and simply is not
constructed. Do that, and fix it before indexing photos.

### ~~LOGIC-19: zoom limit is ~2500% instead of 400%~~

**CLOSED, verified 2026-10-25 (Sprint 03 T-07):** `frontend/src/hooks/useImageZoom.ts` `maxZoom = ZOOM_MAX` (400; zoom is relative to the fitted image). New test with container dimensions (4000×3000 in 1000×750, 50 zoom-ins → 400, `canZoomIn` false) fails on the old code (checked) and passes now. Original row kept for the record:

`hooks/useImageZoom.ts:121-128`: `fitZoom = Math.min(scaleX, scaleY) * 100` with scales that are
already percentages, then `Math.max(fitZoom, ZOOM_MAX)`. A 4000 px image in a 1000 px container
allows 2500%. Fix: `maxZoom = ZOOM_MAX`, or the ratio without `* 100`.

### ~~LOGIC-25: stored sort value is not validated~~

**CLOSED, verified 2026-10-25 (Sprint 03 T-08):** `frontend/src/hooks/useSort.ts` returns the stored option only if `isSortOption()` (the 7 known values), else `order-asc`. Tests: stored `5`, `{}`, `"colour-asc"`, `null` → default. Original row kept for the record:

`hooks/useSort.ts:68-72` passes whatever `useLocalStorage` parses straight through, and
`utils/sorting.ts:217` calls `sortOption.split('-')`. A stored non-string (`5`, `{}`) throws and
takes down the page. A string that is not a known option silently sorts nothing. Fix: validate
against the `SortOption` list and fall back to `DEFAULT_SORT_OPTION`, as `ThemeContext` already does.

### ~~LOGIC-26: thumbnail object URL revoked while it is displayed~~

**CLOSED, verified 2026-10-25 (Sprint 03 T-10):** `frontend/src/hooks/useProgressiveImage.ts`: the thumbnail effect's cleanup no longer revokes (it re-runs on every `state` change); the image-change and unmount effects revoke, and a second fetch for the same image releases the first URL. Test: after `thumbnail-loaded` the shown `blob:` URL is not revoked and is still returned; on unmount it is. Fails on the old code (checked). Original row kept for the record:

`hooks/useProgressiveImage.ts:224-232`: the thumbnail effect has `state` in its dependencies, and
its cleanup revokes `thumbnailObjectUrlRef.current`. `setState('thumbnail-loaded')` (`:221`)
re-runs the effect, so the cleanup revokes the URL the `<img>` is showing. It works today only
because the browser keeps the decoded pixels; any re-mount or `src` re-assignment shows a broken
image. Fix: revoke only on image change or unmount, not on state change (LOGIC-02 added the
cleanup, but it is too eager).

### ~~LOGIC-29: Swedish name sort is wrong~~

**CLOSED, verified 2026-10-25 (Sprint 03 T-08):** `frontend/src/utils/sorting.ts` `sortByName` compares with a module-level `Intl.Collator('sv', { sensitivity: 'base' })`. Test: apa, Zebra, Ål, Åsna, Ärta, Ödla (asc and desc). Original row kept for the record:

`utils/sorting.ts:66-75` compares `toLowerCase()` strings with `<`/`>` (code point order):
ä (U+00E4) < å (U+00E5) < ö, but Swedish order is å, ä, ö, and accented letters sort after z
inconsistently. Fix: `aTitle.localeCompare(bTitle, 'sv', { sensitivity: 'base' })`, or an
`Intl.Collator('sv')` created once.

## Pruned 2026-10-25 (FUTURE rows added (no sprint end)): 4 rows

### ~~PERF-03: the image cache is wiped and fetches aborted on every lightbox step~~

**CLOSED, verified 2026-10-25 (Sprint 03 T-03):** new `frontend/src/utils/viewKey.ts` `getViewKey(pathname)` drops a trailing `/image/<id>`; `Layout.tsx` clears the image cache and `ViewAbortContext.tsx` renews/aborts its controller only when the view key (or search) changes, not on every lightbox step (and not on opening the lightbox from its album). Tests: `viewKey.test.ts`, ViewAbortContext (image → image keeps the signal, other album aborts), Layout (cache kept between images, cleared for another album). Full vitest 1448/1448. Original row kept for the record:

`components/Layout/Layout.tsx:48-55` runs `getImageCache().clear()` on every `pathname`/`key`
change, and `ViewAbortContext` aborts its controller on every `pathname` change. Each lightbox
next/previous changes the path, so the neighbours that `useImagePreload` just fetched are aborted
or revoked. Fix: don't clear or abort when only the image id changes within the same album.

### ~~LOGIC-16: the lightbox ignores the grid's sort and filters~~

**CLOSED, verified 2026-10-25 (Sprint 03 T-04):** new `frontend/src/utils/visibleImages.ts` `getVisibleImages(items, criteria, sortOption)` (images only → `applyFilters` → `sortItems`) is used by both `ImageGrid.tsx` and `ImageDetailPage.tsx` (with `useFilter()` + `useSort('images')`), so the lightbox list, next/previous and "N of M" match the grid. Tests: `visibleImages.test.ts` (JSON order, date/name sort, filter). Original row kept for the record:

`pages/ImageDetailPage.tsx:83` builds the lightbox list as `albumData.filter(isImage)`, in raw JSON
order. To reproduce: sort by date descending, open the 3rd thumbnail, press →. You get the next
image in JSON order, and "N of M" counts images the filter hid. Fix: build the list with the same
`applyFilters` + sort the grid uses (`useSort('images')`, `FilterContext`).

### ~~LOGIC-17: closing the lightbox pushes history; album scroll position is lost~~

**CLOSED, verified 2026-10-25 (Sprint 03 T-05):** opening an image from the album (`AlbumDetail.tsx` `handleImageClick`, and `useLightbox.openLightbox`) navigates with state `{ fromAlbum: true }` and remembers `window.scrollY` per album path (`utils/albumScroll.ts`, sessionStorage, guarded); next/previous keep that state; `closeLightbox` goes `navigate(-1)` when it is set, else replaces the image entry with the album. `AlbumDetail` restores the remembered position on a POP once its data is shown. Tests: `useLightbox.test.tsx` (close → POP to album; next then close → POP; deep link → REPLACE), `albumScroll.test.ts`, `AlbumDetail.test.tsx` (restore on POP, click remembers + state). Not done: scroll-to-top on forward navigation (not in the row's fix). Original row kept for the record:

`hooks/useLightbox.ts:196-197`: `closeLightbox` calls `navigate(pathForAlbum(), { replace: false })`.
History becomes [album, image, album], so Back reopens the lightbox. The album page is unmounted
while the image is open. `useScrollPosition` only saves (its own doc comment, lines 6 and 15, leaves
restore to "React Router/browser"), but `HashRouter` has no `<ScrollRestoration>`, so nothing
restores it. Closing lands at an arbitrary spot in a 500-image album. Fix: `navigate(-1)` when the
lightbox was opened from the album (track it in location state), otherwise `replace: true`. Restore
the saved scroll position on album mount.

### ~~LOGIC-18: date filter can't be enabled, and would hide everything~~

**CLOSED, verified 2026-10-25 (Sprint 03 T-06):** `DateRangeFilter.tsx` keeps both input values in local state and builds the range with `dateInputsToRange` (local start of day … last ms of the end day; one-sided with `DATE_RANGE_OPEN_START`/`_END`; reversed dates swapped). `filterUtils.ts` `matchesDateRange` compares `item.timestamp * 1000` (items are Unix seconds, ranges ms). `FilterBadges` shows "from …"/"until …" for one-sided ranges. Tests rewritten: the old ones encoded the bug ("does not create dateRange when only start date is set", ms item timestamps in 5 fixture files); new ones cover start only, end only, both with inclusive end, reversed, and seconds timestamps. Full vitest 1461/1461. Original row kept for the record:

- **Can't be enabled:** `components/FilterPanel/DateRangeFilter.tsx:105-140` sets
  `dateRange = undefined` when only one date is set ("Only start date provided, don't create
  dateRange yet"). The inputs are controlled by `criteria.dateRange`, so the first date clears
  itself and the second can never be entered.
- **Would hide everything:** `dateStringToTimestamp` (`:73`) returns `getTime()` (milliseconds).
  `utils/filterUtils.ts` `matchesDateRange` compares that with `item.timestamp`, which is Unix
  **seconds** (`Lightbox.tsx:341` multiplies by 1000). Every item would fail the filter.
- **End date:** it is start-of-day, so the last day is excluded.

Fix: keep both input values in local state, store seconds, and make `end` inclusive (end of day).

## Pruned 2026-10-25 (catch-up after Sprints 01–02 + S03 T-01..T-02): 18 rows

### ~~BUILD-02: the build copies the whole image tree into `dist/` (and currently just fails)~~

**CLOSED, verified 2026-10-25 (Sprint 01 T-05):** `frontend/vite.config.ts` sets `build.copyPublicDir: false` and emits only `PUBLIC_FILES_TO_SHIP` (`album-themes.json`, the one public file the app fetches, `albumThemesConfig.ts:163`). Tested with a `public/g2data` symlink to a 1 MB scratch tree: old config → `dist/g2data/albums/a/x.jpg` + 6 example/config files; new config → `dist/` = `index.html`, `album-themes.json`, `assets/`, `stats.html` (T-06). New `npm run check:dist` (`frontend/scripts/check-dist.mjs`) fails on images or `g2data/` in `dist/`. Docs: 06-building-deployment.md, 08-local-images.md, public/IMAGES-LOCAL.md. The `frontend/public/data/` copy noted below does not exist in this checkout. Original row kept for the record:

**Confirms list item 4.**

`frontend/vite.config.ts` sets neither `publicDir` nor `build.copyPublicDir`, so Vite
defaults to copying all of `frontend/public/` — which is where the docs tell you to put the
images: `frontend/docs/user-guides/06-building-deployment.md:123` ("Copy or symlink your
image tree so paths match the JSON data"), `08-local-images.md:3`, `public/IMAGES-LOCAL.md:3`.
`frontend/public/g2data` is a symlink here, and Vite's `copyDir` uses `fs.statSync` (not
`lstatSync`), so it follows the link and byte-copies every file.

The only exclusion in the config is dev-server-only and has no effect on `vite build`:

```ts
// vite.config.ts:85-88
watch: { ignored: ['**/public/g2data/**'] },
```

Verified by running the build to a scratch outDir:

```
error during build:
ENOENT: no such file or directory, stat '/workspace/frontend/public/g2data'
    at copyDir (vite/dist/node/chunks/dep-BK3b2jBa.js:17094:30)
    at prepareOutDir (...:65764:7)
```

So on this machine (symlink target `/mnt/h/...` not mounted) the build **fails outright** —
a second, independent blocker from BUILD-01. On a machine where the target *is* mounted, it
instead succeeds and writes the full image tree into `dist/`, then `emptyDir` deletes it on
the next build.

Fix: set `build.copyPublicDir: false` and copy only the small static files
(`album-themes.json`, `image-config.json`, `data/`) deliberately, or move `g2data` out of
`public/` and serve it alongside `dist/` at deploy time. Note `frontend/public/data/` is a
second full copy of the 1,397 root `data/*.json` files — fold that into the same decision.

---

### ~~LOGIC-11: blank album titles make the parent album unreachable~~

**CLOSED, verified 2026-10-25 (Sprint 02 T-02 + T-03):** T-02 below; T-03: `backend/index.ts` computes each child album's segment **once**, in the parent, in list order (`childPathByAlbumId`), and passes it down as `ownPath` (the shared `usedSegmentsByParentId` map and the second computation are gone), so the index key and the emitted link are the same string. After extraction `findPathIndexProblems` (`pathSegments.ts`) checks that every emitted link resolves to its own album and no album has two paths; problems are listed and the run exits 1. Fixture tests in `pathSegments.test.ts` (self-link, wrong sibling, duplicate-named siblings deterministic). Not re-run against the real DB (none here): the 6/7 counts are not re-measured; see TEST-03. Original row kept for the record:

**PARTLY CLOSED 2026-10-25 (Sprint 02 T-02):** `backend/pathSegments.ts` `getSegmentForAlbum` now maps segments that clean to `''`, `.` or `..` to `album_<id>` (`fallbackSegment`), and disambiguation loops until unique (`a`, `a--3`, `a` → `a--3--2`); `addToPathIndex` throws on a path that already belongs to another album instead of overwriting (`index.ts:301`). Tests in `pathSegments.test.ts`. Still open: the segment is computed twice (index key vs emitted child link) — Sprint 02 T-03.

**Confirms list item 9 (empty-title half); the duplicate-title half has a different, subtler cause.**

**Empty titles — confirmed.** `backend/pathSegments.ts:50-54`:

```ts
export function appendSegment(parentPath: string, segment: string): string {
  const base = parentPath === '' || parentPath === '/' ? '' : parentPath.replace(/\/+$/, '');
  if (!segment) return base || '/';        // collapses to the PARENT's path
  return base ? `${base}/${segment}` : `/${segment}`;
}
```

There is no id fallback for an empty segment, and the index insertion has no collision
guard — `backend/index.ts:301` is a bare `pathIndex.set(currentPath, root)`, and the
Map→object flattening at `:728-731` is equally unguarded. So a blank-titled child
overwrites its parent's entry. The frontend has the same hole (`albumPath.ts:69-71`,
`:113-125`, plus `normalizePathForLookup` in `dataLoader.ts:506-509` stripping the trailing
slash back to the parent path).

This is live in the committed data, not hypothetical:

- `/demoparties/birdie/birdie_18/dinet` → 508065, a *child* of 507876. Album **507876 is in
  the path index under no key at all** and `data/507876.json` is unreachable.
- `/dreamhack/dreamhack_summer_08/deltagare/whistler` → 510711 (`title: ""`), a child of
  510709. Album **510709 is unreachable**, taking its "Söndag till tisdag" subalbum with it.

**Duplicate titles — partly confirmed.** `getSegmentForAlbum` *does* de-duplicate with a
`--id` suffix (`pathSegments.ts:23-35`), so the map itself never silently overwrites. The
bug is that the suffix is computed **twice, independently**, and the two computations
disagree:

| | index key (`index.ts:287-299`) | emitted child link (`index.ts:389-401`) |
|---|---|---|
| used-segment Set | per-parent, shared across recursion | fresh local `Set` per album |
| null-title fallback | `` `Album ${root}` `` → `album_71175` | raw `child.title` → `''` |
| membership | only children that recursed (`:314`) | all album children |
| ordering | inside concurrent `Promise.all` (`:387`) — scheduling-dependent | deterministic array order |

A cross-check of all 1,388 index entries against every emitted child link found **6 child
links that do not resolve to their own album** (two of them self-links back to the parent,
e.g. `/demoparties/birdie/birdie_16/dinet` → 71173) and **7 album JSON files reachable by
no path at all** (`99283, 362248, 375894, 507876, 510709, 564586, 565620`).

Fix: fall back to the album id when a segment normalizes empty; make the index insertion
assert on collision rather than overwrite; and compute each album's segment **once**,
threading the result to both the index key and the emitted link instead of re-deriving it.
Add a post-extraction invariant check that every album id appears in the index exactly once
and every emitted link resolves to its own album — the 6/7 figures above make a good
regression fixture.

### ~~SEC-13: a 12-character shared search link locks the visitor's tab~~

**CLOSED, verified 2026-10-25 (Sprint 01 T-07):** `frontend/src/utils/searchUtils.ts` `matchSubsequence` is now a linear two-pointer scan (no `new RegExp` left in the app's search path); `MAX_SEARCH_QUERY_LENGTH = 32`, also `maxLength` on the SearchBar input. The 2000-char combined cap is gone (it only existed for the regex and made descriptions over ~1950 chars unsearchable). Tests: 1000 × `eeeeeeeeeezz` against a 1,100-char Swedish text < 500 ms; 500 random cases give the same indices as the old lazy regex. Moving `search()` off the main thread was not needed for this and is not done. Original row kept for the record:

**Confirms list item 7's impact, but the stated mechanism is wrong — and the real one is harder to spot.**

The query **is** escaped. `frontend/src/utils/searchUtils.ts:86-90` is the only `new RegExp`
in the app:

```ts
const escapedChars = trimmedQuery.split('').map(escapeRegex).join('.*?');
const regexPattern = new RegExp(escapedChars, 'i');
```

No attacker-controlled metacharacter survives, and no invalid-regex throw is reachable. So
"builds a regular expression from the query" is not the hazard — **`.*?` between every
character is.** `e.*?e.*?e...` is the textbook exponential-backtracking shape, built from
input that is entirely innocuous-looking.

The existing guards (`searchUtils.ts:77` query ≤ 50 chars, `:80` query + text ≤ 2000) do
apply on the URL path, but are nowhere near tight enough. Measured against the real shipped
index (a 934-char description containing 63 `e`), for a **single** description:

| query | length | time |
|---|---|---|
| `eeeeeeeeeezz` | 12 | 2.9 s |
| `eeeeeeeeeeeeeezz` | 16 | 9.3 s |
| `e`×24 + `zz` | 26 | 11.5 s |

`search()` is synchronous and loops all 1,389 items (`searchIndex.ts:152-154`), and
`SearchResultsPage.tsx:65-67` runs it from the `q` URL param in a `useEffect` **on page
load**. With `q=eeeeeeeeeezz` the first 40 items did not finish in 115 s; a full search is
hours of blocked main thread. `SearchHighlight` (`searchHighlight.ts:68`) re-enters the same
function per rendered result.

Fix: replace the regex subsequence match with a linear two-pointer scan (same semantics, no
backtracking) — this is the real fix and it is small. Then additionally cap the query hard
(≤ 32 chars, plus a `maxLength` on the `SearchBar` input, which has none today) and
consider moving `search()` off the main thread.

### ~~BUILD-03: production builds ship source maps and a bundle report~~

**CLOSED, verified 2026-10-25 (Sprint 01 T-06):** `frontend/vite.config.ts` is now `defineConfig(({ mode }) => …)`: `sourcemap: mode === 'analyze'` and the visualizer is only added for `mode === 'analyze'`; `build:analyze` = `vite build --mode analyze` (explicit mode, as the row advised, not `production`). `npm run build` → `dist/` 27 files, 487 KB (was 3.4 MB), no `*.map`, no `stats.html`, no `sourceMappingURL`; `build:analyze` still writes both, and `check:dist` now fails on them. Original row kept for the record:

**Confirms list item 10.**

`frontend/vite.config.ts:92` — `sourcemap: true`, unconditional, so full `.map` files for
every chunk and stylesheet land in `dist/assets/` and the original TypeScript is
reconstructable from a deploy.

`vite.config.ts:61-66` — the visualizer sits in the top-level `plugins` array with no
gating at all (no mode check, no env check, no conditional spread), writing
`./dist/stats.html` via its own `fs.writeFile`, i.e. a publicly reachable
bundle-composition report inside the artifact.

One subtlety worth recording so nobody "fixes" this the wrong way: `"build": "tsc && vite build"`
and `"build:analyze": "vite build --mode production"` are **functionally identical** —
`vite build` already defaults to mode `production` (`resolveConfig(inlineConfig, "build", "production", "production")`).
Gating the visualizer on `mode === 'production'` would therefore change nothing. Gate on an
explicit flag (e.g. `process.env.ANALYZE`) and give `build:analyze` that flag.

---

### ~~PERF-01: album grids download every full-size original~~

**CLOSED, verified 2026-10-25 (Sprint 03 T-01):** `useProgressiveImage(image, useThumbnail, { loadFull, enabled })`: `loadFull: false` stops after the thumbnail, `enabled: false` fetches nothing. `ImageThumbnail.tsx` passes `loadFull: !useThumbnail` and `enabled: shouldLoad` (lazy-load flag), and in grid mode never renders the full `<img>`; the thumbnail carries the alt text. Lightbox unchanged (defaults). Tests: hook (`loadFull:false` → only `t__` fetched; `enabled:false` → no fetch until enabled; default still loads full) and component (thumbnail src, hook options before/after intersection). The old test "renders with thumbnail URL when useThumbnail is true" asserted the full-size URL, i.e. the bug; corrected. Full vitest 1439/1439. Original row kept for the record:

**Confirms list item 3, at the cited line.**

`frontend/src/components/ImageThumbnail/ImageThumbnail.tsx:124`:

```ts
const progressiveImage = useProgressiveImage(image, true);
```

Called at the top of the component body — not gated on `shouldLoad`, not on hover, not on
the lightbox, second argument hard-coded `true`. It also **ignores the `useThumbnail`
prop** entirely (that prop only feeds `getAspectRatioWithFallback` at `:130`), so
`ImageGrid.tsx:115` passing `useThumbnail={true}` has no effect on what is fetched.

The IntersectionObserver gates only JSX (`:266`, `:302`), and even that gate opens after an
unconditional 300 ms fallback (`:161-229`). The hook then fetches **both** sizes in
sequence: thumbnail at `useProgressiveImage.ts:164`, then the full-size original at `:253`
as soon as `state === 'thumbnail-loaded'` — which the thumbnail path always sets.

So a card merely mounted in the grid (VirtualGrid mounts visible rows + 200px +
`overscan={50}`, `VirtualGrid.tsx:138-139`) pulls `/g2data/albums/.../photo.jpg` down the
wire and into a blob. Tens to hundreds of MB per album page view, repeated in blob memory,
on mobile data too.

Fix: fetch the full-size image only for the lightbox / image-detail view. Honour
`useThumbnail`, and gate the hook's second argument on actual need rather than `true`.

### ~~LOGIC-12: a thumbnail failure deletes the photo from its album, permanently~~

**CLOSED, verified 2026-10-25 (Sprint 02 T-05):** `backend/generateThumbnail.ts`: `failOn: 'truncated'` (probe: "2 extraneous bytes before marker 0xda" fails at `'warning'`, passes at `'truncated'`; a truncated JPEG fails at both); output written to `<dest>.tmp-<pid>` and renamed, temp removed on failure; skip only when the thumbnail is non-empty and not older than the source. `backend/index.ts`: an `'invalid'` result or a thrown error keeps the photo (warns "photo kept"), so `descendantImageCounts` stay right; summary says "failed (photo kept without thumbnail)". Tests in `generateThumbnail.test.ts`: extraneous-bytes JPEG → generated; truncated → invalid twice, no dest, no temp file; 0-byte and stale thumbnails regenerated. Follow-up, not done: the frontend builds the thumbnail URL from `urlPath`, so a kept photo without thumbnail shows the grid's error state (lightbox works). Original row kept for the record:

**Confirms list item 5a and 5c; the run-to-run behaviour is worse than reported.**

**Over-strict decode (5c, confirmed).** `backend/generateThumbnail.ts:67` passes
`{ failOnError: true }`, which `sharp/lib/input.js:80-86` maps to `failOn: 'warning'` — the
*least* tolerant level. Any recoverable libjpeg warning (premature EOF, extraneous bytes,
bad Huffman code) throws, discarding an image libvips had already decoded fine.

**And the caller drops the photo, rather than keeping it thumbnail-less.** `backend/index.ts:355-372`:

```ts
} else if (result === 'invalid') {
    console.warn(`Invalid/corrupted image excluded: ${sourcePath}`);
    thumbnailContext.excludedCount++;
    return null;
}
```

Those nulls are stripped at `index.ts:386` and never reach `childrenForFile`
(`:544`, written `:550-553`). The photo vanishes from the album entirely — title,
description, full-size link and all. The `'missing'` branch two lines up proves the gentler
option was understood: a missing source only warns and keeps the child.

**Zero-byte / truncated leftovers (5a, partly confirmed — and it flip-flops).** The skip
check is existence-only, `generateThumbnail.ts:50-55`:

```ts
await fs.access(destPath);
return 'skipped';
```

No `stat`, no `size > 0`, no mtime comparison. `.toFile(destPath)` writes the destination
in place with no temp-and-rename and no `unlink` in the catch (`:71-73`). Metadata-level
corruption aborts before the file is created, but a **mid-decode** failure — the common
"slightly corrupt old JPEG" case — leaves a truncated or zero-length file behind forever.
("Truncated" is the likelier artifact than literally 0 bytes; both are invisible to an
existence check.)

The consequence is a silent flip: run 1 drops the photo from the JSON; run 2 sees the
remnant, returns `'skipped'`, and includes the photo pointing at a broken thumbnail — and
reports it in the summary (`index.ts:702-704`) as a healthy "skipped". No rerun ever repairs
it.

Aggravating: `descendantImageCounts` is computed before this filtering (`index.ts:268-269`,
consumed at `:431`, `:538-541`), so albums keep advertising photos that were dropped, and an
album whose photos are all slightly corrupt can be emptied while still showing a nonzero count.

Fix: `failOn: 'truncated'` (or `'none'`); on failure keep the child and emit it without a
thumbnail rather than `return null`; write to a temp file and rename on success, unlinking on
error; and make the skip check require `size > 0` and a newer mtime than the source.

`backend/generateThumbnail.test.ts` cannot catch any of this — its invalid fixture is the
literal string `'not an image'` (line 44), which fails at metadata level, the one case that
leaves no remnant and that fails at every `failOn` level. Needs a valid-header-but-truncated
JPEG fixture.

### ~~SEC-14: upgrade `sharp` (3 high advisories) and `mysql2`~~

**CLOSED, verified 2026-10-25 (Sprint 02 T-04):** `backend/package.json`: `sharp ^0.35.5` (libvips 8.18.7, libheif 1.23.5, librsvg 2.63.2 per `sharp.versions`), `mysql2 ^3.24.6`, `@types/node ^22.20.5`; `npm audit` in backend: **0 vulnerabilities** (was 2 high). `failOnError: true` (removed in 0.35) → `failOn: 'warning'`, the same level; the level itself is LOGIC-12. Clean `npm ci` + backend tests 10/10, tsc clean. (`npm ls` lists `@img/sharp-wasm32`/`@emnapi/runtime`/`tslib` as extraneous: optional wasm fallback that npm installs but does not match this platform; harmless.) Original row kept for the record:

**Confirms list item 6's substance; the 59 GB figure is not substantiated in-repo.**

`backend/package-lock.json:717-719` pins `sharp` exactly `0.33.5`, bundling
`@img/sharp-libvips-linux-x64@1.0.4` → **libvips 8.15.3, libheif 1.18.2, librsvg 2.58.93**
(`versions.json`). `npm audit` reports 3 high advisories, all direct:

| Advisory | Title | Affected |
|---|---|---|
| `GHSA-f88m-g3jw-g9cj` | inherited libvips vulns (CVE-2026-33327/33328/35590/35591) | `<0.35.0` |
| `GHSA-rgj7-g3m4-5g8c` | libheif heap buffer overflow (CWE-122) | `<0.35.4` |
| `GHSA-wq5f-xc86-pv6w` | librsvg use-after-free (CVE-2026-96889) | `<0.35.5` |

`fixAvailable: sharp@0.35.5`, `isSemVerMajor: true`. No CVSS vectors are published for any
of the three.

It does decode originals, not pre-made derivatives: `index.ts:340-354` calls
`generateThumbnail` for every exported photo and `generateThumbnail.ts:67-70` feeds the
on-disk original straight into `sharp()`. `backend/all-lanbilder-files.txt` lists **60,851
image paths** — the file count is real; "59 GB" appears nowhere in the repo and
`public/g2data` is unmounted locally, so treat the byte figure as unverified.

Note the existing error handling is not a mitigation: `failOnError` plus `catch { return 'invalid' }`
catches JS-level decode errors, but memory corruption in libvips/libheif/librsvg happens in
native code before any JS exception exists.

**Also found, not on the list:** `mysql2 <= 3.23.0` carries `GHSA-3f6p-5ww8-9rcr` (high,
CWE-522 — auth-plugin downgrade leaking plaintext credentials) and `GHSA-rgwj-5xj2-c3m3`
(moderate, CVSS 5.9 — decompression-bomb DoS). Non-breaking `npm audit fix`. This one
matters because `backend/config.json:5` holds a plaintext DB password next to it.

Steps: take `sharp@0.35.5` (breaking — re-check the `failOnError`→`failOn` call site, which
LOGIC-12 touches anyway, and note `autoOrient` becomes available, which LOGIC-13 wants);
`npm audit fix` for `mysql2`; re-run the backend suite.

---

### ~~LOGIC-13: EXIF-rotated portrait photos come out sideways~~

**CLOSED, verified 2026-10-25 (Sprint 02 T-06):** `backend/generateThumbnail.ts` calls `.autoOrient()` before `.resize()` (available since sharp 0.34; T-04 moved to 0.35.5). Photo `thumb_width`/`thumb_height` now come from the generated file (`readThumbnailSize`, set in `index.ts`), not the Gallery 2 derivative columns; null when there is no thumbnail. Test: an 80×40 JPEG with Orientation 6 gives a 40×80 thumbnail with no orientation tag left; without `autoOrient` the test fails (checked). The album *highlight* `thumbnailWidth/Height` (`index.ts:235`) still read the DB columns: latent, unused by the frontend. Original row kept for the record:

**Confirms list item 5b.**

The full sharp chain is `generateThumbnail.ts:67-70` — no `.rotate()`, no `withMetadata()`,
no `autoOrient` (which does not exist in sharp 0.33.5; it arrived in 0.34, so this depends
on SEC-14). Without `.rotate()` libvips ignores EXIF `Orientation`, and because
`withMetadata()` is absent the tag is stripped from the output too, so the browser cannot
compensate either. `fit: 'inside'` compounds it: a 4000x3000 portrait-tagged original is
fitted as landscape, giving a 400x300 thumbnail where 300x400 was wanted.

Separately — and unrelated to EXIF — `thumb_width`/`thumb_height` are not measured from the
generated file at all. They are read from the *legacy Gallery 2* derivative table
(`sqlUtils.ts:33-34`, surfaced at `index.ts:235-236`), so they describe a different image at
a different size than the 400x400-bounded file the frontend loads. Currently latent: those
fields appear unused for rendering (only a doc comment at `frontend/src/types/index.ts:58`),
but they will mislay the layout the moment anyone uses them for aspect-ratio reservation.

Fix: add `.rotate()` before `.resize()`, and populate the thumbnail dimensions from sharp's
own output metadata rather than the legacy DB columns.

### ~~TEST-01: 2 suites fail to load; the reported 214 failures do not reproduce~~

**CLOSED, verified 2026-10-25 (Sprint 01 T-01 + T-04):** Breadcrumbs duplicate removed (T-01); `src/test/setup.ts` now stubs `URL.createObjectURL`/`revokeObjectURL` when jsdom lacks them (T-04). Full vitest (2 forks): **81/81 files, 1432/1432 tests pass**. Original row kept for the record:

**Does not confirm the "214 of 1249 tests fail" report.** Actual state of `npx vitest run`
at `61c80e6`: **1421 passed, 0 failed, 2 suites failed to collect** (81 files, 79 passed).
No individual test fails. I could not reproduce the reported numbers in any form — they may
predate the 1,421-test fix in `ffed1f2`, or come from a different checkout. Worth asking
before anyone spends time on "tests that no longer match the code".

The two collection failures are both trivial:

1. `src/components/Breadcrumbs/Breadcrumbs.integration.test.tsx` — the BUILD-01 syntax error
   (`esbuild: Unexpected "}"` at 215:0). Fixed by the same edit.
2. `src/utils/fetchImageAsObjectUrl.test.ts:9` — `Error: revokeObjectURL does not exist`;
   `vi.spyOn(URL, 'revokeObjectURL')` at module scope, but jsdom does not provide it and
   `src/test/setup.ts` does not stub it. Add `URL.revokeObjectURL`/`createObjectURL` stubs
   to the global setup.

Because both files fail at *collection*, their tests never run — so the true total is above
1,421, and neither suite has been exercised since January.

### ~~TEST-02: backend `pathSegments.test.ts` fails on a stale expectation~~

**CLOSED, verified 2026-10-25 (Sprint 02 T-01):** decided dots stay legal (old lanbilder.se URLs contain them, e.g. `/badalan/badalan_v1.0/`; `test-vectors/nordic-path-normalization.json:24` and `frontend/src/utils/albumPath.test.ts:31` already expect `backspace_2.0`); `backend/pathSegments.test.ts:21` now expects `backspace_2.0`. `.`/`..` as whole segments are handled in LOGIC-11. New `npm test` in backend (`runTests.mjs`): 10/10 test files pass (`verifyImagePaths.test.ts` now runs in ~1 s). Original row kept for the record:

9 of 10 backend test files pass. `pathSegments.test.ts:20` asserts
`titleToSegment('Backspace 2.0') === 'backspace_2_0'`; actual is `'backspace_2.0'`.

`RE_ILLEGAL` is identical in `backend/cleanupUipath.ts:22` and
`frontend/src/utils/albumPath.ts:18` and excludes `.` in both, so backend/frontend parity
holds and this is a stale test expectation rather than a normalization bug. Decide
deliberately, though: dots are currently legal in path segments, which is worth a conscious
look alongside LOGIC-11's traversal guards. Then fix the test or the regex to match.

### ~~LOGIC-15: a failed `index.json` load leaves path URLs spinning forever~~

**CLOSED, verified 2026-10-25 (Sprint 01 T-08):** `frontend/src/pages/PathResolverPage.tsx` wraps both `resolvePathToAlbumId` calls (`resolveOrFail`); a rejection sets `loadFailed` and renders `role="alert"` "Could not load the gallery" with a Retry button (re-runs the effect via an `attempt` counter); `null` still goes to `/not-found`. Tests: `PathResolverPage.test.tsx` reject → alert → Retry → album page; image-path variant. Original row kept for the record:

`frontend/src/pages/PathResolverPage.tsx:30-66`: the async IIFE wraps only `decodeURIComponent`
in a try/catch. `resolvePathToAlbumId` → `loadPathIndex` → `loadIndex` (`dataLoader.ts:380-395`)
throws `NetworkError` on a 5xx, on a network failure or on bad JSON. That rejection is unhandled,
`resolved` stays `undefined`, and the spinner never ends. Every path-based URL (all the old
lanbilder.se album links) depends on this. Fix: catch the error and render an error state with
Retry. Treat `null` (404) as not-found, as today.

### ~~PERF-02: every path navigation re-downloads and re-parses the whole `index.json`~~

**CLOSED, verified 2026-10-25 (Sprint 03 T-02):** `frontend/src/utils/dataLoader.ts` `loadIndex()` memoises its promise (failures are not cached, so Retry refetches; `clearCache()` resets it). `PathResolverPage.tsx` no longer resets `resolved` to `undefined` on a path change, so the current page stays mounted until the new path resolves. Tests: `dataLoader.test.ts` (2 calls + resolve + loadPathIndex → 1 fetch; 500 then OK → 2 fetches), `PathResolverPage.test.tsx` (no spinner while the next path resolves). Full vitest 1442/1442. Original row kept for the record:

`loadIndex()` (`dataLoader.ts:380`) has no cache. `loadPathIndex()` (`:515`) calls it on every
resolve, and `PathResolverPage.tsx:27` runs `setResolved(undefined)` first, so the page unmounts.
Pressing → in the lightbox on a path URL shows a spinner flash, refetches the full path index
(1,388+ entries), remounts the Lightbox (zoom reset, focus jumps) and drops the neighbour preloads.
Fix: memoise the `loadIndex()` promise at module level (drop it on failure so Retry works), and keep
the previous `resolved` until the new one is ready.

### ~~LOGIC-20: `DataLoadError` imported as a type but used as a value~~

**CLOSED, verified 2026-10-25 (Sprint 01 T-03):** `frontend/src/hooks/useSiteMetadata.ts:19` is now `import { loadIndex, DataLoadError }` (value import); the 4 TS1361 errors are gone from `npm run typecheck`. Original row kept for the record:

`hooks/useSiteMetadata.ts:19` has `import { loadIndex, type DataLoadError }`, and `:65,67,97,99` use
`instanceof DataLoadError` / `new DataLoadError(...)`. esbuild drops type-only imports, so the
error path throws `ReferenceError: DataLoadError is not defined`, the site name never loads and
loading never ends. It probably also appears among BUILD-01's 87 production errors (TS1361).
Fix: a value import.

### ~~LOGIC-21: backend: one failing subtree crashes the run without cleanup~~

**CLOSED, verified 2026-10-25 (Sprint 02 T-07):** every child walk in `backend/index.ts` is wrapped in `settleSubtree` (`backend/subtreeFailures.ts`) as it starts, so the rejection is handled at once (no unhandled rejection while the parent awaits its photos); the failure (album id + message) is collected, the rest of the tree is still extracted, and the run prints "N album subtree(s) FAILED (output incomplete)" with the list and exits 1. Test `subtreeFailures.test.ts`: an immediately rejecting walk + 50 ms parent delay → no `unhandledRejection`, failure recorded and reported. Original row kept for the record:

`backend/index.ts:312-387`: the `recursivePromises` (child `main()` calls) start at `:316` but are
only awaited at `:387`, after `await Promise.all(processedChildrenRaw)` (`:338`). If a subtree
rejects while the thumbnails are still running, it is an unhandled rejection, and Node 22 exits
without running the catch/finally or writing `index.json`. Fix: `Promise.allSettled` (or attach a
handler right away), log the failing album id, and exit non-zero at the end.

### ~~LOGIC-22: backend: JSON for removed or excluded albums is never removed, and writes are not atomic~~

**CLOSED, verified 2026-10-25 (Sprint 02 T-09):** `backend/outputDir.ts` + `index.ts`: output goes to `data.new-<stamp>/`; only a run without errors (`process.exitCode !== 1`: no failed subtrees, path check OK) renames `data/` → `data.prev-<stamp>/` (kept, not deleted) and the staging dir → `data/`, then lists files the previous output had and the new one lacks. A crash or a failed run leaves `data/` unchanged. Tests `outputDir.test.ts` (first run, failed run, stale `8.json` listed and not published, previous kept). Docs: 03-backend-usage.md; `.gitignore` covers `data.new-*`/`data.prev-*`. Original row kept for the record:

`backend/index.ts:550,719,754` write in place with `fs.writeFile`; nothing deletes or reports
`data/<id>.json` files that a run did not produce. An album deleted, added to `ignoreAlbums` or
excluded by SEC-12 stays published under its old id. A crash mid-run leaves a mix of old and new
files. Fix: write to a fresh directory and swap it in at the end; list stale files (don't delete
silently; production data has a no-delete policy).

### ~~LOGIC-23: backend: non-numeric concurrency silently does nothing~~

**CLOSED, verified 2026-10-25 (Sprint 02 T-08):** `backend/configValidation.ts` `findConfigErrors` checks `rootId`, both concurrencies, `verifyTimeoutMs`, thumbnail width/height/quality are integers in range (or absent); `index.ts` stops at config load and lists every invalid field. `verifyImagePaths.ts:352` falls back to the default on a non-finite value too. Tests `configValidation.test.ts` ("x", "5", 0, 101, 2.5, -1, multiple errors). Docs: 02-configuration.md. Original row kept for the record:

`backend/index.ts:650` `Math.max(1, config.thumbnailConcurrency ?? 5)` and `verifyImagePaths.ts:352`
`Math.max(1, rawConcurrency)` give `NaN` for a string or other bad value. The semaphore never
grants, and the run exits 0 having written nothing / "0 deviations". The `Number.isFinite` guard
at `:22` only covers `ignoreAlbums`. Fix: validate the numeric config fields once, at load time.

### ~~SEC-17: backend: config prefixes go into SQL unvalidated; login names published~~

**CLOSED, verified 2026-10-25 (Sprint 02 T-10):** `backend/configValidation.ts` rejects `tablePrefix`/`columnPrefix` that are not `/^\w*$/` (tests: `g2_; DROP TABLE x; --`, backticks, non-string). `backend/sqlUtils.ts:25,94` now select `NULLIF(TRIM(fullName), '') as ownerName`: no login-name fallback, and an empty/blank full name is null (shown as no owner). **Choice made for privacy, reversible:** the operator may prefer the old fallback to `userName`; say so and it goes back. Not run against MySQL here (no DB); `NULLIF`/`TRIM` are standard MySQL. Original row kept for the record:

- **Prefixes:** `backend/sqlUtils.ts` interpolates `gallerySettings.tablePrefix`/`columnPrefix`
  into every query. Only trusted config sets them, but validate with `/^\w*$/` at load time.
- **Login names:** `sqlUtils.ts:25,94` use `COALESCE(fullName, userName)`, so a user with NULL
  `fullName` is published by their **login name**, and an empty `''` fullName isn't replaced
  either. Decide whether owners should be shown at all; otherwise use `NULLIF(fullName,'')` and
  show nothing when it is missing.

### ~~ARCH-08: toolchain upgrade (dev-only, not blocking)~~

**SUPERSEDED 2026-10-25 (Sprint 01 retro) by DEPS-01** (operator: every dependency on its latest version before deploy, not "can wait"). Original row kept for the record:

`npm audit` (full) reports 43 issues (5 critical), all in build/test tools that don't ship:
vite 5 (→ 8), vitest 1 (→ 5), eslint 8 (EOL, → 9 flat config), `@typescript-eslint` 6 (→ 8),
puppeteer via size-limit. React 18.3 can stay. Plan it after BUILD-01, since the type and lint
burn-down touches the same files.

---
