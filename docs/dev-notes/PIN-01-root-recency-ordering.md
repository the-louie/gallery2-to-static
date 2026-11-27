# PIN-01 — recency ordering of the root album (research & design)

Sprint 21 T-01, 2026-11-27. Operator request: "pin newly updated albums in root album to the top."

## Where the root order is decided today

- **Backend** (`backend/tree.ts`): `sortChildren()` orders every album's children — sub-albums before
  photos; albums by `shared/albumOrder.ts` (`compareAlbumTitles`: pinned `Internationella` then
  `Demoparties` first, then Swedish-collation alphabetical) unless the `album_sort` setting is
  `position` (Gallery 2 order). The album's JSON ships its `children` already in this order, each child
  carrying an `order` field (`backend/types.ts` `Child.order`).
- **Classic** `MatrixAlbumList` renders `items` in array order — no re-sort. So it follows backend order.
- **Modern** `HomePage` → `RootAlbumListView` re-sorts client-side with `useSort('albums')` +
  `sortItems`. Default `SortOption` is **`order-asc`** → `sortByOrder` → the `order` field. So on the
  default it, too, follows backend order (users can still pick date/name/size).

**Conclusion:** both listings honour backend order by default (classic via array order, modern via the
`order` field). PIN-01 is therefore **primarily a backend reorder of the root album's children** plus a
matching `order` field; no new frontend sort option is required for v1. T-03 is verification + tests.

## The recency signal

Probed the live DB:
- `items.created_at` for every archive photo is the **import timestamp** (`2026-10-26T08:32:…`, varying
  only by sub-second import order). Only photos uploaded **after** the migration (e.g. the Glitched
  customer album) carry a later `created_at`. So `created_at` distinguishes new uploads from the archive
  — exactly "newly updated" — but within the archive it is import-order noise.
- `event_at` (photo date) is unreliable for ordering: corrupt EXIF values reach year 2037
  (`AskersundsLAN` max `event_at` = 2123901920). **Not** usable as a recency key.

**Signal:** per root child, `latestUploadAt` = `max(created_at)` over its descendant **photos**,
**truncated to the day** (YYYY-MM-DD). Day-truncation collapses the import-second noise so the whole
archive (all 2026-10-26) ties and keeps its existing alphabetical order; genuinely newer uploads sort
above by day. Albums with no photos → null → sorted last (stable).

## Ordering rule (v1)

Root album children only (`id === tree.rootId`):
1. Pinned titles first (`Internationella`, `Demoparties`) in their fixed order — preserves the operator's
   2026-10-26 decision.
2. then by `latestUploadAt` day **descending** (newest-updated first);
3. ties (same day — notably the whole 2026-10-26 archive) broken by the **current** order
   (`compareAlbumTitles` alphabetical, or `position` when that setting is on), so nothing else shifts;
4. no-photo albums last, stable.

Emit this as both the `children` array order (classic) and the per-child `order` field (modern default).
**Scope: root only** — every other album's child order is unchanged.

Visible effect today: the Glitched upload (and any future post-migration additions) rise to the top;
the imported archive keeps its familiar A→Ö order underneath. That is the intent.

## For the operator (flag at deploy, T-04)

- Pins (`Internationella`/`Demoparties`) are kept **above** recency. Say if newly-updated albums should
  out-rank even the pins.
- v1 is automatic recency (no admin "pin" flag, no schema change). An explicit per-album pin flag can be
  added later if wanted.

## Implementation pointers (T-02/T-03)

- T-02 (backend): add `created_at` to `tree.ts` `ItemRow` + its SELECT; compute memoised max-descendant
  `created_at` (like `descendantImageCount`); day-truncate; reorder the root album's children in
  `buildAlbumFile`/emit with the `order` field reflecting it. Backend test: recency computed; archive
  ties keep alpha; a newer-upload album leads; no-photo album last.
- T-03 (frontend): assert both root listings reflect the backend order on default sort (classic array,
  modern `order-asc`); add/adjust tests. Likely no production code change.
