# THEME-ALBUM-01 — per-album themes + decorative backgrounds: design plan

Sprint 21 T-06, 2026-11-27. **Plan-first deliverable — for operator approval before any code.**
Builds on the research in `THEME-ALBUM-01-current-system.md`. Goal: a path to a custom, customer-specific
look for an album (first: the Glitched album, id 565659), plus the Discord-nameplate-style
decorative/animated backgrounds behind select root albums (the merged ROOTBG sub-goal).

> **Superseded in part by the operator decisions (2026-11-27) at the end of this doc:** skins are now a
> separate data-driven registry (`skins.json` on prod) with an admin dropdown, not a hidden
> `THEME_REGISTRY` entry. The cascade + subtree-override intent below still holds. Read the decisions
> section for the current plan.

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

## Operator decisions (2026-11-27) — scope expanded

Operator chose the fuller option on all three scope questions, which grows this from a re-tint v1 into a
proper feature and shifts the assignment architecture:

- **Scope:** re-tint **+ a custom header/banner** per skin (not colours only). Needs brand assets.
- **Backgrounds:** build the decorative/animated background layer **in the same pass** as the skin.
- **Assignment:** **build an admin picker** (not hand-edited `album-themes.json`).

**Skins are a separate, data-driven registry on prod (operator, 2026-11-27).** Not entries in the
compiled `THEME_REGISTRY`, and not hand-edited `album-themes.json`. A new file, e.g. `skins.json`, lives
on prod (runtime-fetched, editable without a rebuild — like `album-themes.json`/`data`). Each entry is
**data**, so a new skin is a JSON edit, no code deploy:

```jsonc
{
  "skins": [{
    "name": "glitched",                       // stable id, stored on the album
    "displayName": "Glitched",                 // shown in the admin dropdown
    "description": "Glitched LAN house style — neon on charcoal",  // shown in the dropdown
    "vars": { "--color-...": "#...", "...": "..." },  // CSS custom-property overrides, layered on the base theme
    "banner": { "image": "/skins/glitched/banner.png", "text": "Glitched", "link": "https://..." },
    "background": { "ref": "catalogue-name" | "asset", "asset": "/skins/glitched/bg.webp", "animated": true }
  }]
}
```

Because skins are their own registry, they **never** appear in the visitor theme dropdown and need no
"hidden" flag — the earlier concern is gone. The banner/background are configurable data (image + text +
link, a catalogue name or an asset), which delivers "re-tint + custom header/banner" without bespoke
per-skin markup.

**Assignment** follows the existing admin→DB→generate→data flow: a nullable `skin` column on `items`
(migration), set from the admin album form's **skin dropdown** (populated from `skins.json`, listed by
`displayName` + `description`), resolved at generation (nearest ancestor-or-self, like
`Tree.effectiveOwner`) and emitted into album metadata. The frontend reads the album's skin name, looks
it up in `skins.json`, and applies the skin's `vars` as inline CSS custom properties over the active base
theme for the album subtree (+ banner + background), reverting off-subtree. (Background can be part of the
skin, so a separate `background` column may not be needed — decide in T-1.)

**Permissions + likeness (operator, 2026-11-27).**
- **Create/upload a skin: operator only.** New skins are authored by the operator editing `skins.json`
  and uploading assets on prod — there is **no admin UI for creating skins**. (Keeps authoring off the
  web surface; matches "json on prod".)
- **Assign a skin to an album: admins**, via the album-form dropdown (the admin UI is already behind
  Cloudflare Access). So the only new admin-UI control is the **select** dropdown, not a skin editor.
- **Likeness:** full clearance to use Glitched's branding — colours, design elements, and **their logo in
  place of the "Glitched" title** (among other things). So a skin gains a **`logo`** field (image +
  alt); when set, the frontend renders the logo in place of the album's title text on the skinned pages
  (album heading, and the root-list entry). The operator creates the real Glitched skin + uploads the
  logo; the build ships the mechanism and a placeholder skin to demo it.

**Re-scoped ticket breakdown (supersedes T-07–T-09; likely its own sprint, ~30–40h):**
1. Define the `skins.json` format + loader/validation (runtime-fetched, cached, safe fallback); a schema
   and one seed skin; tests.
2. Backend: migration for a nullable `skin` on `items`; `Tree.effectiveSkin` (ancestor cascade); emit the
   effective skin name into album metadata; tests.
3. Backend/admin API: accept `skin` in the album `PATCH` (marks subtree dirty, like `ownerOverride`);
   validate against `skins.json`; tests.
4. Frontend theming: `ThemeContext` reads the album's skin from metadata, applies the skin's `vars` as
   inline custom properties over the base theme for the subtree, reverts off-subtree; tests.
5. Frontend banner + decorative/animated background: render the skin's banner on the album pages and the
   background layer in the modern root block + classic cell, with scrim + `prefers-reduced-motion`; tests.
6. Admin UI: a skin **dropdown** on the album form (names + descriptions from `skins.json`); tests.
7. The Glitched skin entry in `skins.json` + its assets — **needs brand assets from the operator**
   (colours, logo, banner/background art), or a placeholder to iterate on.
8. Assign Glitched (id 565659); verify the cascade to its subtree.
9. Deploy (operator-triggered): migration on the VM DB, backend sync, admin + frontend rebuild/swap,
   `skins.json` placed on prod, `generate.ts --all`, verify.

**Glitched brand (sourced from https://glitched.se, operator cleared full likeness, 2026-11-27):**
- Signature accent **`#FF0049`** (vivid pink-red); secondary accent **`#80A4FF`** (periwinkle blue).
- Darks **`#363636`** (text) / **`#263238`**; neutrals white + greys (`#ddd`/`#eee`/`#ccc`/`#999`).
- Font **Azeret Mono** (Google Fonts, monospace).
- Logo **`https://glitched.se/wp-content/uploads/2025/09/G-EG-Black-768x364.png`** (alt "Glitched
  festival", 768×364, black version — may need a light-on-dark variant depending on the skin background).
- The site itself is light (white bg); the skin can follow that or take a darker LAN look — operator's
  call at build time. Download the logo + any art into the artifact/asset store during the build.

All open inputs are now answered. Remaining gate: the operator's **go** to open the build sprint (it
includes a DB migration + admin UI + customer-visible pages, deploy operator-triggered as always).
