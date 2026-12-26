/**
 * ImageDetailPage Component
 *
 * Displays image in lightbox modal. Handles both hierarchical route
 * (`/album/:albumId/image/:imageId`) and legacy route (`/image/:id`).
 * Loads album data and finds the current image, then displays it in
 * the lightbox with navigation support.
 *
 * @module frontend/src/pages
 */

import { Suspense, lazy } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useMemo } from "react";
import { parseAlbumImageParams, parseImageId } from "@/utils/routeParams";
import { useAlbumData } from "@/hooks/useAlbumData";
import { useLightbox } from "@/hooks/useLightbox";
import { useSiteMetadata } from "@/hooks/useSiteMetadata";
import { useDocumentHead } from "@/hooks/useDocumentHead";
import { getAlbumPath, getItemPath } from "@/utils/albumPath";
import { getImageUrl, getResizedImageUrl } from "@/utils/imageUrl";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { MatrixPhoto } from "@/components/MatrixPhoto";
import { useTheme } from "@/contexts/ThemeContext";
import { useFilter } from "@/contexts/FilterContext";
import { useApplySkin } from "@/contexts";
import { useSort } from "@/hooks/useSort";
import { getVisibleImages } from "@/utils/visibleImages";
import { photoAltText, photoShare } from "../../../shared/pageTitle";
import { stripBBCodeTags } from "@/utils/bbcode";
import type { RouteParams, Image } from "@/types";

// Lazy load Lightbox component for code splitting
const Lightbox = lazy(() =>
  import("@/components/Lightbox").then((module) => ({
    default: module.Lightbox,
  }))
);

interface ImageDetailPageProps {
  /** When provided (e.g. from PathResolverPage), use these instead of route params. */
  resolvedAlbumId?: number;
  resolvedImageId?: number;
}

/**
 * ImageDetailPage component
 *
 * Loads album data and displays the current image in a lightbox modal.
 * Supports path-based route (resolvedAlbumId/resolvedImageId), hierarchical routes
 * (`/album/:albumId/image/:imageId`), and legacy routes (`/image/:id`).
 *
 * @returns React component
 */
export function ImageDetailPage({
  resolvedAlbumId: resolvedAlbumIdProp,
  resolvedImageId: resolvedImageIdProp,
}: ImageDetailPageProps = {}) {
  const params = useParams<RouteParams>();
  const navigate = useNavigate();
  const { isClassic } = useTheme();

  const routeParams = useMemo(() => {
    if (
      resolvedAlbumIdProp !== undefined &&
      resolvedImageIdProp !== undefined
    ) {
      return { albumId: resolvedAlbumIdProp, imageId: resolvedImageIdProp };
    }
    if (params.albumId && params.imageId) {
      return parseAlbumImageParams(params.albumId, params.imageId);
    }
    if (params.id) {
      return { albumId: null, imageId: parseImageId(params.id) };
    }
    return { albumId: null, imageId: null };
  }, [
    resolvedAlbumIdProp,
    resolvedImageIdProp,
    params.albumId,
    params.imageId,
    params.id,
  ]);

  const {
    data: albumData,
    metadata,
    isLoading,
    error,
  } = useAlbumData(routeParams.albumId);

  const albumPath = useMemo(
    () =>
      metadata?.breadcrumbPath
        ? getAlbumPath(metadata.breadcrumbPath)
        : undefined,
    [metadata?.breadcrumbPath]
  );

  const breadcrumbPath = metadata?.breadcrumbPath ?? null;

  // The album's images in the grid's order and with its filters, so next/previous and
  // "N of M" match what the user clicked in (LOGIC-16).
  const { criteria } = useFilter();
  const { option: imageSortOption } = useSort("images");
  const images = useMemo<Image[]>(
    () => getVisibleImages(albumData, criteria, imageSortOption),
    [albumData, criteria, imageSortOption]
  );

  // Find current image from album data
  const currentImage = useMemo<Image | null>(() => {
    if (routeParams.imageId === null || images.length === 0) {
      return null;
    }
    return images.find((img) => img.id === routeParams.imageId) || null;
  }, [routeParams.imageId, images]);

  // The picture's describing text, the same as the static photo page's. The place is counted in the
  // whole album in its own order, not in the filtered and sorted list the arrows step through.
  const lightboxAlt = useMemo(
    () =>
      currentImage && metadata && albumData
        ? photoAltText({ metadata, children: albumData }, currentImage) ||
          undefined
        : undefined,
    [currentImage, metadata, albumData]
  );

  const lightboxState = useLightbox(
    images,
    albumPath,
    routeParams.albumId ?? undefined,
    routeParams.imageId ?? undefined
  );

  // Redirect to 404 if IDs are invalid
  useEffect(() => {
    if (
      (params.albumId !== undefined ||
        params.imageId !== undefined ||
        params.id !== undefined) &&
      (routeParams.imageId === null ||
        (routeParams.albumId !== null && routeParams.imageId === null))
    ) {
      navigate("/not-found", { replace: true });
    }
  }, [params, routeParams, navigate]);

  // SEO head (SEO, 2026-11-26): an image page is thin and near-duplicate of its album, so its
  // canonical points at the album; og:url and og:image are the photo's, so a shared link previews the picture (SEO-04).
  const { siteDescription } = useSiteMetadata();
  // The share title and description are the ones the static page has (photoShare): a crawler that runs
  // scripts must not get other texts than one that reads the HTML only.
  const share =
    currentImage && metadata
      ? photoShare({ metadata, children: albumData ?? [] }, currentImage)
      : null;
  const shareDescription = share?.description
    ? stripBBCodeTags(share.description).replace(/\s+/g, " ").trim()
    : "";
  useDocumentHead({
    canonicalPath: albumPath,
    description:
      shareDescription ||
      metadata?.albumDescription?.trim() ||
      currentImage?.title ||
      siteDescription,
    ogTitle:
      share?.title || currentImage?.title || metadata?.albumTitle || undefined,
    ogUrlPath:
      currentImage && albumPath
        ? getItemPath(currentImage, albumPath)
        : undefined,
    ogImage: currentImage
      ? (getResizedImageUrl(currentImage) ?? getImageUrl(currentImage, false))
      : undefined,
    ogType: "website",
  });

  // THEME-ALBUM-01: apply the album's customer skin while viewing a photo in it.
  useApplySkin(metadata?.skin);

  // Handle error state (album not found or image not found)
  // Classic theme: Gallery 2's Matrix photo page instead of the lightbox (THEME-01)
  if (
    isClassic &&
    routeParams.albumId !== null &&
    routeParams.imageId !== null
  ) {
    return (
      <MatrixPhoto
        albumId={routeParams.albumId}
        imageId={routeParams.imageId}
      />
    );
  }

  if (routeParams.albumId !== null && error) {
    return (
      <div
        className="image-detail-page image-detail-page-error"
        role="alert"
        aria-live="assertive"
      >
        <h2>Error Loading Image</h2>
        <p>{error.message}</p>
        <button
          type="button"
          onClick={() => navigate("/")}
          aria-label="Go to home page"
        >
          Go to Home
        </button>
      </div>
    );
  }

  // Handle case where image is not found in album
  if (
    routeParams.imageId !== null &&
    !isLoading &&
    albumData !== null &&
    currentImage === null &&
    routeParams.albumId !== null
  ) {
    return (
      <div
        className="image-detail-page image-detail-page-error"
        role="alert"
        aria-live="assertive"
      >
        <h2>Image Not Found</h2>
        <p>The image was not found in this album.</p>
        <button
          type="button"
          onClick={() =>
            navigate(
              albumPath ??
                (routeParams.albumId != null
                  ? `/album/${routeParams.albumId}`
                  : "/")
            )
          }
          aria-label="Go back to album"
        >
          Go Back to Album
        </button>
      </div>
    );
  }

  // Handle invalid image ID
  if (
    routeParams.imageId === null &&
    (params.imageId !== undefined || params.id !== undefined)
  ) {
    return (
      <div
        className="image-detail-page image-detail-page-error"
        role="alert"
        aria-live="assertive"
      >
        <h2>Invalid Image ID</h2>
        <p>The image ID in the URL is invalid.</p>
        <button
          type="button"
          onClick={() => navigate("/")}
          aria-label="Go to home page"
        >
          Go to Home
        </button>
      </div>
    );
  }

  // Show loading state while album data is loading
  if (routeParams.albumId !== null && isLoading) {
    return (
      <div
        className="image-detail-page image-detail-page-loading"
        role="status"
        aria-label="Loading image"
        aria-live="polite"
      >
        <LoadingSpinner size="large" label="Loading image..." />
      </div>
    );
  }

  // Handle legacy route without album context
  if (routeParams.albumId === null && routeParams.imageId !== null) {
    return (
      <div
        className="image-detail-page image-detail-page-error"
        role="alert"
        aria-live="assertive"
      >
        <h2>Legacy Route Not Supported</h2>
        <p>
          The legacy image route requires album context. Please use the album
          image route format: /album/:albumId/image/:imageId
        </p>
        <button
          type="button"
          onClick={() => navigate("/")}
          aria-label="Go to home page"
        >
          Go to Home
        </button>
      </div>
    );
  }

  // Render lightbox if image is available
  // Note: Lightbox will only render if isOpen is true and image is not null
  return (
    <div className="image-detail-page">
      {currentImage !== null ? (
        <Suspense
          fallback={<LoadingSpinner size="large" label="Loading lightbox..." />}
        >
          <Lightbox
            isOpen={true}
            image={currentImage}
            albumContext={images}
            albumId={routeParams.albumId}
            onClose={lightboxState.closeLightbox}
            onNext={lightboxState.navigateToNext}
            onPrevious={lightboxState.navigateToPrevious}
            breadcrumbPath={breadcrumbPath}
            alt={lightboxAlt}
          />
        </Suspense>
      ) : null}
    </div>
  );
}

export default ImageDetailPage;
