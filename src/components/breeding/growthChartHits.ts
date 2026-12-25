/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Chart hit-target helpers that spread overlapping 44 px point buttons and resolve a pointer tap to the nearest plotted point.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helpers and the `useSpreadChartHits` hook shared by the growth and survival charts of `GrowthAndSurvivalLab`.
 */

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';

/** Resolve a pointer tap inside overlapping 44 px chart targets to the nearest point. */
export function nearestChartHit<T extends { leftPct: number; topPct: number }>(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  hits: readonly T[]
): T | null {
  if (rect.width === 0 || rect.height === 0) return null;
  let best: T | null = null;
  let bestDistance = 22 * 22;
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  for (const hit of hits) {
    const dx = (hit.leftPct / 100) * rect.width - x;
    const dy = (hit.topPct / 100) * rect.height - y;
    const distance = dx * dx + dy * dy;
    if (distance <= bestDistance) {
      best = hit;
      bestDistance = distance;
    }
  }
  return best;
}

export const CHART_HIT_MIN_SIZE_PX = 44;
export const CHART_HIT_GAP_PX = 2;

/**
 * Spread chart point buttons that would overlap in the rendered layout so each keeps its own
 * 44 x 44 px box. Points in the same vertical band are separated along the x axis by the minimum
 * amount and centred on their original mean; the whole set is then kept inside the viewport when
 * it fits. The drawn SVG dots are not moved.
 */
export function spreadChartHitPoints<T extends { leftPct: number; topPct: number }>(
  hits: readonly T[],
  box: { left: number; top: number; width: number; height: number },
  viewportWidth: number,
  contain = false
): T[] {
  if (hits.length <= 1 || box.width <= 0 || box.height <= 0) return [...hits];
  const minGap = CHART_HIT_MIN_SIZE_PX + CHART_HIT_GAP_PX;
  const half = CHART_HIT_MIN_SIZE_PX / 2;
  const points = hits.map((hit, index) => ({
    index,
    x: box.left + (hit.leftPct / 100) * box.width,
    y: box.top + (hit.topPct / 100) * box.height,
  }));
  const parent = points.map((_, index) => index);
  const find = (index: number): number =>
    parent[index] === index ? index : (parent[index] = find(parent[index]));
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      if (Math.abs(points[i].y - points[j].y) < minGap) union(i, j);
    }
  }
  const groups = new Map<number, typeof points>();
  for (const point of points) {
    const root = find(point.index);
    const group = groups.get(root);
    if (group) group.push(point);
    else groups.set(root, [point]);
  }
  const placedX = new Map<number, number>();
  for (const group of groups.values()) {
    const ordered = [...group].sort((a, b) => a.x - b.x || a.y - b.y);
    const xs = ordered.map((point) => point.x);
    for (let i = 1; i < xs.length; i += 1) {
      xs[i] = Math.max(xs[i], xs[i - 1] + minGap);
    }
    const desiredMean = ordered.reduce((sum, point) => sum + point.x, 0) / ordered.length;
    const currentMean = xs.reduce((sum, x) => sum + x, 0) / xs.length;
    const shift = desiredMean - currentMean;
    ordered.forEach((point, i) => placedX.set(point.index, xs[i] + shift));
  }
  const xs = [...placedX.values()];
  const leftEdge = Math.min(...xs) - half;
  const rightEdge = Math.max(...xs) + half;
  const span = rightEdge - leftEdge;
  let clampShift = 0;
  if (contain) {
    const minCenter = Math.max(box.left, 0) + half;
    const maxCenter = Math.min(box.left + box.width, viewportWidth) - half;
    const lo = Math.min(...xs);
    const hi = Math.max(...xs);
    const spanX = hi - lo;
    const room = Math.max(0, maxCenter - minCenter);
    const scale = spanX > room && spanX > 0 ? room / spanX : 1;
    const mid = (lo + hi) / 2;
    for (const [i, x] of placedX) placedX.set(i, mid + (x - mid) * scale);
    const finalLeft = Math.min(...placedX.values());
    const finalRight = Math.max(...placedX.values());
    if (finalLeft < minCenter) clampShift = minCenter - finalLeft;
    else if (finalRight > maxCenter) clampShift = maxCenter - finalRight;
  } else if (viewportWidth >= span) {
    if (leftEdge < 0) clampShift = -leftEdge;
    else if (rightEdge > viewportWidth) clampShift = viewportWidth - rightEdge;
  }
  return hits.map((hit, index) => {
    const placed = placedX.get(index);
    if (placed === undefined) return hit;
    return {
      ...hit,
      leftPct: ((placed + clampShift - box.left) / box.width) * 100,
    };
  });
}

/** Track a chart wrapper's rendered box and spread its point buttons so none overlap. */
export function useSpreadChartHits<T extends { leftPct: number; topPct: number }>(
  hits: readonly T[],
  contain = false
): {
  wrapperRef: RefObject<HTMLDivElement | null>;
  positionedHits: T[];
} {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState({ left: 0, top: 0, width: 0, height: 0, viewportWidth: 0 });
  useEffect(() => {
    const element = wrapperRef.current;
    if (!element) return;
    const update = () => {
      const rect = element.getBoundingClientRect();
      setBox((previous) =>
        previous.left === rect.left &&
        previous.top === rect.top &&
        previous.width === rect.width &&
        previous.height === rect.height &&
        previous.viewportWidth === window.innerWidth
          ? previous
          : {
              left: rect.left,
              top: rect.top,
              width: rect.width,
              height: rect.height,
              viewportWidth: window.innerWidth,
            }
      );
    };
    update();
    window.addEventListener('resize', update);
    if (typeof ResizeObserver === 'undefined') {
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);
  const positionedHits = useMemo(
    () => spreadChartHitPoints(hits, box, box.viewportWidth, contain),
    [hits, box, contain]
  );
  return { wrapperRef, positionedHits };
}
