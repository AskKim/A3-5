/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Fits names and lines inside pedigree chart cells.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Cell line limits, name wrapping and cell block layout maths.
 */

import {
  PedigreeCellBlock,
  PedigreeCellLine,
} from './shared';

export function pedigreeCellNameLineLimit(cellH: number, lineStep: number): 1 | 2 {
  return cellH >= 38 && cellH >= 3 * lineStep ? 2 : 1;
}

/**
 * Fills one ancestor cell from priority-ordered line groups, highest priority first. The cell keeps
 * as many whole groups as its height allows and drops the rest from the bottom of the list, so the
 * lowest-priority fact is the first casualty. The name group may be clipped to one line in a cell too
 * short to hold it whole.
 */
export function fitPedigreeCellLines(
  groups: ReadonlyArray<ReadonlyArray<PedigreeCellLine>>,
  cellH: number,
  lineStep: number
): PedigreeCellLine[] {
  // `cellH - 1` is the last baseline the cell can hold, so a line that ends exactly there is kept.
  // The old `cellH - 2` dropped the second name line in a 13.5 pt six-generation cell.
  const maxFitLines = Math.max(1, Math.floor((cellH - 1) / lineStep));
  const visible: PedigreeCellLine[] = [];
  for (const group of groups) {
    const remaining = maxFitLines - visible.length;
    if (remaining <= 0) break;
    if (group.length <= remaining) {
      visible.push(...group);
      continue;
    }
    if (visible.length === 0) visible.push(...group.slice(0, remaining));
    break;
  }
  return visible;
}

/**
 * Places a filled cell block so its last line stays inside the cell: the first line is centred when
 * the block fits, and clamped upward so `startY + totalBlockH` never passes `cy + cellH - 1`.
 */
export function layoutPedigreeCellBlock(
  groups: ReadonlyArray<ReadonlyArray<PedigreeCellLine>>,
  cellH: number,
  nameSize: number,
  lineStep: number,
  cy = 0
): PedigreeCellBlock {
  const lines = fitPedigreeCellLines(groups, cellH, lineStep);
  const totalBlockH = lines.length * lineStep;
  const desiredStart =
    cellH < 9
      ? cy + Math.min(cellH - 1.2, cellH / 2 + nameSize * 0.35)
      : cy + Math.max(nameSize + 0.8, (cellH - totalBlockH) / 2 + nameSize * 0.8);
  // Glyphs sit above their baseline, so the last line's baseline is the lowest ink. Clamp that line
  // to `cy + cellH - 1`: a wrapped name plus meta lines used to run past the bottom border here.
  const lastBaselineY = Math.min(desiredStart + (lines.length - 1) * lineStep, cy + cellH - 1);
  const startY = Math.max(cy, lastBaselineY - (lines.length - 1) * lineStep);
  return { lines, lineStep, totalBlockH, startY, lastBaselineY };
}
