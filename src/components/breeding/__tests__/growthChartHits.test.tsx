// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Chart point buttons must never overlap, and a tap must pick the nearest
 * point within 22 px. These tests drive the hit helpers at their edges: empty boxes, ties, groups,
 * viewport clamping, containment scaling, resize updates and teardown.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Covers `src/components/breeding/growthChartHits.ts` beside the GrowthAndSurvivalLab suites.
 */

import { act, cleanup, render, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nearestChartHit, useSpreadChartHits } from '../growthChartHits';

interface Hit {
  id: string;
  leftPct: number;
  topPct: number;
}

const hit = (id: string, leftPct: number, topPct: number): Hit => ({ id, leftPct, topPct });

function makeRect(left: number, top: number, width: number, height: number): DOMRect {
  return {
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  } as unknown as DOMRect;
}

let currentRect = makeRect(0, 0, 500, 100);
const latest: { value: ReturnType<typeof useSpreadChartHits<Hit>> | null } = { value: null };

function currentSpread(): ReturnType<typeof useSpreadChartHits<Hit>> | null {
  return latest.value;
}

function Harness({ hits, contain }: { hits: Hit[]; contain?: boolean }) {
  const value = useSpreadChartHits(hits, contain);
  latest.value = value;
  return <div ref={value.wrapperRef} data-testid="chart-wrap" />;
}

function measured(
  hits: Hit[],
  rect: DOMRect,
  viewportWidth: number,
  contain = false
): Hit[] {
  currentRect = rect;
  latest.value = null;
  vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(viewportWidth);
  const { unmount } = render(<Harness hits={hits} contain={contain} />);
  const api = currentSpread();
  const positioned = api ? [...api.positionedHits] : [];
  unmount();
  return positioned;
}

function expectLeftPcts(positioned: Hit[], expected: number[]): void {
  expect(positioned).toHaveLength(expected.length);
  positioned.forEach((p, index) => expect(p.leftPct).toBeCloseTo(expected[index], 5));
}

afterEach(() => {
  cleanup();
  latest.value = null;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('nearestChartHit', () => {
  it('returns null for a zero-sized chart and for no hits', () => {
    const rect = makeRect(0, 0, 200, 200);
    expect(nearestChartHit(10, 10, makeRect(0, 0, 0, 200), [hit('a', 50, 50)])).toBeNull();
    expect(nearestChartHit(10, 10, makeRect(0, 0, 200, 0), [hit('a', 50, 50)])).toBeNull();
    expect(nearestChartHit(10, 10, rect, [])).toBeNull();
  });

  it('picks the nearest point inside the 22 px radius including the edge and last tie', () => {
    const rect = makeRect(100, 50, 200, 200);
    const first = hit('first', 50, 50);
    const second = hit('second', 50, 50);
    const near = hit('near', 10, 10);

    expect(nearestChartHit(200, 150, rect, [near, first])).toBe(first);
    expect(nearestChartHit(200, 150, rect, [first, second])).toBe(second);
    // Exactly 22 px from the point at (200, 150) is still a hit.
    expect(nearestChartHit(222, 150, rect, [first])).toBe(first);
    // Just outside the 22 px radius misses.
    expect(nearestChartHit(222.01, 150, rect, [first])).toBeNull();
    expect(nearestChartHit(120, 70, rect, [near, first])).toBe(near);
  });
});

describe('useSpreadChartHits layout spreading', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => currentRect as DOMRect
    );
  });

  it('leaves zero, single and zero-box inputs untouched', () => {
    const one = hit('one', 30, 30);
    expect(measured([], makeRect(0, 0, 500, 100), 1000)).toEqual([]);
    expect(measured([one], makeRect(0, 0, 500, 100), 1000)).toEqual([one]);
    expect(measured([one, hit('two', 32, 30)], makeRect(0, 0, 0, 100), 1000)).toEqual([
      one,
      hit('two', 32, 30),
    ]);
    expect(measured([one, hit('two', 32, 30)], makeRect(0, 0, 500, 0), 1000)).toEqual([
      one,
      hit('two', 32, 30),
    ]);
  });

  it('spreads overlapping points in one vertical band to 46 px around their mean', () => {
    const positioned = measured(
      [hit('a', 40, 50), hit('b', 42, 50)],
      makeRect(0, 0, 500, 300),
      1000
    );
    expectLeftPcts(positioned, [36.4, 45.6]);
    expect(positioned.map((p) => p.topPct)).toEqual([50, 50]);
  });

  it('keeps points exactly 46 px apart in separate bands and joins a chain of points', () => {
    const separate = measured(
      [hit('a', 10, 50), hit('b', 60, 54.6)],
      makeRect(0, 0, 500, 1000),
      1000
    );
    expectLeftPcts(separate, [10, 60]);

    const chain = measured(
      [hit('left', 20, 50), hit('middle', 21, 54.5), hit('right', 22, 50.1)],
      makeRect(0, 0, 500, 1000),
      1000
    );
    const pcts = chain.map((p) => p.leftPct);
    expect(pcts[0]).toBeLessThan(pcts[1]);
    expect(pcts[1]).toBeLessThan(pcts[2]);
    expect(pcts[2] - pcts[0]).toBeCloseTo(18.4, 5);
  });

  it('orders equal x points by y and still places both', () => {
    const positioned = measured(
      [hit('same-a', 50, 50), hit('same-b', 50, 50)],
      makeRect(0, 0, 500, 300),
      1000
    );
    expectLeftPcts(positioned, [45.4, 54.6]);
  });

  it('clamps the spread inside the viewport when it fits, and not when it does not', () => {
    const leftClamped = measured(
      [hit('a', 0, 0), hit('b', 0, 0)],
      makeRect(10, 0, 500, 300),
      1000
    );
    expectLeftPcts(leftClamped, [2.4, 11.6]);

    const rightClamped = measured(
      [hit('a', 100, 0), hit('b', 100, 0)],
      makeRect(0, 0, 500, 300),
      100
    );
    expectLeftPcts(rightClamped, [6.4, 15.6]);

    const noRoom = measured(
      [hit('a', 100, 0), hit('b', 100, 0)],
      makeRect(0, 0, 500, 300),
      20
    );
    expectLeftPcts(noRoom, [95.4, 104.6]);
  });

  it('contains and scales a spread within the viewport edges', () => {
    const shifted = measured(
      [hit('a', 40, 50), hit('b', 42, 50)],
      makeRect(0, 0, 500, 100),
      90,
      true
    );
    expectLeftPcts(shifted, [4.4, 13.6]);

    const scaled = measured(
      [hit('a', 40, 50), hit('b', 42, 50)],
      makeRect(0, 0, 500, 100),
      66,
      true
    );
    expectLeftPcts(scaled, [4.4, 8.8]);

    const zeroScale = measured(
      [hit('a', 40, 50), hit('b', 42, 50)],
      makeRect(0, 0, 500, 100),
      40,
      true
    );
    expectLeftPcts(zeroScale, [3.6, 3.6]);

    const negativeLeft = measured(
      [hit('a', 10, 50), hit('b', 12, 50)],
      makeRect(-100, 0, 500, 100),
      1000,
      true
    );
    expectLeftPcts(negativeLeft, [24.4, 33.6]);
  });

  it('keeps a contained spread unshifted when it already fits inside the viewport', () => {
    const inside = measured(
      [hit('a', 40, 50), hit('b', 42, 50)],
      makeRect(0, 0, 500, 100),
      1000,
      true
    );
    expectLeftPcts(inside, [36.4, 45.6]);
  });

  it('uses a resize observer when present and updates on observer and window resize events', () => {
    let observerCallback: ResizeObserverCallback | null = null;
    const observe = vi.fn();
    const disconnect = vi.fn();
    class FakeResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        observerCallback = callback;
      }
      observe = observe;
      disconnect = disconnect;
      unobserve = vi.fn();
    }
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    currentRect = makeRect(0, 0, 500, 100);
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(1000);
    const { unmount } = render(<Harness hits={[hit('a', 40, 50), hit('b', 42, 50)]} />);
    expect(observe).toHaveBeenCalled();
    expectLeftPcts(currentSpread()?.positionedHits ?? [], [36.4, 45.6]);

    // Same rect and viewport width: the state setter returns the previous object.
    act(() => observerCallback?.([], {} as ResizeObserver));
    expectLeftPcts(currentSpread()?.positionedHits ?? [], [36.4, 45.6]);

    currentRect = makeRect(0, 0, 400, 100);
    act(() => window.dispatchEvent(new Event('resize')));
    expectLeftPcts(currentSpread()?.positionedHits ?? [], [35.25, 46.75]);

    act(() => observerCallback?.([], {} as ResizeObserver));
    unmount();
    expect(disconnect).toHaveBeenCalled();
  });

  it('falls back to the window resize listener when ResizeObserver is unavailable', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    currentRect = makeRect(0, 0, 500, 100);
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(1000);
    const { unmount } = render(<Harness hits={[hit('a', 40, 50), hit('b', 42, 50)]} />);
    expectLeftPcts(currentSpread()?.positionedHits ?? [], [36.4, 45.6]);

    currentRect = makeRect(0, 0, 500, 100);
    act(() => window.dispatchEvent(new Event('resize')));
    expectLeftPcts(currentSpread()?.positionedHits ?? [], [36.4, 45.6]);
    unmount();
  });

  it('returns an empty list and leaves the ref null when rendered without a wrapper element', () => {
    currentRect = makeRect(0, 0, 500, 100);
    const { result } = renderHook(() => useSpreadChartHits([hit('a', 40, 50)]));
    expect(result.current.wrapperRef.current).toBeNull();
    expect(result.current.positionedHits).toEqual([hit('a', 40, 50)]);
  });
});
