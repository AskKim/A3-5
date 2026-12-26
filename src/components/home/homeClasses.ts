/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared class strings for the Home screen and its sibling pieces, so repeated Tailwind lists ship once.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Values are copied unchanged from the Home screen and its extracts to stay under the bundle ceilings; no rendered class changes.
 */

export const ALERT_BTN =
  'min-h-[32px] min-w-[28px] rounded-md text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center transition-colors';
export const ALERT_TEXT =
  'text-[11px] text-[var(--workspace-muted)] break-words whitespace-normal';
export const ALERT_ICON =
  'w-4 h-4 text-[var(--workspace-terracotta)] mt-0.5 shrink-0';
export const ALERT_BOX =
  'p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] space-y-2 text-xs';
export const ALERT_TITLE =
  'font-bold uppercase tracking-wide text-[12px] text-[var(--workspace-ink)] font-mono tabular-nums border-b border-[var(--workspace-terracotta)]/50 pb-0.5';
export const ALERT_ROW = 'flex items-start gap-2 min-w-0';
export const AGENDA_SAGE =
  'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-[var(--workspace-sage)]';
export const AGENDA_SURFACE =
  'bg-[var(--workspace-surface)] text-[var(--workspace-ink)] border-[var(--workspace-border)]';
export const MUTED_XS = 'text-xs text-[var(--workspace-muted)]';
export const ALERT_HEAD = 'flex items-start justify-between gap-2';
export const ICON_MUTED = 'w-4 h-4 mt-0.5 text-[var(--workspace-muted)] shrink-0';
export const ICON_SAGE = 'w-4 h-4 mt-0.5 text-[var(--workspace-sage)] shrink-0';
export const ROW_GAP = 'flex flex-wrap items-center justify-between gap-2';
export const SAGE_ICON = 'w-4 h-4 text-[var(--workspace-sage)]';
export const HEADING = 'font-display text-lg font-semibold';
export const ALERT_NAME = 'font-bold uppercase tracking-wide text-[12px] text-[var(--workspace-ink)] border-b border-[var(--workspace-sage)]/50 pb-0.5';
