/**
 * Loads and validates the skin registry from `/skins.json` (THEME-ALBUM-01).
 *
 * Runtime-fetched (like album-themes.json) so the operator can add/edit skins on prod without a rebuild.
 * Returns an empty registry on 404, parse error, or invalid schema. Cached for the app lifetime.
 *
 * @module frontend/src/utils/skinsConfig
 */

import type { Skin, SkinsRegistry } from '@/types/skins';

const EMPTY_REGISTRY: SkinsRegistry = { skins: [] };

let cachedRegistry: SkinsRegistry | null = null;
let loadPromise: Promise<SkinsRegistry> | null = null;

/** A CSS custom-property value is safe when it is a one-line string with no obvious injection vectors. */
function isSafeVarValue(value: unknown): value is string {
  if (typeof value !== 'string' || value.trim() === '' || value.length > 512) return false;
  if (/[\n\r<>{}]/.test(value)) return false;
  if (/javascript:|expression\s*\(|@import/i.test(value)) return false;
  return true;
}

/** Keep only well-formed `--name: value` pairs; drop anything suspicious. */
function sanitizeVars(raw: unknown): Record<string, string> | undefined {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined;
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (/^--[A-Za-z0-9-]+$/.test(key) && isSafeVarValue(value)) out[key] = value;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function str(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim() !== '' ? v : undefined;
}

/** Validate + normalise one entry; returns null when it has no usable name/displayName. */
function parseSkin(raw: unknown): Skin | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const o = raw as Record<string, unknown>;
  const name = str(o.name);
  const displayName = str(o.displayName) ?? name;
  if (!name || !displayName) return null;

  const skin: Skin = { name, displayName };
  const description = str(o.description);
  if (description) skin.description = description;

  const vars = sanitizeVars(o.vars);
  if (vars) skin.vars = vars;

  if (typeof o.logo === 'object' && o.logo !== null) {
    const image = str((o.logo as Record<string, unknown>).image);
    if (image) skin.logo = { image, alt: str((o.logo as Record<string, unknown>).alt) };
  }
  if (typeof o.banner === 'object' && o.banner !== null) {
    const b = o.banner as Record<string, unknown>;
    const banner = { image: str(b.image), text: str(b.text), link: str(b.link) };
    if (banner.image || banner.text) skin.banner = banner;
  }
  if (typeof o.background === 'object' && o.background !== null) {
    const bg = o.background as Record<string, unknown>;
    const cat = str(bg.catalogue);
    const background = {
      // the catalogue name becomes a CSS class, so keep only a slug
      catalogue: cat && /^[a-z0-9-]+$/.test(cat) ? cat : undefined,
      asset: str(bg.asset),
      animated: bg.animated === true,
    };
    if (background.catalogue || background.asset) skin.background = background;
  }
  return skin;
}

/** Type guard for the raw registry shape. */
export function isValidSkinsRegistry(data: unknown): data is { skins: unknown[] } {
  return typeof data === 'object' && data !== null && Array.isArray((data as { skins?: unknown }).skins);
}

/** Parse a raw registry into a validated SkinsRegistry (drops malformed entries + duplicate names). */
export function parseSkinsRegistry(data: unknown): SkinsRegistry {
  if (!isValidSkinsRegistry(data)) return EMPTY_REGISTRY;
  const seen = new Set<string>();
  const skins: Skin[] = [];
  for (const raw of data.skins) {
    const skin = parseSkin(raw);
    if (skin && !seen.has(skin.name)) {
      seen.add(skin.name);
      skins.push(skin);
    }
  }
  return { skins };
}

/** Look up a skin by name; null when the registry has no such skin. */
export function getSkin(name: string | null | undefined, registry: SkinsRegistry): Skin | null {
  if (!name) return null;
  return registry.skins.find((s) => s.name === name) ?? null;
}

/**
 * Load the skin registry from `/skins.json`. Fetches, parses, validates; returns an empty registry on
 * any failure. Cached for the app lifetime.
 */
export async function loadSkinsRegistry(): Promise<SkinsRegistry> {
  if (cachedRegistry !== null) return cachedRegistry;
  if (loadPromise !== null) return loadPromise;

  loadPromise = (async () => {
    try {
      const response = await fetch('/skins.json');
      if (!response.ok) {
        cachedRegistry = EMPTY_REGISTRY;
        return EMPTY_REGISTRY;
      }
      const data: unknown = await response.json();
      cachedRegistry = parseSkinsRegistry(data);
      return cachedRegistry;
    } catch (error) {
      if (import.meta.env.DEV) console.warn('[skinsConfig] Failed to load skins.json, using empty registry:', error);
      cachedRegistry = EMPTY_REGISTRY;
      return EMPTY_REGISTRY;
    } finally {
      loadPromise = null;
    }
  })();

  return loadPromise;
}

/** Test helper: reset the module cache. */
export function __resetSkinsCacheForTests(): void {
  cachedRegistry = null;
  loadPromise = null;
}
