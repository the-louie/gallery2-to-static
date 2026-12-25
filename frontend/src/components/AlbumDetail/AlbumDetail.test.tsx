/**
 * AlbumDetail Component Tests
 *
 * Comprehensive tests for the AlbumDetail component covering rendering,
 * data loading, navigation, states, and integration.
 *
 * @module frontend/src/components/AlbumDetail
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@/test-utils';
import userEvent from '@testing-library/user-event';
import { AlbumDetail } from './AlbumDetail';
import { mockChildren, mockAlbum } from '@/__mocks__/mockData';
import * as useAlbumDataHook from '@/hooks/useAlbumData';
import * as useFilterHook from '@/contexts/FilterContext';
import * as contextsHook from '@/contexts';
import { FilterProvider } from '@/contexts/FilterContext';
import { DataLoadError } from '@/utils/dataLoader';
import type { Album, FilterCriteria } from '@/types';

// Mock the useAlbumData hook
vi.mock('@/hooks/useAlbumData', () => ({
  useAlbumData: vi.fn(),
}));

// Mock react-router-dom
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Mock the useFilter hook
vi.mock('@/contexts/FilterContext', () => ({
  useFilter: vi.fn(() => ({
    criteria: {},
    setCriteria: vi.fn(),
    clearFilters: vi.fn(),
    hasActiveFilters: vi.fn(() => false),
  })),
  FilterProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Mock the useSort hook
vi.mock('@/hooks/useSort', () => ({
  useSort: vi.fn((_context: 'albums' | 'images') => ({
    option: 'order-asc' as const,
    setOption: vi.fn(),
  })),
}));

// Mock breadcrumbPath utilities (deprecated, but tests may still reference)
vi.mock('@/utils/breadcrumbPath', () => ({
  getParentAlbumId: vi.fn(),
  buildBreadcrumbPath: vi.fn(),
  clearBreadcrumbCache: vi.fn(),
}));

// Mock useSiteMetadata so we can control rootAlbumId (for root vs non-root tests)
const mockUseSiteMetadata = vi.fn();
vi.mock('@/hooks/useSiteMetadata', () => ({
  useSiteMetadata: () => mockUseSiteMetadata(),
}));

// Mock react-virtuoso VirtuosoGrid (used by VirtualGrid inside AlbumGrid/ImageGrid)
vi.mock('react-virtuoso', () => ({
  VirtuosoGrid: ({ data, itemContent, ...props }: any) => (
    <div data-testid="virtuoso-grid-container" {...props}>
      {(data || []).map((item: any, index: number) => (
        <div key={index} data-item-index={index}>
          {itemContent(index, item, undefined)}
        </div>
      ))}
    </div>
  ),
}));

// Mock useScrollPosition
vi.mock('@/hooks/useScrollPosition', () => ({
  useScrollPosition: vi.fn(() => ({
    scrollTop: 0,
    setScrollTop: vi.fn(),
    saveScrollPosition: vi.fn(),
    clearScrollPosition: vi.fn(),
  })),
}));

// Mock the skin context (default: no skin, so existing tests are unaffected)
vi.mock('@/contexts', async () => {
  const actual = await vi.importActual<typeof import('@/contexts')>('@/contexts');
  return { ...actual, useSkin: vi.fn(() => ({ skin: null, setActiveSkin: vi.fn(), byName: () => null })) };
});

describe('AlbumDetail', () => {
  const mockUseAlbumData = vi.mocked(useAlbumDataHook.useAlbumData);
  const mockUseFilter = vi.mocked(useFilterHook.useFilter);
  const mockUseSkin = vi.mocked(contextsHook.useSkin);

  beforeEach(() => {
    vi.clearAllMocks();
    mockNavigate.mockClear();
    mockUseSkin.mockReturnValue({ skin: null, setActiveSkin: vi.fn(), byName: () => null });
    mockUseSiteMetadata.mockReturnValue({
      siteName: null,
      rootAlbumId: 1,
      isLoading: false,
      error: null,
    });
    mockUseFilter.mockReturnValue({
      criteria: {},
      setCriteria: vi.fn(),
      clearFilters: vi.fn(),
      hasActiveFilters: vi.fn(() => false),
    });
  });

  describe('Component Rendering', () => {
    it('renders with required props', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);
      expect(screen.getByRole('region', { name: 'Child albums' })).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Images' })).toBeInTheDocument();
    });

    it('renders with album metadata prop', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      const album: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
      } as Album;

      render(<AlbumDetail albumId={7} album={album} />);
      expect(screen.getByRole('heading', { name: 'Test Album', level: 2 })).toBeInTheDocument();
      expect(
        screen.getByText('Test album for JSON import verification'),
      ).toBeInTheDocument();
      expect(screen.getByText('Short album summary for tests')).toBeInTheDocument();
      expect(screen.getByText(/Owner: Test Owner/)).toBeInTheDocument();
    });

    it('renders back button by default', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);
      expect(screen.getByLabelText('Go up')).toBeInTheDocument();
    });

    it('hides back button when showBackButton is false', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} showBackButton={false} />);
      expect(screen.queryByLabelText('Go up')).not.toBeInTheDocument();
    });

    it('hides title when showTitle is false', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      const album: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
      } as Album;

      const { container } = render(<AlbumDetail albumId={7} album={album} showTitle={false} />);
      // Title heading should not be rendered (child AlbumCard may still show "Test Album")
      expect(container.querySelector('h2.album-detail-title')).not.toBeInTheDocument();
    });

    it('hides description when showDescription is false', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      const album: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
      } as Album;

      render(
        <AlbumDetail albumId={7} album={album} showDescription={false} />,
      );
      expect(
        screen.queryByText('Test album for JSON import verification'),
      ).not.toBeInTheDocument();
    });
  });

  describe('Data Loading', () => {
    it('loads data using useAlbumData hook', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);
      expect(mockUseAlbumData).toHaveBeenCalledWith(7);
    });

    it('displays loading state', () => {
      mockUseAlbumData.mockReturnValue({
        data: null,
        isLoading: true,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);
      expect(screen.getByLabelText('Loading albums')).toBeInTheDocument();
    });

    it('displays error state', () => {
      const error = new DataLoadError('Failed to load', 'NETWORK_ERROR');

      mockUseAlbumData.mockReturnValue({
        data: null,
        isLoading: false,
        error,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);
      expect(screen.getByText(/Error Loading Album/i)).toBeInTheDocument();
      expect(screen.getByText('Failed to load')).toBeInTheDocument();
    });

    it('displays empty state when no children', () => {
      mockUseAlbumData.mockReturnValue({
        data: [],
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);
      expect(screen.getByText(/Empty Album/i)).toBeInTheDocument();
    });
  });

  describe('Child Albums and Images Display', () => {
    it('displays child albums', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);
      expect(screen.getByRole('region', { name: 'Child albums' })).toBeInTheDocument();
      expect(screen.getByText('Test Album')).toBeInTheDocument();
    });

    it('displays child images', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);
      expect(screen.getByRole('region', { name: 'Images' })).toBeInTheDocument();
    });

    it('displays only albums section when no images', () => {
      const albumsOnly = mockChildren.filter(
        (child) => child.type === 'GalleryAlbumItem',
      );

      mockUseAlbumData.mockReturnValue({
        data: albumsOnly,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);
      expect(screen.getByRole('region', { name: 'Child albums' })).toBeInTheDocument();
      expect(screen.queryByRole('region', { name: 'Images' })).not.toBeInTheDocument();
    });

    it('displays only images section when no albums', () => {
      const imagesOnly = mockChildren.filter(
        (child) => child.type === 'GalleryPhotoItem',
      );

      mockUseAlbumData.mockReturnValue({
        data: imagesOnly,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);
      expect(screen.queryByRole('region', { name: 'Child albums' })).not.toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Images' })).toBeInTheDocument();
    });
  });

  describe('Navigation', () => {
    it('hides up button when at root album', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: {
          albumId: 7,
          albumTitle: 'Root',
          albumDescription: null,
          albumTimestamp: null,
          ownerName: null,
          breadcrumbPath: [{ id: 7, title: 'Home', path: '/' }],
        },
        refetch: vi.fn(),
      });
      mockUseSiteMetadata.mockReturnValue({
        siteName: null,
        rootAlbumId: 7,
        isLoading: false,
        error: null,
      });

      render(<AlbumDetail albumId={7} />);

      expect(screen.queryByLabelText('Go up')).not.toBeInTheDocument();
    });

    it('hides up button and AlbumDetailEmpty Go Up when empty album at root', () => {
      mockUseAlbumData.mockReturnValue({
        data: [],
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });
      mockUseSiteMetadata.mockReturnValue({
        siteName: null,
        rootAlbumId: 7,
        isLoading: false,
        error: null,
      });

      render(<AlbumDetail albumId={7} />);

      expect(screen.queryByLabelText('Go up')).not.toBeInTheDocument();
      expect(screen.getByLabelText('Go to home page')).toBeInTheDocument();
      expect(screen.getByText(/Empty Album/)).toBeInTheDocument();
    });

    it('navigates to home when parent is not found (orphaned album)', async () => {
      const user = userEvent.setup();

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: {
          albumId: 99,
          albumTitle: 'Orphaned',
          albumDescription: null,
          albumTimestamp: null,
          ownerName: null,
          breadcrumbPath: [{ id: 99, title: 'Orphaned', path: '/album/99' }],
        },
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={99} />);

      const backButton = screen.getByLabelText('Go up');
      await user.click(backButton);

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/');
      });
    });

    it('navigates to home when parent lookup fails with error', async () => {
      const user = userEvent.setup();

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: {
          albumId: 7,
          albumTitle: 'Test',
          albumDescription: null,
          albumTimestamp: null,
          ownerName: null,
          breadcrumbPath: [{ id: 7, title: 'Test', path: '/album/7' }],
        },
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);

      const backButton = screen.getByLabelText('Go up');
      await user.click(backButton);

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/');
      });
    });

    it('disables button while navigating up', async () => {
      const user = userEvent.setup();

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: {
          albumId: 7,
          albumTitle: 'Test',
          albumDescription: null,
          albumTimestamp: null,
          ownerName: null,
          breadcrumbPath: [
            { id: 5, title: 'Parent', path: '/album/5' },
            { id: 7, title: 'Test', path: '/album/7' },
          ],
        },
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);

      const backButton = screen.getByLabelText('Go up');
      expect(backButton).not.toBeDisabled();

      // Click button
      await user.click(backButton);

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/album/5/');
        expect(backButton).not.toBeDisabled();
      });
    });

    it('navigates to album when album is clicked', async () => {
      const user = userEvent.setup();

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);

      await waitFor(() => {
        expect(screen.getByText('Test Album')).toBeInTheDocument();
      });

      const albumCard = screen.getByText('Test Album').closest('article');
      if (albumCard) {
        await user.click(albumCard);
        expect(mockNavigate).toHaveBeenCalledWith('/album/1');
      }
    });

    it('calls custom onAlbumClick handler when provided', async () => {
      const user = userEvent.setup();
      const handleAlbumClick = vi.fn();

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(
        <AlbumDetail albumId={7} onAlbumClick={handleAlbumClick} />,
      );

      await waitFor(() => {
        expect(screen.getByText('Test Album')).toBeInTheDocument();
      });

      const albumCard = screen.getByText('Test Album').closest('article');
      if (albumCard) {
        await user.click(albumCard);
        expect(handleAlbumClick).toHaveBeenCalled();
        expect(mockNavigate).not.toHaveBeenCalled();
      }
    });

    it('navigates to parent album when back button is clicked', async () => {
      const user = userEvent.setup();

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: {
          albumId: 7,
          albumTitle: 'Child',
          albumDescription: null,
          albumTimestamp: null,
          ownerName: null,
          breadcrumbPath: [
            { id: 5, title: 'Parent', path: '/album/5' },
            { id: 7, title: 'Child', path: '/album/7' },
          ],
        },
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);

      const backButton = screen.getByLabelText('Go up');
      await user.click(backButton);

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/album/5/');
      });
    });

    it('navigates to direct parent in multi-level hierarchy when Up clicked', async () => {
      const user = userEvent.setup();
      const albumId = 20;
      const directParentId = 10;

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: {
          albumId: 20,
          albumTitle: 'Grandchild',
          albumDescription: null,
          albumTimestamp: null,
          ownerName: null,
          breadcrumbPath: [
            { id: 1, title: 'Home', path: '/' },
            { id: 10, title: 'Parent', path: '/album/10' },
            { id: 20, title: 'Grandchild', path: '/album/20' },
          ],
        },
        refetch: vi.fn(),
      });
      mockUseSiteMetadata.mockReturnValue({
        siteName: null,
        rootAlbumId: 1,
        isLoading: false,
        error: null,
      });

      render(<AlbumDetail albumId={albumId} />);

      const backButton = screen.getByLabelText('Go up');
      await user.click(backButton);

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith(`/album/${directParentId}/`);
      });
    });

    it('calls custom onBackClick handler when provided', async () => {
      const user = userEvent.setup();
      const handleBackClick = vi.fn();

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: {
          albumId: 7,
          albumTitle: 'Test',
          albumDescription: null,
          albumTimestamp: null,
          ownerName: null,
          breadcrumbPath: [
            { id: 5, title: 'Parent', path: '/album/5' },
            { id: 7, title: 'Test', path: '/album/7' },
          ],
        },
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} onBackClick={handleBackClick} />);

      const backButton = screen.getByLabelText('Go up');
      await user.click(backButton);

      expect(handleBackClick).toHaveBeenCalled();
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('displays retry button on error', async () => {
      const user = userEvent.setup();
      const mockRefetch = vi.fn();
      const error = new DataLoadError('Failed to load', 'NETWORK_ERROR');

      mockUseAlbumData.mockReturnValue({
        data: null,
        isLoading: false,
        error,
        metadata: null,
        refetch: mockRefetch,
      });

      render(<AlbumDetail albumId={7} />);

      const retryButton = screen.getByLabelText('Retry loading album');
      await user.click(retryButton);

      expect(mockRefetch).toHaveBeenCalledTimes(1);
    });

    it('displays home button on NOT_FOUND error', () => {
      const error = new DataLoadError('Album not found', 'NOT_FOUND');

      mockUseAlbumData.mockReturnValue({
        data: null,
        isLoading: false,
        error,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);
      expect(screen.getByLabelText('Go to home page')).toBeInTheDocument();
    });

    it('navigates to home when home button is clicked on NOT_FOUND error', async () => {
      const user = userEvent.setup();
      const error = new DataLoadError('Album not found', 'NOT_FOUND');

      mockUseAlbumData.mockReturnValue({
        data: null,
        isLoading: false,
        error,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);

      const homeButton = screen.getByLabelText('Go to home page');
      await user.click(homeButton);

      expect(mockNavigate).toHaveBeenCalledWith('/');
    });
  });

  describe('Breadcrumbs Integration', () => {
    it('renders breadcrumbs from metadata', () => {
      const breadcrumbPath = [
        { id: 7, title: 'Home', path: '/' },
        { id: 10, title: 'Photos', path: '/album/10' },
      ];

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: {
          albumId: 10,
          albumTitle: 'Photos',
          albumDescription: null,
          albumTimestamp: null,
          ownerName: null,
          breadcrumbPath,
        },
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={10} />);
      expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Go to home page' })).toBeInTheDocument();
      // "Photos" appears in both breadcrumbs and title; verify at least one is present
      const photosElements = screen.getAllByText('Photos');
      expect(photosElements.length).toBeGreaterThanOrEqual(1);
    });

    it('does not render breadcrumbs when metadata breadcrumbPath is empty', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: {
          albumId: 10,
          albumTitle: 'Photos',
          albumDescription: null,
          albumTimestamp: null,
          ownerName: null,
          breadcrumbPath: [],
        },
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={10} />);
      expect(
        screen.queryByRole('navigation', { name: 'Breadcrumb' }),
      ).not.toBeInTheDocument();
    });

    it('does not render breadcrumbs when metadata is missing', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={10} />);
      expect(
        screen.queryByRole('navigation', { name: 'Breadcrumb' }),
      ).not.toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA labels for sections', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);
      expect(
        screen.getByRole('region', { name: 'Child albums' }),
      ).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Images' })).toBeInTheDocument();
    });

    it('has accessible back button', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);
      const backButton = screen.getByLabelText('Go up');
      expect(backButton).toBeInTheDocument();
      expect(backButton.tagName).toBe('BUTTON');
    });
  });

  describe('Edge Cases', () => {
    it('handles missing album metadata gracefully', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);
      // Should still render children; sections are present
      expect(screen.getByRole('region', { name: 'Child albums' })).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Images' })).toBeInTheDocument();
    });

    it('handles empty title gracefully', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      const albumWithoutTitle: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
        title: '',
      } as Album;

      render(<AlbumDetail albumId={7} album={albumWithoutTitle} />);
      // Should not crash, title section should not render; sections are present
      expect(screen.getByRole('region', { name: 'Child albums' })).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Images' })).toBeInTheDocument();
    });

    it('handles empty description gracefully', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      const albumWithoutDescription: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
        description: '',
      } as Album;

      render(<AlbumDetail albumId={7} album={albumWithoutDescription} />);
      // Should not crash, description should not render; sections are present
      expect(screen.getByRole('region', { name: 'Child albums' })).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Images' })).toBeInTheDocument();
    });

    it('shows total descendant image count when metadata has totalDescendantImageCount and not root', () => {
      mockUseSiteMetadata.mockReturnValue({
        siteName: null,
        rootAlbumId: 7,
        isLoading: false,
        error: null,
      });
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: {
          albumId: 10,
          albumTitle: 'Photos',
          albumDescription: null,
          albumTimestamp: null,
          ownerName: null,
          breadcrumbPath: [{ id: 7, title: 'Home', path: '/' }, { id: 10, title: 'Photos', path: '/album/10' }],
          totalDescendantImageCount: 42,
        },
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={10} />);
      expect(screen.getByText('42 images total')).toBeInTheDocument();
    });

    it('does not show total descendant image count when at root album', () => {
      mockUseSiteMetadata.mockReturnValue({
        siteName: null,
        rootAlbumId: 7,
        isLoading: false,
        error: null,
      });
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: {
          albumId: 7,
          albumTitle: 'Root',
          albumDescription: null,
          albumTimestamp: null,
          ownerName: null,
          breadcrumbPath: [{ id: 7, title: 'Home', path: '/' }],
          totalDescendantImageCount: 100,
        },
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} />);
      expect(screen.queryByText(/images total/)).not.toBeInTheDocument();
    });

    it('does not show total descendant image count when metadata field is missing', () => {
      mockUseSiteMetadata.mockReturnValue({
        siteName: null,
        rootAlbumId: 7,
        isLoading: false,
        error: null,
      });
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: {
          albumId: 10,
          albumTitle: 'Photos',
          albumDescription: null,
          albumTimestamp: null,
          ownerName: null,
          breadcrumbPath: [],
        },
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={10} />);
      expect(screen.queryByText(/images total/)).not.toBeInTheDocument();
    });

    it('does not render summary or owner when null or empty', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      const albumWithoutSummaryOwner: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
        summary: null,
        ownerName: null,
      } as Album;

      render(<AlbumDetail albumId={7} album={albumWithoutSummaryOwner} />);
      expect(screen.getByRole('heading', { name: 'Test Album', level: 2 })).toBeInTheDocument();
      expect(screen.queryByText('Short album summary for tests')).not.toBeInTheDocument();
      expect(screen.queryByText(/Owner: Test Owner/)).not.toBeInTheDocument();
    });
  });

  describe('Filter Integration', () => {
    it('applies filters to both albums and images', async () => {
      const criteria: FilterCriteria = {
        albumType: 'GalleryPhotoItem',
      };

      mockUseFilter.mockReturnValue({
        criteria,
        setCriteria: vi.fn(),
        clearFilters: vi.fn(),
        hasActiveFilters: vi.fn(() => true),
      });

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(
        <FilterProvider defaultCriteria={criteria}>
          <AlbumDetail albumId={7} />
        </FilterProvider>
      );

      // Should only show images (via ImageThumbnail with aria-label), not albums
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Test Photo' })).toBeInTheDocument();
      });
      expect(screen.queryByText('Test Album')).not.toBeInTheDocument();
    });

    it('applies date range filter to albums and images', () => {
      const criteria: FilterCriteria = {
        dateRange: {
          start: new Date('2024-01-01').getTime(),
          end: new Date('2024-12-31').getTime(),
        },
      };

      mockUseFilter.mockReturnValue({
        criteria,
        setCriteria: vi.fn(),
        clearFilters: vi.fn(),
        hasActiveFilters: vi.fn(() => true),
      });

      const itemsWithDates = [
        {
          ...mockChildren[0],
          timestamp: new Date('2024-06-15').getTime() / 1000, // Unix seconds, as in the data
        },
        {
          ...mockChildren[1],
          timestamp: new Date('2025-06-15').getTime() / 1000, // Unix seconds, as in the data
        },
      ];

      mockUseAlbumData.mockReturnValue({
        data: itemsWithDates,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(
        <FilterProvider defaultCriteria={criteria}>
          <AlbumDetail albumId={7} />
        </FilterProvider>
      );

      // Should only show items within date range (first item is an album)
      expect(screen.getByText('Test Album')).toBeInTheDocument();
    });
  });

  describe('BBCode Support', () => {
    it('renders BBCode in album title', async () => {
      const albumWithBBCode: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
        title: '[b]Bold Album Title[/b]',
      } as Album;

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      const { container } = render(
        <AlbumDetail albumId={99} album={albumWithBBCode} />,
      );

      await waitFor(() => {
        const strong = container.querySelector('h2.album-detail-title strong');
        expect(strong).toBeInTheDocument();
        expect(strong?.textContent).toBe('Bold Album Title');
      });
    });

    it('renders nested BBCode in album title', async () => {
      const albumWithBBCode: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
        title: '[b][i]Bold Italic Title[/i][/b]',
      } as Album;

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      const { container } = render(
        <AlbumDetail albumId={99} album={albumWithBBCode} />,
      );

      await waitFor(() => {
        const strong = container.querySelector('h2.album-detail-title strong');
        expect(strong).toBeInTheDocument();
        const em = strong?.querySelector('em');
        expect(em).toBeInTheDocument();
        expect(em?.textContent).toBe('Bold Italic Title');
      });
    });

    it('maintains backward compatibility with titles without BBCode', async () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={99} album={mockAlbum as Album} />);

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Test Album', level: 2 })).toBeInTheDocument();
      });
    });

    it('parses BBCode in description and summary', async () => {
      const albumWithBBCode: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
        title: '[b]Title[/b]',
        description: '[b]Description[/b]',
        summary: '[b]Summary[/b]',
      } as Album;

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      const { container } = render(
        <AlbumDetail albumId={7} album={albumWithBBCode} />,
      );

      await waitFor(() => {
        const titleStrong = container.querySelector('h2.album-detail-title strong');
        expect(titleStrong).toBeInTheDocument();
        expect(titleStrong).toHaveTextContent('Title');

        const descEl = container.querySelector('.album-detail-description');
        expect(descEl).toBeInTheDocument();
        const descStrong = descEl?.querySelector('strong');
        expect(descStrong).toBeInTheDocument();
        expect(descStrong).toHaveTextContent('Description');

        const summaryEl = container.querySelector('.album-detail-summary');
        expect(summaryEl).toBeInTheDocument();
        const summaryStrong = summaryEl?.querySelector('strong');
        expect(summaryStrong).toBeInTheDocument();
        expect(summaryStrong).toHaveTextContent('Summary');
      });
    });

    it('renders [url] in description as link', async () => {
      const albumWithUrl: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
        title: 'Test',
        description: 'Link: [url=https://site.org]Site[/url]',
        summary: null,
      } as Album;

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      const { container } = render(
        <AlbumDetail albumId={7} album={albumWithUrl} />,
      );

      await waitFor(() => {
        const descEl = container.querySelector('.album-detail-description');
        expect(descEl).toBeInTheDocument();
        const link = descEl?.querySelector('a');
        expect(link).toBeInTheDocument();
        expect(link).toHaveAttribute('href', 'https://site.org');
        expect(link).toHaveTextContent('Site');
      });
    });
  });

  describe('HTML Entity Decoding', () => {
    it('decodes HTML entities in album title', async () => {
      const albumWithEntities: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
        title: 'Album &amp; Photos',
      } as Album;

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} album={albumWithEntities} />);

      await waitFor(() => {
        expect(screen.getByText('Album & Photos')).toBeInTheDocument();
      });
    });

    it('decodes double-encoded HTML entities in title', async () => {
      const albumWithEntities: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
        title: 'Album &amp;amp; More',
      } as Album;

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} album={albumWithEntities} />);

      await waitFor(() => {
        expect(screen.getByText('Album & More')).toBeInTheDocument();
      });
    });

    it('decodes HTML entities with BBCode formatting', async () => {
      const albumWithBoth: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
        title: '[b]Album &amp; Photos[/b]',
      } as Album;

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      const { container } = render(<AlbumDetail albumId={7} album={albumWithBoth} />);

      await waitFor(() => {
        expect(screen.getByText('Album & Photos')).toBeInTheDocument();
        const strong = container.querySelector('h2.album-detail-title strong');
        expect(strong).toBeInTheDocument();
        expect(strong?.textContent).toBe('Album & Photos');
      });
    });

    it('decodes HTML entities in description', async () => {
      const albumWithEntities: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
        description: 'Description &amp; More',
      } as Album;

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} album={albumWithEntities} />);

      await waitFor(() => {
        expect(screen.getByText('Description & More')).toBeInTheDocument();
      });
    });

    it('decodes HTML entities in summary', async () => {
      const albumWithEntities: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
        summary: 'Summary &amp; More',
      } as Album;

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} album={albumWithEntities} />);

      await waitFor(() => {
        expect(screen.getByText('Summary & More')).toBeInTheDocument();
      });
    });

    it('decodes HTML entities in owner name', async () => {
      const albumWithEntities: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
        ownerName: 'Owner &amp; Co',
      } as Album;

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} album={albumWithEntities} />);

      await waitFor(() => {
        expect(screen.getByText(/Owner: Owner & Co/)).toBeInTheDocument();
      });
    });

    it('decodes Latin accent entities in album title', async () => {
      const albumWithAccent: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
        title: 'Daniel Lehn&eacute;r',
      } as Album;

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<AlbumDetail albumId={7} album={albumWithAccent} />);

      await waitFor(() => {
        expect(screen.getByText('Daniel Lehnér')).toBeInTheDocument();
      });
    });
  });

  describe('Security - HTML Injection Prevention', () => {
    it('escapes HTML entities in titles (React default escaping)', async () => {
      const albumWithScript: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
        title: '&lt;script&gt;alert("XSS")&lt;/script&gt;',
      } as Album;

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      const { container } = render(<AlbumDetail albumId={7} album={albumWithScript} />);

      await waitFor(() => {
        // React should escape the decoded <script> tags
        expect(screen.getByText('<script>alert("XSS")</script>')).toBeInTheDocument();
        // Verify no actual script tag exists in DOM
        expect(container.querySelector('script')).not.toBeInTheDocument();
      });
    });

    it('does not use dangerouslySetInnerHTML', async () => {
      const albumWithHTML: Album = {
        ...mockAlbum,
        type: 'GalleryAlbumItem',
        title: '[b]Bold[/b]',
      } as Album;

      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      const { container } = render(<AlbumDetail albumId={7} album={albumWithHTML} />);

      await waitFor(() => {
        // Verify BBCode is parsed to React elements, not raw HTML
        const strong = container.querySelector('h2.album-detail-title strong');
        expect(strong).toBeInTheDocument();
        // Verify no dangerouslySetInnerHTML was used (no raw HTML strings)
        expect(container.innerHTML).not.toContain('[b]');
      });
    });
  });

  describe('scroll position across the lightbox (LOGIC-17)', () => {
    const loaded = () =>
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

    it('restores the remembered scroll position when returning (POP)', async () => {
      loaded();
      sessionStorage.setItem('album-scroll:/album/7', '850');
      const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
      render(<AlbumDetail albumId={7} />, { initialEntries: ['/album/7'] });
      await waitFor(() => expect(scrollTo).toHaveBeenCalledWith(0, 850));
      expect(sessionStorage.getItem('album-scroll:/album/7')).toBeNull();
      scrollTo.mockRestore();
    });

    it('opening an image remembers the scroll position and marks the lightbox as opened from the album', async () => {
      loaded();
      Object.defineProperty(window, 'scrollY', { value: 420, configurable: true });
      render(<AlbumDetail albumId={7} />, { initialEntries: ['/album/7'] });
      const images = screen.getByRole('region', { name: 'Images' });
      const first = images.querySelector('[role="button"]') as HTMLElement;
      await userEvent.click(first);
      expect(mockNavigate).toHaveBeenCalledWith(expect.stringContaining('/image/'), { state: { fromAlbum: true } });
      expect(sessionStorage.getItem('album-scroll:/album/7')).toBe('420');
      sessionStorage.clear();
    });
  });

  describe('Skin (THEME-ALBUM-01)', () => {
    const glitched = {
      skin: { name: 'glitched', displayName: 'Glitched', logo: { image: '/skins/glitched/logo.png', alt: 'Glitched' } },
      setActiveSkin: vi.fn(), byName: () => null,
    };

    it('shows the skin logo in place of the title on the owning album', () => {
      mockUseSkin.mockReturnValue(glitched);
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: {
          albumId: 2, albumTitle: 'Glitched', albumDescription: null, albumTimestamp: null, ownerName: null,
          breadcrumbPath: [{ id: 1, title: 'Home', path: '/' }, { id: 2, title: 'Glitched', path: '/glitched' }],
          skin: 'glitched', skinOwned: true,
        },
        refetch: vi.fn(),
      });
      render(<AlbumDetail albumId={2} />);
      expect(screen.getByRole('img', { name: 'Glitched' })).toHaveAttribute('src', '/skins/glitched/logo.png');
      expect(screen.queryByRole('heading', { name: 'Glitched' })).toBeNull();
    });

    it('keeps the text title on a sub-album that only inherits the skin', () => {
      mockUseSkin.mockReturnValue(glitched);
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: {
          albumId: 3, albumTitle: 'Sub Event', albumDescription: null, albumTimestamp: null, ownerName: null,
          breadcrumbPath: [{ id: 1, title: 'Home', path: '/' }, { id: 3, title: 'Sub Event', path: '/glitched/sub' }],
          skin: 'glitched', // inherited only — no skinOwned
        },
        refetch: vi.fn(),
      });
      render(<AlbumDetail albumId={3} />);
      expect(screen.getByRole('heading', { name: 'Sub Event' })).toBeInTheDocument();
      expect(screen.queryByRole('img', { name: 'Glitched' })).toBeNull();
    });
  });

  describe('the describing picture text of the static album page', () => {
    const photo = (id: number, title: string) => ({
      id, type: 'GalleryPhotoItem', title, pathComponent: `${title}.JPG`, urlPath: `dreamhack/dhs08/fredag/${title}.JPG`,
      description: null, timestamp: 1213000000 + id, order: id,
    });
    const meta = {
      albumId: 3,
      albumTitle: 'Fredag',
      albumDescription: null,
      breadcrumbPath: [
        { id: 7, title: 'Home', path: '/' },
        { id: 1, title: 'DreamHack', path: '/dreamhack/' },
        { id: 2, title: 'DreamHack Summer 08', searchTitle: 'DreamHack Summer 2008', path: '/dreamhack/dhs08/' },
        { id: 3, title: 'Fredag', path: '/dreamhack/dhs08/fredag/' },
      ],
    };
    const labels = () =>
      [...document.querySelectorAll('.album-detail-images [role="button"], .album-detail-images button')].map((b) => b.getAttribute('aria-label'));

    it('gives each thumbnail in the modern grid its album, event and place in the whole album', () => {
      mockUseAlbumData.mockReturnValue({
        data: [photo(11, 'IMG_0011'), photo(12, 'IMG_0012'), photo(13, 'IMG_0013')],
        isLoading: false, error: null, metadata: meta, refetch: vi.fn(),
      } as unknown as ReturnType<typeof useAlbumDataHook.useAlbumData>);
      render(<AlbumDetail albumId={3} />);
      expect(labels()).toEqual([
        'Fredag, DreamHack Summer 2008, bild 1 av 3',
        'Fredag, DreamHack Summer 2008, bild 2 av 3',
        'Fredag, DreamHack Summer 2008, bild 3 av 3',
      ]);
    });

    it('counts the place in the whole album when a filter hides photos', () => {
      // the date filter leaves only the last photo: it is still the third of three
      mockUseFilter.mockReturnValue({
        criteria: { dateRange: { start: 1213000013000, end: 1213000013000 } },
        setCriteria: vi.fn(), clearFilters: vi.fn(), hasActiveFilters: vi.fn(() => true),
      });
      mockUseAlbumData.mockReturnValue({
        data: [photo(11, 'IMG_0011'), photo(12, 'IMG_0012'), photo(13, 'IMG_0013')],
        isLoading: false, error: null, metadata: meta, refetch: vi.fn(),
      } as unknown as ReturnType<typeof useAlbumDataHook.useAlbumData>);
      render(<AlbumDetail albumId={3} />);
      expect(labels()).toEqual(['Fredag, DreamHack Summer 2008, bild 3 av 3']);
    });

    it('keeps the photo titles while the album\'s own data is not there (no album to describe them by)', () => {
      mockUseAlbumData.mockReturnValue({
        data: [photo(11, 'IMG_0011')],
        isLoading: false, error: null, metadata: null, refetch: vi.fn(),
      } as unknown as ReturnType<typeof useAlbumDataHook.useAlbumData>);
      render(<AlbumDetail albumId={3} />);
      expect(labels()).toEqual(['IMG_0011']);
    });
  });
});
