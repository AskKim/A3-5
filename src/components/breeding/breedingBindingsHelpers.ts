/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeding workspace's plain helpers: the props and pairing types, the kit inheritance sentence, the litter draft rows and the outcome date and weight rules.
 * PART 2 — FOR AI / DEVELOPERS: Pure helpers split out of `useBreedingBindings` so the hooks keep only their own state and imports.
 */

import {
  addDaysIso,
  Animal,
  applyAnimalNamePrefix,
  BreedingRecord,
  BreedingStatus,
  LitterWeightMilestone,
  normalizeLitterWeightMilestones,
  ServiceFeeDirection,
  todayDateIso,
  UltrasoundResult,
  WorkspaceSettings,
  TargetWeightPoint,
} from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { LitterOffspringDraft } from '../../domain/animalConflicts';
import {
  dueBeforeBredError,
  kindlingAfterTodayError,
  kindlingBeforeBreedingError,
  weaningBeforeKindlingError,
} from '../../domain/models/breedingDateRules';
import {
  formatWeightInputValue,
  parseWeightInputToGrams,
} from '../../domain/models/weightInput';
import type { WeightUnit } from '../../domain/models/primitives';

export type BreedingWeightUnit = WeightUnit;
export type BreedingTask = ActiveSpeciesData['tasks'][number];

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
  editBreedingBaseRev?: number;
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
    editBreedingBaseRev?: number;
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

/**
 * Explains the inheritance the litter creator already applies: breed from the dam then the sire,
 * color / variety from the dam then the sire.
 */
export function describeKitInheritance(dam?: Animal, sire?: Animal, offspringLabel = 'Kit'): string {
  const young = (offspringLabel || 'kit').trim().toLowerCase() || 'kit';
  const damBreed = (dam?.breed || '').trim();
  const sireBreed = (sire?.breed || '').trim();
  const damVariety = (dam?.variety || '').trim();
  const sireVariety = (sire?.variety || '').trim();
  const breedPart = damBreed
    ? `breed from the dam (${damBreed})`
    : sireBreed
      ? `breed from the sire (${sireBreed})`
      : '';
  const varietyPart = damVariety
    ? `color / variety from the dam (${damVariety})`
    : sireVariety
      ? `color / variety from the sire (${sireVariety})`
      : '';
  if (breedPart && varietyPart) {
    return `Each ${young} inherits ${breedPart} and ${varietyPart}.`;
  }
  if (breedPart) {
    return `Each ${young} inherits ${breedPart}. No color / variety is recorded on the parents yet.`;
  }
  if (varietyPart) {
    return `Each ${young} inherits ${varietyPart}. No breed is recorded on the parents yet.`;
  }
  return `No breed or color / variety is recorded on the parents yet — finish these on the Herd page.`;
}

export const isBornOrWeaned = (value: BreedingStatus) => value === 'Born' || value === 'Weaned';

export const parseLitterKitCount = (rawValue: string) =>
  Math.min(16, Math.max(0, Math.round(Number(rawValue) || 0)));

export const nonNegativeCount = (raw: string) => Math.max(0, Number(raw) || 0);

export const numericOrZero = (raw: string) => Number(raw) || 0;

/** Builds the litter review rows from the typed kit count and any saved kit records. */
export function buildLitterDraftRows(
  rec: BreedingRecord,
  rawValue: string,
  prev: LitterOffspringDraft[],
  existingKits: Animal[],
  herdById: Map<string, Animal>,
  speciesProfile: { name: string; offspringLabel: string; defaultAnimalPrefix?: string }
): LitterOffspringDraft[] {
  const parsed = parseLitterKitCount(rawValue);
  if (parsed === 0) return [];
  const dam = herdById.get(rec.damId);
  const tatPrefix = (dam?.tattoo || speciesProfile.name.slice(0, 3).toUpperCase()).slice(0, 6);
  const next: LitterOffspringDraft[] = [];
  for (let i = 1; i <= parsed; i++) {
    const existingRow = prev[i - 1];
    const savedKit = existingKits[i - 1];
    if (existingRow) {
      next.push({ ...existingRow, index: i - 1 });
    } else if (savedKit) {
      next.push({
        index: i - 1,
        name: savedKit.name,
        tattoo: savedKit.tattoo,
        sex: savedKit.sex,
      });
    } else {
      next.push({
        index: i - 1,
        name: applyAnimalNamePrefix(
          `${rec.damName} ${speciesProfile.offspringLabel} #${i}`,
          speciesProfile.defaultAnimalPrefix
        ),
        tattoo: `${tatPrefix}-K${i}`,
        sex: i % 2 === 0 ? 'Male' : 'Female',
      });
    }
  }
  return next;
}

/** The first date rule an outcome breaks, in the same order the dialog checks them. */
export function validateOutcomeDates(
  record: BreedingRecord,
  birthIso: string,
  projectedDueIso: string,
  weanedIso: string
): string | null {
  return (
    kindlingBeforeBreedingError(record.bredDateIso, birthIso) ||
    kindlingAfterTodayError(birthIso, todayDateIso()) ||
    dueBeforeBredError(record.bredDateIso, projectedDueIso) ||
    weaningBeforeKindlingError(birthIso, weanedIso)
  );
}

/** Normalises the outcome dialog's milestone rows into stored litter weight milestones. */
/** Rebuilds the outcome dialog's milestone rows from a stored record. */
export function existingOutcomeMilestoneRows(record: BreedingRecord, unit: WeightUnit) {
  const existingMilestones = normalizeLitterWeightMilestones(record.litterWeightMilestones);
  return existingMilestones.map((m) => ({
    id: m.id,
    ageDaysInput: String(m.ageDays),
    label: m.label,
    liveCountInput:
      m.liveCount !== undefined ? String(m.liveCount) : String(record.liveCount || ''),
    weightInput: formatWeightInputValue(m.totalWeightGrams, unit),
    weightUnit: unit,
    entryMode: 'total' as const,
  }));
}

/** Normalises the outcome dialog's milestone rows into stored litter weight milestones. */
export function normalizeOutcomeMilestones(
  rows: Array<{
    id: string;
    ageDaysInput: string;
    label: string;
    liveCountInput: string;
    weightInput: string;
    weightUnit: Parameters<typeof parseWeightInputToGrams>[1];
    entryMode: 'total' | 'avg';
  }>,
  birthIso: string,
  liveRaw: string
): LitterWeightMilestone[] {
  return rows
    .map((row): LitterWeightMilestone | null => {
      const ageDays = Number(row.ageDaysInput);
      const grams = parseWeightInputToGrams(row.weightInput, row.weightUnit);
      if (!Number.isFinite(ageDays) || ageDays < 0 || grams <= 0) return null;
      const liveNum = Number(row.liveCountInput);
      const liveCount =
        Number.isFinite(liveNum) && liveNum > 0
          ? Math.round(liveNum)
          : Math.max(1, Number(liveRaw) || 0);
      const totalWeightGrams =
        row.entryMode === 'avg' ? Math.round(grams * liveCount) : grams;
      const avgWeightGrams =
        row.entryMode === 'avg' ? grams : Math.round(totalWeightGrams / Math.max(1, liveCount));
      const roundedAge = Math.round(ageDays);
      return {
        id: row.id,
        ageDays: roundedAge,
        ...(birthIso ? { dateIso: addDaysIso(birthIso, roundedAge) } : {}),
        label: row.label.trim() || `${roundedAge}-Day Weigh-In`,
        liveCount,
        totalWeightGrams,
        avgWeightGrams,
      };
    })
    .filter((x): x is LitterWeightMilestone => x !== null);
}

