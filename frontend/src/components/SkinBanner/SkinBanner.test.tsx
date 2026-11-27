import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { SkinBanner } from './SkinBanner';
import * as contexts from '@/contexts';
import type { Skin } from '@/types/skins';

vi.mock('@/contexts', async () => {
  const actual = await vi.importActual<typeof import('@/contexts')>('@/contexts');
  return { ...actual, useSkin: vi.fn() };
});

const mockUseSkin = vi.mocked(contexts.useSkin);
const setSkin = (skin: Skin | null) => mockUseSkin.mockReturnValue({ skin, setActiveSkin: vi.fn(), byName: () => null });

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('SkinBanner', () => {
  it('renders nothing without a skin or banner', () => {
    setSkin(null);
    const { container } = render(<SkinBanner />);
    expect(container.firstChild).toBeNull();

    setSkin({ name: 'g', displayName: 'G' });
    cleanup();
    const { container: c2 } = render(<SkinBanner />);
    expect(c2.firstChild).toBeNull();
  });

  it('renders banner text inside a link when linked', () => {
    setSkin({ name: 'g', displayName: 'Glitched', banner: { text: 'Glitched festival', link: 'https://glitched.se' } });
    render(<SkinBanner />);
    const link = screen.getByRole('link', { name: /glitched festival/i });
    expect(link).toHaveAttribute('href', 'https://glitched.se');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('renders a banner image with alt text', () => {
    setSkin({ name: 'g', displayName: 'Glitched', banner: { image: '/skins/glitched/banner.png', text: 'Glitched' } });
    render(<SkinBanner />);
    const img = screen.getByRole('img', { name: 'Glitched' });
    expect(img).toHaveAttribute('src', '/skins/glitched/banner.png');
  });
});
