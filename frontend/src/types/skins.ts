/**
 * Per-album "skin" registry types (THEME-ALBUM-01).
 *
 * A skin is a data-driven, customer-specific look assigned to an album (and cascaded to its subtree).
 * Skins live in `public/skins.json` on prod — authored by the operator, fetched at runtime — so a new
 * skin is a JSON edit, not a code deploy. Each skin layers CSS custom-property overrides over the
 * visitor's base theme, and may replace the album title with a logo, show a banner, and render a
 * decorative/animated background.
 *
 * @module frontend/src/types/skins
 */

/** A logo that replaces the album title text on skinned pages. */
export interface SkinLogo {
  /** Image URL (served from the site, e.g. /skins/glitched/logo.png). */
  image: string;
  /** Accessible alt text (falls back to the album/skin name when omitted). */
  alt?: string;
}

/** An optional banner shown on skinned album pages. */
export interface SkinBanner {
  /** Banner image URL. */
  image?: string;
  /** Banner text/tagline. */
  text?: string;
  /** Optional outbound link the banner points to. */
  link?: string;
}

/** A decorative/animated background for the album (root-list entry + album pages). */
export interface SkinBackground {
  /** A built-in catalogue background name, when not using a custom asset. */
  catalogue?: string;
  /** A custom background asset URL (image / WebP / APNG). */
  asset?: string;
  /** Whether the background animates (disabled under prefers-reduced-motion). */
  animated?: boolean;
}

/** One skin definition. */
export interface Skin {
  /** Stable id, stored on the album (items.skin) and referenced everywhere. */
  name: string;
  /** Human-readable name, shown in the admin dropdown. */
  displayName: string;
  /** Short description, shown in the admin dropdown. */
  description?: string;
  /** CSS custom-property overrides layered over the active base theme (e.g. { "--color-accent": "#FF0049" }). */
  vars?: Record<string, string>;
  /** Logo that replaces the album title when set. */
  logo?: SkinLogo;
  /** Optional banner. */
  banner?: SkinBanner;
  /** Optional decorative/animated background. */
  background?: SkinBackground;
}

/** The whole registry as stored in skins.json. */
export interface SkinsRegistry {
  skins: Skin[];
}
