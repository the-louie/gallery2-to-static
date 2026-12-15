/**
 * RootAlbumListView Component
 *
 * Displays the root album's children as a vertical list of rich blocks (RootAlbumListBlock).
 * Used only on HomePage (/). Uses useAlbumData, useFilter, useSort('albums'),
 * useSubalbumsMap, and useScrollPosition. Reuses AlbumGrid loading/error/empty patterns.
 * Saves window scroll position (root-album-list) for restoration on back navigation.
 *
 * @module frontend/src/components/RootAlbumListView
 */

import { useMemo, useCallback, useEffect } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useAlbumData } from "@/hooks/useAlbumData";
import { useFilter } from "@/contexts/FilterContext";
import { useScrollPosition } from "@/hooks/useScrollPosition";
import { applyFilters } from "@/utils/filterUtils";
import { sortRootAlbums } from "@/utils/rootAlbumOrder";
import { useSubalbumsMap } from "@/hooks/useSubalbumsMap";
import { AlbumGridSkeleton } from "@/components/AlbumGrid/AlbumGridSkeleton";
import { AlbumGridEmpty } from "@/components/AlbumGrid/AlbumGridEmpty";
import { FeaturedAlbumCard } from "@/components/FeaturedAlbumCard";
import { RootAlbumListBlock } from "@/components/RootAlbumListBlock";
import type { Album, Child } from "@/types";
import { isAlbum } from "@/types";
import "./RootAlbumListView.css";

export interface RootAlbumListViewProps {
  /** Root album ID (from findRootAlbumId). */
  albumId: number;
  /** Optional click handler (e.g. navigate to /album/:id). */
  onAlbumClick?: (album: Album) => void;
  /** Optional CSS class name. */
  className?: string;
}

/**
 * RootAlbumListView component
 *
 * @param props - Component props
 * @returns React component
 */
export function RootAlbumListView({
  albumId,
  onAlbumClick,
  className,
}: RootAlbumListViewProps) {
  const { data, isLoading, error, refetch } = useAlbumData(albumId);
  const { criteria } = useFilter();

  const albums = useMemo(() => {
    if (!data) return [];
    const all = data.filter(isAlbum) as Album[];
    if (all.length === 0) return all;
    const filtered = applyFilters(all as Child[], criteria);
    // Root order: the pinned albums (Internationella, Demoparties) first, then Swedish A→Z; no reorder
    // control. Featured albums appear in the Featured section AND here in their normal place.
    const sorted = sortRootAlbums(filtered.filter(isAlbum) as Album[]);
    return sorted;
  }, [data, criteria]);

  // FEATURED-01: albums flagged featured ALSO render in a distinct section at the very top (they still
  // appear in their normal place in the main list below).
  const featured = useMemo(() => albums.filter((a) => a.featured), [albums]);

  const subalbumIds = useMemo(
    () => albums.filter((a) => a.hasChildren).map((a) => a.id),
    [albums]
  );
  const { subalbumsMap, isLoading: subalbumsLoading } =
    useSubalbumsMap(subalbumIds);
  const { saveScrollPosition } = useScrollPosition(albumId, "root-album-list");

  const handleRetry = useCallback(() => {
    refetch();
  }, [refetch]);

  useEffect(() => {
    const onScroll = () => saveScrollPosition(window.scrollY);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [saveScrollPosition]);

  if (isLoading) {
    return (
      <ErrorBoundary>
        <AlbumGridSkeleton className={className} />
      </ErrorBoundary>
    );
  }

  if (error) {
    return (
      <ErrorBoundary>
        <div
          className={
            className
              ? `root-album-list-error ${className}`
              : "root-album-list-error"
          }
          role="alert"
          aria-live="assertive"
        >
          <p>Error loading albums: {error.message}</p>
          <button
            type="button"
            onClick={handleRetry}
            aria-label="Retry loading albums"
          >
            Retry
          </button>
        </div>
      </ErrorBoundary>
    );
  }

  if (albums.length === 0) {
    return (
      <ErrorBoundary>
        <AlbumGridEmpty className={className} />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div
        className={
          className
            ? `root-album-list-view ${className}`
            : "root-album-list-view"
        }
        role="region"
        aria-label="Root albums"
        aria-busy={subalbumsLoading}
      >
        {featured.length > 0 && (
          <section className="root-featured" aria-label="Featured albums">
            <h2 className="root-section-title">Featured</h2>
            {/* An odd number: the first takes the whole row, the others pair up (VIEW-06) */}
            <ul className="root-featured-list">
              {featured.map((album, i) => {
                const wide = i === 0 && featured.length % 2 === 1;
                return (
                  <li
                    key={album.id}
                    className={wide ? "root-featured-wide" : undefined}
                  >
                    <FeaturedAlbumCard
                      album={album}
                      subalbums={subalbumsMap.get(album.id) ?? []}
                      wide={wide}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <section aria-label="Albums">
          <h2 className="root-section-title">Albums</h2>
          <ul className="root-album-list-view-list">
            {albums.map((album) => (
              <li key={album.id}>
                <RootAlbumListBlock
                  album={album}
                  subalbums={subalbumsMap.get(album.id) ?? []}
                  onAlbumClick={onAlbumClick}
                />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </ErrorBoundary>
  );
}
