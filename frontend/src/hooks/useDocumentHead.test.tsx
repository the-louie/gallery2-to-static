import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { useDocumentHead, type DocumentHeadOptions } from './useDocumentHead';

function Harness(opts: DocumentHeadOptions) {
  useDocumentHead(opts);
  return null;
}

const canonical = () =>
  document.head.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? null;
const meta = (sel: string) =>
  document.head.querySelector(sel)?.getAttribute('content') ?? null;

afterEach(() => {
  cleanup();
  document.head.querySelectorAll('[data-rh="1"]').forEach((el) => el.remove());
});

describe('useDocumentHead', () => {
  it('sets an absolute, trailing-slash canonical plus description and OG tags', () => {
    render(
      <Harness
        description="Bilder från DreamHack"
        canonicalPath="/dreamhack"
        ogTitle="DreamHack"
        ogImage="/g2data/albums/a.jpg"
      />,
    );
    expect(canonical()).toBe('https://lanbilder.se/dreamhack/');
    expect(meta('meta[name="description"]')).toBe('Bilder från DreamHack');
    expect(meta('meta[property="og:title"]')).toBe('DreamHack');
    expect(meta('meta[property="og:description"]')).toBe('Bilder från DreamHack');
    expect(meta('meta[property="og:url"]')).toBe('https://lanbilder.se/dreamhack/');
    expect(meta('meta[property="og:image"]')).toBe('https://lanbilder.se/g2data/albums/a.jpg');
    expect(meta('meta[name="twitter:card"]')).toBe('summary_large_image');
    expect(meta('meta[property="og:type"]')).toBe('website');
    expect(meta('meta[property="og:site_name"]')).toBe('lanbilder.se');
  });

  it('emits a robots meta only when asked, and clears it on the next route', () => {
    const { rerender } = render(<Harness robots="noindex, follow" />);
    expect(meta('meta[name="robots"]')).toBe('noindex, follow');
    rerender(<Harness description="x" canonicalPath="/" />);
    expect(meta('meta[name="robots"]')).toBeNull();
  });

  it('og:url can be a photo\'s own address while the canonical stays the album (SEO-04)', () => {
    render(<Harness canonicalPath="/a/" ogUrlPath="/a/photo_1" />);
    expect(meta('meta[property="og:url"]')).toBe('https://lanbilder.se/a/photo_1');
    expect(canonical()).toBe('https://lanbilder.se/a/');
  });

  it('removes its own og:image and canonical when the next page has none', () => {
    const { rerender } = render(<Harness canonicalPath="/a" ogImage="/g2data/albums/a.jpg" />);
    expect(meta('meta[property="og:image"]')).toBe('https://lanbilder.se/g2data/albums/a.jpg');
    expect(canonical()).toBe('https://lanbilder.se/a/');
    rerender(<Harness description="only text" />);
    expect(meta('meta[property="og:image"]')).toBeNull();
    expect(meta('meta[name="twitter:card"]')).toBeNull();
    expect(canonical()).toBeNull();
    expect(meta('meta[name="description"]')).toBe('only text');
  });
});
