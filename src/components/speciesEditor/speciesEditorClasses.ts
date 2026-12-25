/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Edits the biological schedule of a species - gestation length, milestones - and its master task list.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Custom Livestock & Species Biological Schedule / Master Task List Milestone Editor Modal.
 *
 * Portable UI Note: Maps cleanly to React Native `Modal` + `ScrollView` + `TextInput` + `Pressable`.
 */

export const BORDER_CLASS = 'border-[var(--workspace-border)]';
export const MUTED_TEXT_CLASS = 'text-[var(--workspace-muted)]';
export const CANVAS_BG_CLASS = 'bg-[var(--workspace-canvas)]';
export const SURFACE_BG_CLASS = 'bg-[var(--workspace-surface)]';
export const HOVER_SUBTLE_CLASS = 'hover:bg-[var(--workspace-subtle)]';
export const INK_TEXT_CLASS = 'text-[var(--workspace-ink)]';
export const CANVAS_BORDER_CLASS = `${CANVAS_BG_CLASS} border ${BORDER_CLASS}`;
export const DIVIDER_SECTION_CLASS = `border-t ${BORDER_CLASS} pt-4 space-y-3`;
export const FIELD_LABEL_CLASS = `block text-xs font-medium ${MUTED_TEXT_CLASS} mb-1`;
export const INPUT_BASE_CLASS = `w-full min-h-[42px] px-3 py-2 rounded-lg ${CANVAS_BORDER_CLASS} text-sm`;
export const INPUT_CODE_CLASS = `${INPUT_BASE_CLASS} font-mono tabular-nums`;
export const SMALL_INPUT_CODE_CLASS = `w-full min-h-[38px] px-2.5 py-1 rounded-lg ${SURFACE_BG_CLASS} border ${BORDER_CLASS} text-xs font-mono tabular-nums`;
export const FIELD_LABEL_SM_CLASS = `block text-[11px] font-medium ${MUTED_TEXT_CLASS} mb-1`;
export const LIST_GROUP_CLASS = `divide-y divide-[var(--workspace-border)] border ${BORDER_CLASS} rounded-xl`;
export const CHECK_ROW_CLASS = `flex items-start gap-2.5 min-h-[44px] px-3 py-2 rounded-xl ${CANVAS_BORDER_CLASS} cursor-pointer`;
export const LIST_ROW_CLASS = `flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm`;
export const MUTED_XS_CLASS = `text-xs ${MUTED_TEXT_CLASS}`;
export const MUTED_11_CLASS = `text-[11px] ${MUTED_TEXT_CLASS}`;
