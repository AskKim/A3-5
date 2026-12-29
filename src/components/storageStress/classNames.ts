/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tailwind class strings shared by the Storage Stress page and its panels.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)); the page and its panels
 * import them. `CLASSES` keeps the strings in the one table the 24px target-size gate can read
 * across modules; the named constants below are aliases of the same strings.
 */

export const CLASSES = {
  CLS_0: 'rounded-xl border border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] p-3 text-[11px] leading-relaxed text-[var(--workspace-ink)]',
  CLS_1: 'font-display text-sm font-bold text-[var(--workspace-ink)]',
  CLS_2: 'text-[11px] leading-relaxed text-[var(--workspace-muted)]',
  CLS_3: 'text-[11px] leading-relaxed text-[var(--workspace-ink)]',
  CLS_4: 'text-[10px] leading-relaxed text-[var(--workspace-muted)]',
  CLS_5: 'inline-flex items-center gap-1.5 font-display text-sm font-bold text-[var(--workspace-ink)]',
  CLS_6: 'font-mono text-xs tabular-nums text-[var(--workspace-ink)]',
  CLS_7: 'text-sm font-semibold leading-relaxed text-[var(--workspace-ink)]',
  CLS_8: 'flex flex-wrap items-center gap-2',
  CLS_9: 'flex flex-wrap items-center justify-between gap-2',
  CLS_10: 'text-[var(--workspace-ink)]',
  CLS_11: 'h-3.5 w-3.5 shrink-0',
  CARD: 'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5',
  BUTTON: 'min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center justify-center gap-1.5',
};

export const CLS_0 = CLASSES.CLS_0;
export const CLS_1 = CLASSES.CLS_1;
export const CLS_2 = CLASSES.CLS_2;
export const CLS_3 = CLASSES.CLS_3;
export const CLS_4 = CLASSES.CLS_4;
export const CLS_5 = CLASSES.CLS_5;
export const CLS_6 = CLASSES.CLS_6;
export const CLS_7 = CLASSES.CLS_7;
export const CLS_8 = CLASSES.CLS_8;
export const CLS_9 = CLASSES.CLS_9;
export const CLS_10 = CLASSES.CLS_10;
export const CLS_11 = CLASSES.CLS_11;
export const CARD_CLASS = CLASSES.CARD;
export const BUTTON_CLASS = CLASSES.BUTTON;
