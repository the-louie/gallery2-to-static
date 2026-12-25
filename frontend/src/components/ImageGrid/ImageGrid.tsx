/**
 * ImageGrid Component
 *
 * A responsive grid component that displays image thumbnails with loading states,
 * empty states, and full accessibility support. Integrates with useAlbumData hook.
 * Uses virtual scrolling for efficient rendering of large datasets.
 *
 * @module frontend/src/components/ImageGrid
 */

import { useMemo, useCallback } from 'react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { useAlbumData } from '@/hooks/useAlbumData';
import { useScrollPosition } from '@/hooks/useScrollPosition';
import { useSort } from '@/hooks/useSort';
import { useFilter } from '@/contexts/FilterContext';
import { sortItems } from '@/utils/sorting';
import { getVisibleImages } from '@/utils/visibleImages';
import type { ImageGridProps, Image, SortOption } from '@/types';
import { ImageThumbnail } from '@/components/ImageThumbnail';
import { ImageGridSkeleton } from './ImageGridSkeleton';
import { ImageGridEmpty } from './ImageGridEmpty';
import { VirtualGrid } from '@/components/VirtualGrid';
import { photoAltText, type TitleAlbum } from '../../../../shared/pageTitle';
import './ImageGrid.css';

/**
 * ImageGrid component
 *
 * Displays images in a responsive grid layout with loading, error, and empty states.
 * Filters Child[] data to show only images (GalleryPhotoItem type).
 * Can work with provided images prop or load data using albumId.
 *
 * @param props - Component props
 * @returns React component
 */
export function ImageGrid({
  images: imagesProp,
  isLoading: isLoadingProp,
  onImageClick,
  className,
  albumId,
  sortOption: sortOptionProp,
  album,
}: Omit<ImageGridProps, 'images'> & {
  images?: ImageGridProps['images'];
  albumId?: number | null;
  sortOption?: SortOption;
  /**
   * The album the images are in, whole (every photo, in the album's own order, whatever the grid's
   * filter and sorting). With it a thumbnail gets the describing text of the static page
   * ("Fredag, DreamHack Summer 2008, bild 3 av 39"); without it, the photo's title.
   */
  album?: TitleAlbum;
}) {
  // Use hook if albumId is provided, otherwise use props
  const { data, isLoading: isLoadingHook, error, refetch } = useAlbumData(
    albumId ?? null,
  );

  // Get filter criteria from context
  const { criteria } = useFilter();

  // Get sort option from hook or use prop if provided
  const { option: sortOptionFromHook } = useSort('images');
  const sortOption = sortOptionProp ?? sortOptionFromHook;

  // Combine loading states: show loading if either prop or hook indicates loading
  // If isLoadingProp is explicitly provided, it takes precedence; otherwise use hook's state
  const isLoading = isLoadingProp !== undefined ? isLoadingProp : isLoadingHook;

  // Filter images from data or use provided images prop, then apply filters and sorting
  const images = useMemo(() => {
    // imagesProp (even an empty array): the parent has already filtered; only sort.
    if (imagesProp !== undefined) {
      return imagesProp.length > 0 && sortOption ? sortItems(imagesProp, sortOption) : imagesProp;
    }
    // Same filter + sort as the lightbox uses (getVisibleImages, LOGIC-16).
    return getVisibleImages(data, criteria, sortOption);
  }, [imagesProp, data, criteria, sortOption]);

  // Scroll position management (save only, no restoration)
  const { saveScrollPosition } = useScrollPosition(albumId ?? null, 'image-grid');

  const handleImageClick = useCallback(
    (image: Image) => {
      if (onImageClick) {
        onImageClick(image);
      }
    },
    [onImageClick],
  );

  const handleRetry = useCallback(() => {
    refetch();
  }, [refetch]);

  // Render function for virtual grid
  const renderImage = useCallback(
    (image: Image) => (
      <ImageThumbnail
        key={image.id}
        image={image}
        useThumbnail={true}
        onClick={handleImageClick}
        alt={album ? photoAltText(album, image) : undefined}
      />
    ),
    [handleImageClick, album],
  );

  // Loading state
  if (isLoading) {
    return (
      <ErrorBoundary>
        <ImageGridSkeleton className={className} />
      </ErrorBoundary>
    );
  }

  // Error state
  if (error) {
    return (
      <ErrorBoundary>
        <div
          className={className ? `image-grid-error ${className}` : 'image-grid-error'}
          role="alert"
          aria-live="assertive"
        >
          <p>Error loading images: {error.message}</p>
          <button type="button" onClick={handleRetry} aria-label="Retry loading images">
            Retry
          </button>
        </div>
      </ErrorBoundary>
    );
  }

  // Empty state
  if (images.length === 0) {
    return (
      <ErrorBoundary>
        <ImageGridEmpty className={className} />
      </ErrorBoundary>
    );
  }

  // Grid with images using virtual scrolling
  return (
    <ErrorBoundary>
      <VirtualGrid
        items={images}
        renderItem={renderImage}
        className={className ? `image-grid ${className}` : 'image-grid'}
        role="region"
        aria-label="Image grid"
        onScroll={saveScrollPosition}
      />
    </ErrorBoundary>
  );
}
