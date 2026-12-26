/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The import, sync and exporter action group — delta file uploads, the resumable directory sync, the directory sync entry point and the exporter runner.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Handler group lifted verbatim from `ImportExportHubScreen.tsx` on 2026-12-02 (IMP-572). The screen
 * owns the state; this hook receives the bindings it reads and returns the same handlers it did,
 * unchanged in body, order, guards, thresholds and messages.
 *
 * Thin composer: the three concerns live in `useHubImportUnits.ts` and `useHubDirectorySync.ts`
 * beside this file. The returned key set is unchanged.
 */
import type { useHubImportActionsParams } from './hubImportActionsTypes';
import { useHubDirectorySync } from './useHubDirectorySync';
import { createHubDeltaUpload, createHubExporterRunner } from './useHubImportUnits';

export type { useHubImportActionsParams } from './hubImportActionsTypes';

export function useHubImportActions(params: useHubImportActionsParams) {
  // Framework capabilities are modules too, so hiding one drops its panel here instead of leaving a
  // surface that runs code the owner switched off. The native JSON / ZIP / SQLite backup, restore and
  // peer-delta core is the app's own disaster recovery and stays even when an external format module
  // is hidden; what goes is the capability's own section tab, panel and format cards.
  return {
    ...createHubDeltaUpload(params),
    ...useHubDirectorySync(params),
    ...createHubExporterRunner(params),
  };
}
