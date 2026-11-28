/**
 * Root album list order (both themes).
 *
 * The operator's rule (2026-10-26): the pinned albums — "Internationella" then "Demoparties" — always
 * come first in that fixed order, directly below the Featured section, and everything else follows in
 * Swedish alphabetical order. This reuses the shared `compareAlbumTitles` so the public site and the
 * admin UI agree on the order.
 *
 * @module frontend/src/utils/rootAlbumOrder
 */

import { compareAlbumTitles } from "../../../shared/albumOrder";
import type { Child } from "@/types";

// Match the collation used by the name sort (sorting.ts NAME_COLLATOR).
const ROOT_COLLATOR = new Intl.Collator("sv", { sensitivity: "base" });

/**
 * Return a new array ordered for the root list: pinned albums first (fixed order), then Swedish A→Z.
 */
export function sortRootAlbums<T extends Pick<Child, "title">>(
  items: readonly T[]
): T[] {
  return [...items].sort((a, b) =>
    compareAlbumTitles(ROOT_COLLATOR, a.title, b.title)
  );
}
