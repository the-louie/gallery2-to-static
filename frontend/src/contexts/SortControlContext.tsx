/**
 * Sort-control visibility context.
 *
 * The modern Layout header hosts the album sort/reorder dropdown. It is only meaningful on a page that
 * actually shows sortable photos, so it is hidden by default and a page opts it in while mounted via
 * `useShowAlbumSort(hasImages)`. The root album list (only sub-albums) and any album with no images
 * therefore show no reorder control; an album that contains images keeps it. Photo sorting itself lives
 * in the images section's own dropdown and is unaffected.
 *
 * @module frontend/src/contexts/SortControlContext
 */

import {
  createContext,
  use,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

interface SortControlValue {
  /** Whether the Layout header should render the album sort dropdown. */
  albumSortVisible: boolean;
  /** Set by the active page (see `useShowAlbumSort`). */
  setAlbumSortVisible: (visible: boolean) => void;
}

const SortControlContext = createContext<SortControlValue>({
  albumSortVisible: false,
  setAlbumSortVisible: () => {},
});

export function SortControlProvider({
  children,
}: {
  children: ReactNode;
}): React.JSX.Element {
  const [albumSortVisible, setAlbumSortVisible] = useState(false);
  const value = useMemo<SortControlValue>(
    () => ({ albumSortVisible, setAlbumSortVisible }),
    [albumSortVisible]
  );
  return <SortControlContext value={value}>{children}</SortControlContext>;
}

export function useSortControl(): SortControlValue {
  return use(SortControlContext);
}

/**
 * Show the header album sort dropdown while the calling page is mounted; hide it again on unmount or
 * when the condition changes. Pages pass whether the current view has sortable photos.
 */
export function useShowAlbumSort(visible: boolean): void {
  const { setAlbumSortVisible } = useSortControl();
  useEffect(() => {
    setAlbumSortVisible(visible);
    return () => setAlbumSortVisible(false);
  }, [visible, setAlbumSortVisible]);
}
