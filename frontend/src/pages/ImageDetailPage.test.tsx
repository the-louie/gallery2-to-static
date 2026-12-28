import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, cleanup } from '@/test-utils';
import { ImageDetailPage } from './ImageDetailPage';
import { useParams } from 'react-router-dom';
import type { Image } from '@/types';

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

// Mock useAlbumData for hierarchical route tests
const mockUseAlbumData = vi.fn();
vi.mock('@/hooks/useAlbumData', () => ({
  useAlbumData: (id: number | null) => mockUseAlbumData(id),
}));

describe('ImageDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockNavigate.mockClear();
    mockUseAlbumData.mockReturnValue({
      data: null,
      metadata: null,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
  });

  it('displays legacy route message for /image/:id without album context', () => {
    vi.mocked(useParams).mockReturnValue({ id: '42' });

    render(<ImageDetailPage />, { initialEntries: ['/image/42'] });

    expect(screen.getByText(/Legacy Route Not Supported/i)).toBeInTheDocument();
    expect(
      screen.getByText(/album image route format/i),
    ).toBeInTheDocument();
  });

  it('displays error when image ID is invalid', () => {
    vi.mocked(useParams).mockReturnValue({ id: 'invalid' });

    render(<ImageDetailPage />, { initialEntries: ['/image/invalid'] });

    expect(screen.getByText(/Invalid Image ID/i)).toBeInTheDocument();
    expect(
      screen.getByText(/The image ID in the URL is invalid/i),
    ).toBeInTheDocument();
  });

  it('redirects to 404 when image ID is invalid', () => {
    vi.mocked(useParams).mockReturnValue({ id: 'invalid' });

    render(<ImageDetailPage />, { initialEntries: ['/image/invalid'] });

    expect(mockNavigate).toHaveBeenCalledWith('/not-found', { replace: true });
  });

  it('displays home link for legacy route', () => {
    vi.mocked(useParams).mockReturnValue({ id: '42' });

    render(<ImageDetailPage />, { initialEntries: ['/image/42'] });

    const homeLink = screen.getByRole('button', { name: /go to home page/i });
    expect(homeLink).toBeInTheDocument();
  });

  it('shows lightbox when album 338910 data loads with image 395090 (hierarchical route)', () => {
    const image395090: Image = {
      id: 395090,
      type: 'GalleryPhotoItem',
      hasChildren: false,
      title: '',
      description: null,
      summary: null,
      ownerName: 'David Hulth',
      pathComponent: 'dreamhack/dhs07/dhs07crew/hulth/onsdag/IMG_3817.JPG',
      timestamp: 1181771517,
      width: 1024,
      height: 683,
      thumb_width: null,
      thumb_height: null,
      order: 1000,
      urlPath: 'dreamhack/dreamhack_summer_07/crewbilder/hulth/onsdag/___img_3817.jpg',
    };
    mockUseAlbumData.mockReturnValue({
      data: [image395090],
      metadata: null,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
    vi.mocked(useParams).mockReturnValue({ albumId: '338910', imageId: '395090' });

    const { container } = render(<ImageDetailPage />, {
      initialEntries: ['/album/338910/image/395090'],
    });

    expect(mockUseAlbumData).toHaveBeenCalledWith(338910);
    expect(container.querySelector('.image-detail-page')).toBeInTheDocument();
    expect(screen.queryByText(/Image Not Found/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Error Loading Image/i)).not.toBeInTheDocument();
  });
});

describe('ImageDetailPage: the lightbox picture carries the static photo page\'s describing text', () => {
  const photo = (id: number, title: string | null): Image => ({
    id, type: 'GalleryPhotoItem', hasChildren: false, title, description: null, summary: null, ownerName: null,
    pathComponent: `IMG_${id}.JPG`, timestamp: 1213000000 + id, width: 1024, height: 683, thumb_width: null, thumb_height: null,
    order: id, urlPath: `dreamhack/dhs08/fredag/img_${id}.jpg`,
  });
  const metadata = {
    albumId: 3, albumTitle: 'Fredag', albumDescription: null,
    breadcrumbPath: [
      { id: 7, title: 'Home', path: '/' },
      { id: 1, title: 'DreamHack', path: '/dreamhack/' },
      { id: 2, title: 'DreamHack Summer 08', searchTitle: 'DreamHack Summer 2008', path: '/dreamhack/dhs08/' },
      { id: 3, title: 'Fredag', path: '/dreamhack/dhs08/fredag/' },
    ],
  };
  const open = (data: Image[], meta: typeof metadata | null, imageId: number) => {
    localStorage.setItem('gallery-theme', 'light'); // the lightbox is the modern themes' photo view
    mockUseAlbumData.mockReturnValue({ data, metadata: meta, isLoading: false, error: null, refetch: vi.fn() });
    vi.mocked(useParams).mockReturnValue({ albumId: '3', imageId: String(imageId) });
    render(<ImageDetailPage />, { initialEntries: [`/album/3/image/${imageId}`] });
  };
  // the full picture, or the dialog's own name while the picture is not shown
  const described = async () => (await screen.findByRole('dialog')).getAttribute('aria-label');
  beforeEach(() => localStorage.clear());

  it('describes a photo titled like its file by album, event and place in the whole album', async () => {
    open([photo(11, 'IMG_11'), photo(12, 'IMG_12'), photo(13, null)], metadata, 13);
    expect(await screen.findByAltText('Fredag, DreamHack Summer 2008, bild 3 av 3')).toBeInTheDocument();
  });

  it('keeps a real title as the text', async () => {
    open([photo(11, 'IMG_11'), photo(12, 'Louie vid scenen')], metadata, 12);
    expect(await screen.findByAltText('Louie vid scenen')).toBeInTheDocument();
    expect(screen.queryByAltText(/bild 2 av 2/)).toBeNull();
  });

  it('adds the photographer, as the static page does', async () => {
    open([photo(11, 'IMG_11'), { ...photo(12, 'IMG_12'), photographer: ' Edwin  Vikman ' } as Image], metadata, 12);
    expect(await screen.findByAltText('Fredag, DreamHack Summer 2008, bild 2 av 2, foto: Edwin Vikman')).toBeInTheDocument();
  });

  it('counts the place in the album\'s own order when the visitor has chosen another sorting', async () => {
    // newest first: the arrows step through 13, 12, 11, but photo 13 is still the third of the album
    const data = [photo(11, 'IMG_11'), photo(12, 'IMG_12'), photo(13, 'IMG_13')];
    localStorage.setItem('gallery-sort-images', JSON.stringify('date-desc'));
    mockUseAlbumData.mockReturnValue({ data, metadata, isLoading: false, error: null, refetch: vi.fn() });
    localStorage.setItem('gallery-theme', 'light');
    vi.mocked(useParams).mockReturnValue({ albumId: '3', imageId: '13' });
    render(<ImageDetailPage />, { initialEntries: ['/album/3/image/13'] });
    expect(await screen.findByAltText('Fredag, DreamHack Summer 2008, bild 3 av 3')).toBeInTheDocument();
  });

  // What a shared link shows: the same texts as the static photo page, so that a crawler that runs scripts
  // and one that only reads the HTML get the same title and description.
  const ogTag = (prop: string) => document.head.querySelector(`meta[property="og:${prop}"]`)?.getAttribute('content');
  const pageDescription = () => document.head.querySelector('meta[name="description"]')?.getAttribute('content');

  it('shares a photo titled like its file under its describing text, with the LAN party described', async () => {
    const party = { ...metadata, albumDescription: 'Fredagens bilder', partyDescription: 'DreamHack [b]Summer[/b] 2008\ni Elmia' };
    open([photo(11, 'IMG_11'), photo(12, 'IMG_12')], party as unknown as typeof metadata, 12);
    await waitFor(() => expect(ogTag('title')).toBe('Fredag, DreamHack Summer 2008, bild 2 av 2'));
    expect(ogTag('description')).toBe('DreamHack Summer 2008 i Elmia');
    expect(pageDescription()).toBe('DreamHack Summer 2008 i Elmia');
  });

  it('shares a photo with a real title under that title, with the album\'s own description', async () => {
    const party = { ...metadata, albumDescription: 'Fredagens bilder', partyDescription: 'DreamHack Summer 2008 i Elmia' };
    open([photo(11, 'IMG_11'), photo(12, 'Louie vid scenen')], party as unknown as typeof metadata, 12);
    await waitFor(() => expect(ogTag('title')).toBe('Louie vid scenen'));
    expect(ogTag('description')).toBe('Fredagens bilder');
  });

  it('falls back to the album\'s description when the party has none, and to the describing text when neither has', async () => {
    open([photo(11, 'IMG_11')], { ...metadata, albumDescription: 'Fredagens bilder' } as unknown as typeof metadata, 11);
    await waitFor(() => expect(ogTag('description')).toBe('Fredagens bilder'));
    cleanup();
    open([photo(11, 'IMG_11')], metadata, 11);
    await waitFor(() => expect(ogTag('description')).toBe('Fredag, DreamHack Summer 2008, bild 1 av 1'));
    expect(ogTag('title')).toBe('Fredag, DreamHack Summer 2008, bild 1 av 1');
  });

  it('leaves the standing request for more details out of the description', async () => {
    const request = 'Om du har fler detaljer eller mer information tas det gärna emot, maila till info@example.com';
    const party = { ...metadata, albumDescription: `Fredagens bilder. ${request}`, partyDescription: `DreamHack Summer 2008 i Elmia. ${request}` };
    open([photo(11, 'IMG_11'), photo(12, 'Louie vid scenen')], party as unknown as typeof metadata, 11);
    await waitFor(() => expect(ogTag('description')).toBe('DreamHack Summer 2008 i Elmia.'));
    expect(pageDescription()).toBe('DreamHack Summer 2008 i Elmia.');
    cleanup();
    // the request is all there is: the describing text, never an empty field
    open([photo(11, 'IMG_11')], { ...metadata, albumDescription: request, partyDescription: request } as unknown as typeof metadata, 11);
    await waitFor(() => expect(ogTag('description')).toBe('Fredag, DreamHack Summer 2008, bild 1 av 1'));
  });

  it('makes the description plain text and cuts it at a word, as the static page does', async () => {
    const long = `[b]Fredagens[/b] bilder\n${'ord '.repeat(100)}`;
    open([photo(11, 'IMG_11'), photo(12, 'Louie vid scenen')], { ...metadata, albumDescription: long } as unknown as typeof metadata, 12);
    await waitFor(() => expect(ogTag('description')).toMatch(/^Fredagens bilder ord ord /));
    expect(ogTag('description')!.length).toBeLessThanOrEqual(301);
    expect(ogTag('description')!.endsWith('…')).toBe(true);
  });

  it('falls back to "Image" for a photo without a title while the album\'s own data is not there', async () => {
    open([photo(13, null)], null, 13);
    expect(await described()).toBe('Image');
    expect(screen.queryByAltText(/bild 1 av 1/)).toBeNull();
  });
});

describe('ImageDetailPage in the classic theme (THEME-01)', () => {
  beforeEach(() => localStorage.clear());

  it('renders the Matrix photo page, not the lightbox', () => {
    mockUseAlbumData.mockReturnValue({
      data: [{ id: 5, type: 'GalleryPhotoItem', title: 'P.jpg', pathComponent: 'a/P.jpg', width: 800, height: 600 }],
      metadata: { albumId: 4, albumTitle: 'A', albumDescription: null, albumTimestamp: null, ownerName: null, breadcrumbPath: [{ id: 4, title: 'A', path: '/a' }] },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
    render(<ImageDetailPage resolvedAlbumId={4} resolvedImageId={5} />, { defaultTheme: 'classic' });
    expect(document.querySelector('.g2-matrix-photo')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('P'); // TITLE-01: .jpg dropped
    expect(document.querySelector('[class*="lightbox"]')).toBeNull();
  });
});
