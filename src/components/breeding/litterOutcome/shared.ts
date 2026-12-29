/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared styles and the typed dialog bindings used by the litter outcome dialog parts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared Tailwind class strings, select-all focus helper and the `LitterOutcomeModalProps` `Pick<BreedingBindings, …>` slice used by `LitterOutcomeModal.tsx` and `LitterMilestonesPanel.tsx`.
 */

import { type FocusEvent } from 'react';
import type { Animal } from '../../../domain/models';
import type { BreedingBindings } from '../useBreedingBindings';

export const mutedLabel = 'block text-[var(--workspace-muted)] mb-1';
export const numInputCanvas =
  'w-full min-h-[40px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono tabular-nums';
export const inkSemibold = 'font-semibold text-[var(--workspace-ink)]';
export const colNumInput =
  'col-span-2 min-h-[34px] px-2 py-1 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono tabular-nums';
export const inputSurface =
  'w-full min-w-0 min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono';
export const errorText = 'mt-1 text-[11px] font-semibold text-[var(--workspace-danger)]';
export const hintRelaxed = 'text-[11px] leading-relaxed text-[var(--workspace-muted)]';
export const panelCanvas =
  'p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5 text-xs';
export const mutedSmall = 'text-[11px] text-[var(--workspace-muted)]';

export const selectAllOnFocus = (event: FocusEvent<HTMLInputElement>) => {
  event.currentTarget.select();
};

export type LitterOutcomeModalProps = Pick<
  BreedingBindings,
  | 'animals'
  | 'baseId'
  | 'breedings'
  | 'closeOutcomeModal'
  | 'editingRecord'
  | 'effectiveWeightUnit'
  | 'hasLitterTattooConflict'
  | 'idLabels'
  | 'litterTattooConflicts'
  | 'notes'
  | 'outBirthIso'
  | 'outConflictError'
  | 'onGoToHerd'
  | 'outExistingLitterKitCount'
  | 'outFostered'
  | 'setOutFosterLine'
  | 'outKitCount'
  | 'outKitInheritance'
  | 'outLive'
  | 'outAddKitsToHerd'
  | 'setAddKitsToHerd'
  | 'outMilestones'
  | 'outNotes'
  | 'outOffspringDrafts'
  | 'outOverrideInput'
  | 'outRegisterCount'
  | 'outShiftPostBirthTasks'
  | 'outStatus'
  | 'outStillborn'
  | 'outUltrasoundDateIso'
  | 'outUltrasoundFetalCount'
  | 'outUltrasoundProjectedDueIso'
  | 'outUltrasoundResult'
  | 'outWeaned'
  | 'outWeanedDateIso'
  | 'outcomeDialogRef'
  | 'outcomeMissedCleanupCount'
  | 'outcomeStalePostBirth'
  | 'outcomeSubmitLock'
  | 'setBreedingCertPreview'
  | 'setOutBirthIso'
  | 'setOutConflictError'
  | 'setOutFostered'
  | 'setOutLive'
  | 'setOutMilestones'
  | 'setOutNotes'
  | 'setOutOffspringDrafts'
  | 'setOutOverrideInput'
  | 'setOutShiftPostBirthTasks'
  | 'setOutStatus'
  | 'setOutStillborn'
  | 'setOutUltrasoundDateIso'
  | 'setOutUltrasoundFetalCount'
  | 'setOutUltrasoundProjectedDueIso'
  | 'setOutUltrasoundResult'
  | 'setOutWeaned'
  | 'setOutWeanedDateIso'
  | 'speciesProfile'
  | 'status'
  | 'submitOutcome'
  | 'syncOffspringDraftCount'
  | 'weightInputMeta'
> & {
  /** Optional candidate list override for tests; the picker computes candidates otherwise. */
  outFosterCandidates?: Animal[];
};
