/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared Tailwind class strings for the Bench screen, kept in one file so every Bench panel uses the same buttons, inputs and cards.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared Bench class constants (`src/components/bench/benchClasses.ts`).
 *
 * Moved verbatim from `src/components/BenchScreen.tsx`; keys a-x map in order to the old
 * SHARED_CLASS_1 to SHARED_CLASS_24 constants. `CLASSES` keeps the strings in the one table the
 * 24px target-size gate can read across modules.
 */

export const CLASSES = {
  a: 'min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5',
  b: 'min-h-[48px] px-4 py-2.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40',
  c: 'min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5',
  d: 'bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] rounded-xl p-4 space-y-2.5',
  e: 'bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]',
  f: 'w-full min-h-[46px] px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium',
  g: 'w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-medium',
  h: 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]',
  i: 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]',
  j: 'bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)]',
  k: 'block text-[11px] font-medium text-[var(--workspace-muted)] mb-1',
  l: 'text-xs font-semibold flex items-center gap-1.5',
  m: 'text-[11px] underline text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]',
  n: 'text-[11px] text-[var(--workspace-muted)]',
  o: 'flex items-center justify-between gap-2',
  p: 'text-[11px] text-[var(--workspace-muted)] font-mono',
  q: 'w-4 h-4 text-[var(--workspace-sage)]',
  r: 'flex flex-wrap items-center gap-2',
  s: 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]',
  t: 'text-[11px] text-[var(--workspace-muted)] font-medium',
  u: 'flex flex-wrap items-center gap-1.5',
  v: 'text-[var(--workspace-on-sage)]/80',
  w: 'flex flex-wrap items-center justify-between gap-2',
  x: 'text-[var(--workspace-muted)]',
};
