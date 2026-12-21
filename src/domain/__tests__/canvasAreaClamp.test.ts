/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pins both canvas area clamp callers to one answer, using the domain copy's
 * guarantee that the final width times height never exceeds the ceiling.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The shared engine helper is `clampCanvasDimensionsToAreaCeiling` in
 * `src/engine/primitives/canvasAreaClamp.ts`. The utils and domain callers keep their own ceiling
 * constants as defaults.
 */
import { describe, expect, it } from 'vitest';
import { clampCanvasDimensions as clampInCanvasUtils } from '../../utils/canvasUtils';
import { clampCanvasDimensionsToAreaCeiling } from '../imageOptimizationSpec';

const CASES = [
  {
    name: 'area already under the ceiling',
    width: 4000,
    height: 4000,
    maxAreaPx: 16_000_000,
    expected: { width: 4000, height: 4000, wasClamped: false },
  },
  {
    name: 'large photo scaled down',
    width: 5000,
    height: 4000,
    maxAreaPx: 16_000_000,
    expected: { width: 4472, height: 3577, wasClamped: true },
  },
  {
    name: 'wide image keeps both sides',
    width: 10000,
    height: 3000,
    maxAreaPx: 16_000_000,
    expected: { width: 7302, height: 2190, wasClamped: true },
  },
  {
    name: 'tall image keeps both sides',
    width: 3000,
    height: 10000,
    maxAreaPx: 16_000_000,
    expected: { width: 2190, height: 7302, wasClamped: true },
  },
  {
    name: '1 x 1 input',
    width: 1,
    height: 1,
    maxAreaPx: 0,
    expected: { width: 1, height: 1, wasClamped: false },
  },
  {
    name: 'non-finite width',
    width: Number.POSITIVE_INFINITY,
    height: 900,
    maxAreaPx: 16_000_000,
    expected: { width: 1, height: 900, wasClamped: false },
  },
  {
    name: 'non-finite height',
    width: 900,
    height: Number.NaN,
    maxAreaPx: 16_000_000,
    expected: { width: 900, height: 1, wasClamped: false },
  },
  {
    name: 'NaN maxAreaPx falls back to the standard ceiling',
    width: 1000,
    height: 1000,
    maxAreaPx: Number.NaN,
    expected: { width: 1000, height: 1000, wasClamped: false },
  },
  {
    name: 'infinite maxAreaPx falls back to the standard ceiling',
    width: 5000,
    height: 4000,
    maxAreaPx: Number.POSITIVE_INFINITY,
    expected: { width: 4472, height: 3577, wasClamped: true },
  },
  {
    name: 'maxAreaPx below 1',
    width: 40,
    height: 40,
    maxAreaPx: 0,
    expected: { width: 1, height: 1, wasClamped: true },
  },
  {
    name: 'plain scale one pixel over the ceiling',
    width: 1,
    height: 103,
    maxAreaPx: 100,
    expected: { width: 1, height: 100, wasClamped: true },
  },
] as const;

describe('canvas area clamp callers', () => {
  it('returns the domain copy result from both callers', () => {
    for (const entry of CASES) {
      expect(
        clampCanvasDimensionsToAreaCeiling(entry.width, entry.height, entry.maxAreaPx),
        `${entry.name} domain`
      ).toEqual(entry.expected);
      expect(
        clampInCanvasUtils(entry.width, entry.height, entry.maxAreaPx),
        `${entry.name} utils`
      ).toEqual(entry.expected);
    }
  });

  it('keeps each caller default ceiling', () => {
    expect(clampCanvasDimensionsToAreaCeiling(5000, 4000)).toEqual({
      width: 4472,
      height: 3577,
      wasClamped: true,
    });
    expect(clampInCanvasUtils(5000, 4000)).toEqual({
      width: 4472,
      height: 3577,
      wasClamped: true,
    });
  });
});
