/**
 * Unit tests for the SEO artefact builders (sitemap.xml, robots.txt).
 */

import assert from 'assert';
import { buildSitemap, buildRobots, canonicalPath, SITEMAP_MAX_IMAGES, SITEMAP_MAX_URLS } from './seo.ts';

function run(): void {
  // canonicalPath: root stays '/', others get a single trailing slash
  assert.strictEqual(canonicalPath('/'), '/');
  assert.strictEqual(canonicalPath(''), '/');
  assert.strictEqual(canonicalPath('/dreamhack'), '/dreamhack/');
  assert.strictEqual(canonicalPath('/dreamhack/'), '/dreamhack/');
  assert.strictEqual(canonicalPath('/dreamhack///'), '/dreamhack/');
  assert.strictEqual(canonicalPath('/a/b'), '/a/b/');

  // buildSitemap: well-formed, base joined, canonical slashes, lastmod optional
  const xml = buildSitemap(
    [
      { path: '/', lastmod: '2026-11-26' },
      { path: '/dreamhack', lastmod: '2004-11-25' },
      { path: '/qh-lan' },
    ],
    'https://lanbilder.se',
  );
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), 'xml declaration');
  assert.ok(xml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">'), 'urlset with both namespaces');
  assert.ok(!xml.includes('<image:image>'), 'entries without pictures get no image element');
  assert.ok(xml.includes('<loc>https://lanbilder.se/</loc>'), 'root loc');
  assert.ok(xml.includes('<loc>https://lanbilder.se/dreamhack/</loc>'), 'album loc w/ trailing slash');
  assert.ok(xml.includes('<lastmod>2004-11-25</lastmod>'), 'lastmod present');
  assert.ok(xml.includes('<loc>https://lanbilder.se/qh-lan/</loc>'), 'album without lastmod still listed');
  // the no-lastmod entry must not emit an empty <lastmod></lastmod>
  assert.ok(!xml.includes('<lastmod></lastmod>'), 'no empty lastmod');

  // base trailing slash is tolerated (no doubled slash)
  const xml2 = buildSitemap([{ path: '/x' }], 'https://lanbilder.se/');
  assert.ok(xml2.includes('<loc>https://lanbilder.se/x/</loc>'), 'base trailing slash trimmed');

  // duplicate canonical URLs are collapsed (e.g. '/x' and '/x/')
  const xml3 = buildSitemap([{ path: '/x' }, { path: '/x/' }], 'https://lanbilder.se');
  assert.strictEqual((xml3.match(/<url>/g) ?? []).length, 1, 'duplicate loc collapsed');

  // XML-escaping of a path with an ampersand
  const xml4 = buildSitemap([{ path: '/a&b' }], 'https://lanbilder.se');
  assert.ok(xml4.includes('/a&amp;b/'), 'ampersand escaped');
  assert.ok(!/&(?!amp;|lt;|gt;|quot;|apos;)/.test(xml4), 'no bare ampersand in output');

  // cap guard
  const many = Array.from({ length: SITEMAP_MAX_URLS + 10 }, (_, i) => ({ path: `/a${i}` }));
  const capped = buildSitemap(many, 'https://lanbilder.se');
  assert.strictEqual((capped.match(/<url>/g) ?? []).length, SITEMAP_MAX_URLS, 'capped at max urls');

  // pictures: each becomes an <image:image> child of its page, joined to the base and XML-escaped
  const withImages = buildSitemap(
    [
      { path: '/glitched/glitched_2026', lastmod: '2026-06-12', images: ['/g2data/resized/glitched/a%20b.jpg', '/g2data/albums/x&y.jpg'] },
      { path: '/empty', images: [] },
      { path: '/none' },
    ],
    'https://lanbilder.se/',
  );
  assert.ok(withImages.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'), 'image namespace declared');
  assert.ok(
    withImages.includes(
      '<url><loc>https://lanbilder.se/glitched/glitched_2026/</loc><lastmod>2026-06-12</lastmod>' +
        '<image:image><image:loc>https://lanbilder.se/g2data/resized/glitched/a%20b.jpg</image:loc></image:image>' +
        '<image:image><image:loc>https://lanbilder.se/g2data/albums/x&amp;y.jpg</image:loc></image:image></url>',
    ),
    'pictures follow loc and lastmod inside the url element',
  );
  assert.ok(withImages.includes('<url><loc>https://lanbilder.se/empty/</loc></url>'), 'an empty picture list adds nothing');
  assert.ok(withImages.includes('<url><loc>https://lanbilder.se/none/</loc></url>'), 'no picture list adds nothing');
  assert.strictEqual((withImages.match(/<image:image>/g) ?? []).length, 2, 'two pictures in all');
  assert.ok(!/&(?!amp;|lt;|gt;|quot;|apos;)/.test(withImages), 'no bare ampersand with pictures');

  // bad path: only site-relative paths are listed (another host, a scheme-relative or a relative path is not ours)
  const foreign = buildSitemap(
    [{ path: '/a', images: ['https://evil.example/x.jpg', '//evil.example/x.jpg', 'g2data/x.jpg', '', '/g2data/ok.jpg'] }],
    'https://lanbilder.se',
  );
  assert.deepStrictEqual(
    [...foreign.matchAll(/<image:loc>([^<]*)<\/image:loc>/g)].map((m) => m[1]),
    ['https://lanbilder.se/g2data/ok.jpg'],
    'foreign and relative picture paths are left out',
  );

  // the same picture twice on a page is listed once
  const twice = buildSitemap([{ path: '/a', images: ['/g2data/p.jpg', '/g2data/p.jpg'] }], 'https://lanbilder.se');
  assert.strictEqual((twice.match(/<image:image>/g) ?? []).length, 1, 'duplicate picture collapsed');

  // boundary: exactly the maximum is kept whole, one more is cut to the maximum (Google reads 1,000 per page)
  const pics = (n: number): string[] => Array.from({ length: n }, (_, i) => `/g2data/p${i}.jpg`);
  const atMax = buildSitemap([{ path: '/a', images: pics(SITEMAP_MAX_IMAGES) }], 'https://lanbilder.se');
  assert.strictEqual((atMax.match(/<image:image>/g) ?? []).length, SITEMAP_MAX_IMAGES, 'the maximum is kept');
  const overMax = buildSitemap([{ path: '/a', images: pics(SITEMAP_MAX_IMAGES + 1) }], 'https://lanbilder.se');
  assert.strictEqual((overMax.match(/<image:image>/g) ?? []).length, SITEMAP_MAX_IMAGES, 'one over the maximum is cut');
  assert.ok(overMax.includes(`/g2data/p${SITEMAP_MAX_IMAGES - 1}.jpg`) && !overMax.includes(`/g2data/p${SITEMAP_MAX_IMAGES}.jpg`), 'the first ones are kept, in order');

  // a duplicate page keeps the first entry's pictures and adds none from the second
  const dup = buildSitemap([{ path: '/x', images: ['/g2data/1.jpg'] }, { path: '/x/', images: ['/g2data/2.jpg'] }], 'https://lanbilder.se');
  assert.ok(dup.includes('/g2data/1.jpg') && !dup.includes('/g2data/2.jpg'), 'pictures of a collapsed duplicate are not listed');

  // robots.txt: allow all + sitemap line
  const robots = buildRobots('https://lanbilder.se');
  assert.ok(robots.includes('User-agent: *'), 'robots user-agent');
  assert.ok(robots.includes('Allow: /'), 'robots allow');
  assert.ok(robots.includes('Sitemap: https://lanbilder.se/sitemap.xml'), 'robots sitemap line');
  assert.strictEqual(buildRobots('https://lanbilder.se/'), robots, 'robots base trailing slash trimmed');

  console.log('seo tests passed');
}

run();
