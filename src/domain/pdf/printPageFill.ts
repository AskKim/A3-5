/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The two rules that keep a printed sheet looking right — the page is filled
 * with ink, and a long name is made smaller instead of cut.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The goal the two shared print rules below serve.
 *
 * DEFECT "PRINT-FILL": the printed certificate drew its blocks downward with fixed heights and
 * stopped wherever the text ended (`Math.min(cursorY, 690)`), so a certificate with no notes left
 * the bottom third of a portrait Letter sheet blank. A keeper's first print is the paper itself, so
 * the fix belongs here, once, and not in each template: the fixed blocks keep their measured
 * height and the one flexible gap grows until the closing block sits on the page's bottom band.
 *
 * DEFECT "PRINT-SHRINK": a name wider than its box was cut with an ellipsis by `wrapPdfLines`.
 * Kim's ruling is that Helvetica stays and a long name shrinks to fit, so `fitPdfTextToBox` steps
 * the size down to the smallest legible one before it ever wraps, and only a value that still
 * cannot fit at that floor is shortened. Where a value is missing, the blank or the plain word the
 * caller already prints stays: nothing here invents a field.
 *
 * Split out of the former single `pdfExporter.ts` when that file was divided by what each part
 * prints; every template imports these two functions, so the rule lives in one place.
 */
import { estimateTextWidthPt, toWinAnsi, wrapPdfLines } from './pdfPrimitives';

export interface PdfTextFit {
  /** The Helvetica size the lines are drawn at, between the requested size and the floor. */
  size: number;
  lines: string[];
  /** True only when the text still did not fit at the floor and `wrapPdfLines` clipped it. */
  truncated: boolean;
}

/**
 * Fits a whole string inside a box without cutting it: the largest size from `maxSizePt` down to
 * `minSizePt` (0.25 pt steps) at which `wrapPdfLines` returns every line inside `maxWidthPt` with
 * no ellipsis. An empty value returns no lines, so a blank field stays blank.
 */
export function fitPdfTextToBox(
  text: string | null | undefined,
  maxWidthPt: number,
  maxSizePt: number,
  minSizePt = 6,
  isBold = false,
  maxLines = 1
): PdfTextFit {
  const clean = toWinAnsi((text ?? '').trim());
  const floor = Math.max(1, Math.min(minSizePt, maxSizePt));
  if (!clean) return { size: maxSizePt, lines: [], truncated: false };
  const fitsAt = (size: number): string[] | null => {
    if (maxWidthPt <= 8 || maxLines <= 0) return null;
    const lines = wrapPdfLines(clean, maxWidthPt, size, maxLines, isBold);
    if (lines.length === 0) return null;
    const whole =
      !lines.some((line) => line.endsWith('...')) &&
      lines.every((line) => estimateTextWidthPt(line, size, isBold) <= maxWidthPt);
    return whole ? lines : null;
  };
  for (let size = maxSizePt; size > floor; size = Math.max(floor, Number((size - 0.25).toFixed(2)))) {
    const lines = fitsAt(size);
    if (lines) return { size, lines, truncated: false };
  }
  const floorLines = wrapPdfLines(clean, maxWidthPt, floor, maxLines, isBold);
  return {
    size: floor,
    lines: floorLines,
    truncated: floorLines.length === 0 || floorLines.some((line) => line.endsWith('...')),
  };
}

export interface PrintPageFill {
  /** The one flexible gap, grown so the last measured block ends on the bottom band. */
  gap: number;
  /** Top edge of each measured block, in the same order they were given. */
  starts: number[];
  /** False when the blocks and the minimum gap cannot fit the band: the caller must clamp. */
  fits: boolean;
}

/**
 * Places the tail of a printed sheet: one measured block (or a run of them) is pushed down so its
 * last pixel lands on `bottomY`, and the leftover room becomes the single flexible gap above it.
 * The block heights are never stretched: only the gap moves, and a minimum gap keeps the layout
 * from collapsing when the page is already full.
 */
export function resolvePrintPageFill(params: {
  topY: number;
  bottomY: number;
  contentHeights: readonly number[];
  minGap?: number;
}): PrintPageFill {
  const { topY, bottomY, contentHeights } = params;
  const minGap = Math.max(0, params.minGap ?? 0);
  const contentHeight = contentHeights.reduce((sum, height) => sum + Math.max(0, height), 0);
  const available = bottomY - topY - contentHeight;
  const gap = Math.max(minGap, available);
  const starts: number[] = [];
  let cursor = topY + gap;
  for (const height of contentHeights) {
    starts.push(cursor);
    cursor += Math.max(0, height);
  }
  return { gap, starts, fits: available >= minGap };
}
