# Sprint 21: PIN-01 (recency ordering of the root album) + per-album theme plan (THEME-ALBUM-01)

**Status:** closed 2026-11-27, recorded 2026-12-03 (opened 2026-11-27, operator: sprint-superloop over PIN-01 + THEME-ALBUM-01)
**Current ticket:** none open — PIN-01 DEPLOYED 2026-11-27 (Glitched now 3rd, below the two pins); T-07–T-09 await design approval
**Last completed:** T-06 (THEME-ALBUM-01 design plan — `docs/dev-notes/THEME-ALBUM-01-design-plan.md`)
**Goal:** PIN-01 implemented + tested and ready for the operator to deploy (newly-updated albums float to the top of the root listing, both themes); and the THEME-ALBUM-01 design plan (per-album themes incl. decorative/animated album backgrounds, scoped first to a Glitched-album theme) written and handed back for operator approval. Production deploy and the Glitched-theme build are operator-gated, not done in this sprint.

Scope note: only PIN-01 and THEME-ALBUM-01 (ROOTBG-01 merged into it). Everything else in TODO.md (FUTURE: BOT-01/AUTH-FUT-01/UPTIME-01, and the P0–P3 review rows) is out of scope. Sprint 20 (go-live) is historical. Commits: "The Louie <github@louie.se>", no Claude attribution. Gates every ticket: backend `npm test`, frontend `npm run test:run`, ESLint `--max-warnings 0`, typecheck.

| # | Ticket | Backlog | Est | Deps | Status | Acceptance / Notes |
|---|---|---|---|---|---|---|
| T-01 | PIN-01 research & design | PIN-01 | 2h | – | done | Find where the root-album child order is decided today (generate emit vs frontend sort) for both the classic `MatrixAlbumList` and modern `HomePage` root list; define the recency signal (recommend: each root child's newest descendant-photo date, emitted by generate; newest-first; stable fallback to current order for albums with no datable content). Output: a short dev-note; decision recorded. |
| T-02 | PIN-01 backend: emit recency signal | PIN-01 | 3h | T-01 | done | `generate` computes & emits a per-root-child "latest content" date (max descendant photo date) into the root album data the listings read; no change to other albums. Backend test in the generate/tree suite (recency computed; album with no datable children sorts stable/last). Gates green. |
| T-03 | PIN-01 frontend: order root lists by recency | PIN-01 | 3h | T-02 | done | Classic `MatrixAlbumList` and modern `HomePage` root list render newest-updated first using the emitted signal; stable tie-break = existing order; order-only, no layout/markup change. Frontend tests for the ordering + tie-break. Gates green. |
| T-04 | PIN-01 deploy | PIN-01 | 1h | T-02, T-03 + operator word | done | OPERATOR-TRIGGERED (visible change). Build+swap frontend, sync backend `generate`/`tree`, run `generate.ts --all --no-images --db /mnt/storage/lanbilder-app/db/gallery.sqlite`, verify root order at edge. Hand back for the operator's go; do not deploy autonomously. |
| T-05 | THEME-ALBUM-01 research: existing theme system | THEME-ALBUM-01 | 2h | – | done | Document `THEME_REGISTRY` (`config/themes.ts`), `album-themes.json` per-album overrides, `data-theme` application, how themes cascade to album/photo pages, interaction with the visitor's theme choice + dropdown, and where theme CSS/assets live + how they deploy. Output: a dev-note capabilities/limits map. |
| T-06 | THEME-ALBUM-01 design plan | THEME-ALBUM-01 | 4h | T-05 | done | Design doc: per-album custom themes (registry entry vs per-album CSS bundle; how far they go; cascade; visitor-theme interaction; asset storage/format/perf; admin assignment) AND the decorative/animated album backgrounds (catalogue vs custom art; CSS/APNG/WebP over heavy GIF; `prefers-reduced-motion`; rendering in both root listings without breaking layout). Recommended approach + a scoped first Glitched-album theme. **decision: hand back to the operator for approval; stop here.** |
| T-07 | THEME-ALBUM-01 implement Glitched theme | THEME-ALBUM-01 | 4h | T-06 + operator approval | moved | Built in Sprint 22. Blocked until the operator approves the T-06 design. |
| T-08 | THEME-ALBUM-01 tests | THEME-ALBUM-01 | 2h | T-07 | moved | Built in Sprint 22. Blocked until the operator approves the T-06 design. |
| T-09 | THEME-ALBUM-01 deploy | THEME-ALBUM-01 | 1h | T-08 + operator word | moved | Deployed with Sprint 22. Blocked; operator-triggered. |

Open/schedulable now: T-01, T-02, T-03, T-05, T-06 (~14h). Decision-gated: T-04, T-07, T-08, T-09.

## Open points for the operator
- PIN-01 default behaviour chosen as v1: automatic recency ordering (no admin "pin" flag, no schema change). Say if you want an explicit per-album pin flag instead.
- PIN-01 is a visible change — it waits at T-04 for your go before it reaches the live site.
- THEME-ALBUM-01 stops after the design plan (T-06) for your approval before any Glitched-theme code.

## Retro

Autonomous work complete 2026-11-27. Shipped (committed, not deployed): PIN-01 research+backend+frontend (recency ordering of the root album; both listings honour it; tests green — backend 38/38, frontend 1631). THEME-ALBUM-01 research + design plan produced for approval. Also committed the previously-uncommitted deployed SEO Tier-1 work (operator OK). Superloop stopped per rule: the remaining rows are all operator-gated — T-04 (deploy PIN-01, a visible change) and T-07–T-09 (build the Glitched theme, blocked on the T-06 design approval). Open backlog rows before: 5 schedulable; after: 0 schedulable (4 decision-gated).

## Demo notes
