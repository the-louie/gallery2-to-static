/**
 * Unit tests for the SEO artefact builders (sitemap.xml, robots.txt).
 */

import assert from 'assert';
import { buildSitemap, buildRobots, canonicalPath, SITEMAP_MAX_URLS } from './seo.ts';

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
  assert.ok(xml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'), 'urlset ns');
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

  // robots.txt: allow all + sitemap line
  const robots = buildRobots('https://lanbilder.se');
  assert.ok(robots.includes('User-agent: *'), 'robots user-agent');
  assert.ok(robots.includes('Allow: /'), 'robots allow');
  assert.ok(robots.includes('Sitemap: https://lanbilder.se/sitemap.xml'), 'robots sitemap line');
  assert.strictEqual(buildRobots('https://lanbilder.se/'), robots, 'robots base trailing slash trimmed');

  console.log('seo tests passed');
}

run();
