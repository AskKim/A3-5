/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One place that decides how a Grand Champion number is printed, so every
 * screen, report, export and printed document shows the stored number in one form. The owner is
 * `Animal.grandChampionNumber`; the display form is that stored value, trimmed, unchanged.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * A stored `grandChampionNumber` may already carry its own prefix (`GC-4421`, `GCH-901`). The
 * 2026-12-16 seam walk (`SEAM-11-2`) found one record printing `GC-NZR-201`, `GC #NZR-201`,
 * `Grand Champion #GC-NZR-201` and `GC: NZR-201` for the same stored value. This module is the
 * one display owner: `formatGrandChampionNumber` returns the stored value trimmed, and
 * `buildShowHonorParts` builds every honour field from it without rewriting the number.
 */

/** The stored Grand Champion number in its one display form: trimmed, unchanged. */
export function formatGrandChampionNumber(value?: string | null): string {
  return (value ?? '').trim();
}

export interface ShowHonorParts {
  /** The stored number in its one display form; `''` when the animal has none. */
  grandChampionNumber: string;
  /** Subject-box field `GC #: <number>`, dropped when `legsField` already names that number. */
  gcField: string;
  /** Ancestor-cell entry: the stored number itself, or `''` when there is none. */
  gcEntry: string;
  /** Subject-box field `Legs / GC: <label>`; `''` when there is no label at all. */
  legsField: string;
  /** The short label alone (`GC-NZR-201`, or `GC Eligible (3/3)` when there is no number). */
  legsLabel: string;
}

/**
 * Builds the Grand Champion honour fields every generator and screen prints. When the animal has a
 * stored Grand Champion number, that stored value is the label, unchanged; the `shortLabel` is used
 * only for animals with no Grand Champion number (GCH win, GC Eligible, or progress to GC).
 */
export function buildShowHonorParts(input: {
  grandChampionNumber?: string | null;
  shortLabel?: string | null;
}): ShowHonorParts {
  const number = formatGrandChampionNumber(input.grandChampionNumber);
  const label = (input.shortLabel ?? '').trim();
  const normalizedLabel = number || label;
  const legsField = normalizedLabel ? `Legs / GC: ${normalizedLabel}` : '';
  const gcField = number && normalizedLabel !== number ? `GC #: ${number}` : '';
  const gcEntry = number;
  return { grandChampionNumber: number, gcField, gcEntry, legsField, legsLabel: normalizedLabel };
}
