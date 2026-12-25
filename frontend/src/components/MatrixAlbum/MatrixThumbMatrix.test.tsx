import { describe, it, expect } from 'vitest';
import { render, screen } from '@/test-utils';
import { MatrixThumbMatrix } from './MatrixThumbMatrix';
import type { Child } from '@/types';

const photo = {
  id: 57215, type: 'GalleryPhotoItem', title: 'CIMG0053_.JPG', timestamp: 1132995297, viewCount: 1074,
  pathComponent: 'dreamhack/dhw05/dhphotos/CIMG0053_.JPG', urlPath: 'dreamhack/dhw05/dhphotos/CIMG0053_.JPG',
} as unknown as Child;
const album = {
  id: 23281, type: 'GalleryAlbumItem', title: 'DH-Photo', timestamp: 1118300000, viewCount: 65057,
  summary: 'OFFICIELLA BILDER', path: '/dreamhack/dreamhack_winter_05/dh-photo', childCount: 9,
  totalDescendantImageCount: 864, totalDescendantCount: 878, highlightThumbnailUrlPath: 'dreamhack/dhw05/dhw05dh/t__a.jpg',
} as unknown as Child;
const info = (cell: Element) => [...cell.querySelectorAll('.summary')].map((s) => s.textContent);

describe('MatrixThumbMatrix (THEME-01)', () => {
  it('photo cell as in the 2006 dhphotos page: 150px thumbnail, title, Date, Views', () => {
    render(<MatrixThumbMatrix albumPath="/dh/dhw05/" items={[photo]} />);
    const cell = document.querySelector('.giItemCell')!;
    const img = screen.getByRole('img', { name: 'CIMG0053_.JPG' });
    expect(img).toHaveAttribute('width', '150');
    expect(img).toHaveAttribute('src', expect.stringContaining('t__CIMG0053_.JPG'));
    expect(img.closest('a')).toHaveAttribute('href', '/dh/dhw05/cimg0053_');
    expect(cell.querySelector('.giTitle')).toHaveTextContent('CIMG0053'); // TITLE-01: .JPG dropped, _ cleaned
    expect(info(cell)).toEqual(['Date: 26/11/2005', 'Views: 1074']);
  });

  it('shows the photographer below the date on a photo cell, trimmed (Fotograf:)', () => {
    render(<MatrixThumbMatrix albumPath="/dh/dhw05/" items={[{ ...photo, photographer: '  Jane Doe ' } as Child]} />);
    const cell = document.querySelector('.giItemCell')!;
    expect(info(cell)).toEqual(['Date: 26/11/2005', 'Fotograf: Jane Doe', 'Views: 1074']);
  });

  it('album cell as in the 2006 dhw05 page: grey cell, summary, Size with total, Views', () => {
    render(<MatrixThumbMatrix albumPath="/dh/" items={[album]} />);
    const cell = document.querySelector('.giAlbumCell.gcBackground1')!;
    expect(cell.querySelector('.giTitle')).toHaveTextContent(/^DH-Photo$/);
    expect(cell.querySelector('.giDescription')).toHaveTextContent('OFFICIELLA BILDER');
    expect(info(cell)).toEqual(['Date: 09/06/2005', 'Size: 9 items (878 items total)', 'Views: 65057']);
    expect(screen.getByRole('img', { name: 'DH-Photo' }).closest('a')).toHaveAttribute('href', '/dreamhack/dreamhack_winter_05/dh-photo/');
  });

  it('a width-driven grid: one cell per item, no table or filler cells (GRID-01)', () => {
    const items = Array.from({ length: 4 }, (_, i) => ({ ...photo, id: i, title: `P${i}`, pathComponent: `p${i}.jpg` })) as Child[];
    render(<MatrixThumbMatrix albumPath="/" items={items} />);
    const grid = document.querySelector('.gsThumbMatrix')!;
    expect(grid.tagName).toBe('DIV'); // not a <table>
    expect(grid.querySelectorAll(':scope > .giItemCell')).toHaveLength(4);
    expect(grid.querySelectorAll('td')).toHaveLength(0);
  });

  it('no views line without a count; "no thumbnail" for a photo without one', () => {
    render(<MatrixThumbMatrix albumPath="/" items={[{ ...photo, viewCount: 0, thumbnailMissing: true } as Child]} />);
    expect(document.querySelector('.viewCount')).toBeNull();
    expect(screen.getByRole('link', { name: 'no thumbnail' })).toHaveAttribute('href', '/cimg0053_');
  });
});

describe('MatrixThumbMatrix: the describing picture text (alt), the same as in the static album page', () => {
  // The fixture of backend/pageTitle.test.ts: the album "Fredag" in "DreamHack Summer 08" (searched
  // as "DreamHack Summer 2008"), with a sub-album and three photos.
  const crumb = (id: number, title: string, searchTitle?: string) => ({ id, title, searchTitle, path: `/${id}/` });
  const metadata = {
    albumTitle: 'Fredag',
    breadcrumbPath: [crumb(7, 'Home'), crumb(1, 'DreamHack'), crumb(2, 'DreamHack Summer 08', 'DreamHack Summer 2008'), crumb(3, 'Fredag')],
  };
  const pic = (id: number, title: string | null, file: string, photographer?: string) =>
    ({ id, type: 'GalleryPhotoItem', title, pathComponent: file, urlPath: `dreamhack/dhs08/fredag/${file}`, photographer }) as unknown as Child;
  const sub = { ...album, id: 900 } as Child;
  const children = [sub, pic(1, 'IMG_0001', 'IMG_0001.JPG'), pic(2, 'Louie  vid scenen', 'IMG_0002.JPG'), pic(3, null, 'IMG_0003.JPG', ' Edwin  Vikman ')];
  const whole = { metadata, children };
  const alts = () => [...document.querySelectorAll('img.giThumbnail')].map((i) => i.getAttribute('alt'));

  it('describes a photo whose title is a file name by album, event and place; a real title is kept', () => {
    render(<MatrixThumbMatrix albumPath="/dreamhack/dhs08/fredag/" items={children} album={whole} />);
    expect(alts()).toEqual([
      'DH-Photo', // the sub-album keeps its title
      'Fredag, DreamHack Summer 2008, bild 1 av 3',
      'Louie vid scenen',
      'Fredag, DreamHack Summer 2008, bild 3 av 3, foto: Edwin Vikman',
    ]);
  });

  it('never describes a sub-album as a photo, also when its title looks like its folder name', () => {
    const folder = { ...album, id: 901, title: 'dhw05', pathComponent: 'dhw05' } as Child;
    render(<MatrixThumbMatrix albumPath="/dreamhack/dhs08/fredag/" items={[folder]} album={whole} />);
    expect(alts()).toEqual(['dhw05']);
  });

  it('counts the place in the whole album, not among the items shown', () => {
    // only the last photo is shown (another page, a filter): it is still the third of three
    render(<MatrixThumbMatrix albumPath="/dreamhack/dhs08/fredag/" items={[children[3]!]} album={whole} />);
    expect(alts()).toEqual(['Fredag, DreamHack Summer 2008, bild 3 av 3, foto: Edwin Vikman']);
  });

  it('uses the title without the album; a photo that is not in the album gets album and event without a place', () => {
    const { unmount } = render(<MatrixThumbMatrix albumPath="/x/" items={[children[1]!]} />);
    expect(alts()).toEqual(['IMG_0001']);
    unmount();
    render(<MatrixThumbMatrix albumPath="/x/" items={[pic(77, 'IMG_0077', 'IMG_0077.JPG')]} album={whole} />);
    expect(alts()).toEqual(['Fredag, DreamHack Summer 2008']); // no place to give: the album and event alone
  });

  it('gives an empty text, never "null" or "undefined", when nothing is known', () => {
    render(<MatrixThumbMatrix albumPath="/x/" items={[pic(78, null, 'IMG_0078.JPG')]} />);
    expect(alts()).toEqual(['']);
    expect(document.querySelector('img.giThumbnail')).toHaveAttribute('alt', '');
  });
});
