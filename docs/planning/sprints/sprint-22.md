# Sprint 22: THEME-ALBUM-01 — per-album skins (data-driven registry)

**Status:** closed, deployed by hosting 2026-11-27/28; verified live 2026-12-03 (`/data/565659.json` has `skin: glitched`) (opened 2026-11-27, operator: build THEME-ALBUM-01 via superloop, then tell `hosting` to deploy)
**Current ticket:** none — deploy handed to hosting 2026-11-27
**Last completed:** T-09 (deploy handed to the hosting session with full steps)
**Goal:** per-album "skins" — a data-driven `skins.json` registry on prod (name, description, colour
vars, logo, banner, background); a nullable `items.skin` assigned via an admin dropdown and cascaded to
the subtree at generation; the frontend applies the skin's colours over the base theme, swaps the album
title for the skin logo, shows its banner, and renders a decorative/animated background (scrim +
reduced-motion). First skin: Glitched (brand from glitched.se). Design: `docs/dev-notes/THEME-ALBUM-01-design-plan.md`.

Rules: commits "The Louie <github@louie.se>", no Claude attribution. Gates every ticket: backend
`npm test`, frontend `npm run test:run`, admin `npm test`, ESLint `--max-warnings 0`, typecheck. Deploy
is NOT done here — when everything is implemented + tested, hand the deploy to the `hosting` session.

| # | Ticket | Est | Deps | Status | Acceptance / Notes |
|---|---|---|---|---|---|
| T-01 | skins.json registry: types + loader + seed | 3h | – | done | `types/skins.ts` (Skin, SkinsRegistry); `utils/skinsConfig.ts` runtime-fetch + validate + cache + safe fallback; seed `public/skins.json`. Tests. |
| T-02 | Backend: migration + cascade + emit | 4h | – | done | migration `007` nullable `items.skin`; `Tree.effectiveSkin` (ancestor-or-self); emit effective `skin` into `AlbumMetadata` and onto album `Child`s (for the root-list background). Backend tests. |
| T-03 | Admin API: skin in album PATCH | 2h | T-02 | done | album `PATCH` accepts `skin` (string|null), marks subtree dirty like `ownerOverride`. Admin tests. |
| T-04 | Frontend: apply skin vars over base theme | 4h | T-01, T-02 | done | `ThemeContext`/a skin hook reads the album's `skin` from metadata, applies the skin's `vars` as inline custom properties for the subtree, reverts off-subtree. Tests. |
| T-05 | Frontend: logo-as-title + banner | 3h | T-04 | done | when the active skin has a `logo`, render it in place of the album title (album heading + root-list entry); render the skin `banner`. Tests. |
| T-06 | Frontend: decorative/animated background | 4h | T-04 | done (modern root list; classic cell deferred) | skin `background` rendered in the modern root block (`.root-album-list-block-bg`) + classic album cell, with contrast scrim and `prefers-reduced-motion` off-switch; small built-in catalogue. Tests. |
| T-07 | Admin UI: skin dropdown | 3h | T-01, T-03 | done | album form gains a skin `<select>` (names + descriptions from `skins.json`); saves via the PATCH. Admin tests. |
| T-08 | Glitched skin + assets + assign | 3h | T-01..T-07 | done (assign 565658 happens at deploy) | download the Glitched logo; author the `glitched` skin in `skins.json` (#FF0049 / #80A4FF / Azeret Mono / logo); assign album 565659; verify cascade locally. |
| T-09 | Hand deploy to `hosting` | – | T-01..T-08 | done (handed off) | NOT autonomous: message `hosting` with the deploy steps (VM migration, backend sync, admin+frontend rebuild/swap, skins.json + assets on prod, `generate.ts --all`, verify). |

## Open points for the operator
- Skin authoring stays operator-only (edit `skins.json` + upload assets on prod); admins only assign.
- Deploy is handed to `hosting` once T-01..T-08 are green.

## Retro

Complete 2026-11-27. Built the whole per-album skin feature across backend (migration 007 items.skin + Tree.effectiveSkin cascade + emit + skinOwned), admin API (skin in album PATCH), admin UI (skin dropdown reading /skins.json), and frontend (SkinContext applies skin vars over the base theme; logo-as-title on the owning album; banner; decorative/animated root-list background with reduced-motion). Data-driven registry public/skins.json + the Glitched skin (brand from glitched.se) + logo; the build ships skins.json + skins/ assets. Gates green every ticket (backend 39/39, frontend 1649, admin 53). Deploy handed to hosting (migration + assign album 565658 + rebuild/swap frontend+admin + generate --all). Open: skins.json persistence vs dist overwrite (flagged to hosting); classic-cell background + Azeret Mono font deferred as refinements the operator can add.

## Demo notes
