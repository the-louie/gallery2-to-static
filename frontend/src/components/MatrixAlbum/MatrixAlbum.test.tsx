import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@/test-utils';
import { Routes, Route, useLocation } from 'react-router-dom';
import { MatrixAlbum } from './MatrixAlbum';
import { useAlbumData } from '@/hooks/useAlbumData';
import type { AlbumMetadata, Child } from '@/types';

vi.mock('@/hooks/useAlbumData', () => ({ useAlbumData: vi.fn() }));

const PATH = '/dreamhack/dreamhack_winter_05/battlefrag.com';
const metadata = {
  albumId: 57207,
  albumTitle: 'Battlefrag.com',
  albumDescription: '[url=http://www.battlefrag.com]Battlefrag[/url]s bilder från DHW05',
  albumTimestamp: 1133038025,
  ownerName: 'Ann-peter',
  totalDescendantImageCount: 287,
  breadcrumbPath: [
    { id: 7, title: 'Home', path: '/' },
    { id: 57207, title: 'Battlefrag.com', path: PATH },
  ],
} as AlbumMetadata;
const photos = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    id: 1000 + i, type: 'GalleryPhotoItem', title: `CIMG${i}.JPG`, pathComponent: `x/CIMG${i}.JPG`,
  })) as unknown as Child[];

function at(children: Child[], meta: AlbumMetadata = metadata) {
  vi.mocked(useAlbumData).mockReturnValue({ data: children, metadata: meta, isLoading: false, error: null, refetch: vi.fn() });
}

function Where() {
  const l = useLocation();
  return <span data-testid="where">{l.pathname + l.search}</span>;
}

const show = (url: string) =>
  render(
    <Routes>
      <Route path="*" element={<><MatrixAlbum albumId={57207} /><Where /></>} />
    </Routes>,
    { initialEntries: [url] },
  );

describe('MatrixAlbum (THEME-01)', () => {
  beforeEach(() => at(photos(287)));

  it('header block: title, description with BBCode, Date / Owner / Size', () => {
    show(`${PATH}/`);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Battlefrag.com');
    expect(screen.getByRole('link', { name: 'Battlefrag' })).toHaveAttribute('href', 'http://www.battlefrag.com');
    const info = document.querySelector('.giInfo')!;
    expect([...info.querySelectorAll('.summary')].map((s) => s.textContent)).toEqual([
      'Date: 26/11/2005',
      'Owner: Ann-peter',
      'Size: 287 items',
    ]);
  });

  it('all items on one page, no pager or navigator; a legacy ?page is harmless (GRID-01)', () => {
    show(`${PATH}/?page=99`);
    expect(document.querySelectorAll('.giItemCell')).toHaveLength(287);
    expect(document.querySelector('.gbNavigator')).toBeNull();
    expect(screen.queryByRole('navigation', { name: 'Pages' })).toBeNull();
    expect(screen.getByTestId('where')).toHaveTextContent(`${PATH}/?page=99`); // no redirect
  });

  it('an album with sub-albums shows the items total', () => {
    const subs = [
      { id: 1, type: 'GalleryAlbumItem', title: 'A', path: '/a', totalDescendantImageCount: 100 },
      { id: 2, type: 'GalleryAlbumItem', title: 'B', path: '/b', totalDescendantImageCount: 150 },
    ] as unknown as Child[];
    at(subs, { ...metadata, totalDescendantImageCount: 250 });
    show(`${PATH}/`);
    expect(document.querySelector('.size')).toHaveTextContent('Size: 2 items (252 items total)');
  });

  it('uses the exported items total when the data has it', () => {
    at(photos(5), { ...metadata, totalDescendantImageCount: 5, totalDescendantCount: 5 });
    show(`${PATH}/`);
    expect(document.querySelector('.size')).toHaveTextContent(/^Size: 5 items$/);
    at(photos(5), { ...metadata, totalDescendantCount: 878 });
    show(`${PATH}/`);
    expect(document.querySelectorAll('.size')[1]).toHaveTextContent('Size: 5 items (878 items total)');
  });

  it('an empty album says so', () => {
    at([]);
    show(`${PATH}/`);
    expect(screen.getByText('This album is empty.')).toBeInTheDocument();
    expect(document.querySelector('.size')).toBeNull();
  });

  it('loading and error states', () => {
    vi.mocked(useAlbumData).mockReturnValue({ data: null, metadata: null, isLoading: true, error: null, refetch: vi.fn() });
    show(`${PATH}/`);
    expect(screen.getByRole('status', { name: 'Loading album' })).toBeInTheDocument();
  });
});

describe('MatrixAlbum: thumbnails carry the describing picture text of the static album page', () => {
  it('gives each photo its album, event and place in the whole album', () => {
    const meta = {
      ...metadata,
      albumTitle: 'Fredag',
      breadcrumbPath: [
        { id: 7, title: 'Home', path: '/' },
        { id: 1, title: 'DreamHack', path: '/dreamhack/' },
        { id: 2, title: 'DreamHack Summer 08', searchTitle: 'DreamHack Summer 2008', path: '/dreamhack/dhs08/' },
        { id: 57207, title: 'Fredag', path: PATH },
      ],
    } as AlbumMetadata;
    at(photos(3), meta);
    show(`${PATH}/`);
    expect([...document.querySelectorAll('img.giThumbnail')].map((i) => i.getAttribute('alt'))).toEqual([
      'Fredag, DreamHack Summer 2008, bild 1 av 3',
      'Fredag, DreamHack Summer 2008, bild 2 av 3',
      'Fredag, DreamHack Summer 2008, bild 3 av 3',
    ]);
  });
});
