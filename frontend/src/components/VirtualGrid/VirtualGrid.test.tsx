import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { VirtualGrid } from './VirtualGrid';

const { gridProps } = vi.hoisted(() => ({
  gridProps: [] as Array<Record<string, unknown>>,
}));

vi.mock('react-virtuoso', () => ({
  VirtuosoGrid: (props: Record<string, unknown>) => {
    gridProps.push(props);
    return null;
  },
}));

describe('VirtualGrid', () => {
  afterEach(() => {
    gridProps.length = 0;
  });

  it('passes no overscan: it makes VirtuosoGrid recurse when the gap is measured', () => {
    render(<VirtualGrid items={[{ id: 1 }]} renderItem={() => null} />);
    expect(gridProps).not.toHaveLength(0);
    expect(gridProps[0]!.overscan ?? 0).toBe(0);
  });

  it('keeps the props it hoisted or memoised identical across renders', () => {
    const items = [{ id: 1 }];
    const renderItem = () => null;
    const { rerender } = render(<VirtualGrid items={items} renderItem={renderItem} />);
    rerender(<VirtualGrid items={items} renderItem={renderItem} className="x" />);
    const first = gridProps[0]!;
    const last = gridProps[gridProps.length - 1]!;
    for (const k of ['increaseViewportBy', 'style', 'computeItemKey', 'itemContent']) {
      expect(last[k]).toBe(first[k]);
    }
  });
});
