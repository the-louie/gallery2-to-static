/**
 * HomePage Component
 *
 * Displays the root album on the home page. Discovers the root album ID
 * and displays its children using the RootAlbumListView (list layout).
 * Nested albums use AlbumGrid via AlbumDetailPage.
 *
 * @module frontend/src/pages
 */

import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { RootAlbumListView } from '@/components/RootAlbumListView';
import { MatrixAlbum } from '@/components/MatrixAlbum';
import { useTheme } from '@/contexts/ThemeContext';
import { FilterPanel } from '@/components/FilterPanel';
import { getAlbumPathFromAlbum } from '@/utils/albumPath';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { useSiteMetadata } from '@/hooks/useSiteMetadata';
import { homeTitle } from '../../../shared/pageTitle';
import { useAlbumData } from '@/hooks/useAlbumData';
import { useDocumentHead } from '@/hooks/useDocumentHead';
import { findRootAlbumId, DataLoadError } from '@/utils/dataLoader';
import type { Album } from '@/types';
import './HomePage.css';

/**
 * HomePage component
 *
 * Discovers and displays the root album. Shows loading state during discovery
 * and error state if root album cannot be found.
 *
 * @returns React component
 */
export function HomePage() {
  const navigate = useNavigate();
  const { isClassic } = useTheme();
  const [rootAlbumId, setRootAlbumId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<DataLoadError | null>(null);

  // SEO head (SEO, 2026-11-26): the home page is the site root.
  const { siteName, siteDescription } = useSiteMetadata();
  const { metadata } = useAlbumData(rootAlbumId);
  useDocumentHead({
    description: siteDescription,
    canonicalPath: '/',
    // A shared link to the start page shows the same title as the browser tab (the slogan for lanbilder.se).
    // No name yet (the site data is still loading): no og:title, as before.
    ogTitle: siteName ? homeTitle(siteName) : siteName,
    ogImage: metadata?.previewImage,
    ogType: 'website',
  });

  const handleAlbumClick = useCallback(
    (album: Album) => {
      navigate(getAlbumPathFromAlbum(album));
    },
    [navigate],
  );

  useEffect(() => {
    let isMounted = true;

    async function discoverRootAlbum() {
      setIsLoading(true);
      setError(null);

      try {
        const id = await findRootAlbumId();

        if (!isMounted) {
          return;
        }

        if (id === null) {
          setError(
            new DataLoadError(
              'Root album not found. Please ensure the gallery data is properly configured.',
              'NOT_FOUND',
            ),
          );
        } else {
          setRootAlbumId(id);
        }
      } catch (err) {
        if (!isMounted) {
          return;
        }

        const loadError =
          err instanceof DataLoadError
            ? err
            : new DataLoadError(
                'Failed to discover root album',
                'UNKNOWN_ERROR',
                err,
              );
        setError(loadError);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    discoverRootAlbum();

    return () => {
      isMounted = false;
    };
  }, []);

  if (isLoading) {
    return (
      <div className="home-page" role="status" aria-label="Loading gallery" aria-live="polite">
        <LoadingSpinner size="large" label="Loading gallery..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="home-page home-page-error" role="alert" aria-live="assertive">
        <h2>Error Loading Gallery</h2>
        <p>{error.message}</p>
      </div>
    );
  }

  if (rootAlbumId === null) {
    return (
      <div className="home-page home-page-error">
        <h2>Root Album Not Found</h2>
        <p>Unable to discover the root album. Please check the gallery configuration.</p>
      </div>
    );
  }

  // Classic theme: the root is the 2013 list of all albums (THEME-02; the Matrix frame otherwise,
  // THEME-01)
  if (isClassic) return <MatrixAlbum albumId={rootAlbumId} list />;

  return (
    <div className="home-page">
      <FilterPanel />
      <RootAlbumListView albumId={rootAlbumId} onAlbumClick={handleAlbumClick} />
    </div>
  );
}

export default HomePage;
