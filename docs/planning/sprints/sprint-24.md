# Sprint 24: the four technical changes the SEO analysis proposes, built and tested, each on its own branch

**Status:** done (closed 2026-12-24; opened 2026-12-24; PM relayed the operator's standing word of 2026-12-24 that sessions go on with everything "possible to run withouy further information"; which parts go live is on the operator's interview list)
**Current ticket:** none
**Last completed:** T-05 (`done`: texts for the operator, on the share and with PM)
**Budget:** 17h estimated (band 20–40h; smaller because no other row is unblocked)

## Goal
Google can find and understand the 57,400 photo pages: they are in the sitemap with their pictures, titles and picture texts use the words people search, album pages contain real thumbnails, and pages carry gallery markup.

## Demo
For each part: a generated copy of the site on claude-host (from the 2026-12-24 database copy) where the operator can open the sitemap files, an album page and a photo page and see the change in the page source; one line per part with its branch and what a deploy would touch.

## Rules
- One branch per part, from `master`, in its own worktree under `/code/lanbilder2/wt/`: `seo-11-photo-sitemap`, `seo-12-titles`, `seo-13-thumbnails` (on top of seo-12, it uses its texts), `seo-14-structured-data`. Each can go live alone and be measured alone. Planning files are committed on `master`.
- Nothing is deployed in this sprint. A built part closes as "built and tested, not live" with a backlog row for its deploy that waits for the operator's yes (go-live skill at that time).
- Gates per code ticket, from CLAUDE.md: backend `npm test` and `npm run typecheck`; frontend `npm run test:run`, `npm run lint`, `npm run typecheck` where the frontend changes; `qa-testquality`; `qa-secrets` before every commit. `ai-design-tells` where visible page content changes (T-03).
- No paid DataForSEO call in this sprint (4.43 USD left, kept for the re-measure).
- Commits: The louie <github@louie.se>, no Claude lines; the operator pushes.

## Tickets
| ID | Title | Est h | Deps | From | Status | Notes |
|---|---|---|---|---|---|---|
| T-01 | Photo pages and pictures in the sitemap | 4 | – | SEO-11 | done | Built and tested, **not live**. Landed in `1dda861` on branch `seo-11-photo-sitemap`. Differs from the row: photo pages are not added as addresses, because their canonical link is the album; their pictures are listed under the album as `image:image` entries, in the one file (1,395 addresses, 57,654 pictures, 7.8 MB; the largest album has 662, under Google's 1,000 per page, so no index is needed). Checks: 41 of 41 backend test files, typecheck, XML parse of the real-data file, 10 deliberate faults all caught after the second test round (`__doc/code_reviews/20261224-1205_sitemap-pictures-tests.md` on the branch). Deploy row in `TODO.md` (SEO-11), waits for the operator's yes. Original spec: Spec: the SEO-11 row as it stood in `TODO.md` on 2026-12-24 (commit `d20b276`): sitemap index with files of at most 50,000 addresses; each photo page with an `image:image` entry for its 1024 px copy; album pages with their highlight picture; hidden, blocked and deleted items stay out. Code: `backend/generate.ts` (`sitemap` list, `writeSeoFiles`), `backend/pages.ts`. Acceptance: a full generation on the database copy gives valid XML, the photo count in the sitemap equals the photo pages written, robots.txt names the index, tests cover the split at 50,000 and the exclusions. |
| T-02 | Titles and picture texts in the words people search | 5 | – | SEO-12 | done | Built and tested, **not live**. Landed in `9601b94` on branch `seo-12-titles`. Beyond the row: the event's name is added to deep albums' titles and picture texts ("Fredag: bilder - jMn - DreamHack Summer 2006 - lanbilder.se"), found necessary on real data. The year is written out only when the event date agrees with the two digits (37 albums); event numbers like "Birdie 12" stay. 51,000 of 57,322 photos get a place title and a describing alt. Checks: backend 41 of 41 test files, frontend 1,695 tests, lint, three type checks, 25 deliberate faults (report `__doc/code_reviews/20261224-1330_titles-picture-texts-tests.md` on the branch). Acceptance "same title in static page and app for 5 pages": both call the same shared function, tested on each side; not compared in a browser. Deploy row in `TODO.md` (SEO-12). Original spec: Spec: the SEO-12 row (commit `d20b276`). Album titles with the full year and "bilder" where the name has a two-digit year; photo title and `alt` from event, day and photographer where the title is only a file name; start page title from a constant with the current text until the operator picks one of the three in T-05. Same texts in the static pages (`backend/pages.ts`, `shared/pageTitle.ts`) and the app (`useDocumentTitle`). Visible album names do not change. Acceptance: unit tests for each title form and the fallbacks; static page and app give the same title for 5 sampled pages. |
| T-03 | Thumbnails as real pictures in the static album pages | 3 | T-02 | SEO-13 | done | Built and tested, **not live**. Landed in `7f821cb` on branch `seo-13-thumbnails` (on top of `seo-12-titles`). 57,232 thumbnails on 1,393 album pages; largest page 128 KB (limit 300 KB); the 662-photo album shows 200 pictures and 462 links, 77 KB. Headless Chrome at 1440 and 390 px: with scripts held back 3 s the page first showed a column of 400 px pictures, so the lists got a grid style in the global stylesheet; after that a 150 px grid before the app loads, 0 layout shifts, 39 thumbnail requests for 39 photos, 39 of 39 pictures without JavaScript. The static view is still shown until the scripts have loaded, as before; it now looks like the grid that replaces it. Checks: backend 42 of 42 test files, frontend 1,695 tests, lint, build, dist and size checks, 12 deliberate faults (report `__doc/code_reviews/20261224-1420_album-page-thumbnails-tests.md` on the branch). Deploy row in `TODO.md` (SEO-13); discovered: SEO-19. Original spec: Spec: the SEO-13 row (commit `d20b276`). `<img>` with width, height, lazy loading and the T-02 alt texts for photos and sub-album highlights; albums over 500 photos get the first 200 and plain links for the rest. Acceptance: generated album page holds the pictures; the app takes over without a flash (headless Chrome, 1440 and 390 px); the largest album page stays under 300 KB of HTML. |
| T-04 | Structured data | 3 | – | SEO-14 | done | Built and tested, **not live**. Landed in `7fedc14` on branch `seo-14-structured-data`. Beyond the row: the album's `ImageGallery` names its first 50 photos, because a photo page's canonical link is the album and a search engine may never read the photo page's own block; and the app removes the block when the visitor moves to another page. Real data: 58,713 pages with a block, every one parses, 1.5 KB on average, largest 31 KB. Checks: backend 41 of 41 test files, frontend 1,695 tests, lint, three type checks, 24 deliberate faults (report `__doc/code_reviews/20261224-1510_structured-data-tests.md` on the branch). Not done: Google's Rich Results test (needs a public address, in the deploy row); the types were compared with schema.org's property lists from memory, not a downloaded schema. Deploy row in `TODO.md` (SEO-14). Original spec: Spec: the SEO-14 row (commit `d20b276`): JSON-LD `ImageGallery` on album pages, `ImageObject` on photo pages (creator, date, event), `BreadcrumbList` on both. Acceptance: the JSON-LD parses, holds no unescaped `</script>`, and validates against schema.org's types in a unit test; Google's Rich Results test is run after the deploy, not now. |
| T-05 | Texts for the operator to choose and approve | 2 | – | SEO-15 | done | The list is written and with PM: `/srv/share/hosting/lanbilder2/seo-texts-to-approve-2026-12-24.md` (three start page titles, A recommended; texts for the three Glitched albums, each shown as now and proposed, two new facts marked for checking). No code and no commit beyond the planning files; it came from row SEO-15, which stays in `TODO.md` rewritten as "put the chosen texts on the site", waiting for the operator. Found: the event date of "Glitched 2025" is 2025-11-13 in the database (the event was in June); it is in the list as a question. Original spec: Three start page titles, and summary and description for `/glitched/`, `/glitched/glitched_2025/` and `/glitched/glitched_2026/` toward "glitched 2026", "glitched jönköping", "dreamhack jönköping", "glitched lan" (Swedish, the site's voice, facts checked against the albums). Sent to PM as a short list for the interview question. Acceptance: the list is with PM; the ticket then waits for the operator's choice and approval. |

## Scope changes
- 2026-12-24, T-01: the sitemap index and photo-page addresses were dropped from the ticket; see its Notes for why (canonical addresses).

## Retro
Closing review: `__doc/code_reviews/20261224-1245_sprint-24-seo-changes.md`. Four reviewers (one per branch) and one
re-check of the fixes; no high finding, 6 medium, 12 low; 12 fixed (`a6c12df` on the sitemap branch, `b16023d` on
titles, `102fd09` on thumbnails, `7c38f38` and `6e24650` on structured data), 1 declined, 1 to the backlog (SEO-20), the
rest accepted with the reason in the report.

Shipped (all built and tested, none live; each has a deploy row that waits for the operator):
- T-01 pictures in the sitemap: 57,321 pictures under 1,395 album addresses.
- T-02 titles and picture texts: full year, "bilder", the event; 51,000 photos get a describing title and alt.
- T-03 thumbnails in the static album pages: 57,232 pictures, largest page 128 KB, a grid before the app loads.
- T-04 structured data on 58,713 pages.
- T-05 the texts for the operator: three start page titles and the Glitched texts, on the share and with PM.

Not shipped: nothing. The demo as written (a generated copy the operator can open) was built per ticket and removed
again when PM asked for the scratch folder to be cleared (1.2 GB); it is rebuilt in about a minute per branch from the
database copy.

Estimate: 17 h planned, 5 of 5 tickets closed. T-02 grew (the event in titles, found on real data) and T-01 shrank (no
sitemap index needed).

Merging: every branch adds its section at the end of `docs/architecture/static-pages.md`, and the thumbnails and structured data branches both set `PAGES_VERSION` to 5; both give small merge conflicts that are resolved by keeping both sections and setting 6.

Backlog: SEO-11 to SEO-15 are now deploy rows; new rows SEO-18 (spend log before a paid call), SEO-19 (the app's grid
alt), SEO-20 (failed sub-album thumbnail).

Lesson: a backlog row said the 57,400 photo pages were missing from the sitemap; they are left out on purpose, their canonical address is the album. I had not looked at the canonical link when I wrote the analysis → `docs/architecture/static-pages.md`, section "Pictures in the sitemap", states the rule; the report on the share is corrected.
Lesson: in three of four tickets the run on the real database copy found faults no unit test saw (a photo's file name is a whole path, deep albums lost the event, a column of 400 px pictures before the app loads) → `docs/architecture/static-pages.md`, new section "Before a change to the pages is called done": generate from the database copy, read five pages, and look at one with scripts held back.
Lesson: a review agent searched the whole disk and loaded the machine, because my prompt named no search limits → session memory `subagent-brief-search-limits`; proposed to PM as a line in the qa skill's shell rule.
