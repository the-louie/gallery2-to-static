/**
 * ImageGrid Component Tests
 *
 * Comprehensive tests for the ImageGrid component covering rendering,
 * data loading, filtering, states, and integration.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@/test-utils';
import { DataLoadError } from '@/utils/dataLoader';
import userEvent from '@testing-library/user-event';
import { ImageGrid } from './ImageGrid';
import { mockPhotos, mockChildren, mockEmptyChildren } from '@/__mocks__/mockData';
import * as useAlbumDataHook from '@/hooks/useAlbumData';
import * as useFilterHook from '@/contexts/FilterContext';
import { FilterProvider } from '@/contexts/FilterContext';
import type { FilterCriteria } from '@/types';

// Mock the useAlbumData hook
vi.mock('@/hooks/useAlbumData', () => ({
  useAlbumData: vi.fn(),
}));

// Mock the useScrollPosition hook
vi.mock('@/hooks/useScrollPosition', () => ({
  useScrollPosition: vi.fn(() => ({
    scrollTop: 0,
    setScrollTop: vi.fn(),
    saveScrollPosition: vi.fn(),
    clearScrollPosition: vi.fn(),
  })),
}));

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
  useSort: vi.fn(() => ({
    option: 'order-asc' as const,
    setOption: vi.fn(),
  })),
}));

// Mock react-virtuoso VirtuosoGrid (used by VirtualGrid)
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

describe('ImageGrid', () => {
  const mockUseAlbumData = vi.mocked(useAlbumDataHook.useAlbumData);
  const mockUseFilter = vi.mocked(useFilterHook.useFilter);

  beforeEach(() => {
    vi.clearAllMocks();
    // Default filter state (no active filters)
    mockUseFilter.mockReturnValue({
      criteria: {},
      setCriteria: vi.fn(),
      clearFilters: vi.fn(),
      hasActiveFilters: vi.fn(() => false),
    });
  });

  describe('Component Rendering with Images Prop', () => {
    it('renders images from props', async () => {
      mockUseAlbumData.mockReturnValue({
        data: null,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<ImageGrid images={mockPhotos} />);
      // Images render after lazy-load fallback timeout
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Test Photo' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Portrait Photo' })).toBeInTheDocument();
      });
    });

    it('renders loading state when isLoading prop is true', () => {
      mockUseAlbumData.mockReturnValue({
        data: null,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<ImageGrid images={[]} isLoading={true} />);
      expect(screen.getByLabelText('Loading images')).toBeInTheDocument();
    });

    it('renders empty state when images array is empty', () => {
      mockUseAlbumData.mockReturnValue({
        data: null,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<ImageGrid images={[]} />);
      expect(screen.getByText('No images found')).toBeInTheDocument();
    });
  });

  describe('Data Loading Integration', () => {
    it('loads data using useAlbumData when albumId is provided', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<ImageGrid albumId={7} />);
      expect(mockUseAlbumData).toHaveBeenCalledWith(7);
    });

    it('filters images from loaded data', async () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<ImageGrid albumId={7} />);
      // Should only show images, not albums (wait for lazy load)
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Test Photo' })).toBeInTheDocument();
      });
      expect(screen.queryByText('Test Album')).not.toBeInTheDocument();
    });

    it('renders loading state from hook', () => {
      mockUseAlbumData.mockReturnValue({
        data: null,
        isLoading: true,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<ImageGrid albumId={7} />);
      expect(screen.getByLabelText('Loading images')).toBeInTheDocument();
    });

    it('renders error state from hook', () => {
      const mockError = new DataLoadError('Failed to load', 'NETWORK_ERROR', new Error('Network error'));

      mockUseAlbumData.mockReturnValue({
        data: null,
        isLoading: false,
        error: mockError,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<ImageGrid albumId={7} />);
      expect(screen.getByText(/Error loading images/)).toBeInTheDocument();
      expect(screen.getByText(/Failed to load/)).toBeInTheDocument();
    });

    it('handles empty data from hook', () => {
      mockUseAlbumData.mockReturnValue({
        data: mockEmptyChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<ImageGrid albumId={7} />);
      expect(screen.getByText('No images found')).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('displays retry button on error', async () => {
      const mockRefetch = vi.fn();
      const mockError = new DataLoadError('Failed to load', 'NETWORK_ERROR', new Error('Network error'));

      mockUseAlbumData.mockReturnValue({
        data: null,
        isLoading: false,
        error: mockError,
        metadata: null,
        refetch: mockRefetch,
      });

      const user = userEvent.setup();
      render(<ImageGrid albumId={7} />);

      const retryButton = screen.getByLabelText('Retry loading images');
      await user.click(retryButton);

      expect(mockRefetch).toHaveBeenCalledTimes(1);
    });
  });

  describe('Image Click Handling', () => {
    it('calls onImageClick when image is clicked', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();

      mockUseAlbumData.mockReturnValue({
        data: null,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<ImageGrid images={mockPhotos} onImageClick={handleClick} />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Test Photo' })).toBeInTheDocument();
      });

      const imageThumbnail = screen.getByRole('button', { name: 'Test Photo' });
      await user.click(imageThumbnail);
      expect(handleClick).toHaveBeenCalledWith(mockPhotos[0]);
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA attributes', async () => {
      mockUseAlbumData.mockReturnValue({
        data: null,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<ImageGrid images={mockPhotos} />);
      const grid = screen.getByRole('region', { name: 'Image grid' });
      expect(grid).toBeInTheDocument();
    });

    it('has aria-busy during loading', () => {
      mockUseAlbumData.mockReturnValue({
        data: null,
        isLoading: true,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<ImageGrid albumId={7} />);
      // Loading state is shown via skeleton, but grid itself should not be busy
      expect(screen.getByLabelText('Loading images')).toHaveAttribute('aria-busy', 'true');
    });
  });

  describe('Edge Cases', () => {
    it('handles null albumId gracefully', () => {
      mockUseAlbumData.mockReturnValue({
        data: null,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<ImageGrid albumId={null} />);
      expect(mockUseAlbumData).toHaveBeenCalledWith(null);
    });

    it('prioritizes images prop over loaded data', async () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<ImageGrid images={mockPhotos} albumId={7} />);
      // Should show images from prop, not from loaded data (wait for lazy load)
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Test Photo' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Portrait Photo' })).toBeInTheDocument();
      });
    });

    it('handles mixed data with albums and photos', async () => {
      mockUseAlbumData.mockReturnValue({
        data: mockChildren,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(<ImageGrid albumId={7} />);
      // Should only show images (wait for lazy load)
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Test Photo' })).toBeInTheDocument();
      });
      expect(screen.queryByText('Test Album')).not.toBeInTheDocument();
    });
  });

  describe('Filter Integration', () => {
    it('applies date range filter to images', async () => {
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

      const imagesWithDates = [
        {
          ...mockPhotos[0],
          timestamp: new Date('2024-06-15').getTime() / 1000, // Unix seconds, as in the data
        },
        {
          ...mockPhotos[0],
          id: 99,
          timestamp: new Date('2025-06-15').getTime() / 1000, // Unix seconds, as in the data
        },
      ];

      mockUseAlbumData.mockReturnValue({
        data: imagesWithDates,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(
        <FilterProvider defaultCriteria={criteria}>
          <ImageGrid albumId={7} />
        </FilterProvider>
      );

      // Should only show image within date range (wait for lazy load)
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Test Photo' })).toBeInTheDocument();
      });
    });

    it('applies type filter to images', async () => {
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
          <ImageGrid albumId={7} />
        </FilterProvider>
      );

      // Should only show images (wait for lazy load)
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Test Photo' })).toBeInTheDocument();
      });
      expect(screen.queryByText('Test Album')).not.toBeInTheDocument();
    });

    it('shows empty state when filters result in no images', () => {
      const criteria: FilterCriteria = {
        albumType: 'GalleryAlbumItem',
      };

      mockUseFilter.mockReturnValue({
        criteria,
        setCriteria: vi.fn(),
        clearFilters: vi.fn(),
        hasActiveFilters: vi.fn(() => true),
      });

      mockUseAlbumData.mockReturnValue({
        data: mockPhotos,
        isLoading: false,
        error: null,
        metadata: null,
        refetch: vi.fn(),
      });

      render(
        <FilterProvider defaultCriteria={criteria}>
          <ImageGrid albumId={7} />
        </FilterProvider>
      );

      expect(screen.getByText('No images found')).toBeInTheDocument();
    });
  });
});

describe('ImageGrid: the describing picture text, the same as in the static album page', () => {
  const crumb = (id: number, title: string, searchTitle?: string) => ({ id, title, searchTitle, path: `/${id}/` });
  const metadata = {
    albumTitle: 'Fredag',
    breadcrumbPath: [crumb(7, 'Home'), crumb(1, 'DreamHack'), crumb(2, 'DreamHack Summer 08', 'DreamHack Summer 2008'), crumb(3, 'Fredag')],
  };
  const pic = (id: number, title: string | null, file: string, photographer?: string) =>
    ({ ...mockPhotos[0], id, title, description: null, pathComponent: file, urlPath: `dreamhack/dhs08/fredag/${file}`, photographer }) as (typeof mockPhotos)[number];
  const photos = [pic(1, 'IMG_0001', 'IMG_0001.JPG'), pic(2, 'Louie  vid scenen', 'IMG_0002.JPG'), pic(3, null, 'IMG_0003.JPG', ' Edwin  Vikman ')];
  const whole = { metadata, children: photos };
  const names = () => screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'));

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useFilterHook.useFilter).mockReturnValue({ criteria: {}, setCriteria: vi.fn(), clearFilters: vi.fn(), hasActiveFilters: vi.fn(() => false) });
    vi.mocked(useAlbumDataHook.useAlbumData).mockReturnValue({ data: null, isLoading: false, error: null, metadata: null, refetch: vi.fn() });
  });

  it('describes a photo whose title is a file name by album, event and place; a real title is kept', () => {
    render(<ImageGrid images={photos} album={whole} />);
    expect(names()).toEqual([
      'Fredag, DreamHack Summer 2008, bild 1 av 3',
      'Louie vid scenen',
      'Fredag, DreamHack Summer 2008, bild 3 av 3, foto: Edwin Vikman',
    ]);
  });

  it('keeps the place in the album when the grid shows fewer photos in another order', () => {
    render(<ImageGrid images={[photos[2]!, photos[0]!]} album={whole} />);
    expect(names()).toEqual([
      'Fredag, DreamHack Summer 2008, bild 3 av 3, foto: Edwin Vikman',
      'Fredag, DreamHack Summer 2008, bild 1 av 3',
    ]);
  });

  it('uses the photo title without the album, and "Image" when the photo has no title either', () => {
    render(<ImageGrid images={photos} />);
    expect(names()).toEqual(['IMG_0001', 'Louie  vid scenen', 'Image']);
  });

  it('puts the same text on the picture itself once it is shown', async () => {
    render(<ImageGrid images={[photos[0]!]} album={whole} />);
    await waitFor(() => {
      expect(screen.getByRole('img', { name: 'Fredag, DreamHack Summer 2008, bild 1 av 3' })).toBeInTheDocument();
    });
  });
});
