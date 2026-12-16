import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { getViewKey } from "@/utils/viewKey";

/**
 * Opens a new page at the top when a link is followed; the router keeps the old scroll position.
 * Back/Forward (POP) is left to the browser and to the album's own restore (`utils/albumScroll.ts`).
 * Opening, stepping and closing the photos of one album is not a new page (`getViewKey`).
 */
export function useScrollToTop(): void {
  const viewKey = getViewKey(useLocation().pathname);
  const navigationType = useNavigationType();
  const shownRef = useRef(viewKey);
  useLayoutEffect(() => {
    if (shownRef.current === viewKey) return;
    shownRef.current = viewKey;
    if (navigationType !== "POP") window.scrollTo(0, 0);
  }, [viewKey, navigationType]);
}
