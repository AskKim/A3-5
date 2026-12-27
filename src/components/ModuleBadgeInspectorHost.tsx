/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Host wrapper for the Module Badge inspector. It supplies the module registry
 * and safe local storage, while the inspector itself stays free of app imports.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Binds `@app/moduleHiderIds` and `@app/ports/storageProbes` to the pure
 * `@components/ModuleBadgeInspector` factory. Components and screens import the bound API here.
 */

import {
  CONTENT_MODULE_IDS,
  FRAMEWORK_MODULE_IDS,
  getEffectiveModuleStatus,
  getSandboxModuleOverrides,
  subscribeSandboxModuleOverrides,
  type AppModuleId,
} from '../app/moduleHiderIds';
import { getSafeLocalStorage } from '../app/ports/storageProbes';
import {
  MODULE_BADGE_STORAGE_KEY,
  createModuleBadgeInspector,
  type ModuleBadgeInspectorHost,
  type ModuleBadgeStatus,
} from './ModuleBadgeInspector';

export { MODULE_BADGE_STORAGE_KEY };
export type { ModuleBadgeInspectorHost, ModuleBadgeStatus };

export const [
  isAppModuleId,
  readModuleBadgeEnabled,
  setModuleBadgeEnabled,
  subscribeModuleBadgeEnabled,
  resetModuleBadgeCache,
  getModuleBadgeEnabled,
  useModuleBadgeEnabled,
  readPreviewHiddenPanelsEnabled,
  setPreviewHiddenPanelsEnabled,
  resetPreviewHiddenPanelsCache,
  usePreviewHiddenPanels,
  useSandboxModuleOverrides,
  readHighlightHeavyPanelsEnabled,
  setHighlightHeavyPanelsEnabled,
  resetHighlightHeavyPanelsCache,
  useHighlightHeavyPanels,
  resolveElementOwnership,
  ModuleOwnershipPointerPill,
  ModuleBadge,
] = createModuleBadgeInspector({
  frameworkIds: FRAMEWORK_MODULE_IDS,
  contentIds: CONTENT_MODULE_IDS,
  // The inspector checks the registered id set before it asks for a status.
  getStatus: (id) => getEffectiveModuleStatus(id as AppModuleId),
  getSandboxOverrides: getSandboxModuleOverrides,
  subscribeSandboxOverrides: subscribeSandboxModuleOverrides,
  getLocalStorage: getSafeLocalStorage,
});
