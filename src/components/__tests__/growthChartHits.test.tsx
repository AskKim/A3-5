// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Growth and survival chart hit targets: nearest-point resolution for a tap, and the
 * `useSpreadChartHits` hook that spreads overlapping 44 px buttons while keeping them inside the
 * viewport.
 */

import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nearestChartHit, useSpreadChartHits } from '../breeding/growthChartHits';

const makeRect = (left: number, top: number, width: number, height: number): DOMRect =>
  ({
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect;

type Hit = { id: string; leftPct: number; topPct: number };

describe('nearestChartHit', () => {
  const hits: Hit[] = [
    { id: 'a', leftPct: 10, topPct: 50 },
    { id: 'b', leftPct: 50, topPct: 50 },
  ];

  it('returns null when the chart has no rendered size', () => {
    expect(nearestChartHit(0, 0, makeRect(0, 0, 0, 100), hits)).toBeNull();
    expect(nearestChartHit(0, 0, makeRect(0, 0, 100, 0), hits)).toBeNull();
  });

  it('resolves a tap to the nearest hit within 22 px and ignores farther ones', () => {
    const rect = makeRect(10, 20, 400, 200);
    // Hit b sits at x = 10 + 200 = 210, y = 20 + 100 = 120.
    expect(nearestChartHit(215, 125, rect, hits)?.id).toBe('b');
    expect(nearestChartHit(15, 25, rect, hits)).toBeNull();
  });

  it('prefers the later hit on an equal distance tie', () => {
    const tie: Hit[] = [
      { id: 'left', leftPct: 40, topPct: 50 },
      { id: 'right', leftPct: 60, topPct: 50 },
    ];
    const rect = makeRect(0, 0, 100, 100);
    expect(nearestChartHit(50, 50, rect, tie)?.id).toBe('right');
  });
});

type HarnessProps = {
  hits: Hit[];
  contain?: boolean;
  left?: number;
  top?: number;
  width?: number;
  height?: number;
};

function Harness({ hits, contain = false, left = 0, top = 0, width = 300, height = 200 }: HarnessProps) {
  const { wrapperRef, positionedHits } = useSpreadChartHits(hits, contain);
  const rect = makeRect(left, top, width, height);
  return (
    <div
      ref={(node) => {
        wrapperRef.current = node;
        if (node) node.getBoundingClientRect = () => rect;
      }}
      data-testid="chart-wrapper"
    >
      <output data-testid="positions">{JSON.stringify(positionedHits)}</output>
    </div>
  );
}

function positions(): Hit[] {
  return JSON.parse(screen.getByTestId('positions').textContent || '[]') as Hit[];
}

describe('useSpreadChartHits', () => {
  let observerCallback: (() => void) | null = null;
  const observers: Array<{ observe: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn> }> = [];

  beforeEach(() => {
    observerCallback = null;
    observers.length = 0;
    class FakeResizeObserver {
      observe = vi.fn();
      disconnect = vi.fn();
      unobserve = vi.fn();
      constructor(callback: () => void) {
        observerCallback = callback;
        observers.push(this);
      }
    }
    (globalThis as unknown as { ResizeObserver: typeof ResizeObserver }).ResizeObserver =
      FakeResizeObserver as unknown as typeof ResizeObserver;
  });

  afterEach(() => {
    cleanup();
    window.innerWidth = 1024;
    delete (globalThis as unknown as { ResizeObserver?: unknown }).ResizeObserver;
  });

  it('leaves a single hit untouched', () => {
    render(<Harness hits={[{ id: 'one', leftPct: 30, topPct: 40 }]} />);
    expect(positions()).toEqual([{ id: 'one', leftPct: 30, topPct: 40 }]);
  });

  it('spreads overlapping hits in the same vertical band to the minimum 46 px gap', () => {
    // Two points at the same height and close x positions (both near 150 px in a 300 px box).
    render(
      <Harness
        hits={[
          { id: 'a', leftPct: 50, topPct: 50 },
          { id: 'b', leftPct: 50, topPct: 51 },
        ]}
      />
    );
    const [a, b] = positions();
    const gap = Math.abs(((b.leftPct - a.leftPct) / 100) * 300);
    expect(gap).toBeGreaterThanOrEqual(46 - 0.001);
    // Spread is centred on the original mean x (150 px => 50%).
    expect((a.leftPct + b.leftPct) / 2).toBeCloseTo(50, 1);
  });

  it('keeps separated bands independent and preserves their heights', () => {
    render(
      <Harness
        hits={[
          { id: 'top', leftPct: 20, topPct: 10 },
          { id: 'bottom', leftPct: 20, topPct: 90 },
        ]}
      />
    );
    const out = positions();
    expect(out.map((hit) => hit.topPct)).toEqual([10, 90]);
    expect(out[0].leftPct).toBeCloseTo(20, 5);
    expect(out[1].leftPct).toBeCloseTo(20, 5);
  });

  it('contains the spread inside the viewport when contain is set and space is tight', () => {
    window.innerWidth = 120;
    render(
      <Harness
        contain
        left={0}
        top={0}
        width={300}
        height={100}
        hits={[
          { id: 'a', leftPct: 45, topPct: 50 },
          { id: 'b', leftPct: 50, topPct: 50 },
          { id: 'c', leftPct: 55, topPct: 50 },
        ]}
      />
    );
    const out = positions();
    const xs = out.map((hit) => (hit.leftPct / 100) * 300);
    // Every 44 px hit box must fit inside the 120 px viewport: centre in [22, 98].
    for (const x of xs) {
      expect(x).toBeGreaterThanOrEqual(22 - 0.001);
      expect(x).toBeLessThanOrEqual(98 + 0.001);
    }
  });

  it('clamps the whole spread back into the viewport without contain when it overflows the left edge', () => {
    window.innerWidth = 300;
    render(
      <Harness
        left={0}
        top={0}
        width={300}
        height={100}
        hits={[
          { id: 'a', leftPct: 1, topPct: 50 },
          { id: 'b', leftPct: 2, topPct: 50 },
        ]}
      />
    );
    const out = positions();
    const xs = out.map((hit) => (hit.leftPct / 100) * 300);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(22 - 0.001);
  });

  it('clamps the spread back when it overflows the right edge of the viewport', () => {
    window.innerWidth = 260;
    render(
      <Harness
        left={0}
        top={0}
        width={300}
        height={100}
        hits={[
          { id: 'a', leftPct: 96, topPct: 50 },
          { id: 'b', leftPct: 98, topPct: 50 },
        ]}
      />
    );
    const out = positions();
    const xs = out.map((hit) => (hit.leftPct / 100) * 300);
    expect(Math.max(...xs)).toBeLessThanOrEqual(260 - 22 + 0.001);
  });

  it('recomputes when the window resizes and observes the wrapper through ResizeObserver', () => {
    window.innerWidth = 300;
    render(
      <Harness
        hits={[
          { id: 'a', leftPct: 90, topPct: 50 },
          { id: 'b', leftPct: 91, topPct: 50 },
        ]}
      />
    );
    expect(observers).toHaveLength(1);
    expect(observers[0].observe).toHaveBeenCalled();
    const before = positions();

    act(() => {
      window.innerWidth = 180;
      window.dispatchEvent(new Event('resize'));
    });
    const after = positions();
    expect(after).not.toEqual(before);

    // The observer callback triggers the same update.
    act(() => {
      observerCallback?.();
    });

    cleanup();
    expect(observers[0].disconnect).toHaveBeenCalled();
  });
});
