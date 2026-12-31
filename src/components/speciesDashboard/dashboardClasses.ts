/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared class strings for the species dashboard cards and buttons. Keeping the repeated strings
 * here keeps the precached dashboard chunk inside its byte budget without changing any markup.
 *
 * PART 1 — FOR HUMANS: Shared class strings for the species dashboard cards and buttons, kept in one place for the precached dashboard chunk.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */
export const CARD_TITLE_CLASS = 'font-display text-base font-semibold text-[var(--workspace-ink)]';
export const CARD_FRAME_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3';
export const ROW_BETWEEN_CLASS = 'flex flex-wrap items-center justify-between gap-2';
export const CARD_ICON_CLASS = 'w-5 h-5 text-[var(--workspace-sage)] shrink-0 mt-0.5';
export const CARD_ACTIONS_CLASS = 'flex flex-wrap items-center gap-2 shrink-0';
export const MONO_META_CLASS =
  'text-[11px] font-mono text-[var(--workspace-muted)] tabular-nums shrink-0';
export const PRIMARY_BUTTON_CLASS =
  'px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]';
export const QUIET_BUTTON_CLASS =
  'px-3 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-semibold text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]';
