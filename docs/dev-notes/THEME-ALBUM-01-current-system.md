# THEME-ALBUM-01 T-05 — the theme system today (research)

Sprint 21 T-05, 2026-11-27. Map of what exists before designing per-album custom themes
(THEME-ALBUM-01, incl. the decorative/animated album backgrounds merged from ROOTBG).

## Themes

- **Registry** `src/config/themes.ts` `THEME_REGISTRY`: three frozen themes — `light`, `dark`,
  `classic` — each `{ name, displayName, description, cssSelector: '[data-theme="<name>"]' }`.
  `ThemeName` is the union of the names. `DEFAULT_THEME = 'classic'`.
- **Application**: `ThemeContext` sets `document.documentElement.setAttribute('data-theme', theme)`.
  Each theme is a block of CSS custom properties under `[data-theme="<name>"]` in
  `src/styles/themes.css` (+ `modern.css` for the light/dark modern layout). `global.css` is the reset.
- **Visitor choice**: persisted in `localStorage` key `gallery-theme` (old `gallery-theme-preference`
  migrated once). Chosen in `ThemeDropdown`, which lists **all** registry themes (`getAllThemes`).
- **CSS lives in the bundle**: theme variables are in `src/styles/*.css`, compiled into the build.
  Changing/adding theme CSS needs a frontend rebuild + dist swap (the normal deploy).

## Per-album override (exists, currently unused)

- **Config file** `public/album-themes.json`: `{ defaultTheme, albumThemes: { <albumId>: <themeName> } }`.
  Today `albumThemes` is **empty**. It is **fetched at runtime** (`utils/albumThemesConfig.ts`,
  cached) from `/album-themes.json` — a static file in `dist/`, so it can be edited on the server
  **without a rebuild** (like `data/*.json`).
- **Resolution** `getThemeForAlbum(albumId, config)` + `ThemeContext`: when the current route's album id
  has an entry, `effectiveTheme` becomes that theme for that view; otherwise the visitor's theme is used.
- **Three limits that matter for a custom customer theme:**
  1. **Only swaps among the existing three themes.** There is no mechanism for custom colours/branding
     without either a new registry theme or a new per-album style layer.
  2. **Exact-id match, no cascade.** `getThemeForAlbum` matches the viewed album id only. A customer's
     sub-albums and photo pages would need every id listed, or the resolver must walk ancestors.
  3. **Dropdown leakage.** Every registry theme shows in `ThemeDropdown`. A `glitched` registry theme
     would appear as a global option for all visitors — not wanted for a customer-specific theme.

## Decorative background hook (for the ex-ROOTBG sub-goal)

- `RootAlbumListBlock` (modern root list) **already** renders a `.root-album-list-block-bg` layer with
  `style={{ backgroundImage: safeBgUrl }}` from the album highlight image (faded/blurred). This is the
  natural insertion point for a per-album decorative/animated background in the modern root list.
- The classic root list (`MatrixAlbumList`) renders table rows (`.gsAlbumList tr` / `.giAlbumCell`); a
  decorative background there would be a per-row background on the album cell.

## Assets & deploy paths (today)

- Theme CSS: `src/styles/*.css` → bundled → rebuild + dist swap.
- `album-themes.json`: runtime-fetched static file in `dist/` → can be replaced on the server without a
  rebuild, but there is **no admin UI** for it (hand-edited today).
- Images (highlights, thumbnails): served from `/g2data/...`; no per-album decorative-asset store today.

## Implications for the T-06 design

A custom Glitched theme needs a path that (a) carries custom branding (colours/background), not just one
of the three existing themes; (b) applies to the album's **whole subtree**; (c) does **not** pollute the
visitor theme dropdown; (d) has a clear home + deploy story for its CSS/assets; and (e) ideally an admin
way to assign it. The decorative/animated background is a related but separable layer that can reuse the
existing `.root-album-list-block-bg` hook. T-06 proposes the approach and a scoped first implementation.
