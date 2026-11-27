# THEME-ALBUM-01 — per-album themes + decorative backgrounds: design plan

Sprint 21 T-06, 2026-11-27. **Plan-first deliverable — for operator approval before any code.**
Builds on the research in `THEME-ALBUM-01-current-system.md`. Goal: a path to a custom, customer-specific
look for an album (first: the Glitched album, id 565659), plus the Discord-nameplate-style
decorative/animated backgrounds behind select root albums (the merged ROOTBG sub-goal).

## Recommended approach — "album skins" (reuse `data-theme`, add a hidden flag + cascade)

The smallest change that meets every constraint is to treat a customer theme as a **skin**: another
entry in the existing theme machinery, applied the same way (`data-theme`), but hidden from the visitor
dropdown and resolved with an ancestor cascade.

Four small pieces:

1. **Hidden registry entry.** Add `hidden?: boolean` to `ThemeDefinition`. Register `glitched` with
   `hidden: true` and its own CSS variable block under `[data-theme="glitched"]` (brand colours,
   optional background). `ThemeDropdown` filters out `hidden` themes, so it never appears as a global
   visitor option. (Reuses all existing `data-theme` application + CSS-variable theming — no new render
   path.)

2. **Subtree cascade.** Change per-album resolution so a viewed album inherits the nearest
   **ancestor-or-self** override, not just an exact id. The frontend already has each album's
   `breadcrumbPath` (its ancestry), so `ThemeContext` can check the album and its ancestors against
   `albumThemes` and take the first match. One album entry (`565659`) then themes Glitched's whole
   subtree (sub-albums + photo pages) with no per-id listing and no backend change.

3. **Assignment via the existing runtime file.** Keep using `public/album-themes.json`
   (`albumThemes: { "565659": "glitched" }`). It is fetched at runtime, so the assignment can be changed
   on the server without a rebuild; the skin CSS ships in the bundle.

4. **Skin CSS home.** `src/styles/skins/glitched.css` (imported once), so skins are isolated from the
   base theme files. Custom images (logo, background) go in a new static dir `public/skins/glitched/`
   served like `g2data`.

**Why not the alternatives:** a plain new *visible* theme leaks into the dropdown; a full new render
layer (per-album CSS bundle fetched at runtime) is more moving parts than brand re-tinting needs; backend
per-item stamping is more code than the frontend ancestor-walk, which uses data already in hand. The skin
approach is the least new code and reuses the tested theming path.

**How far a skin goes (v1):** CSS custom properties (colours, accents, link colours, optional page/header
background image) layered as a complete `[data-theme="glitched"]` look. Custom layout/markup is **out of
scope** for v1 — it stays within the current modern/classic structure, re-skinned. Interaction with the
visitor's theme choice: a skinned album **overrides** the visitor's base theme for that subtree (same as
the existing override), then reverts when they leave it.

## Decorative / animated backgrounds (merged ROOTBG)

Separable layer, same assignment file:

- **Assignment:** add an `albumBackgrounds: { <albumId>: <ref> }` map to `album-themes.json`, where
  `<ref>` is either a catalogue name (a built-in CSS background class) or a custom asset path under
  `public/skins/.../`. Catalogue first (a handful of tasteful CSS/animated backgrounds), custom art
  optional per album.
- **Render:** modern root list reuses the existing `.root-album-list-block-bg` layer in
  `RootAlbumListBlock` (swap the faded-highlight background for the chosen decorative one, keep a contrast
  scrim over it so the title stays legible). Classic root list: a background on the album cell
  (`.giAlbumCell`), same scrim rule. Order-only PIN-01 is unaffected.
- **Performance & accessibility:** prefer CSS gradients/animations or WebP/APNG over heavy GIF; cap
  asset size; **disable animation under `prefers-reduced-motion`** (static frame fallback). Lazy so it
  never blocks the list render.

## Scoped first implementation (the Glitched theme) — gated on approval

T-07/T-08/T-09 (blocked until the operator approves this plan):
- Register hidden `glitched` theme + `src/styles/skins/glitched.css` with Glitched's brand palette.
- Add the ancestor cascade to `ThemeContext`/`getThemeForAlbum` (+ tests).
- `album-themes.json`: `albumThemes["565659"] = "glitched"`.
- Optional: one decorative background on the Glitched root-list entry (catalogue or a supplied asset).
- Tests (hidden theme not in dropdown; cascade applies to a subalbum; visitor theme restored off-subtree).
- Deploy is operator-triggered (customer-visible), via the frontend rebuild + dist swap; the
  `album-themes.json` entry can also be placed on the server directly.

## Open questions for the operator (answer before T-07)

1. **Brand input for Glitched:** colours / logo / a background image? Without these, v1 ships a
   placeholder palette to iterate on.
2. **Scope of the skin:** re-tint only (recommended v1), or also a custom header/banner? Custom layout is
   a bigger, later step.
3. **Decorative backgrounds now or later:** ship the Glitched skin first and add backgrounds as a
   follow-up, or design the background catalogue in the same pass?
4. **Admin assignment:** hand-edit `album-themes.json` for now (recommended), or build an admin field to
   pick a skin/background per album (future ticket)?
5. **Business/plan question (not technical):** which albums/customers are eligible for a custom skin or a
   decorative background — is this a paid tier? Affects whether an admin UI is worth building.

## Estimate (post-approval)

Hidden-theme flag + dropdown filter + cascade + tests ≈ 4h; the Glitched CSS ≈ 2–3h (depends on brand
input); decorative-background layer ≈ 3–4h if done in the same pass. Deploy ≈ 1h, operator-triggered.
