/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared Tailwind class strings for the animal profile view, kept in one file so every profile section uses the same buttons and cards.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared animal profile class constants (`src/components/herd/animalProfile/classes.ts`).
 *
 * Moved verbatim from `src/components/herd/AnimalProfileView.tsx`; keys a-s map in order to
 * SHARED_CLASS_1 to SHARED_CLASS_19. `CLASSES` keeps the strings in the one table the 24px
 * target-size gate can read across modules.
 */

export const CLASSES = {
  a: 'min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap',
  b: 'min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap',
  c: 'bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3',
  d: 'text-[var(--workspace-muted)]',
  e: 'px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]',
  f: 'underline font-medium text-[var(--workspace-ink)] hover:text-[var(--workspace-sage)]',
  g: 'flex flex-wrap items-center justify-between gap-2',
  h: 'space-y-3 border-b border-[var(--workspace-border)] pb-5',
  i: 'font-semibold text-[var(--workspace-ink)]',
  j: 'w-5 h-5 text-[var(--workspace-terracotta)] mt-0.5 shrink-0',
  k: 'flex flex-wrap items-center gap-2 max-w-full',
  l: 'text-[11px] text-[var(--workspace-muted)]',
  m: 'text-[var(--workspace-muted)] font-medium',
  n: 'text-[var(--workspace-ink)]',
  o: 'font-mono tabular-nums text-[var(--workspace-muted)]',
  p: 'font-mono text-sm font-semibold tabular-nums mt-0.5',
  q: 'flex items-start gap-2.5 min-w-0',
  r: 'w-3.5 h-3.5 text-[var(--workspace-sage)]',
  s: 'flex flex-wrap items-center gap-2',
};
