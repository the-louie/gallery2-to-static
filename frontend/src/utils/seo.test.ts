import { describe, it, expect } from 'vitest';
import { canonicalPath, absoluteUrl, SITE_ORIGIN } from './seo';

describe('seo utils', () => {
  it('canonicalPath: root is "/", others get exactly one trailing slash', () => {
    expect(canonicalPath('/')).toBe('/');
    expect(canonicalPath('')).toBe('/');
    expect(canonicalPath('/dreamhack')).toBe('/dreamhack/');
    expect(canonicalPath('/dreamhack/')).toBe('/dreamhack/');
    expect(canonicalPath('/a/b///')).toBe('/a/b/');
    expect(canonicalPath('dreamhack')).toBe('/dreamhack/');
  });

  it('absoluteUrl joins to the apex origin and passes absolute URLs through', () => {
    expect(absoluteUrl('/x/')).toBe(`${SITE_ORIGIN}/x/`);
    expect(absoluteUrl('x/')).toBe(`${SITE_ORIGIN}/x/`);
    expect(absoluteUrl('/g2data/albums/a.jpg')).toBe(`${SITE_ORIGIN}/g2data/albums/a.jpg`);
    expect(absoluteUrl('https://cdn.example/x.jpg')).toBe('https://cdn.example/x.jpg');
  });
});
