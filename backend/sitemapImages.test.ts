/**
 * Unit tests for sitemapImages: which pictures an album page contributes to the sitemap.
 */

import assert from 'assert';
import { sitemapImages } from './generate.ts';
import type { AlbumFile, Child } from './types.ts';

/** A photo as the generator emits it; only the fields sitemapImages and photoSlugs read are set. */
function photo(file: string, opts: { resize?: boolean; urlPath?: string | null } = {}): Child {
  const urlPath = opts.urlPath === undefined ? `dreamhack/dhw04/${file}` : opts.urlPath;
  return {
    type: 'GalleryPhotoItem',
    id: 1,
    title: file,
    pathComponent: file,
    ...(urlPath ? { urlPath } : {}),
    ...(opts.resize ? { resizeUrlPath: urlPath } : {}),
  } as unknown as Child;
}

function album(children: Child[], previewImage?: string): AlbumFile {
  return { metadata: { albumId: 1, albumTitle: 'DreamHack Winter 04', ...(previewImage ? { previewImage } : {}) }, children } as unknown as AlbumFile;
}

function run(): void {
  // good path: the 1024px copy when the photo has one, else the original, in page order, URL-encoded
  assert.deepStrictEqual(
    sitemapImages(album([photo('a b.jpg', { resize: true }), photo('c.jpg')])),
    ['/g2data/resized/dreamhack/dhw04/a%20b.jpg', '/g2data/albums/dreamhack/dhw04/c.jpg'],
    'resized copy when there is one, the original otherwise',
  );

  // one photo is enough: the album's own photos win over its highlight
  assert.deepStrictEqual(
    sitemapImages(album([photo('a.jpg', { resize: true })], '/g2data/resized/other/highlight.jpg')),
    ['/g2data/resized/dreamhack/dhw04/a.jpg'],
    'an album with a single photo lists that photo, not the highlight',
  );

  // an album of sub-albums only lists its highlight picture
  const sub = { type: 'GalleryAlbumItem', id: 2, title: 'Crew', pathComponent: 'crew', path: '/dreamhack/dhw04/crew/' } as unknown as Child;
  assert.deepStrictEqual(sitemapImages(album([sub], '/g2data/resized/dreamhack/dhw04/crew/x.jpg')), ['/g2data/resized/dreamhack/dhw04/crew/x.jpg'], 'highlight for an album without photos');

  // bad path: nothing to show gives an empty list, never undefined or a broken address
  assert.deepStrictEqual(sitemapImages(album([])), [], 'empty album, no highlight');
  assert.deepStrictEqual(sitemapImages(album([sub])), [], 'sub-albums only, no highlight');
  assert.deepStrictEqual(sitemapImages(album([photo('lost.jpg', { urlPath: null })])), [], 'a photo without a file path is left out');

  // bad path: two photos that would share a page address get one page, so one picture
  assert.strictEqual(sitemapImages(album([photo('same.jpg'), photo('same.jpg')])).length, 1, 'a photo without a page of its own is not listed');

  console.log('sitemapImages tests passed');
}

run();
