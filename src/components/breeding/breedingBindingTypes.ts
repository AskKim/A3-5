/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The prop and draft types shared by the breeding workspace's split bindings modules.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `useBreedingBindings.tsx` so the per-job binding modules share one prop
 * contract. `BreedingScreenProps` stays re-exported from `useBreedingBindings.tsx`, so no caller
 * changes its import path.
 */

import type { LitterOffspringDraft } from '../../domain/animalConflicts';
import type {
  Animal,
  BreedingRecord,
  BreedingStatus,
  LitterWeightMilestone,
  ServiceFeeDirection,
  TargetWeightPoint,
  UltrasoundResult,
  WeightUnit,
  WorkspaceSettings,
} from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';

export interface BreedingPairingSubmitParams {
  sire?: Animal;
  quickSireName?: string;
  dam?: Animal;
  quickDamName?: string;
  bredDateIso: string;
  status: BreedingStatus;
  serviceFeeCents?: number;
  serviceFeeDirection?: ServiceFeeDirection;
  notes: string;
  autoScheduleChores: boolean;
  suppressStatusMessage?: boolean;
}

export interface BreedingScreenProps {
  activeData: ActiveSpeciesData;
  settings?: WorkspaceSettings;
  onLogBreeding: (params: {
    sire?: Animal;
    quickSireName?: string;
    dam?: Animal;
    quickDamName?: string;
    bredDateIso: string;
    status: BreedingStatus;
    serviceFeeCents?: number;
    serviceFeeDirection?: ServiceFeeDirection;
    notes: string;
    autoScheduleChores: boolean;
    suppressStatusMessage?: boolean;
    editBreeding?: BreedingRecord;
  }) => Promise<boolean | void> | void;
  onSaveImportedBreedings?: (records: import('../../domain/models').BreedingRecord[]) => Promise<void>;
  onUpdateOutcome: (
    existing: BreedingRecord,
    patch: {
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
      registerWeanedKitCount?: number;
      offspringDrafts?: Array<Pick<LitterOffspringDraft, 'name' | 'tattoo' | 'sex'>>;
      shiftPostBirthTasksToActualDate?: boolean;
    }
  ) => Promise<boolean | void> | void;
  onGoToHerd?: () => void;
  onRecalculatePostBirthTasks?: (breedingId: string) => Promise<boolean | void> | void;
  onDeleteBreeding: (id: string) => void;
  preselectedGrowthAnimalIds?: string[] | null;
  onConsumePreselectedGrowthAnimalIds?: () => void;
  onSaveTargetWeightCurve?: (
    speciesId: string,
    curve: TargetWeightPoint[]
  ) => Promise<boolean> | boolean;
  onOpenGrowthLab?: () => void;
  onUpdateSettings?: (
    patch: Partial<WorkspaceSettings>,
    options?: { silent?: boolean }
  ) => Promise<void> | void;
}

export interface LitterWeightMilestoneDraftRow {
  id: string;
  ageDaysInput: string;
  label: string;
  liveCountInput: string;
  weightInput: string;
  weightUnit: WeightUnit;
  entryMode: 'total' | 'avg';
}
