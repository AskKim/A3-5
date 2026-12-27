/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The host hooks that feed the Admin sub-views their app data, so the Admin
 * screens stay free of app and hook imports.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Host adapters for `AdminPluginProps` (`@app/adminViewHost`). Each builder reads an app-owned
 * registry, port or callback and returns the plain props contract declared in
 * `@domain/adminPluginTypes`. Host routes and tests call these builders; the Admin components
 * only receive the returned values.
 */

import type {
  AdminEngineExtractionProps,
  AdminEngineExtractionSummary,
  AdminHiderHelperProps,
  AdminInstallerBuildsPageServices,
  AdminModuleRegistryProps,
  AdminModuleStatus,
  AdminPluginProps,
  AdminPromptsServices,
  AdminQuickAddPackServices,
  AdminQuickAddServices,
  AdminStorageStressServices,
  AdminSuggestionsServices,
  AdminUiItemSwitchesProps,
  AdminWorkflowsData,
} from '../domain/adminPluginTypes';
import {
  AGENT_EXPECTATIONS_MARKDOWN,
  HUMAN_REGISTER_OPEN_ITEMS,
  PRE_RELEASE_VERIFICATION_MARKDOWN,
  PROJECT_RULES_MARKDOWN,
} from './adminData';
import {
  ADMIN_MODULE_REFERENCE,
  buildAdminModuleChart,
  MODULE_CHART_LEGEND,
  MODULE_CHECK_LABELS,
  MODULE_EVIDENCE_LABELS,
  MODULE_HIDER_BEHAVIOUR,
  MODULE_HIDE_EFFECT_LABELS,
  summarizeAdminModuleChart,
} from './adminModuleReference';
import {
  ADMIN_QUICK_ADD_PACK_FILENAME,
  adminQuickAddPackUrl,
  fetchAndCacheAdminQuickAddPack,
  loadCachedAdminQuickAddPack,
  readCachedAdminQuickAddPack,
} from './adminQuickAddPack';
import { ADMIN_WORKFLOW_SECTIONS, ADMIN_WORKFLOWS } from './adminWorkflows';
import { saveBackupNowAction } from './backupNowAction';
import {
  daysUntil,
  fetchInstallerBuilds,
  formatBytes,
  formatUtc,
  INSTALLER_REPO,
  plainRunStatus,
  shortSha,
} from './installerBuilds';
import {
  describeEngineExtraction,
  EXTRACTION_PROOF_GATES,
  EXTRACTION_SURFACES,
  summarizeEngineExtraction,
} from './engineExtractionReport';
import { MODULE_TALKS_TO } from './moduleCrosstalk';
import {
  clearSandboxModuleOverrides,
  CONTENT_MODULE_IDS,
  FRAMEWORK_MODULE_IDS,
  getEffectiveModuleStatus,
  MODULE_OWNERS,
  MODULE_STATUS,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
  type AppModuleId,
  type AppModuleStatus,
} from './moduleHiderIds';
import { clearAdminQuickAddIds, writeAdminQuickAddBatch } from './ports/adminQuickAddRun';
import { getDiagnosticsPort } from './ports/diagnostics';
import { browserIdeasBacklogPort } from './ports/ideasBacklog';
import {
  isQuotaExceededError,
  reportStorageWriteFailure,
  STORAGE_FULL_BANNER_MESSAGE,
} from './ports/storageProtection';
import { getSafeLocalStorage } from './ports/storageProbes';
import { getStorageStressAdapter, STORAGE_STRESS_STORAGE_PORT } from './ports/storageStress';
import { removeStressRun, stressRowSetWritten, writeStressRun } from './storageStressRun';
import {
  buildUiItemSwitchesSnippet,
  listUiItemSwitches,
  summarizeUiItemSwitches,
  UI_ITEM_SWITCHES,
  uiItemKey,
} from './uiItemSwitches';

const MODULE_ID_SET: ReadonlySet<string> = new Set([
  ...FRAMEWORK_MODULE_IDS,
  ...CONTENT_MODULE_IDS,
]);

const BACKLOG_FILES = import.meta.glob('/docs/plans/suggestions-backlog.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function readBacklogMarkdown(): string {
  for (const content of Object.values(BACKLOG_FILES)) {
    if (typeof content === 'string') return content;
  }
  return '';
}

const STORAGE_STRESS_SITES_FILES = import.meta.glob('./adminDocs/storageStressSites.json', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function readStorageStressSitesRaw(): string {
  for (const content of Object.values(STORAGE_STRESS_SITES_FILES)) {
    if (typeof content === 'string') return content;
  }
  return '';
}

function toModuleOverrides(
  overrides: Readonly<Record<string, AdminModuleStatus | undefined>>
): Partial<Record<AppModuleId, AppModuleStatus>> {
  const next: Partial<Record<AppModuleId, AppModuleStatus>> = {};
  for (const [id, status] of Object.entries(overrides)) {
    if (status === undefined || !MODULE_ID_SET.has(id)) continue;
    next[id as AppModuleId] = status;
  }
  return next;
}

/** Diagnostics warning callback for the Prompts Directory screen. */
export function buildAdminPromptsServices(): AdminPromptsServices {
  return {
    logDiagnosticWarn: (message) => {
      getDiagnosticsPort().logDiagnosticEvent({
        level: 'warn',
        category: 'runtime',
        message,
      });
    },
  };
}

/** Host data, ideas port and storage-protection callbacks for the Suggestions Backlog screen. */
export function buildAdminSuggestionsServices(
  overrides: Partial<AdminSuggestionsServices> = {}
): AdminSuggestionsServices {
  return {
    ideasBacklog: browserIdeasBacklogPort,
    backlogMarkdown: readBacklogMarkdown(),
    storageFullBannerMessage: STORAGE_FULL_BANNER_MESSAGE,
    isQuotaExceededError,
    reportStorageWriteFailure,
    ...overrides,
  };
}

/** Module registry, UI item switches and engine report data for Hide Module Helper. */
export function buildAdminHiderHelperProps(): AdminHiderHelperProps {
  const modules: AdminModuleRegistryProps = {
    frameworkIds: FRAMEWORK_MODULE_IDS,
    contentIds: CONTENT_MODULE_IDS,
    statusFor: (id) => MODULE_STATUS[id as AppModuleId] ?? 'active',
    ownerFor: (id) => MODULE_OWNERS[id as AppModuleId],
    hideEffectFor: (id) => ADMIN_MODULE_REFERENCE[id as AppModuleId]?.hideEffect ?? 'none',
    talksToFor: (id) => MODULE_TALKS_TO[id as AppModuleId] ?? [],
    chartRows: buildAdminModuleChart(),
    summarizeChart: (rows) =>
      summarizeAdminModuleChart(
        rows.map((row) => ({ ...row, id: row.id as AppModuleId }))
      ),
    hideEffectLabels: MODULE_HIDE_EFFECT_LABELS,
    evidenceLabels: MODULE_EVIDENCE_LABELS,
    checkLabels: MODULE_CHECK_LABELS,
    hiderBehaviour: MODULE_HIDER_BEHAVIOUR,
    chartLegend: MODULE_CHART_LEGEND,
    effectiveStatusFor: (id) =>
      MODULE_ID_SET.has(id) ? getEffectiveModuleStatus(id as AppModuleId) : 'active',
    isModuleId: (id) => MODULE_ID_SET.has(id),
    setSandboxOverride: (id, status) => {
      if (MODULE_ID_SET.has(id)) setSandboxModuleOverride(id as AppModuleId, status);
    },
    clearSandboxOverrides: clearSandboxModuleOverrides,
  };

  const uiItems: AdminUiItemSwitchesProps = {
    switches: UI_ITEM_SWITCHES,
    listRows: (switches) => listUiItemSwitches(switches),
    summarizeRows: (rows) => summarizeUiItemSwitches([...rows]),
    buildSnippet: (rows) => buildUiItemSwitchesSnippet([...rows]),
    uiItemKey,
  };

  const engineExtraction: AdminEngineExtractionProps = {
    surfaces: EXTRACTION_SURFACES,
    proofGates: EXTRACTION_PROOF_GATES,
    summarize: (overrides): AdminEngineExtractionSummary =>
      summarizeEngineExtraction(toModuleOverrides(overrides)),
    describe: (overrides) => describeEngineExtraction(toModuleOverrides(overrides)),
  };

  return { modules, uiItems, engineExtraction };
}

/** Workflow catalog and grouped sections for the Workflows route. */
export function buildAdminWorkflowsData(): AdminWorkflowsData {
  return {
    workflows: ADMIN_WORKFLOWS,
    sections: ADMIN_WORKFLOW_SECTIONS,
  };
}

/** Adapter, batch writes, clear and cached pack reader for Admin Quick Add. */
export function buildAdminQuickAddServices(
  overrides: Partial<AdminQuickAddServices> = {}
): AdminQuickAddServices {
  return {
    getAdapter: getStorageStressAdapter,
    writeBatch: writeAdminQuickAddBatch,
    clearIds: clearAdminQuickAddIds,
    loadPack: loadCachedAdminQuickAddPack,
    ...overrides,
  };
}

/** Quick-add pack filename, URL, cache reader and downloader for the Installer builds page. */
export function buildAdminQuickAddPackServices(): AdminQuickAddPackServices {
  const packUrl = adminQuickAddPackUrl(import.meta.env.BASE_URL);
  return {
    filename: ADMIN_QUICK_ADD_PACK_FILENAME,
    packUrl,
    readCached: async () => {
      const cached = await readCachedAdminQuickAddPack();
      return cached && cached.photos.length > 0
        ? { photos: cached.photos, source: 'cache' }
        : null;
    },
    fetchAndCache: () => fetchAndCacheAdminQuickAddPack({ url: packUrl }),
  };
}

/** Installer build reader, formatters and quick-add pack cache for the Installer builds page. */
export function buildAdminInstallerBuildsPageServices(): AdminInstallerBuildsPageServices {
  return {
    repo: INSTALLER_REPO,
    fetchBuilds: fetchInstallerBuilds,
    shortSha,
    formatUtc,
    formatBytes,
    daysUntil,
    plainRunStatus,
    ...buildAdminQuickAddPackServices(),
  };
}

/** Storage port, adapter handle, run helpers and outside-tools content for Storage Stress. */
export function buildAdminStorageStressServices(): AdminStorageStressServices {
  return {
    storagePort: STORAGE_STRESS_STORAGE_PORT,
    getAdapter: getStorageStressAdapter,
    run: {
      writeRun: writeStressRun,
      removeRun: removeStressRun,
      rowSetWritten: stressRowSetWritten,
    },
    getLocalStorage: getSafeLocalStorage,
    outsideToolsRaw: readStorageStressSitesRaw(),
  };
}

/** The Admin sub-view prop slices the host passes into `AdminPluginProps`. */
export function buildAdminSubViewPluginProps(): Pick<
  AdminPluginProps,
  'prompts' | 'suggestions' | 'hiderHelper' | 'workflows' | 'storageStress' | 'installerBuilds'
> {
  return {
    prompts: buildAdminPromptsServices(),
    suggestions: buildAdminSuggestionsServices(),
    hiderHelper: buildAdminHiderHelperProps(),
    workflows: buildAdminWorkflowsData(),
    storageStress: buildAdminStorageStressServices(),
    installerBuilds: buildAdminInstallerBuildsPageServices(),
  };
}

/** The full Admin plugin prop contract, including the app-only docs and backup action. */
export function buildAdminPluginProps(): AdminPluginProps {
  return {
    agentExpectationsMarkdown: AGENT_EXPECTATIONS_MARKDOWN,
    preReleaseVerificationMarkdown: PRE_RELEASE_VERIFICATION_MARKDOWN,
    projectRulesMarkdown: PROJECT_RULES_MARKDOWN,
    humanRegisterOpenItems: HUMAN_REGISTER_OPEN_ITEMS,
    saveBackupNow: saveBackupNowAction,
    ...buildAdminSubViewPluginProps(),
  };
}

/** Test helper for resetting the host module overrides before a render. */
export function resetAdminHiderHelperOverridesForTest(): void {
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
}
