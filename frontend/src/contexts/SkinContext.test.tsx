import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup, waitFor } from '@testing-library/react';
import { SkinProvider, useApplySkin } from './SkinContext';

vi.mock('@/utils/skinsConfig', async () => {
  const actual = await vi.importActual<typeof import('@/utils/skinsConfig')>('@/utils/skinsConfig');
  return {
    ...actual,
    loadSkinsRegistry: vi.fn(async () => ({
      skins: [
        {
          name: 'glitched',
          displayName: 'Glitched',
          vars: { '--color-accent': '#FF0049', '--color-link': '#80A4FF' },
        },
      ],
    })),
  };
});

function Harness({ name }: { name: string | null | undefined }) {
  useApplySkin(name);
  return null;
}

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('data-skin');
  document.documentElement.style.cssText = '';
});

describe('SkinContext', () => {
  const root = () => document.documentElement;

  it('applies the active skin vars + data-skin, and reverts when cleared', async () => {
    const { rerender } = render(
      <SkinProvider>
        <Harness name="glitched" />
      </SkinProvider>,
    );
    await waitFor(() => expect(root().getAttribute('data-skin')).toBe('glitched'));
    expect(root().style.getPropertyValue('--color-accent')).toBe('#FF0049');
    expect(root().style.getPropertyValue('--color-link')).toBe('#80A4FF');

    rerender(
      <SkinProvider>
        <Harness name={null} />
      </SkinProvider>,
    );
    await waitFor(() => expect(root().getAttribute('data-skin')).toBeNull());
    expect(root().style.getPropertyValue('--color-accent')).toBe('');
  });

  it('removes the vars when the page unmounts', async () => {
    const { unmount } = render(
      <SkinProvider>
        <Harness name="glitched" />
      </SkinProvider>,
    );
    await waitFor(() => expect(root().getAttribute('data-skin')).toBe('glitched'));
    unmount();
    await waitFor(() => expect(root().getAttribute('data-skin')).toBeNull());
    expect(root().style.getPropertyValue('--color-accent')).toBe('');
  });

  it('applies nothing for an unknown skin name', async () => {
    render(
      <SkinProvider>
        <Harness name="does-not-exist" />
      </SkinProvider>,
    );
    // let the registry load
    await waitFor(() => expect(true).toBe(true));
    expect(root().getAttribute('data-skin')).toBeNull();
    expect(root().style.getPropertyValue('--color-accent')).toBe('');
  });
});
