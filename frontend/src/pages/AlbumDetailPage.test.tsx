import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@/test-utils';
import { AlbumDetailPage } from './AlbumDetailPage';
import { useAlbumData } from '@/hooks/useAlbumData';
import { useParams } from 'react-router-dom';
import { DataLoadError } from '@/utils/dataLoader';
import { mockChildren } from '@/__mocks__/mockData';
import type { BreadcrumbPath } from '@/types';

// Mock the useAlbumData hook (used by AlbumDetail component)
vi.mock('@/hooks/useAlbumData', () => ({
  useAlbumData: vi.fn(),
}));

// Mock react-router-dom
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useParams: vi.fn(),
    useNavigate: () => mockNavigate,
  };
});

describe('AlbumDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockNavigate.mockClear();
  });

  it('displays loading state', () => {
    vi.mocked(useAlbumData).mockReturnValue({
      data: null,
      metadata: null,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    });

    vi.mocked(useParams).mockReturnValue({ id: '7' });

    render(<AlbumDetailPage />, { initialEntries: ['/album/7'] });

    // AlbumDetail shows loading state with AlbumGridSkeleton
    expect(screen.getByLabelText('Loading albums')).toBeInTheDocument();
  });

  it('displays albums and images when data is loaded', async () => {
    vi.mocked(useAlbumData).mockReturnValue({
      data: mockChildren,
      metadata: null,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    vi.mocked(useParams).mockReturnValue({ id: '7' });

    render(<AlbumDetailPage />, { initialEntries: ['/album/7'] });

    await waitFor(() => {
      expect(screen.getByRole('region', { name: 'Child albums' })).toBeInTheDocument();
    });

    expect(screen.getByRole('region', { name: 'Images' })).toBeInTheDocument();
  });

  it('sets the album description as plain text without the standing request for details', async () => {
    vi.mocked(useAlbumData).mockReturnValue({
      data: mockChildren,
      metadata: { albumId: 7, albumTitle: 'Testlan', albumDescription: '[b]Partyt[/b] i\nElmia. Om du har fler detaljer eller mer information tas det gärna emot, maila till info@example.com', breadcrumbPath: [] } as never,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
    vi.mocked(useParams).mockReturnValue({ id: '7' });
    render(<AlbumDetailPage />, { initialEntries: ['/album/7'] });
    await waitFor(() =>
      expect(document.head.querySelector('meta[property="og:description"]')?.getAttribute('content')).toBe('Partyt i Elmia.'),
    );
    expect(document.head.querySelector('meta[name="description"]')?.getAttribute('content')).toBe('Partyt i Elmia.');
  });

  it('displays error message when album not found', () => {
    const error = new DataLoadError('Album not found', 'NOT_FOUND');

    vi.mocked(useAlbumData).mockReturnValue({
      data: null,
      metadata: null,
      isLoading: false,
      error,
      refetch: vi.fn(),
    });

    vi.mocked(useParams).mockReturnValue({ id: '999' });

    render(<AlbumDetailPage />, { initialEntries: ['/album/999'] });

    expect(screen.getByText(/Error Loading Album/i)).toBeInTheDocument();
    expect(screen.getByText('Album not found')).toBeInTheDocument();
  });

  it('displays error message on network error', () => {
    const error = new DataLoadError('Network error', 'NETWORK_ERROR');

    vi.mocked(useAlbumData).mockReturnValue({
      data: null,
      metadata: null,
      isLoading: false,
      error,
      refetch: vi.fn(),
    });

    vi.mocked(useParams).mockReturnValue({ id: '7' });

    render(<AlbumDetailPage />, { initialEntries: ['/album/7'] });

    expect(screen.getByText(/Error Loading Album/i)).toBeInTheDocument();
    expect(screen.getByText('Network error')).toBeInTheDocument();
  });

  it('displays empty state when album has no children', () => {
    vi.mocked(useAlbumData).mockReturnValue({
      data: [],
      metadata: null,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    vi.mocked(useParams).mockReturnValue({ id: '7' });

    render(<AlbumDetailPage />, { initialEntries: ['/album/7'] });

    expect(screen.getByText(/Empty Album/i)).toBeInTheDocument();
    expect(
      screen.getByText(/This album contains no albums or images/i),
    ).toBeInTheDocument();
  });

  it('redirects to 404 when album ID is invalid', () => {
    vi.mocked(useAlbumData).mockReturnValue({
      data: null,
      metadata: null,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    vi.mocked(useParams).mockReturnValue({ id: 'invalid' });

    render(<AlbumDetailPage />, { initialEntries: ['/album/invalid'] });

    expect(mockNavigate).toHaveBeenCalledWith('/not-found', { replace: true });
  });

  describe('Breadcrumb Integration', () => {
    it('displays breadcrumbs when path is available in metadata', async () => {
      const breadcrumbPath: BreadcrumbPath = [
        { id: 7, title: 'Home', path: '/' },
        { id: 10, title: 'Photos', path: '/album/10' },
      ];

      vi.mocked(useAlbumData).mockReturnValue({
        data: mockChildren,
        metadata: {
          albumId: 10,
          albumTitle: 'Photos',
          albumDescription: null,
          albumTimestamp: null,
          ownerName: null,
          breadcrumbPath,
        },
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      vi.mocked(useParams).mockReturnValue({ id: '10' });

      render(<AlbumDetailPage />, { initialEntries: ['/album/10'] });

      await waitFor(() => {
        expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
      });

      expect(screen.getByRole('link', { name: 'Go to home page' })).toBeInTheDocument();
      expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Photos');
    });

    it('does not display breadcrumbs when path is empty in metadata', () => {
      vi.mocked(useAlbumData).mockReturnValue({
        data: mockChildren,
        metadata: {
          albumId: 10,
          albumTitle: 'Photos',
          albumDescription: null,
          albumTimestamp: null,
          ownerName: null,
          breadcrumbPath: [],
        },
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      vi.mocked(useParams).mockReturnValue({ id: '10' });

      render(<AlbumDetailPage />, { initialEntries: ['/album/10'] });

      expect(
        screen.queryByRole('navigation', { name: 'Breadcrumb' }),
      ).not.toBeInTheDocument();
    });

    it('does not display breadcrumbs when metadata is missing', () => {
      vi.mocked(useAlbumData).mockReturnValue({
        data: mockChildren,
        metadata: null,
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      vi.mocked(useParams).mockReturnValue({ id: '10' });

      render(<AlbumDetailPage />, { initialEntries: ['/album/10'] });

      expect(
        screen.queryByRole('navigation', { name: 'Breadcrumb' }),
      ).not.toBeInTheDocument();
    });
  });
});

describe('AlbumDetailPage in the classic theme (THEME-01)', () => {
  beforeEach(() => localStorage.clear());

  it('renders the Matrix album page instead of AlbumDetail', () => {
    vi.mocked(useAlbumData).mockReturnValue({
      data: mockChildren,
      metadata: { albumId: 7, albumTitle: 'Root', albumDescription: null, albumTimestamp: null, ownerName: null, breadcrumbPath: [{ id: 7, title: 'Home', path: '/' }] },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
    vi.mocked(useParams).mockReturnValue({ id: '7' });
    render(<AlbumDetailPage />, { initialEntries: ['/album/7'], defaultTheme: 'classic' });
    expect(document.querySelector('.g2-matrix-album')).not.toBeNull();
    expect(document.querySelector('.gsThumbMatrix')).not.toBeNull();
    expect(screen.queryByLabelText('Go up')).toBeNull();
  });
});
