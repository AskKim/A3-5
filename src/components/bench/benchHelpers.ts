/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Small pure Bench helpers: the focus mode list and the short cage-code label shown where a photo would be.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure Bench helpers (`src/components/bench/benchHelpers.ts`).
 *
 * Moved verbatim from `src/components/BenchScreen.tsx`.
 */

import type { BenchFocusMode } from '../../domain/bench';
import type { BenchViewMode } from './shared';

export const FOCUS_MODES: ReadonlyArray<{ id: BenchFocusMode; label: string }> = [
  { id: 'all', label: 'All Fields' },
  { id: 'weight', label: 'Weights' },
  { id: 'bcs', label: 'BCS' },
  { id: 'nail_trim', label: 'Nail Trim' },
  { id: 'cage_move', label: 'Cage Move' },
];

/**
 * The six-character stand-in shown where a photo would be: the last word of the cage label, which is
 * the code a breeder works from ("Hutch R-06", "Row A · Pen 3"), cut to fit the 56px cell. A cage
 * with no label shows the animal's first letter, and only a nameless, cageless row shows a dash.
 */
export function benchAvatarCode(cageLabel: string | undefined, animalName: string): string {
  const label = (cageLabel ?? '').trim();
  const code = label === '' ? '' : (label.split(/\s+/).pop() ?? '');
  const initial = animalName.trim().charAt(0).toUpperCase();
  const text = code || initial;
  return text === '' ? '—' : Array.from(text).slice(0, 6).join('');
}


export const BENCH_VIEW_MODE_KEY = 'pedigree.benchViewMode.v1';

export function loadBenchViewMode(): BenchViewMode {
  try {
    return localStorage.getItem(BENCH_VIEW_MODE_KEY) === 'table' ? 'table' : 'cards';
  } catch {
    // Storage blocked: keep the in-memory default.
    return 'cards';
  }
}

export const BUTTON_PROPS = { type: 'button' } as const;
export const ICON_PROPS = { 'aria-hidden': 'true' } as const;
