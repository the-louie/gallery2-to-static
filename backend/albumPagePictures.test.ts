/**
 * Unit tests for the thumbnails in the static album pages (SEO-13): thumbImg and renderAlbumPage.
 */

import assert from 'assert';
import { BIG_ALBUM_PHOTOS, THUMBS_IN_BIG_ALBUM, photoSlugs, renderAlbumPage, renderPhotoPage, thumbImg, type SiteInfo } from './pages.ts';
import type { AlbumFile, Child } from './types.ts';

const SHELL = '<!doctype html><html><head><title>x</title></head><body><div id="root"></div></body></html>';
const site = { siteName: 'lanbilder.se', siteUrl: 'https://lanbilder.se', siteDescription: 'Bilder' } as SiteInfo;
const TRAIL = [{ id: 7, title: 'Home', path: '/' }, { id: 1, title: 'HEFFA 08', path: '/heffa08' }];

/** A photo as the generator writes it; `n` gives it a file name that is also its title. */
function photo(n: number, extra: Partial<Child> = {}): Child {
  const file = `img_${n}.jpg`;
  return { id: 100 + n, type: 'GalleryPhotoItem', title: file, pathComponent: `heffa08/${file}`, urlPath: `heffa08/${file}`, thumbnailUrlPath: `heffa08/t__img_${n}.jpg`, thumb_width: 150, thumb_height: 100, ...extra } as unknown as Child;
}
const album = (children: Child[]): AlbumFile => ({ metadata: { albumId: 1, albumTitle: 'HEFFA 08', breadcrumbPath: TRAIL }, children }) as unknown as AlbumFile;
const page = (children: Child[]): string => renderAlbumPage(SHELL, site, album(children), '/heffa08');
const imgs = (html: string): string[] => html.match(/<img [^>]*>/g) ?? [];

function run(): void {
  // --- thumbImg ---
  assert.strictEqual(
    thumbImg('dreamhack/dhw04/t__a b.jpg', 'Fredag, bild 1 av 2', 150, 100),
    '<img src="/g2data/thumbnails/dreamhack/dhw04/t__a%20b.jpg" alt="Fredag, bild 1 av 2" width="150" height="100" loading="lazy" decoding="async" />',
    'path encoded per segment, size set, lazy',
  );
  assert.ok(thumbImg('a/b.jpg', 'Tom & "Jerry" <1>', 1, 1).includes('alt="Tom &amp; &quot;Jerry&quot; &lt;1&gt;"'), 'the alt text is escaped');
  assert.ok(thumbImg('a/x"y.jpg', '', 1, 1).includes('src="/g2data/thumbnails/a/x%22y.jpg"'), 'a quote in a file name cannot end the attribute');
  // bad path: no file gives no element at all, never an img without src
  assert.strictEqual(thumbImg(null, 'x', 150, 100), '', 'no thumbnail path');
  assert.strictEqual(thumbImg(undefined, 'x', 150, 100), '', 'undefined thumbnail path');
  assert.strictEqual(thumbImg('', 'x', 150, 100), '', 'empty thumbnail path');
  // bad path: a size is written only when both numbers are usable, a wrong size would distort the picture
  for (const [w, h, why] of [[150, null, 'height missing'], [null, 100, 'width missing'], [0, 100, 'zero'], [150, -1, 'negative'], [150.5, 100, 'not whole'], [NaN, 100, 'not a number'], [undefined, undefined, 'both missing']] as Array<[number | null | undefined, number | null | undefined, string]>) {
    const html = thumbImg('a/b.jpg', 'x', w, h);
    assert.ok(!html.includes('width=') && !html.includes('height=') && html.includes('loading="lazy"'), `no size when ${why}`);
  }
  assert.ok(thumbImg('a/b.jpg', 'x', 1, 1).includes('width="1" height="1"'), 'the smallest size, 1 by 1, is kept');

  // --- renderAlbumPage: photos ---
  const two = page([photo(1), photo(2, { title: 'Scenen', photographer: 'Anna' })]);
  assert.strictEqual(imgs(two).length, 2, 'one picture per photo');
  assert.ok(
    two.includes('<li><a href="/heffa08/img_1"><img src="/g2data/thumbnails/heffa08/t__img_1.jpg" alt="HEFFA 08, bild 1 av 2" width="150" height="100" loading="lazy" decoding="async" /> img_1.jpg</a></li>'),
    'the picture is inside the link to the photo page, with the describing alt and the name after it',
  );
  assert.ok(two.includes('<img src="/g2data/thumbnails/heffa08/t__img_2.jpg" alt="Scenen" width="150"') && two.includes(' Scenen</a>'), 'a photo with a real title keeps it as alt, for image search, beside the same name as link text');
  // bad path: a photo whose thumbnail failed or is unknown keeps its link and gets no picture
  const partial = page([photo(1, { thumbnailMissing: true }), photo(2, { thumbnailUrlPath: null } as Partial<Child>), photo(3), photo(4, { thumb_width: null, thumb_height: null }), photo(5, { thumb_height: null })]);
  assert.strictEqual(imgs(partial).length, 1, 'only the photo with a made thumbnail has a picture (4 and 5: not made yet, no size)');
  assert.ok(partial.includes('<li><a href="/heffa08/img_4">img_4.jpg</a></li>') && partial.includes('<li><a href="/heffa08/img_5">img_5.jpg</a></li>'), 'a thumbnail that is not made yet gives a plain link, not a broken picture');
  assert.ok(partial.includes('<li><a href="/heffa08/img_1">img_1.jpg</a></li>') && partial.includes('<li><a href="/heffa08/img_2">img_2.jpg</a></li>'), 'the others are plain links, as before');
  assert.strictEqual(imgs(page([])).length, 0, 'an empty album has no pictures');

  // --- the big-album limit: at the limit every photo has a picture, one above it only the first ones ---
  const many = (n: number): Child[] => Array.from({ length: n }, (_, i) => photo(i + 1));
  assert.strictEqual(imgs(page(many(BIG_ALBUM_PHOTOS))).length, BIG_ALBUM_PHOTOS, 'exactly at the limit: all pictures');
  const over = page(many(BIG_ALBUM_PHOTOS + 1));
  assert.strictEqual(imgs(over).length, THUMBS_IN_BIG_ALBUM, 'one above the limit: the first pictures only');
  assert.ok(over.includes(`t__img_${THUMBS_IN_BIG_ALBUM}.jpg`) && !over.includes(`t__img_${THUMBS_IN_BIG_ALBUM + 1}.jpg`), 'the first ones, in order');
  assert.strictEqual((over.match(/<li><a href="\/heffa08\/img_/g) ?? []).length, BIG_ALBUM_PHOTOS + 1, 'every photo still has its link');

  // --- renderAlbumPage: sub-albums ---
  const sub = (extra: Record<string, unknown>): Child => ({ id: 2, type: 'GalleryAlbumItem', title: 'Crew <1>', path: '/heffa08/crew', totalDescendantImageCount: 3, ...extra }) as unknown as Child;
  const withSub = page([sub({ thumbnailUrlPath: 'heffa08/crew/t__x.jpg', thumbnailWidth: 150, thumbnailHeight: 112 })]);
  assert.ok(
    withSub.includes('<li><a href="/heffa08/crew/"><img src="/g2data/thumbnails/heffa08/crew/t__x.jpg" alt="" loading="lazy" decoding="async" /> Crew &lt;1&gt;</a> (3 bilder)</li>'),
    'a sub-album shows its highlight without a size (the file\'s size may belong to another picture); the alt is empty because the name is the link text',
  );
  assert.ok(page([sub({ highlightThumbnailUrlPath: 'heffa08/crew/t__h.jpg' })]).includes('t__h.jpg'), 'the highlight path is used when the album has no thumbnail path');
  assert.strictEqual(imgs(page([sub({})])).length, 0, 'a sub-album without any thumbnail is a plain link');
  // bad path: the photo that stands for the album has a failed thumbnail; the path is in the file but the picture is not on disk
  const failed = page([sub({ thumbnailUrlPath: 'heffa08/crew/t__bad.jpg', highlightThumbnailUrlPath: 'heffa08/crew/t__bad.jpg', thumbnailMissing: true })]);
  assert.strictEqual(imgs(failed).length, 0, 'a sub-album marked thumbnailMissing gets no picture');
  assert.ok(failed.includes('<li><a href="/heffa08/crew/">Crew &lt;1&gt;</a> (3 bilder)</li>'), 'and keeps its plain link and count');
  assert.strictEqual(imgs(page([sub({ thumbnailUrlPath: 'heffa08/crew/t__x.jpg', thumbnailMissing: false })])).length, 1, 'the mark set to false changes nothing');

  // --- renderPhotoPage: the picture when there is no 1024px copy ---
  const onPage = (p: Child): string[] => {
    const file = album([p]);
    return imgs(renderPhotoPage(SHELL, site, file, '/heffa08', photoSlugs(file), 0));
  };
  assert.ok(onPage(photo(1, { resizeUrlPath: 'heffa08/img_1.jpg' } as Partial<Child>))[0]!.includes('/g2data/resized/heffa08/img_1.jpg'), 'the 1024px copy when there is one');
  assert.ok(onPage(photo(1))[0]!.includes('/g2data/thumbnails/heffa08/t__img_1.jpg'), 'else the thumbnail, when it is made');
  assert.strictEqual(onPage(photo(1, { thumbnailMissing: true })).length, 0, 'a failed thumbnail: no picture');
  assert.strictEqual(onPage(photo(1, { thumb_width: null, thumb_height: null })).length, 0, 'a thumbnail not made yet (no size): no picture');
  assert.strictEqual(onPage(photo(1, { thumbnailUrlPath: null } as Partial<Child>)).length, 0, 'no thumbnail path: no picture');
  assert.strictEqual(onPage(photo(1, { thumb_height: null })).length, 0, 'half a size is no size: no picture');

  console.log('albumPagePictures tests passed');
}

run();
