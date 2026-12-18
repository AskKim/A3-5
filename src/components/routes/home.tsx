/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Home route: the multi-species workspace landing screen.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy `HomeSpeciesScreen` and the props the shell hands it. Part of `src/components/routes/`, where one module per route keeps screen work out of the boot-locked `src/App.tsx`.
 */

import type { ComponentProps } from 'react';
import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { GettingStartedScreenProps } from '../GettingStartedScreen';
import type { RouteRenderContext, RouteView } from './types';

/**
 * The first-run setup, lazily loaded like a route so it stays out of the boot chunk. It is exported
 * from this route module rather than declared in `src/App.tsx` because the shell mounting screens is
 * what keeps a new screen out of the boot-locked file. The shell gates it on
 * `evaluateSetupState(snapshot).needsGettingStarted`.
 */
export const GettingStartedView = lazyNamedRoute<GettingStartedScreenProps>(
  () => import('../GettingStartedScreen'),
  'GettingStartedScreen',
  'Getting Started'
);

const HomeSpeciesScreen = lazyNamedRoute<
  ComponentProps<typeof import('../HomeSpeciesScreen')['HomeSpeciesScreen']>
>(() => import('../HomeSpeciesScreen'), 'HomeSpeciesScreen', 'All Species');

export const homeRoute = {
  id: 'home',
  label: 'All Species',
  render: ({
    store,
    snapshot,
    deviceCapability,
    calendarModuleEnabled,
    openHubDoor,
    navigate,
    dismissedWithdrawalSpecies,
    onDismissWithdrawalSpecies,
    onRequestWithdrawalFocus,
  }: RouteRenderContext) => (
    <HomeSpeciesScreen
      snapshot={snapshot}
      onOpenSpecies={store.selectSpeciesWorkspace}
      onMoveSpeciesCard={(id, dir) => {
        void store.moveSpeciesCard(id, dir);
      }}
      onReorderSpeciesCards={(ids) => {
        void store.reorderSpeciesCards(ids);
      }}
      onSaveWorkspaceName={(name) => {
        void store.updateSettings(
          { workspaceName: name, workspaceNameOnboarded: true },
          { silent: false }
        );
      }}
      onHideSummaryGrid={() => {
        void store.updateSettings({ showHomeSummaryGrid: false }, { silent: true });
      }}
      onIgnoreTaskAlerts={(taskIds) => {
        void store.ignoreTaskAlertsPermanently(taskIds);
      }}
      onClearTaskAlertGroup={(speciesName, taskIds) => {
        void store.clearTaskAlertGroup(speciesName, taskIds);
      }}
      onDismissMemoAlert={(speciesName, signature) => {
        void store.dismissSpeciesMemoAlert(speciesName, signature);
      }}
      dismissedWithdrawalSpecies={dismissedWithdrawalSpecies}
      onDismissWithdrawalAlert={(speciesName) => {
        onDismissWithdrawalSpecies(speciesName);
      }}
      onOpenWithdrawalHerd={(speciesName) => {
        store.selectSpeciesWorkspace(speciesName, 'herd');
        onRequestWithdrawalFocus();
      }}
      onToggleTaskCompleted={(task) => {
        void store.toggleTaskCompleted(task);
      }}
      onExportTasksToCalendar={
        calendarModuleEnabled
          ? (tasks, hint) => {
              store.exportTasksToCalendar(tasks, hint);
            }
          : undefined
      }
      onRemoveAllSampleData={() => store.removeAllSampleData()}
      onRemoveSpeciesSampleData={(speciesName) => store.deleteSpeciesTestingData(speciesName)}
      onLoadSampleData={(speciesNames) => store.addSampleData(speciesNames)}
      onNavigateToAddSpecies={() => {
        store.setOpenAddSpeciesInSettings(true);
        navigate('settings');
      }}
      deviceCapability={deviceCapability}
      onApplyLowMemorySettings={(patch) => {
        void store.updateSettings(patch);
      }}
      onOpenSettings={() => navigate('settings')}
      onOpenImportExportHub={openHubDoor}
      backup={store.backupStatus}
      opfs={store.opfsSupported}
      onSave={store.saveManualOpfsVaultBackup}
      onSnooze={store.snoozeBackupReminder}
    />
  ),
} as const satisfies RouteView;
