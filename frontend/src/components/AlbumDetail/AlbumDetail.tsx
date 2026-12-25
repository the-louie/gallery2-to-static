/**
 * AlbumDetail Component
 *
 * A reusable component that displays album details, including album metadata
 * (title, description, summary, owner name when present), child albums, and
 * child images. Handles navigation, empty states, and integrates with React Router.
 *
 * The album title, description, and summary support BBCode formatting (e.g., [b]bold[/b], [i]italic[/i]).
 *
 * Section headers display controls (sort dropdown for images section) without duplicate titles or descriptions.
 *
 * @module frontend/src/components/AlbumDetail
 */

import { useMemo, useCallback, useState, useRef, useEffect } from "react";
import { useNavigate, useLocation, useNavigationType } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowTurnUp } from "@fortawesome/free-solid-svg-icons";
import { rememberAlbumScroll, takeAlbumScroll } from "@/utils/albumScroll";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useAlbumData } from "@/hooks/useAlbumData";
import { useSkin } from "@/contexts";
import { SkinBanner } from "@/components/SkinBanner";
import { useSort } from "@/hooks/useSort";
import { useShowAlbumSort } from "@/contexts/SortControlContext";
import { useFilter } from "@/contexts/FilterContext";
import { useSiteMetadata } from "@/hooks/useSiteMetadata";
import { applyFilters } from "@/utils/filterUtils";
import { parseBBCodeDecoded } from "@/utils/bbcode";
import { decodeHtmlEntities } from "@/utils/decodeHtmlEntities";
import { albumFromMetadata } from "@/utils/albumMetadata";
import {
  getChildAlbumPath,
  getImagePath,
  withTrailingSlash,
} from "@/utils/albumPath";
import { AlbumGrid } from "@/components/AlbumGrid";
import { AlbumWebsite } from "@/components/AlbumWebsite";
import { ImageGrid } from "@/components/ImageGrid";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { AlbumDetailEmpty } from "./AlbumDetailEmpty";
import type { Album, Image, Child, BreadcrumbPath } from "@/types";
import { isAlbum, isImage } from "@/types";
import "./AlbumDetail.css";

/** The Up button's label: an arrow that runs left, then up (VIEW-04) */
function UpLabel() {
  return (
    <>
      <FontAwesomeIcon icon={faArrowTurnUp} flip="horizontal" aria-hidden /> Up
    </>
  );
}

/**
 * Props for the AlbumDetail component
 */
export interface AlbumDetailProps {
  /** ID of the album to display (required) */
  albumId: number;
  /** Album metadata if available (optional - for when parent context is available) */
  album?: Album;
  /** Handler for child album clicks */
  onAlbumClick?: (album: Album) => void;
  /** Handler for image clicks */
  onImageClick?: (image: Image) => void;
  /** Handler for back button clicks */
  onBackClick?: () => void;
  /** Optional CSS class name */
  className?: string;
  /** Whether to show the back button (default: true) */
  showBackButton?: boolean;
  /** Whether to show the album title (default: true) */
  showTitle?: boolean;
  /** Whether to show the album description (default: true) */
  showDescription?: boolean;
}

/**
 * AlbumDetail component
 *
 * Displays album information, child albums, and child images with navigation support.
 * Can work with or without album metadata prop - if not provided, metadata is optional.
 *
 * @param props - Component props
 * @returns React component
 */
export function AlbumDetail({
  albumId,
  album: albumProp,
  onAlbumClick,
  onImageClick,
  onBackClick,
  className,
  showBackButton = true,
  showTitle = true,
  showDescription = true,
}: AlbumDetailProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const navigationType = useNavigationType();
  const { data, metadata, isLoading, error, refetch } = useAlbumData(albumId);
  const { skin } = useSkin();

  // Back from the lightbox (POP): restore the scroll position remembered when the image was
  // opened, once the album's content is rendered (LOGIC-17).
  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current || isLoading || !data) return;
    restoredRef.current = true;
    if (navigationType !== "POP") return;
    const y = takeAlbumScroll(location.pathname);
    if (y !== null) requestAnimationFrame(() => window.scrollTo(0, y));
  }, [isLoading, data, navigationType, location.pathname]);
  const [isNavigatingUp, setIsNavigatingUp] = useState(false);
  const isNavigatingRef = useRef(false);
  const { rootAlbumId } = useSiteMetadata();

  // Get filter criteria from context
  const { criteria } = useFilter();

  // A single sort control (the Layout header dropdown) drives both the child-album grid and the image
  // grid on this page; see useShowAlbumSort below.
  const albumsSort = useSort("albums");

  // The whole album for the thumbnails' describing texts: every photo in the album's own order,
  // not the filtered and sorted list the grid shows (a photo is "bild 3 av 39" whatever the sorting).
  const titleAlbum = useMemo(
    () => (metadata && data ? { metadata, children: data } : undefined),
    [metadata, data]
  );

  const albumPropFromFile = useMemo(
    () => (metadata ? albumFromMetadata(metadata) : null),
    [metadata]
  );
  const albumPropToUse = albumPropFromFile ?? albumProp ?? undefined;
  const album = albumPropToUse ?? null; // was useAlbumMetadata: copied the prop into state one render late (REFAC-01)

  // Check if this is the root album
  const isRootAlbum = rootAlbumId !== null && albumId === rootAlbumId;

  // Build breadcrumbs from metadata
  const breadcrumbPath = useMemo<BreadcrumbPath | null>(() => {
    if (!metadata?.breadcrumbPath || metadata.breadcrumbPath.length === 0) {
      return null;
    }
    // Breadcrumbs component handles HTML entity decoding and BBCode parsing
    return metadata.breadcrumbPath;
  }, [metadata]);

  // Parse BBCode in album title for display
  const parsedTitle = useMemo(() => {
    if (!album || !album.title) {
      return null;
    }
    return parseBBCodeDecoded(album.title);
  }, [album]);

  // Separate albums and images from the data, then apply filters
  const albums = useMemo<Album[]>(() => {
    if (!data) {
      return [];
    }
    const allAlbums = data.filter(isAlbum);
    // Apply filters if any are active
    if (allAlbums.length > 0) {
      const filtered = applyFilters(allAlbums as Child[], criteria);
      return filtered.filter(isAlbum) as Album[];
    }
    return allAlbums;
  }, [data, criteria]);

  const images = useMemo<Image[]>(() => {
    if (!data) {
      return [];
    }
    const allImages = data.filter(isImage);
    // Apply filters if any are active
    if (allImages.length > 0) {
      const filtered = applyFilters(allImages as Child[], criteria);
      return filtered.filter(isImage) as Image[];
    }
    return allImages;
  }, [data, criteria]);

  // Show the header album reorder dropdown only on albums that contain photos; the root and
  // sub-albums-only pages show no reorder control.
  useShowAlbumSort(images.length > 0);

  // Default navigation handlers (path-based URLs when breadcrumbPath available)
  const handleAlbumClick = useCallback(
    (clickedAlbum: Album) => {
      if (onAlbumClick) {
        onAlbumClick(clickedAlbum);
      } else {
        const path =
          breadcrumbPath != null
            ? getChildAlbumPath(
                breadcrumbPath,
                clickedAlbum.title,
                clickedAlbum.id,
                (clickedAlbum as Child).path
              )
            : `/album/${clickedAlbum.id}`;
        navigate(path);
      }
    },
    [onAlbumClick, navigate, breadcrumbPath]
  );

  const handleImageClick = useCallback(
    (clickedImage: Image) => {
      if (onImageClick) {
        onImageClick(clickedImage);
      } else {
        const path =
          breadcrumbPath != null
            ? getImagePath(breadcrumbPath, clickedImage)
            : `/album/${albumId}/image/${clickedImage.id}`;
        rememberAlbumScroll(location.pathname, window.scrollY);
        navigate(path, { state: { fromAlbum: true } });
      }
    },
    [onImageClick, navigate, albumId, breadcrumbPath, location.pathname]
  );

  const handleBackClick = useCallback(() => {
    if (onBackClick) {
      onBackClick();
      return;
    }

    if (isRootAlbum) {
      return;
    }

    if (isNavigatingRef.current) {
      return;
    }

    isNavigatingRef.current = true;
    setIsNavigatingUp(true);
    try {
      // Get parent from breadcrumbPath
      if (breadcrumbPath && breadcrumbPath.length >= 2) {
        const parent = breadcrumbPath[breadcrumbPath.length - 2];
        navigate(withTrailingSlash(parent.path));
      } else {
        navigate("/");
      }
    } catch (err) {
      console.warn("Error navigating to parent, navigating to home:", err);
      navigate("/");
    } finally {
      isNavigatingRef.current = false;
      setIsNavigatingUp(false);
    }
  }, [onBackClick, navigate, isRootAlbum, breadcrumbPath]);

  const handleRetry = useCallback(() => {
    refetch();
  }, [refetch]);

  // Loading state
  if (isLoading) {
    return (
      <div
        className={
          className
            ? `album-detail album-detail-loading ${className}`
            : "album-detail album-detail-loading"
        }
      >
        {showBackButton && !isRootAlbum && (
          <button
            type="button"
            className="album-detail-back"
            onClick={handleBackClick}
            aria-label="Go up"
            disabled={isNavigatingUp}
          >
            <UpLabel />
          </button>
        )}
        {breadcrumbPath && breadcrumbPath.length > 0 && (
          <div className="album-detail-breadcrumbs">
            <Breadcrumbs path={breadcrumbPath} />
          </div>
        )}
        <AlbumGrid isLoading={true} />
        <ImageGrid isLoading={true} />
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div
        className={
          className
            ? `album-detail album-detail-error ${className}`
            : "album-detail album-detail-error"
        }
      >
        {showBackButton && !isRootAlbum && (
          <button
            type="button"
            className="album-detail-back"
            onClick={handleBackClick}
            aria-label="Go up"
            disabled={isNavigatingUp}
          >
            <UpLabel />
          </button>
        )}
        {breadcrumbPath && breadcrumbPath.length > 0 && (
          <div className="album-detail-breadcrumbs">
            <Breadcrumbs path={breadcrumbPath} />
          </div>
        )}
        <div
          className="album-detail-error-content"
          role="alert"
          aria-live="assertive"
        >
          <h2>Error Loading Album</h2>
          <p>{error.message}</p>
          <button
            type="button"
            onClick={handleRetry}
            aria-label="Retry loading album"
          >
            Retry
          </button>
          {error.code === "NOT_FOUND" && (
            <button
              type="button"
              onClick={() => navigate("/")}
              aria-label="Go to home page"
            >
              Go to Home
            </button>
          )}
        </div>
      </div>
    );
  }

  // Empty state (no children)
  // Defensive check: if data is null, we shouldn't be here (should be in loading/error state)
  // But handle it gracefully just in case
  if (!data || (albums.length === 0 && images.length === 0)) {
    return (
      <div
        className={
          className
            ? `album-detail album-detail-empty ${className}`
            : "album-detail album-detail-empty"
        }
      >
        {showBackButton && !isRootAlbum && (
          <button
            type="button"
            className="album-detail-back"
            onClick={handleBackClick}
            aria-label="Go up"
            disabled={isNavigatingUp}
          >
            <UpLabel />
          </button>
        )}
        {breadcrumbPath && breadcrumbPath.length > 0 && (
          <div className="album-detail-breadcrumbs">
            <Breadcrumbs path={breadcrumbPath} />
          </div>
        )}
        <AlbumDetailEmpty
          onBackClick={handleBackClick}
          showGoUp={!isRootAlbum}
        />
      </div>
    );
  }

  // Main content
  return (
    <ErrorBoundary>
      <div className={className ? `album-detail ${className}` : "album-detail"}>
        {showBackButton && !isRootAlbum && (
          <button
            type="button"
            className="album-detail-back"
            onClick={handleBackClick}
            aria-label="Go up"
            disabled={isNavigatingUp}
          >
            <UpLabel />
          </button>
        )}
        {breadcrumbPath && breadcrumbPath.length > 0 && (
          <div className="album-detail-breadcrumbs">
            <Breadcrumbs path={breadcrumbPath} />
          </div>
        )}

        {/* Album metadata */}
        {album && (
          <div className="album-detail-header">
            <SkinBanner />
            {!isRootAlbum &&
              showTitle &&
              parsedTitle &&
              (skin?.logo && metadata?.skinOwned ? (
                <img
                  className="album-detail-skin-logo"
                  src={skin.logo.image}
                  alt={skin.logo.alt ?? metadata?.albumTitle ?? "Album"}
                />
              ) : (
                <h2 className="album-detail-title">{parsedTitle}</h2>
              ))}
            {!isRootAlbum && showDescription && album.description && (
              <p className="album-detail-description">
                {parseBBCodeDecoded(album.description.trim())}
              </p>
            )}
            {!isRootAlbum && showDescription && (
              <AlbumWebsite
                title={metadata?.albumTitle ?? null}
                url={metadata?.website}
                className="album-detail-description"
              />
            )}
            {typeof album.summary === "string" && album.summary.trim() && (
              <p className="album-detail-summary">
                {parseBBCodeDecoded(album.summary.trim())}
              </p>
            )}
            {typeof album.ownerName === "string" && album.ownerName.trim() && (
              <p className="album-detail-owner">
                Owner: {decodeHtmlEntities(album.ownerName.trim())}
              </p>
            )}
            {!isRootAlbum && metadata?.totalDescendantImageCount != null && (
              <p className="album-detail-images-total">
                {metadata.totalDescendantImageCount} images total
              </p>
            )}
          </div>
        )}

        {/* Child albums */}
        {albums.length > 0 && (
          <section className="album-detail-albums" aria-label="Child albums">
            <AlbumGrid
              albums={albums}
              onAlbumClick={handleAlbumClick}
              sortOption={albumsSort.option}
            />
          </section>
        )}

        {/* Child images — sorted by the single sort control in the header (see useShowAlbumSort). */}
        {images.length > 0 && (
          <section className="album-detail-images" aria-label="Images">
            <ImageGrid
              images={images}
              onImageClick={handleImageClick}
              sortOption={albumsSort.option}
              album={titleAlbum}
            />
          </section>
        )}
      </div>
    </ErrorBoundary>
  );
}
