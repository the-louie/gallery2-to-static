/**
 * Sub-albums in chronological order, oldest first (classic theme; operator, 2026-12-15).
 *
 * Their dates can't decide it: albums moved into the gallery in 2005 carry that day (DreamHack 97 and 00
 * both say May 2005). Gallery 2's own order (`order`) was kept chronological by hand, so it goes first.
 * Albums made since have no `order` but a real date: each goes before the first album dated later, else last.
 *
 * @module frontend/src/utils/albumChronology
 */
import type { Child } from "@/types";

type Sortable = Pick<Child, "type" | "order" | "timestamp">;

/** A new array: the albums oldest first, then everything else in the order it came. */
export function albumsChronological<T extends Sortable>(
  items: readonly T[]
): T[] {
  const albums = items.filter((c) => c.type === "GalleryAlbumItem");
  const sorted = albums
    .filter((c) => c.order != null)
    .sort((a, b) => a.order! - b.order!);
  const undated = Number.POSITIVE_INFINITY;
  const added = albums
    .filter((c) => c.order == null)
    .sort((a, b) => {
      const x = a.timestamp ?? undated;
      const y = b.timestamp ?? undated;
      return x === y ? 0 : x - y;
    });
  for (const album of added) {
    const at = sorted.findIndex(
      (c) => (c.timestamp ?? undated) > (album.timestamp ?? undated)
    );
    sorted.splice(at === -1 ? sorted.length : at, 0, album);
  }
  return [...sorted, ...items.filter((c) => c.type !== "GalleryAlbumItem")];
}
