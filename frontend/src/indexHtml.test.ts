import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// The document shell matches the 2006 Gallery 2 pages where a static page can (THEME-01 T-12)
describe('index.html', () => {
  const html = readFileSync(resolve(__dirname, '../index.html'), 'utf8');

  it('XHTML 1.0 Strict doctype, Content-Type meta, body.gallery, title from VITE_SITE_NAME', () => {
    expect(html).toMatch(/^<!DOCTYPE html PUBLIC "-\/\/W3C\/\/DTD XHTML 1\.0 Strict\/\/EN"/);
    // Swedish content (SEO, 2026-11-26): the lang attribute must match the language of the site
    expect(html).toContain('<html lang="sv">');
    expect(html).not.toContain('name="keywords"');
    expect(html).toContain('<meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />');
    expect(html).toContain('<body class="gallery">');
    expect(html).toContain('<title>%VITE_SITE_NAME%</title>');
    expect(html).toContain('name="viewport"');
  });

  // Plausible CE through the same-origin proxy (Sprint 17): deferred, cookieless, random script name,
  // events to /api/event so ad-blockers never see the stats host
  it('loads the statistics script through the same-origin proxy', () => {
    const head = html.slice(0, html.indexOf('</head>'));
    expect(head).toContain(
      '<script defer data-domain="lanbilder.se" data-api="/api/event" src="/js/259wlemz.js"></script>',
    );
    expect(html).not.toMatch(/stats\.phetast\.nu|plausible\.io/);
  });
});
