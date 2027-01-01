/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads the workspace settings block from a backup into a current settings object.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Settings reader moved verbatim out of `src/domain/workspaceBackupParsing.ts` (R10(a)); the barrel re-exports it.
 */
import { normalizeCalendarImportSettings } from '../calendarImportSettings';
import {
  CareContact,
  WorkspaceSettings,
  normalizeCalendarSyncSettings,
  normalizeCurrencyCode,
  normalizeFeedPurgeWindowDays,
  normalizeSpeciesHerdView,
  normalizeWeatherForecastSettings,
  normalizeWeightUnit,
} from '../models';
import { sanitizeSpeciesMemo } from '../speciesMemo';
import { sanitizeRecurringChoreDays } from '../recurringChoreBackup';
import {
  sanitizeCustomColors,
  sanitizePlainDictionary,
  sanitizeSafeRasterImageDataUrl,
  sanitizeSingleLineText,
} from '../inputSanitization';
import {
  LEGACY_BACKUP_WORKSPACE_FIELD,
  isObj,
  readLastBackupMeta,
  readLastRestoreMeta,
} from './shared';

/** Reads one optional care contact, dropping empty fields and treating an empty contact as absent. */
function readCareContact(raw: unknown): CareContact | undefined {
  if (!isObj(raw)) return undefined;
  const contact: CareContact = {
    name: sanitizeSingleLineText(raw.name, 120) || undefined,
    phone: sanitizeSingleLineText(raw.phone, 80) || undefined,
    email: sanitizeSingleLineText(raw.email, 160) || undefined,
    notes: sanitizeSingleLineText(raw.notes, 400) || undefined,
  };
  return contact.name || contact.phone || contact.email || contact.notes ? contact : undefined;
}

/** Normalizes the workspace settings, falling back to the current settings field by field. */
export function parseWorkspaceBackupSettings(
  raw: Record<string, unknown>,
  fallbackSettings: WorkspaceSettings,
  ts: string
): WorkspaceSettings {
  const rawSettingsCand = raw.settings ?? raw.profile;
  const { [LEGACY_BACKUP_WORKSPACE_FIELD]: legacyWorkspaceName, ...rawSettings } = isObj(
    rawSettingsCand
  )
    ? rawSettingsCand
    : {};
  const settings: WorkspaceSettings = {
    id: 'workspace_settings',
    workspaceName:
      sanitizeSingleLineText(
        rawSettings.workspaceName || legacyWorkspaceName || rawSettings.warrenName,
        160
      ) ||
      fallbackSettings.workspaceName ||
      'My Workspace',
    breederName: sanitizeSingleLineText(rawSettings.breederName, 160) || fallbackSettings.breederName || '',
    preferredUnit: normalizeWeightUnit(rawSettings.preferredUnit, fallbackSettings.preferredUnit || 'lbs_oz'),
    currencyCode: normalizeCurrencyCode(rawSettings.currencyCode, fallbackSettings.currencyCode || 'USD'),
    defaultSpecies:
      sanitizeSingleLineText(rawSettings.defaultSpecies, 100) || fallbackSettings.defaultSpecies || 'Rabbit',
    pinnedLandingSpecies:
      rawSettings.pinnedLandingSpecies !== undefined
        ? sanitizeSingleLineText(rawSettings.pinnedLandingSpecies, 100)
        : fallbackSettings.pinnedLandingSpecies ?? '',
    defaultGenerations:
      rawSettings.defaultGenerations === 4 ||
      rawSettings.defaultGenerations === 5 ||
      rawSettings.defaultGenerations === 6
        ? rawSettings.defaultGenerations
        : 3,
    pedigreePreviewGenerations:
      rawSettings.pedigreePreviewGenerations === 3 ||
      rawSettings.pedigreePreviewGenerations === 4 ||
      rawSettings.pedigreePreviewGenerations === 5 ||
      rawSettings.pedigreePreviewGenerations === 6 ||
      rawSettings.pedigreePreviewGenerations === 7 ||
      rawSettings.pedigreePreviewGenerations === 8
        ? rawSettings.pedigreePreviewGenerations
        : fallbackSettings.pedigreePreviewGenerations,
    themeMode:
      rawSettings.themeMode === 'dark' || rawSettings.themeMode === 'light'
        ? rawSettings.themeMode
        : fallbackSettings.themeMode,
    customColors:
      rawSettings.customColors && typeof rawSettings.customColors === 'object'
        ? sanitizeCustomColors(rawSettings.customColors) ?? fallbackSettings.customColors
        : fallbackSettings.customColors,
    imageOptimizationPreset:
      rawSettings.imageOptimizationPreset === 'compact' ||
      rawSettings.imageOptimizationPreset === 'balanced' ||
      rawSettings.imageOptimizationPreset === 'high_detail'
        ? rawSettings.imageOptimizationPreset
        : fallbackSettings.imageOptimizationPreset || 'balanced',
    workspaceNameOnboarded:
      typeof rawSettings.workspaceNameOnboarded === 'boolean'
        ? rawSettings.workspaceNameOnboarded
        : fallbackSettings.workspaceNameOnboarded ?? true,
    setupCompletedAt:
      typeof rawSettings.setupCompletedAt === 'string' && rawSettings.setupCompletedAt.trim()
        ? sanitizeSingleLineText(rawSettings.setupCompletedAt, 40)
        : fallbackSettings.setupCompletedAt,
    initialWorkspaceMode:
      rawSettings.initialWorkspaceMode === 'sample' ||
      rawSettings.initialWorkspaceMode === 'empty' ||
      rawSettings.initialWorkspaceMode === 'import'
        ? rawSettings.initialWorkspaceMode
        : fallbackSettings.initialWorkspaceMode,
    ignoredTaskIds: Array.isArray(rawSettings.ignoredTaskIds)
      ? rawSettings.ignoredTaskIds
          .filter((taskId: unknown): taskId is string => typeof taskId === 'string')
          .map((taskId: string) => sanitizeSingleLineText(taskId, 120))
          .filter(Boolean)
      : fallbackSettings.ignoredTaskIds ?? [],
    dismissedTaskGroupKeys:
      rawSettings.dismissedTaskGroupKeys &&
      typeof rawSettings.dismissedTaskGroupKeys === 'object'
        ? sanitizePlainDictionary<string | string[]>(rawSettings.dismissedTaskGroupKeys, (val) => {
            if (typeof val === 'string') return sanitizeSingleLineText(val, 200);
            if (Array.isArray(val)) {
              return val
                .filter((groupKey): groupKey is string => typeof groupKey === 'string')
                .map((groupKey) => sanitizeSingleLineText(groupKey, 200))
                .filter(Boolean);
            }
            return undefined;
          })
        : fallbackSettings.dismissedTaskGroupKeys ?? {},
    dismissedMemoAlertSignatures:
      rawSettings.dismissedMemoAlertSignatures &&
      typeof rawSettings.dismissedMemoAlertSignatures === 'object'
        ? sanitizePlainDictionary<string>(rawSettings.dismissedMemoAlertSignatures, (val) =>
            typeof val === 'string' ? sanitizeSingleLineText(val, 200) : undefined
          )
        : fallbackSettings.dismissedMemoAlertSignatures ?? {},
    recurringChoreDays:
      rawSettings.recurringChoreDays !== undefined
        ? sanitizeRecurringChoreDays(rawSettings.recurringChoreDays)
        : fallbackSettings.recurringChoreDays ?? {},
    allSpeciesMemoText:
      rawSettings.allSpeciesMemoText !== undefined
        ? sanitizeSpeciesMemo(rawSettings.allSpeciesMemoText)
        : fallbackSettings.allSpeciesMemoText ?? '',
    allSpeciesMemoUpdatedAt:
      rawSettings.allSpeciesMemoUpdatedAt !== undefined
        ? sanitizeSingleLineText(rawSettings.allSpeciesMemoUpdatedAt, 40) || undefined
        : fallbackSettings.allSpeciesMemoUpdatedAt,
    speciesHubBlockOrder:
      rawSettings.speciesHubBlockOrder &&
      typeof rawSettings.speciesHubBlockOrder === 'object'
        ? sanitizePlainDictionary(rawSettings.speciesHubBlockOrder, (val) =>
            Array.isArray(val)
              ? [...new Set(val.filter((x): x is 'tasks'|'breedings'|'cages'|'feed'|'shows' =>
                  x === 'tasks' || x === 'breedings' || x === 'cages' || x === 'feed' || x === 'shows'))]
              : undefined
          )
        : fallbackSettings.speciesHubBlockOrder ?? {},
    speciesHerdView:
      rawSettings.speciesHerdView && typeof rawSettings.speciesHerdView === 'object'
        ? normalizeSpeciesHerdView(rawSettings.speciesHerdView)
        : fallbackSettings.speciesHerdView ?? {},
    includePhotoOnPedigree:
      typeof rawSettings.includePhotoOnPedigree === 'boolean'
        ? rawSettings.includePhotoOnPedigree
        : fallbackSettings.includePhotoOnPedigree ?? false,
    breederLogoDataUrl:
      rawSettings.breederLogoDataUrl === ''
        ? undefined
        : sanitizeSafeRasterImageDataUrl(rawSettings.breederLogoDataUrl) ||
          fallbackSettings.breederLogoDataUrl,
    breederEmail:
      rawSettings.breederEmail !== undefined
        ? sanitizeSingleLineText(rawSettings.breederEmail, 160) || undefined
        : fallbackSettings.breederEmail,
    breederPhone:
      rawSettings.breederPhone !== undefined
        ? sanitizeSingleLineText(rawSettings.breederPhone, 80) || undefined
        : fallbackSettings.breederPhone,
    breederAddress:
      rawSettings.breederAddress !== undefined
        ? sanitizeSingleLineText(rawSettings.breederAddress, 180) || undefined
        : fallbackSettings.breederAddress,
    breederLocation:
      rawSettings.breederLocation !== undefined
        ? sanitizeSingleLineText(rawSettings.breederLocation, 160) || undefined
        : fallbackSettings.breederLocation,
    breederZip:
      rawSettings.breederZip !== undefined
        ? sanitizeSingleLineText(rawSettings.breederZip, 40) || undefined
        : fallbackSettings.breederZip,
    breederCountry:
      rawSettings.breederCountry !== undefined
        ? sanitizeSingleLineText(rawSettings.breederCountry, 100) || undefined
        : fallbackSettings.breederCountry,
    breederWebsite:
      rawSettings.breederWebsite !== undefined
        ? sanitizeSingleLineText(rawSettings.breederWebsite, 300) || undefined
        : fallbackSettings.breederWebsite,
    showcaseTagline:
      rawSettings.showcaseTagline !== undefined
        ? sanitizeSingleLineText(rawSettings.showcaseTagline, 240) || undefined
        : fallbackSettings.showcaseTagline,
    vetContact:
      rawSettings.vetContact !== undefined
        ? readCareContact(rawSettings.vetContact)
        : fallbackSettings.vetContact,
    emergencyContact:
      rawSettings.emergencyContact !== undefined
        ? readCareContact(rawSettings.emergencyContact)
        : fallbackSettings.emergencyContact,
    backupSitterContact:
      rawSettings.backupSitterContact !== undefined
        ? readCareContact(rawSettings.backupSitterContact)
        : fallbackSettings.backupSitterContact,
    calendarImport: rawSettings.calendarImport
      ? normalizeCalendarImportSettings(rawSettings.calendarImport)
      : undefined,
    calendarSync: normalizeCalendarSyncSettings(
      rawSettings.calendarSync ?? fallbackSettings.calendarSync
    ),
    weatherForecast: normalizeWeatherForecastSettings(
      rawSettings.weatherForecast ?? fallbackSettings.weatherForecast
    ),
    autoOffloadRetiredToOpfs:
      typeof rawSettings.autoOffloadRetiredToOpfs === 'boolean'
        ? rawSettings.autoOffloadRetiredToOpfs
        : fallbackSettings.autoOffloadRetiredToOpfs ?? false,
    feedTagPurgeWindowDays: normalizeFeedPurgeWindowDays(
      rawSettings.feedTagPurgeWindowDays,
      fallbackSettings.feedTagPurgeWindowDays ?? 60
    ),
    enableJudgeNotebook:
      typeof rawSettings.enableJudgeNotebook === 'boolean'
        ? rawSettings.enableJudgeNotebook
        : fallbackSettings.enableJudgeNotebook ?? false,
    showShowBreederTerms:
      typeof rawSettings.showShowBreederTerms === 'boolean'
        ? rawSettings.showShowBreederTerms
        : fallbackSettings.showShowBreederTerms ?? true,
    lastBackupMeta:
      readLastBackupMeta(rawSettings.lastBackupMeta) ?? fallbackSettings.lastBackupMeta,
    lastRestoreMeta:
      readLastRestoreMeta(rawSettings.lastRestoreMeta) ?? fallbackSettings.lastRestoreMeta,
    backupReminderSnoozedUntilMs:
      typeof rawSettings.backupReminderSnoozedUntilMs === 'number' &&
      Number.isFinite(rawSettings.backupReminderSnoozedUntilMs)
        ? rawSettings.backupReminderSnoozedUntilMs
        : fallbackSettings.backupReminderSnoozedUntilMs,
    updatedAt: sanitizeSingleLineText(rawSettings.updatedAt || ts, 64) || ts,
  };

  // A field written by a newer build stays on the settings object, so a save keeps it.
  for (const key of Object.keys(rawSettings)) {
    if (key in settings || key === '_rev' || key === 'warrenName' || key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    if (rawSettings[key] !== undefined) (settings as unknown as Record<string, unknown>)[key] = rawSettings[key];
  }
  return settings;
}
