/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads the species profile list from a backup, or the shipped presets when none exist.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species profile reader moved verbatim out of `src/domain/workspaceBackupParsing.ts` (R10(a)); the barrel re-exports it.
 */
import {
  PREDEFINED_SPECIES_PRESETS,
  SpeciesProfile,
  TaskCategory,
  TaskPriority,
  normalizeBreedScheduleOverrides,
  normalizeCrossbreedSettings,
  normalizeEarNumberUniqueness,
  normalizeRecordStillbornOffspring,
  normalizeTargetWeightCurve,
} from '../models';
import { sanitizeSpeciesMemo } from '../speciesMemo';
import { sanitizeCustomFieldDefinitions } from '../customSpeciesFields';
import { sanitizeSingleLineText } from '../inputSanitization';
import { backupFiniteNonNeg, backupFiniteNum, isObj, safeId, stampOrFileStamp } from './shared';

/** Normalizes the species profiles, or the shipped presets when the file has none. */
export function parseWorkspaceBackupSpeciesProfiles(
  raw: Record<string, unknown>,
  ts: string
): SpeciesProfile[] {
  const rawSpeciesList: Record<string, unknown>[] = (Array.isArray(raw.speciesProfiles)
    ? raw.speciesProfiles
    : Array.isArray(raw.speciesConfigs)
    ? raw.speciesConfigs
    : []
  ).filter(isObj);

  const speciesProfiles: SpeciesProfile[] =
    rawSpeciesList.length > 0
      ? rawSpeciesList
          .map((item: Record<string, unknown>, idx: number) => {
            const maturity = backupFiniteNonNeg(item.maturityDays, 0);
            const juniorAgeMonths = backupFiniteNonNeg(item.juniorAgeMonths, 0);
            return {
              id: safeId(item.id),
              name: sanitizeSingleLineText(item.name, 180) || 'Rabbit',
              sortOrder: backupFiniteNum(item.sortOrder, idx),
              defaultAnimalPrefix: sanitizeSingleLineText(item.defaultAnimalPrefix || '', 40),
              preferredUnit: (
                item.preferredUnit === 'lbs_oz' ||
                item.preferredUnit === 'lbs' ||
                item.preferredUnit === 'grams' ||
                item.preferredUnit === 'kg'
                  ? item.preferredUnit
                  : undefined
              ) as SpeciesProfile['preferredUnit'],
              memoText: sanitizeSpeciesMemo(item.memoText),
              memoUpdatedAt: typeof item.memoUpdatedAt === 'string' ? item.memoUpdatedAt : '',
              gestationDays: backupFiniteNonNeg(item.gestationDays, 31) || 31,
              rebreedDaysAfterBirth: backupFiniteNonNeg(item.rebreedDaysAfterBirth, 28),
              weanDaysAfterBirth: backupFiniteNonNeg(item.weanDaysAfterBirth, 42),
              maturityDays: maturity > 0 ? maturity : undefined,
              juniorAgeMonths: juniorAgeMonths > 0 ? juniorAgeMonths : undefined,
              birthEventLabel: sanitizeSingleLineText(item.birthEventLabel, 80) || 'Kindling',
              maleLabel: sanitizeSingleLineText(item.maleLabel, 80) || 'Buck',
              femaleLabel: sanitizeSingleLineText(item.femaleLabel, 80) || 'Doe',
              offspringLabel: sanitizeSingleLineText(item.offspringLabel, 80) || 'Kit',
              exampleBreeds: Array.isArray(item.exampleBreeds)
                ? item.exampleBreeds
                    .filter((b: unknown): b is string => typeof b === 'string')
                    .map((b: string) => sanitizeSingleLineText(b, 120))
                    .filter(Boolean)
                : [],
              milestones: Array.isArray(item.milestones)
                ? item.milestones.filter(isObj).map((m: Record<string, unknown>) => ({
                    label: sanitizeSingleLineText(m.label, 120) || 'Care Check',
                    relativeTo: (
                      m.relativeTo === 'AFTER_BRED' || m.relativeTo === 'AFTER_BREEDING'
                        ? 'AFTER_BRED'
                        : m.relativeTo === 'AFTER_BIRTH'
                        ? 'AFTER_BIRTH'
                        : 'BEFORE_BIRTH'
                    ) as 'AFTER_BRED' | 'AFTER_BIRTH' | 'BEFORE_BIRTH',
                    daysOffset: backupFiniteNum(m.daysOffset, 0),
                    category: (m.category as TaskCategory) || 'Care',
                    priority: (m.priority as TaskPriority) || 'Normal',
                  }))
                : [],
              breedOverrides: normalizeBreedScheduleOverrides(
                Array.isArray(item.breedOverrides)
                  ? item.breedOverrides.filter(isObj).map((ov: Record<string, unknown>) => ({
                      ...ov,
                      breed: sanitizeSingleLineText(ov.breed, 120),
                      milestoneOverrides: Array.isArray(ov.milestoneOverrides)
                        ? ov.milestoneOverrides.filter(isObj).map((mo: Record<string, unknown>) => ({
                            label: sanitizeSingleLineText(mo.label, 120),
                            daysOffset: mo.daysOffset,
                          }))
                        : undefined,
                    }))
                  : []
              ),
              targetWeightCurve: normalizeTargetWeightCurve(item.targetWeightCurve),
              crossbreed: normalizeCrossbreedSettings(item.crossbreed),
              earNumberUniqueness: normalizeEarNumberUniqueness(item.earNumberUniqueness),
              recordStillbornOffspring: normalizeRecordStillbornOffspring(
                item.recordStillbornOffspring
              ),
              ...(() => {
                const parsedCustomFields = sanitizeCustomFieldDefinitions(item.customFields);
                return parsedCustomFields.length > 0 ? { customFields: parsedCustomFields } : {};
              })(),
              createdAt: stampOrFileStamp(item.createdAt, ts),
              updatedAt: stampOrFileStamp(item.updatedAt, ts),
            };
          })
          .sort(
            (a, b) => (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999) || a.name.localeCompare(b.name)
          )
      : PREDEFINED_SPECIES_PRESETS.map((p, idx) => ({
          ...p,
          sortOrder: idx,
          createdAt: ts,
          updatedAt: ts,
        }));

  return speciesProfiles;
}
