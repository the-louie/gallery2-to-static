import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  parseSkinsRegistry,
  getSkin,
  isValidSkinsRegistry,
  loadSkinsRegistry,
  __resetSkinsCacheForTests,
} from './skinsConfig';

afterEach(() => {
  __resetSkinsCacheForTests();
  vi.restoreAllMocks();
});

describe('parseSkinsRegistry', () => {
  it('keeps well-formed skins and normalises optional fields', () => {
    const reg = parseSkinsRegistry({
      skins: [
        {
          name: 'glitched',
          displayName: 'Glitched',
          description: 'Neon on charcoal',
          vars: { '--color-accent': '#FF0049', '--color-link': '#80A4FF' },
          logo: { image: '/skins/glitched/logo.png', alt: 'Glitched' },
          banner: { text: 'Glitched', link: 'https://glitched.se' },
          background: { asset: '/skins/glitched/bg.webp', animated: true },
        },
      ],
    });
    expect(reg.skins).toHaveLength(1);
    const s = reg.skins[0];
    expect(s.name).toBe('glitched');
    expect(s.vars).toEqual({ '--color-accent': '#FF0049', '--color-link': '#80A4FF' });
    expect(s.logo).toEqual({ image: '/skins/glitched/logo.png', alt: 'Glitched' });
    expect(s.banner).toEqual({ image: undefined, text: 'Glitched', link: 'https://glitched.se' });
    expect(s.background).toEqual({ catalogue: undefined, asset: '/skins/glitched/bg.webp', animated: true });
  });

  it('drops malformed entries, duplicate names, and unsafe css vars', () => {
    const reg = parseSkinsRegistry({
      skins: [
        { displayName: 'No name' }, // no name -> dropped
        { name: 'dup', displayName: 'First' },
        { name: 'dup', displayName: 'Second' }, // duplicate name -> dropped
        {
          name: 'risky',
          displayName: 'Risky',
          vars: {
            '--ok': 'red',
            'color': 'red', // key not starting with -- -> dropped
            '--bad': 'url(javascript:alert(1))', // injection -> dropped
            '--brace': 'a} body{display:none', // contains } -> dropped
          },
        },
      ],
    });
    expect(reg.skins.map((s) => s.name)).toEqual(['dup', 'risky']);
    expect(reg.skins.find((s) => s.name === 'dup')!.displayName).toBe('First');
    expect(reg.skins.find((s) => s.name === 'risky')!.vars).toEqual({ '--ok': 'red' });
  });

  it('falls back to displayName = name when displayName missing, and empty for invalid input', () => {
    expect(parseSkinsRegistry({ skins: [{ name: 'x' }] }).skins[0].displayName).toBe('x');
    expect(parseSkinsRegistry(null)).toEqual({ skins: [] });
    expect(parseSkinsRegistry({ nope: 1 })).toEqual({ skins: [] });
  });
});

describe('shipped public/skins.json', () => {
  it('parses the seeded Glitched skin', () => {
    const raw = JSON.parse(readFileSync(`${process.cwd()}/public/skins.json`, 'utf8'));
    const reg = parseSkinsRegistry(raw);
    const g = getSkin('glitched', reg);
    expect(g).not.toBeNull();
    expect(g!.displayName).toBe('Glitched');
    expect(g!.vars?.['--color-accent']).toBe('#ff0049');
    expect(g!.logo?.image).toBe('/skins/glitched/logo.png');
    expect(g!.background).toEqual({ catalogue: 'neon', asset: undefined, animated: true });
  });
});

describe('getSkin / isValidSkinsRegistry', () => {
  it('finds by name and returns null otherwise', () => {
    const reg = parseSkinsRegistry({ skins: [{ name: 'a', displayName: 'A' }] });
    expect(getSkin('a', reg)?.displayName).toBe('A');
    expect(getSkin('missing', reg)).toBeNull();
    expect(getSkin(null, reg)).toBeNull();
  });
  it('isValidSkinsRegistry guards the shape', () => {
    expect(isValidSkinsRegistry({ skins: [] })).toBe(true);
    expect(isValidSkinsRegistry({ skins: 'no' })).toBe(false);
    expect(isValidSkinsRegistry(null)).toBe(false);
  });
});

describe('loadSkinsRegistry', () => {
  it('loads and caches a valid registry', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, json: async () => ({ skins: [{ name: 'g', displayName: 'G' }] }) } as Response);
    const first = await loadSkinsRegistry();
    expect(first.skins.map((s) => s.name)).toEqual(['g']);
    await loadSkinsRegistry(); // cached -> no second fetch
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns an empty registry on 404', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false } as Response);
    expect(await loadSkinsRegistry()).toEqual({ skins: [] });
  });

  it('returns an empty registry on fetch/parse failure', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network'));
    expect(await loadSkinsRegistry()).toEqual({ skins: [] });
  });
});
