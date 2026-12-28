/**
 * AlbumDetailPage Component
 *
 * Displays album details including child albums and images. Loads album data
 * based on the album ID from the route parameters. Uses the AlbumDetail component
 * for rendering.
 *
 * @module frontend/src/pages
 */

import { plainText } from '../../../shared/plainText';
import { useParams, useNavigate } from 'react-router-dom';
import { useEffect, useMemo } from 'react';
import { AlbumDetail } from '@/components/AlbumDetail';
import { MatrixAlbum } from '@/components/MatrixAlbum';
import { useTheme } from '@/contexts/ThemeContext';
import { FilterPanel } from '@/components/FilterPanel';
import { parseAlbumId } from '@/utils/routeParams';
import { useAlbumData } from '@/hooks/useAlbumData';
import { useSiteMetadata } from '@/hooks/useSiteMetadata';
import { useDocumentHead } from '@/hooks/useDocumentHead';
import { useApplySkin } from '@/contexts';
import { getAlbumPath } from '@/utils/albumPath';
import type { RouteParams } from '@/types';

interface AlbumDetailPageProps {
  /** When provided (e.g. from PathResolverPage), use this instead of route params. */
  resolvedAlbumId?: number;
}

/**
 * AlbumDetailPage component
 *
 * Page-level component that handles route parameters and passes them to
 * the AlbumDetail component. Handles invalid album ID redirects.
 * When resolvedAlbumId is provided (path-based route), uses it instead of params.
 *
 * @returns React component
 */
export function AlbumDetailPage({ resolvedAlbumId: resolvedId }: AlbumDetailPageProps = {}) {
  const { id } = useParams<RouteParams>();
  const navigate = useNavigate();
  const { isClassic } = useTheme();

  const albumId = useMemo(() => {
    if (resolvedId !== undefined) return resolvedId;
    return parseAlbumId(id);
  }, [resolvedId, id]);

  // Redirect to 404 if album ID is invalid
  useEffect(() => {
    if (resolvedId !== undefined) return;
    if (id !== undefined && albumId === null) {
      navigate('/not-found', { replace: true });
    }
  }, [resolvedId, id, albumId, navigate]);

  // SEO head (SEO, 2026-11-26): per-album description + a self-referencing canonical, which also
  // collapses the /album/:id and clean-path routes for one album to a single indexable URL. Album
  // data is cached, so reading it here (the theme components fetch it too) is cheap.
  const { metadata } = useAlbumData(albumId);
  const { siteName, siteDescription } = useSiteMetadata();
  const albumCanonicalPath = metadata?.breadcrumbPath
    ? getAlbumPath(metadata.breadcrumbPath)
    : undefined;
  useDocumentHead({
    canonicalPath: albumCanonicalPath,
    // the static album page's description: plain text, without the standing request for details
    description: plainText(metadata?.albumDescription) || plainText(siteDescription) || siteName,
    ogTitle: metadata?.albumTitle ?? undefined,
    ogImage: metadata?.previewImage,
    ogType: 'website',
  });

  // THEME-ALBUM-01: apply the album's customer skin (cascaded from the backend) while on this album.
  useApplySkin(metadata?.skin);

  // Invalid album ID (will redirect, but show message in case redirect fails)
  if (albumId === null) {
    return (
      <div className="album-detail-page album-detail-page-error" role="alert" aria-live="assertive">
        <h2>Invalid Album ID</h2>
        <p>The album ID in the URL is invalid.</p>
        <button type="button" onClick={() => navigate('/')} aria-label="Go to home page">
          Go to Home
        </button>
      </div>
    );
  }

  // Classic theme: Gallery 2's Matrix album page (THEME-01)
  if (isClassic) return <MatrixAlbum albumId={albumId} />;

  // Use AlbumDetail component for rendering
  return (
    <div className="album-detail-page">
      <FilterPanel />
      <AlbumDetail albumId={albumId} />
    </div>
  );
}

export default AlbumDetailPage;
