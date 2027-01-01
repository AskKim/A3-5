/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Maps the workspace settings row and species profile rows back into app records.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Settings and species-profile mappers moved verbatim out of `src/storage/sqliteRowMappers.ts` (R10(a)); the barrel re-exports them.
 */
import { normalizeCalendarImportSettings } from '../../domain/calendarImportSettings';
import { sanitizeSafeRasterImageDataUrl } from '../../domain/inputSanitization';
import {
  DEFAULT_CALENDAR_SYNC_SETTINGS,
  SpeciesProfile,
  WorkspaceSettings,
  normalizeBreedScheduleOverrides,
  normalizeCalendarSyncSettings,
  normalizeCrossbreedSettings,
  normalizeCurrencyCode,
  normalizeEarNumberUniqueness,
  normalizeFeedPurgeWindowDays,
  normalizeRecordStillbornOffspring,
  normalizeSpeciesHerdView,
  normalizeTargetWeightCurve,
  normalizeWeatherForecastSettings,
  normalizeWeightUnit,
} from '../../domain/models';
import { sanitizeSpeciesMemo } from '../../domain/speciesMemo';
import { sanitizeRecurringChoreDays } from '../../domain/recurringChoreBackup';
import { getAdjustedNowIsoUtc } from '../storageProtection';
import { attachUnknownFields, isKnownSettingsField } from '../sqliteRowWriters';
import type { SqliteRowMapperContext } from './context';

export function mapSettingsRow(
  sRow: Record<string, unknown> | undefined,
  ctx: SqliteRowMapperContext
): WorkspaceSettings {
  if (!sRow) {
    return {
      id: 'workspace_settings',
      workspaceName: 'My Workspace',
      breederName: '',
      preferredUnit: 'lbs_oz',
      currencyCode: 'USD',
      defaultSpecies: 'Rabbit',
      pinnedLandingSpecies: '',
      defaultGenerations: 5,
      themeMode: 'dark',
      imageOptimizationPreset: 'balanced',
      workspaceNameOnboarded: false,
      ignoredTaskIds: [],
      dismissedTaskGroupKeys: {},
      dismissedMemoAlertSignatures: {},
      allSpeciesMemoText: '',
      speciesHubBlockOrder: {},
      includePhotoOnPedigree: false,
      calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS },
      autoOffloadRetiredToOpfs: false,
      feedTagPurgeWindowDays: 60,
      enableJudgeNotebook: false,
      updatedAt: getAdjustedNowIsoUtc(),
    };
  }

  const extraSettings = sRow.extra_settings_json
    ? ctx.safeParseJson<Record<string, unknown>>(
        sRow.extra_settings_json,
        {},
        'workspace_settings.extra_settings_json'
      )
    : {};
  const rawGen = Number(sRow.default_generations);
  const parsedGen: 3 | 4 | 5 | 6 =
    rawGen === 4 || rawGen === 5 || rawGen === 6 ? rawGen : 3;
  const rawPreviewGen = Number(extraSettings.pedigreePreviewGenerations);
  const parsedPreviewGen: WorkspaceSettings['pedigreePreviewGenerations'] =
    rawPreviewGen === 3 ||
    rawPreviewGen === 4 ||
    rawPreviewGen === 5 ||
    rawPreviewGen === 6 ||
    rawPreviewGen === 7 ||
    rawPreviewGen === 8
      ? rawPreviewGen
      : undefined;

  const mapped: WorkspaceSettings = {
    id: String(sRow.id),
    workspaceName: String(sRow.workspace_name),
    breederName: String(sRow.breeder_name),
    preferredUnit: normalizeWeightUnit(sRow.preferred_unit, 'lbs_oz'),
    currencyCode: normalizeCurrencyCode(sRow.currency_code, 'USD'),
    defaultSpecies: String(sRow.default_species || 'Rabbit'),
    pinnedLandingSpecies: String(sRow.pinned_landing_species ?? ''),
    defaultGenerations: parsedGen,
    ...(parsedPreviewGen !== undefined ? { pedigreePreviewGenerations: parsedPreviewGen } : {}),
    themeMode: sRow.theme_mode === 'dark' ? 'dark' : 'light',
    customColors: sRow.custom_colors_json
      ? ctx.safeParseJson(
          sRow.custom_colors_json,
          undefined,
          'workspace_settings.custom_colors_json'
        )
      : undefined,
    imageOptimizationPreset:
      sRow.image_optimization_preset === 'compact' ||
      sRow.image_optimization_preset === 'balanced' ||
      sRow.image_optimization_preset === 'high_detail'
        ? sRow.image_optimization_preset
        : 'balanced',
    workspaceNameOnboarded:
      typeof extraSettings.workspaceNameOnboarded === 'boolean'
        ? extraSettings.workspaceNameOnboarded
        : false,
    setupCompletedAt:
      typeof extraSettings.setupCompletedAt === 'string' && extraSettings.setupCompletedAt.trim()
        ? extraSettings.setupCompletedAt.trim()        : undefined,
    initialWorkspaceMode:
      extraSettings.initialWorkspaceMode === 'sample' ||
      extraSettings.initialWorkspaceMode === 'empty' ||
      extraSettings.initialWorkspaceMode === 'import'
        ? extraSettings.initialWorkspaceMode
        : undefined,
    ignoredTaskIds: ctx.safeArray<string>(extraSettings.ignoredTaskIds),
    dismissedTaskGroupKeys:
      extraSettings.dismissedTaskGroupKeys &&
      typeof extraSettings.dismissedTaskGroupKeys === 'object'
        ? (extraSettings.dismissedTaskGroupKeys as Record<string, string>)
        : {},
    dismissedMemoAlertSignatures:
      extraSettings.dismissedMemoAlertSignatures &&
      typeof extraSettings.dismissedMemoAlertSignatures === 'object'
        ? (extraSettings.dismissedMemoAlertSignatures as Record<string, string>)
        : {},
    recurringChoreDays: sanitizeRecurringChoreDays(extraSettings.recurringChoreDays),
    allSpeciesMemoText: sanitizeSpeciesMemo(extraSettings.allSpeciesMemoText ?? ''),
    ...(typeof extraSettings.allSpeciesMemoUpdatedAt === 'string' &&
    extraSettings.allSpeciesMemoUpdatedAt.trim()
      ? { allSpeciesMemoUpdatedAt: extraSettings.allSpeciesMemoUpdatedAt.trim() }
      : {}),
    speciesHubBlockOrder:
      extraSettings.speciesHubBlockOrder &&
      typeof extraSettings.speciesHubBlockOrder === 'object'
        ? (extraSettings.speciesHubBlockOrder as WorkspaceSettings['speciesHubBlockOrder'])
        : {},
    speciesHerdView: normalizeSpeciesHerdView(extraSettings.speciesHerdView),
    includePhotoOnPedigree: Boolean(extraSettings.includePhotoOnPedigree),
    breederLogoDataUrl:
      typeof extraSettings.breederLogoDataUrl === 'string'
        ? sanitizeSafeRasterImageDataUrl(extraSettings.breederLogoDataUrl) || undefined
        : undefined,
    breederEmail:
      typeof extraSettings.breederEmail === 'string' && extraSettings.breederEmail.trim()
        ? extraSettings.breederEmail.trim()
        : undefined,
    breederPhone:
      typeof extraSettings.breederPhone === 'string' && extraSettings.breederPhone.trim()
        ? extraSettings.breederPhone.trim()
        : undefined,
    breederAddress:
      typeof extraSettings.breederAddress === 'string' && extraSettings.breederAddress.trim()
        ? extraSettings.breederAddress.trim()
        : undefined,
    breederLocation:
      typeof extraSettings.breederLocation === 'string' && extraSettings.breederLocation.trim()
        ? extraSettings.breederLocation.trim()
        : undefined,
    breederZip:
      typeof extraSettings.breederZip === 'string' && extraSettings.breederZip.trim()
        ? extraSettings.breederZip.trim()
        : undefined,
    breederCountry:
      typeof extraSettings.breederCountry === 'string' && extraSettings.breederCountry.trim()
        ? extraSettings.breederCountry.trim()
        : undefined,
    breederWebsite:
      typeof extraSettings.breederWebsite === 'string' && extraSettings.breederWebsite.trim()
        ? extraSettings.breederWebsite.trim()
        : undefined,
    showcaseTagline:
      typeof extraSettings.showcaseTagline === 'string' && extraSettings.showcaseTagline.trim()
        ? extraSettings.showcaseTagline.trim()
        : undefined,
    calendarSync: normalizeCalendarSyncSettings(extraSettings.calendarSync),
    calendarImport: extraSettings.calendarImport
      ? normalizeCalendarImportSettings(extraSettings.calendarImport)
      : undefined,
    weatherForecast: normalizeWeatherForecastSettings(extraSettings.weatherForecast),
    lastBackupMeta:
      extraSettings.lastBackupMeta && typeof extraSettings.lastBackupMeta === 'object'
        ? (extraSettings.lastBackupMeta as WorkspaceSettings['lastBackupMeta'])
        : undefined,
    lastRestoreMeta:
      extraSettings.lastRestoreMeta && typeof extraSettings.lastRestoreMeta === 'object'
        ? (extraSettings.lastRestoreMeta as WorkspaceSettings['lastRestoreMeta'])
        : undefined,
    backupReminderSnoozedUntilMs:
      typeof extraSettings.backupReminderSnoozedUntilMs === 'number' &&
      Number.isFinite(extraSettings.backupReminderSnoozedUntilMs)
        ? extraSettings.backupReminderSnoozedUntilMs
        : undefined,
    autoOffloadRetiredToOpfs: Boolean(extraSettings.autoOffloadRetiredToOpfs),
    feedTagPurgeWindowDays: normalizeFeedPurgeWindowDays(
      extraSettings.feedTagPurgeWindowDays,
      60
    ),
    enableJudgeNotebook: Boolean(extraSettings.enableJudgeNotebook),
    // Absent on an older workspace, which keeps the terms on: the breeder sees no change.
    showShowBreederTerms: extraSettings.showShowBreederTerms !== false,
    updatedAt: String(sRow.updated_at || getAdjustedNowIsoUtc()),
  };
  // Fields a newer build wrote stay on the settings object instead of being dropped on read.
  return attachUnknownFields(mapped, extraSettings, isKnownSettingsField);
}

export function mapSpeciesProfileRow(
  r: Record<string, unknown>,
  idx: number,
  ctx: SqliteRowMapperContext
): SpeciesProfile {
  const maturity = ctx.finiteNonNeg(r.maturity_days, 0);
  const juniorAgeMonths = ctx.finiteNonNeg(r.junior_age_months, 0);
  return {
    id: String(r.id),
    name: String(r.name),
    sortOrder: ctx.finiteNum(r.sort_order, idx),
    defaultAnimalPrefix: String(r.default_animal_prefix || ''),
    preferredUnit:
      r.preferred_unit === 'lbs_oz' ||
      r.preferred_unit === 'lbs' ||
      r.preferred_unit === 'grams' ||
      r.preferred_unit === 'kg'
        ? r.preferred_unit
        : undefined,
    memoText: sanitizeSpeciesMemo(r.memo_text ?? ''),
    memoUpdatedAt: String(r.memo_updated_at || ''),
    gestationDays: ctx.finiteNonNeg(r.gestation_days, 31),
    rebreedDaysAfterBirth: ctx.finiteNonNeg(r.rebreed_days_after_birth, 28),
    weanDaysAfterBirth: ctx.finiteNonNeg(r.wean_days_after_birth, 42),
    maturityDays: maturity > 0 ? maturity : undefined,
    juniorAgeMonths: juniorAgeMonths > 0 ? juniorAgeMonths : undefined,
    birthEventLabel: String(r.birth_event_label),
    maleLabel: String(r.male_label),
    femaleLabel: String(r.female_label),
    offspringLabel: String(r.offspring_label),
    exampleBreeds: ctx.safeArray<string>(
      ctx.safeParseJson<string[]>(
        r.example_breeds_json || '[]',
        [],
        `species_profiles(${String(r.name)}).example_breeds_json`
      )
    ),
    milestones: ctx.safeArray(
      ctx.safeParseJson(
        r.milestones_json || '[]',
        [],
        `species_profiles(${String(r.name)}).milestones_json`
      )
    ),
    breedOverrides: normalizeBreedScheduleOverrides(
      ctx.safeArray(
        ctx.safeParseJson(
          r.breed_overrides_json || '[]',
          [],
          `species_profiles(${String(r.name)}).breed_overrides_json`
        )
      )
    ),
    targetWeightCurve: normalizeTargetWeightCurve(
      ctx.safeArray(
        ctx.safeParseJson(
          r.target_weight_curve_json || '[]',
          [],
          `species_profiles(${String(r.name)}).target_weight_curve_json`
        )
      )
    ),
    crossbreed: normalizeCrossbreedSettings(
      ctx.safeParseJson(
        r.crossbreed_json || '{}',
        {},
        `species_profiles(${String(r.name)}).crossbreed_json`
      )
    ),
    earNumberUniqueness: normalizeEarNumberUniqueness(r.ear_number_uniqueness),
    recordStillbornOffspring: normalizeRecordStillbornOffspring(r.record_stillborn_offspring),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}
