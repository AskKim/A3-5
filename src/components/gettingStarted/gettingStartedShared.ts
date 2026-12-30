/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import type { WorkspaceSnapshot } from '../../domain/models';
export const CLASSES = {
  SHARED_CLASS_1: 'min-h-[44px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50',
  SHARED_CLASS_2: 'block text-[11px] text-[var(--workspace-muted)] mt-0.5',
  SHARED_CLASS_3: 'flex flex-wrap items-center gap-2 text-sm font-semibold',
  SHARED_CLASS_4: 'text-[11px] text-[var(--workspace-muted)]',
  SHARED_CLASS_5: 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]',
  SHARED_CLASS_6: 'border-[var(--workspace-border)]',
};
export interface GettingStartedChoice {
  workspaceName: string;
  speciesNames: string[];
  mode: 'sample' | 'empty' | 'import';
}
export interface SampleEstimate {
  speciesName: string;
  animals: number;
  records: number;
}
export const STEP_LABELS = ['Farm', 'Species', 'Start'] as const;
/** Sentence under the step 1 heading: asks for the farm name and says where it appears. */
export const STEP_ONE_EXPLANATION =
  'Name your farm so it appears on the All Species Home screen and printed pedigrees, and you can change it any time in Settings.';
/** Sentence used when browser storage cannot hold the setup write. */
export const FIRST_RUN_STORAGE_FULL_SENTENCE =
  'Could not save your workspace to browser storage — storage is full. Free some space, or export a backup, then try again.';
export function speciesKey(name: string): string {
  return name.trim().toLowerCase();
}
export function defaultSpeciesNames(profiles: WorkspaceSnapshot['speciesProfiles']): string[] {
  const rabbit = profiles.find((sp) => speciesKey(sp.name) === 'rabbit');
  return [rabbit?.name ?? profiles[0]?.name ?? 'Rabbit'];
}
