/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Measures a paper page and its margins in the same CSS pixel units the print
 * stylesheet uses, then says how much a sheet must shrink to fit inside that box.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The print CSS sets `@page { size: letter …; margin: …mm; }`. The browser builds the printable box
 * from those two values; this module builds the same box in px (96 dpi) so the sheet can be zoomed
 * to it instead of overflowing onto a second page. It is pure: no DOM, no browser.
 */

import { slugifySegment } from '@engine/primitives/sanitization';

type PrintPageOrientation = 'portrait' | 'landscape';

interface PrintPageBox {
  widthPx: number;
  heightPx: number;
}

/** File name shared by the workspace/species print sheets, e.g. `workspace-species-kind-2026-12-14.htm`. */
export function buildPrintFileName(
  workspaceName: string | undefined,
  speciesName: string,
  kind: string,
  printedOnIso: string
): string {
  const workspaceSlug = slugifySegment((workspaceName || '').trim(), 'pedigree');
  const speciesSlug = slugifySegment(speciesName, 'species');
  return `${workspaceSlug}-${speciesSlug}-${kind}-${printedOnIso}.htm`;
}

/** Below this zoom a blank form still prints on one page, but the writing lines get cramped. */
export const MIN_READABLE_BLANK_PRINT_SCALE = 0.85;

const PX_PER_INCH = 96;
const MM_TO_PX = PX_PER_INCH / 25.4;
const LETTER_SHORT_PX = 8.5 * PX_PER_INCH;
const LETTER_LONG_PX = 11 * PX_PER_INCH;
/**
 * Chrome rounds the zoomed sheet to device pixels; a sheet sized to the last fraction of the box can
 * still spill. Three percent keeps the whole sheet inside the page box after that rounding.
 */
const PRINT_FIT_SAFETY = 0.97;
const PRINT_FIT_SAFETY_TALL = 0.92;

/** The printable box inside a US Letter page, with one margin value on all four sides. */
export function computePrintPageBox(
  orientation: PrintPageOrientation,
  marginMm: number
): PrintPageBox {
  const [width, height] =
    orientation === 'portrait'
      ? [LETTER_SHORT_PX, LETTER_LONG_PX]
      : [LETTER_LONG_PX, LETTER_SHORT_PX];
  const marginPx = marginMm * MM_TO_PX;
  return { widthPx: width - marginPx * 2, heightPx: height - marginPx * 2 };
}

/**
 * The one scale that fits a sheet inside the printable box on both axes. A sheet already small
 * enough is never enlarged: the answer is clamped to 1.
 */
export function computePrintFitScale(
  contentWidthPx: number,
  contentHeightPx: number,
  box: PrintPageBox
): number {
  if (contentWidthPx <= 0 || contentHeightPx <= 0) return 1;
  const fit = Math.min(1, box.widthPx / contentWidthPx, box.heightPx / contentHeightPx);
  // A sheet taller than the box has more rows, and Chrome rounds each row up to a device pixel;
  // the taller the sheet, the more rows can push it over. Leave a larger gap for those.
  const safety = contentHeightPx > box.heightPx ? PRINT_FIT_SAFETY_TALL : PRINT_FIT_SAFETY;
  return fit * safety;
}
