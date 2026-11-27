/**
 * Skin context (THEME-ALBUM-01).
 *
 * A "skin" is a customer-specific look assigned to an album (and cascaded to its subtree). The album's
 * JSON metadata carries the effective skin name; a page calls `useApplySkin(metadata.skin)` while it is
 * mounted. This provider looks the skin up in the runtime-loaded registry (`skins.json`) and applies its
 * CSS custom-property overrides as inline styles on the document root — layered over the visitor's base
 * theme — plus a `data-skin` attribute for skin-scoped CSS. Everything is removed when the page unmounts
 * or the skin changes, so the look reverts off the skinned subtree. The active `skin` object is exposed
 * for the logo/banner (T-05) and decorative background (T-06).
 *
 * @module frontend/src/contexts/SkinContext
 */

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Skin, SkinsRegistry } from '@/types/skins';
import { loadSkinsRegistry, getSkin } from '@/utils/skinsConfig';

interface SkinContextValue {
  /** The active skin (its vars are applied to the page root), or null when none/unknown. */
  skin: Skin | null;
  /** Set the active skin by name (from an album's `metadata.skin`); null/undefined clears it. */
  setActiveSkin: (name: string | null | undefined) => void;
  /** Look up any skin by name in the loaded registry (e.g. the root list, per entry). */
  byName: (name: string | null | undefined) => Skin | null;
}

const SkinContext = createContext<SkinContextValue>({ skin: null, setActiveSkin: () => {}, byName: () => null });

const EMPTY: SkinsRegistry = { skins: [] };

export function SkinProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [registry, setRegistry] = useState<SkinsRegistry>(EMPTY);
  const [activeName, setActiveName] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    loadSkinsRegistry()
      .then((r) => {
        if (alive) setRegistry(r);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const skin = useMemo(() => getSkin(activeName, registry), [activeName, registry]);

  // Apply the skin's CSS custom properties to <html>; remove the ones we set on change/unmount.
  const appliedKeysRef = useRef<string[]>([]);
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    for (const k of appliedKeysRef.current) root.style.removeProperty(k);
    const keys: string[] = [];
    if (skin?.vars) {
      for (const [k, v] of Object.entries(skin.vars)) {
        root.style.setProperty(k, v);
        keys.push(k);
      }
    }
    if (skin) root.setAttribute('data-skin', skin.name);
    else root.removeAttribute('data-skin');
    appliedKeysRef.current = keys;
    return () => {
      for (const k of appliedKeysRef.current) root.style.removeProperty(k);
      appliedKeysRef.current = [];
      root.removeAttribute('data-skin');
    };
  }, [skin]);

  const setActiveSkin = useCallback((name: string | null | undefined) => setActiveName(name ?? null), []);
  const byName = useCallback((name: string | null | undefined) => getSkin(name, registry), [registry]);
  const value = useMemo<SkinContextValue>(() => ({ skin, setActiveSkin, byName }), [skin, setActiveSkin, byName]);
  return <SkinContext value={value}>{children}</SkinContext>;
}

export function useSkin(): SkinContextValue {
  return use(SkinContext);
}

/**
 * Apply the given album's skin while the calling page is mounted; revert on unmount or when the name
 * changes. Pages pass `metadata?.skin`.
 */
export function useApplySkin(skinName: string | null | undefined): void {
  const { setActiveSkin } = useSkin();
  useEffect(() => {
    setActiveSkin(skinName ?? null);
    return () => setActiveSkin(null);
  }, [skinName, setActiveSkin]);
}
