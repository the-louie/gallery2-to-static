import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@/test-utils';
import { HomePage } from './HomePage';
import { useSiteMetadata } from '@/hooks/useSiteMetadata';
import {
  findRootAlbumId,
  loadIndex,
  loadPathIndex,
  resolvePathToAlbumId,
} from '@/utils/dataLoader';
import { mockChildren } from '@/__mocks__/mockData';
import type { AlbumFile } from '../../../backend/types';

const albumFileForRoot: AlbumFile = {
  metadata: {
    albumId: 7,
    albumTitle: null,
    albumDescription: null,
    albumTimestamp: 0,
    ownerName: null,
  },
  children: mockChildren,
};

vi.mock('@/hooks/useSiteMetadata', () => ({
  useSiteMetadata: vi.fn().mockReturnValue({
    siteName: 'Test Gallery',
    siteDescription: 'Test',
    rootAlbumId: 7,
    isLoading: false,
    error: null,
  }),
}));

vi.mock('@/utils/dataLoader', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/utils/dataLoader')>();
  return {
    ...actual,
    findRootAlbumId: vi.fn(),
    loadIndex: vi.fn().mockResolvedValue({
      rootAlbumId: 7,
      rootAlbumFile: '7.json',
      siteName: 'Test Gallery',
      siteDescription: 'Test',
      generatedAt: '2026-01-01T00:00:00Z',
      metadata: {
        rootAlbumId: 7,
        rootAlbumTitle: 'Test Gallery',
        rootAlbumDescription: 'Test',
        rootAlbumTimestamp: null,
      },
    }),
    loadPathIndex: vi.fn().mockResolvedValue({}),
    resolvePathToAlbumId: vi.fn().mockResolvedValue(null),
  };
});

describe('HomePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(loadPathIndex).mockResolvedValue({});
    vi.mocked(resolvePathToAlbumId).mockResolvedValue(null);
    vi.mocked(loadIndex).mockResolvedValue({
      rootAlbumId: 7,
      rootAlbumFile: '7.json',
      siteName: 'Test Gallery',
      siteDescription: 'Test',
      generatedAt: '2026-01-01T00:00:00Z',
      metadata: {
        rootAlbumId: 7,
        rootAlbumTitle: 'Test Gallery',
        rootAlbumDescription: 'Test',
        rootAlbumTimestamp: null,
      },
    });
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => albumFileForRoot,
    } as Response);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('displays loading state initially', () => {
    vi.mocked(findRootAlbumId).mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve(7), 100)),
    );

    render(<HomePage />);
    const loadingElements = screen.getAllByRole('status', { name: /loading gallery/i });
    expect(loadingElements.length).toBeGreaterThan(0);
  });

  it('displays root album when found', async () => {
    vi.mocked(findRootAlbumId).mockResolvedValue(7);

    render(<HomePage />);

    await waitFor(() => {
      expect(findRootAlbumId).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.getByRole('region', { name: /root albums/i })).toBeInTheDocument();
    });

    expect(global.fetch).toHaveBeenCalledWith('/data/7.json');
  });

  it('displays error when root album not found', async () => {
    vi.mocked(findRootAlbumId).mockResolvedValue(null);

    render(<HomePage />);

    await waitFor(() => {
      expect(screen.getByText(/Error Loading Gallery/i)).toBeInTheDocument();
    });

    expect(
      screen.getByText(/Root album not found/i),
    ).toBeInTheDocument();
  });

  it('displays error when root album discovery fails', async () => {
    const error = new Error('Network error');
    vi.mocked(findRootAlbumId).mockRejectedValue(error);

    render(<HomePage />);

    await waitFor(() => {
      expect(screen.getByText(/Error Loading Gallery/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/Failed to discover root album/i)).toBeInTheDocument();
  });
});

describe('HomePage in the classic theme (THEME-01)', () => {
  beforeEach(() => localStorage.clear());

  it('the root is a Matrix album page', async () => {
    vi.mocked(findRootAlbumId).mockResolvedValue(7);
    render(<HomePage />, { defaultTheme: 'classic' });
    await waitFor(() => {
      expect(document.querySelector('.g2-matrix-album, [aria-label="Loading album"], .giError')).not.toBeNull();
    });
    expect(screen.queryByRole('region', { name: /root albums/i })).toBeNull();
  });

  // Kept last: these tests load the root album, which the data cache then holds for the rest of the file.
  // The title of a shared link (og:title) follows the start page title: the slogan for lanbilder.se,
  // the site's own name for any other site.
  describe('share title (og:title)', () => {
    const ogTitle = () =>
      document.head
        .querySelector('meta[property="og:title"]')
        ?.getAttribute('content');
    const site = (siteName: string | null) =>
      vi.mocked(useSiteMetadata).mockReturnValue({
        siteName,
        siteDescription: 'Test',
        rootAlbumId: 7,
        isLoading: false,
        error: null,
      });

    afterEach(() => {
      site('Test Gallery');
    });

    it('is the slogan on lanbilder.se', async () => {
      site('lanbilder.se');
      vi.mocked(findRootAlbumId).mockResolvedValue(7);
      render(<HomePage />);
      await waitFor(() => {
        expect(ogTitle()).toBe(
          'lanbilder.se: världens största samling lanparty-bilder',
        );
      });
    });

    it('is absent while the site name is not loaded yet', async () => {
      site(null);
      vi.mocked(findRootAlbumId).mockResolvedValue(7);
      render(<HomePage />);
      await waitFor(() => {
        expect(screen.queryAllByRole('status', { name: /loading gallery/i }))
          .toHaveLength(0);
      });
      expect(ogTitle()).toBeUndefined();
    });

    it('is the site name on another site, not the slogan', async () => {
      vi.mocked(findRootAlbumId).mockResolvedValue(7);
      render(<HomePage />);
      await waitFor(() => {
        expect(ogTitle()).toBe('Test Gallery');
      });
    });
  });
});
