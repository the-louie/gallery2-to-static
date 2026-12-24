# Sprint 24: the four technical changes the SEO analysis proposes, built and tested, each on its own branch

**Status:** in progress (opened 2026-12-24; PM relayed the operator's standing word of 2026-12-24 that sessions go on with everything "possible to run withouy further information"; which parts go live is on the operator's interview list)
**Current ticket:** T-03 (`todo`: thumbnails as real pictures in the static album pages)
**Last completed:** T-02 (`done`, not live: titles and picture texts, `9601b94` on its branch)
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
| T-03 | Thumbnails as real pictures in the static album pages | 3 | T-02 | SEO-13 | todo | Spec: the SEO-13 row (commit `d20b276`). `<img>` with width, height, lazy loading and the T-02 alt texts for photos and sub-album highlights; albums over 500 photos get the first 200 and plain links for the rest. Acceptance: generated album page holds the pictures; the app takes over without a flash (headless Chrome, 1440 and 390 px); the largest album page stays under 300 KB of HTML. |
| T-04 | Structured data | 3 | – | SEO-14 | todo | Spec: the SEO-14 row (commit `d20b276`): JSON-LD `ImageGallery` on album pages, `ImageObject` on photo pages (creator, date, event), `BreadcrumbList` on both. Acceptance: the JSON-LD parses, holds no unescaped `</script>`, and validates against schema.org's types in a unit test; Google's Rich Results test is run after the deploy, not now. |
| T-05 | Texts for the operator to choose and approve | 2 | – | SEO-15 | todo | Three start page titles, and summary and description for `/glitched/`, `/glitched/glitched_2025/` and `/glitched/glitched_2026/` toward "glitched 2026", "glitched jönköping", "dreamhack jönköping", "glitched lan" (Swedish, the site's voice, facts checked against the albums). Sent to PM as a short list for the interview question. Acceptance: the list is with PM; the ticket then waits for the operator's choice and approval. |

## Scope changes
- 2026-12-24, T-01: the sitemap index and photo-page addresses were dropped from the ticket; see its Notes for why (canonical addresses).

## Retro
