/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one shared shape of a litter outcome edit, from the outcome dialog to the store.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Type-only module (no runtime code) so the breeding screen bindings, the outcome modal hook and the
 * workspace breeding slice all describe the same outcome patch. `registerWeanedKitCount` keeps its
 * doc comment from the store slice.
 */

import type { LitterOffspringDraft } from '../animalConflicts';
import type { BreedingRecord, LitterWeightMilestone } from './herdRecords';
import type { BreedingStatus, ServiceFeeDirection, UltrasoundResult } from './primitives';

/** Outcome fields captured before a breeding-linked quick checkoff, for Undo. */
export type BreedingTaskOutcomeUndo = Pick<
  BreedingRecord,
  | 'status'
  | 'palpationResult'
  | 'palpationDateIso'
  | 'actualBirthDateIso'
  | 'liveCount'
  | 'stillbornCount'
  | 'weanedCount'
  | 'weanedDateIso'
>;

/** Patch applied to a breeding record when a litter outcome is saved. */
export interface BreedingOutcomePatch {
  status: BreedingStatus;
  actualBirthDateIso: string;
  liveCount: number;
  stillbornCount: number;
  fosteredCount: number;
  weanedCount: number;
  weanedDateIso?: string;
  serviceFeeCents?: number;
  serviceFeeDirection?: ServiceFeeDirection;
  ultrasoundDateIso?: string;
  ultrasoundResult?: UltrasoundResult;
  ultrasoundFetalCount?: number;
  ultrasoundProjectedDueIso?: string;
  litterWeightMilestones?: LitterWeightMilestone[];
  notes: string;
  registerJuniorCount: number;
  /** Total kit records to hold, as decided by survivorCountForLitter. */
  registerWeanedKitCount?: number;
  offspringDrafts?: Array<
    Pick<LitterOffspringDraft, 'name' | 'tattoo' | 'sex' | 'disposition' | 'variety' | 'cageLocation'>
  >;
  shiftPostBirthTasksToActualDate?: boolean;
}
