# Roadmap

Backlog: `TODO.md` (repo root). Sprints are scope-boxed (~20–40h, tickets 1–4h) and end on a demo.

**After every sprint (operator, 2026-10-25):** prune `TODO.md` and regenerate `TODO-summarized.md`: `python3 docs/planning/prune_todo.py . "Sprint NN"` moves closed (~~struck~~) rows, with their proof, to `docs/planning/done.md`.

**Active sprint:** none. [Sprint 36](./sprints/sprint-36.md) closed 2026-12-29 (the nightly job and the uptime check passed to hosting, "inspo may go", the restore test of the nightly copy passed, Sentry has nothing new). Next: Sprint 37 on 2027-01-02 puts the structured data and the share title live. Every open row waits for a date, a session or is parked (`TODO.md`).
**Current ticket:** none
**Last completed:** Sprint 36 T-04 (the restore test, 2026-12-29)

| Sprint | Goal |
|---|---|
| S01 ✅ | Green, safe production build: `npm run build` passes from a clean checkout, `dist/` holds no images, sourcemaps or bundle report; the two P1 frontend blockers (search ReDoS, stuck path resolver) fixed. |
| S02 ✅ | Data correctness in the backend: path segments computed once (LOGIC-11), thumbnail failure handling + sharp upgrade (LOGIC-12, SEC-14, LOGIC-13), run robustness (LOGIC-21..23). |
| S03 ✅ | Frontend behaviour: grid bandwidth (PERF-01..03), lightbox (LOGIC-16, 17, 19), filters/sort (LOGIC-18, 25, 29), error paths (LOGIC-20). |
| S04 ✅ | DEPS-01 frontend half (latest vite/vitest/eslint/React, one toolchain per ticket) + backend typescript/ts-node; SEC-18 brotli check. |
| S05 ✅ | Remaining P3 correctness rows + repo tidy-up. |
| S06 ✅ | LOGIC-32 (old path URLs, before cutover) + test and lint debt: TEST-03 (backend e2e harness), LINT-01, BUILD-01 test types. |
| S07 ✅ | LINT-01 warnings: lint gates. |
| S08 ✅ | OWNER-01 owner-name fallback; DEPS-01 ESLint 10 + TypeScript 7. |
| S09 ✅ | LINT-02 @eslint-react rules. |
| S10 ✅ | REFAC-01 state effects. |
| S11 ✅ | THEME-01 Gallery 2 Matrix look (template: 2006 dhphotos page), URL-01 clean URLs, URL-02 old Gallery 2 redirects, mobile checks. |
| S12 ✅ | PRIO-THEME-01..05 + SEARCH-01 + HIDE-02 + BANNER-01; operator additions: "Theme: modern" link, modern light/dark redesign; final comparison 0 block differences. |
| S13 ✅ | Operator QA round 2026-10-26: square thumbnails, modern root-card fixes, phone thumbnail flow, search retry, banner in every theme, `classic-list` theme with the 2013 root list. |
| S14 ✅ | THEME-02: the list root becomes the `classic` theme; `classic-list` removed. BANNER-02: header image under random names, ad-blocker safe. |
| S15 ✅ | FUT-01 the data master: SQLite on lanbilder2, generator, branch regeneration, `lanbilder-admin` service skeleton, view counter. |
| S16 ✅ | FUT-02 part 1 (parallel worker track): admin service, Cloudflare Access JWT, TOTP, invite-only users, delegation, audit log (FUT-04). |
| S17 ✅ | FUT-05 (parallel worker track): Plausible CE on lanbilder2, same-origin proxy, script tag. |
| S18 ✅ | FUT-02 part 2 + FUT-03: album/photo write routes, upload pipeline (HEIC, GPS strip), regeneration wiring + URL lock, profiles + first admin, the admin UI (separate build), deploy on the admin hostname. |
| S19 ✅ | Admin QA round: the operator's eight comments after the first real uploads. |
| S20 ✅ | Go-live and cutover (live on lanbilder2): final sync from the origin, cutover, test hostnames off, password SSH off, MySQL password rotation. |
| S21 ✅ | PIN-01: newly-updated albums first in the root album; THEME-ALBUM-01 design plan. |
| S22 ✅ | THEME-ALBUM-01: per-album skins (`skins.json`, `items.skin`), first skin Glitched. |
| S23 ✅ | SEO-10: SEO analysis with DataForSEO (0.57 of 5 USD): search volumes, Google positions for 77 terms, report with seven proposed rows. [sprint-23](./sprints/sprint-23.md). |
| S24 ✅ | The four technical changes from the SEO analysis, each built and tested on its own branch (sitemap pictures, titles, thumbnails, structured data), and the texts for the operator. None live. [sprint-24](./sprints/sprint-24.md), closed 2026-12-24. |
| S25 ✅ | The spend log before a paid call, and no picture for a failed sub-album thumbnail (on the thumbnails branch, not live). [sprint-25](./sprints/sprint-25.md), closed 2026-12-24. |
| S26 ✅ | The sitemap pictures, start page title C and the Glitched texts and date live 2026-12-24; the credit line built. [sprint-26](./sprints/sprint-26.md), closed 2026-12-24. |
| S27 ✅ | The 32 old database copies deleted and the nightly job deletes from now on; the start page's share title carries the slogan, live. [sprint-27](./sprints/sprint-27.md), closed 2026-12-24. |
| S28 ✅ | The handovers after the division of work 2026-12-25: a handover file for the seo session, a handover document for the hosting session. [sprint-28](./sprints/sprint-28.md), closed 2026-12-25; hosting's confirmation is a waiting row. |
| S29 ✅ | The app's album grid gets the same picture texts as the static page, built on a branch. [sprint-29](./sprints/sprint-29.md), closed 2026-12-25. |
| S30 ✅ | The session's files on the share moved into its own folder; the lightbox picture text on the branch. [sprint-30](./sprints/sprint-30.md), closed 2026-12-25. |
| S31 ✅ | One spend log: the old search scripts leave this repo. [sprint-31](./sprints/sprint-31.md), closed 2026-12-25. |
| S32 | Do the published pictures say where they were taken? A count, read only. [sprint-32](./sprints/sprint-32.md). |
| [S33](./sprints/sprint-33.md) | The GPS cleaning script (31 originals) and the photo share title, built and tested. | done |
| [S34](./sprints/sprint-34.md) | Titles, small pictures and picture texts live; GPS field out of 31 originals; the 503 question; share description per seo. | done |
| [S35](./sprints/sprint-35.md) | A code file that fails to load makes the page reload once (from Sentry's 8 issues). | done |
| [S36](./sprints/sprint-36.md) | The checks of 29 December: nightly job to hosting, idea pictures, restore test, Sentry. | done |
| S37 (sketch) | The structured data and the share title live on 2027-01-02 (branch `seo-14-structured-data`). | |
| Operator | SENTRY-01 (after a Claude Code restart + Sentry login). DECISION-01: self-hosted on lanbilder2. FUT-01..05 **before** go-live (2026-10-26). |
| (old) S05+ | P3 items, SEC-18 brotli check, hygiene, test-fixture type burn-down (BUILD-01 rest, LINT-01). DECISION-01 (hosting) with the operator. SEC-12 (permissions) when the Gallery 2 DB is available to test against. |
