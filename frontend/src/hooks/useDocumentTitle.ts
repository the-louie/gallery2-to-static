/**
 * Keeps `document.title` in step with the URL in every theme (SEO-02): the album or photo, its parent
 * and the site name; only the site name on the root and on pages that are neither (search, not found).
 * While the next page's album loads, the title stays as it is (on the first load: the static page's).
 *
 * It also removes the static page's structured data (`<script data-ld>`, backend/structuredData.ts)
 * when the visitor moves to another page: that block describes the page they arrived on, and the
 * app does not write one for the pages it renders itself.
 */
import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { pageTitle, photoLabel } from "../../../shared/pageTitle";
import { getPhotoSlug } from "../../../shared/photoSlug";
import { aboutPageAt } from "../../../shared/aboutPages";
import { useMatrixLocation } from "@/hooks/useMatrixLocation";
import { useSiteMetadata } from "@/hooks/useSiteMetadata";

export function useDocumentTitle(): void {
  const { pathname } = useLocation();
  const { location, isLoading } = useMatrixLocation(pathname);
  const { siteName: loadedName } = useSiteMetadata();
  const siteName = loadedName || import.meta.env.VITE_SITE_NAME;

  const title =
    isLoading || !siteName
      ? null
      : pageTitle({
          siteName,
          albumTitle:
            aboutPageAt(pathname)?.title ??
            location?.album.metadata.albumTitle,
          breadcrumb: location?.album.metadata.breadcrumbPath,
          photoTitle: location?.photo
            ? photoLabel(location.album, location.photo) ||
              getPhotoSlug(location.photo)
            : null,
          isPhoto: location?.photo != null,
        });
  useEffect(() => {
    if (title) document.title = title;
  }, [title]);

  const arrivedAtRef = useRef(pathname);
  useEffect(() => {
    if (pathname === arrivedAtRef.current) return;
    document.head
      .querySelectorAll("script[data-ld]")
      .forEach((el) => el.remove());
  }, [pathname]);
}
