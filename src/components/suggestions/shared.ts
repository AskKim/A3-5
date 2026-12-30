/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
/**
 *
 * PART 1 — FOR HUMANS: Shared class strings and field length helper for the Suggestions Backlog screen and its parts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */

// Short keys a..o hold SHARED_CLASS_1..SHARED_CLASS_15, in order, so the minifier keeps one copy of each string.

export const CLASSES = {
  a: 'min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-45',
  b: 'bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 sm:p-6 space-y-4',
  c: 'p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs text-[var(--workspace-ink)]',
  d: 'bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]',
  e: 'p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-muted)]',
  f: 'text-[var(--workspace-ink)]',
  g: 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]',
  h: 'text-xs text-[var(--workspace-muted)] leading-relaxed',
  i: 'flex flex-wrap items-center gap-2 w-full sm:w-auto',
  j: 'flex flex-wrap items-start justify-between gap-3',
  k: 'w-4 h-4 text-[var(--workspace-sage)] shrink-0',
  l: 'text-[var(--workspace-muted)]',
  m: 'space-y-0.5 min-w-0 flex-1',
  n: 'text-xs font-semibold tabular-nums',
  o: 'text-[var(--workspace-on-sage)]/90',
};

export function fieldLengthHint(value: string, max: number): string {
  const remaining = Math.max(0, max - value.length);
  const maxLabel = max.toLocaleString('en-US');
  return remaining === 0
    ? `Field is full (${maxLabel} characters max). Extra text is not added.`
    : `${remaining.toLocaleString('en-US')} character${remaining === 1 ? '' : 's'} left (${maxLabel} max).`;
}
