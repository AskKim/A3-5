/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Tailwind class strings shared by the animal editor's fields, alerts and folded sections.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `AnimalEditorModal`; each value is the exact class string the JSX used before.
 */

export const FIELD_LABEL_CLASS = 'block text-xs font-medium text-[var(--workspace-muted)] mb-1';
export const FIELD_INPUT_CLASS =
  'w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm';
export const FIELD_INPUT_MONO_CLASS = `${FIELD_INPUT_CLASS} font-mono`;
export const FIELD_ERROR_CLASS = 'mt-1 text-[11px] font-medium text-[var(--workspace-terracotta)]';
export const DETAILS_CLASS =
  'rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/40';
export const DETAILS_SUMMARY_CLASS =
  'cursor-pointer select-none px-4 py-3 text-xs font-semibold text-[var(--workspace-ink)]';
export const DETAILS_BODY_CLASS = 'px-4 pb-4 pt-1 space-y-5';
export const NOTES_INPUT_CLASS =
  'w-full px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm';
