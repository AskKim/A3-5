/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared Getting Started class strings, choice and estimate types, step labels and first-run messages.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */
import type { WorkspaceSnapshot } from '../../domain/models';
export const CLASSES = {
  a: 'min-h-[44px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50',
  b: 'block text-[11px] text-[var(--workspace-muted)] mt-0.5',
  c: 'flex flex-wrap items-center gap-2 text-sm font-semibold',
  d: 'text-[11px] text-[var(--workspace-muted)]',
  e: 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]',
  f: 'border-[var(--workspace-border)]',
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
/** Calm quick start order: Species, then Start mode, then Farm name. The tour is optional Step 4 on Home. */
export const QUICK_START_STEPS = [
  { step: 2, label: 'Species' },
  { step: 3, label: 'Start' },
  { step: 1, label: 'Farm' },
] as const;
export type QuickStartStep = (typeof QUICK_START_STEPS)[number]['step'];
export function quickStartPosition(step: QuickStartStep): number {
  return QUICK_START_STEPS.findIndex((entry) => entry.step === step) + 1;
}
export function nextQuickStartStep(step: QuickStartStep): QuickStartStep | null {
  return QUICK_START_STEPS[quickStartPosition(step)]?.step ?? null;
}
export function previousQuickStartStep(step: QuickStartStep): QuickStartStep | null {
  return QUICK_START_STEPS[quickStartPosition(step) - 2]?.step ?? null;
}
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
