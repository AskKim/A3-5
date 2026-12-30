/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The at-a-glance home for one species: active pregnancies, today chores, and what needs attention.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species-Isolated Workspace Management Dashboard (`Dashboard`).
 *
 * Displays active gestations/litters, prioritized Master Task List chores,
 * cage/pen occupancy, show rosters, and a dedicated Species Settings section at
 * the bottom of the hub strictly scoped to `activeData.speciesProfile.name`.
 */

import { evaluateCrmFollowUpReminders } from '@askkim/pedigree-crm/clientCrm';
import { evaluateFeedInventorySummary } from '@askkim/pedigree-feed/feedInventory';
import { useSpeciesDashboardState } from './speciesDashboard/useSpeciesDashboardState';
import { useSpeciesDashboardFormState } from './speciesDashboard/useSpeciesDashboardFormState';
import { useSpeciesDashboardHandlers } from './speciesDashboard/useSpeciesDashboardHandlers';
import {
  SpeciesDashboardHubView,
  buildSpeciesDashboardHubBlockDeps,
  buildSpeciesDashboardOverlayDeps,
} from './speciesDashboard/SpeciesDashboardHubView';
import { SpeciesDashboardEmptyState } from './speciesDashboard/SpeciesDashboardEmptyState';
import { BackupDrillReminderStrip } from './speciesDashboard/BackupDrillReminderStrip';
import { TodaysWrapUpLauncher } from './speciesDashboard/TodaysWrapUpLauncher';
import {
  SpeciesDashboardSettingsSection,
} from './speciesDashboard/SpeciesDashboardOverlays';
import { type SpeciesDashboardStoreProps } from './speciesDashboardStoreProps';

type SpeciesDashboardScreenProps = SpeciesDashboardStoreProps;

export function SpeciesDashboardScreen({
  store,
  snapshot,
  activeData,
  isPinned,
  onNavigate,
  onOpenAnimal,
  onOpenSettings,
  onOpenImportExportHub,
  onOpenHealthReference,
}: SpeciesDashboardScreenProps) {
  const state = useSpeciesDashboardState(
    store,
    snapshot,
    activeData,
    evaluateCrmFollowUpReminders,
    evaluateFeedInventorySummary
  );
  const form = useSpeciesDashboardFormState(
    store,
    snapshot,
    state.tasks,
    state.speciesProfile.name,
    state.today,
    state.highlightedTaskId,
    state.highlightedCageId
  );
  const handlers = useSpeciesDashboardHandlers(state, form);

  const overlayDeps = buildSpeciesDashboardOverlayDeps(state, form, handlers, {
    isPinned,
    onNavigate,
    onOpenAnimal,
    onOpenImportExportHub,
    onOpenSettings,
  });

  const speciesSettingsSection = (
    <SpeciesDashboardSettingsSection deps={overlayDeps} />
  );

  if (state.hubIsEmpty) {
    return (
      <div className="space-y-6">
        <TodaysWrapUpLauncher state={state} />
        <SpeciesDashboardEmptyState
          speciesProfile={state.speciesProfile}
          activeData={activeData}
          store={store}
          onNavigate={onNavigate}
          onOpenHealthReference={onOpenHealthReference}
          speciesSettingsSection={speciesSettingsSection}
        />
      </div>
    );
  }

  const hubBlockDeps = buildSpeciesDashboardHubBlockDeps(state, form, handlers, {
    onNavigate,
    onOpenAnimal,
  });

  const backupDrillReminder = (
    <BackupDrillReminderStrip
      snapshot={snapshot}
      onOpenBackup={() => {
        if (onOpenImportExportHub) onOpenImportExportHub('backup');
        else onNavigate('importExport');
      }}
    />
  );

  return (
    <div className="space-y-6">
      <TodaysWrapUpLauncher state={state} />
      <SpeciesDashboardHubView
        state={state}
        form={form}
        onNavigate={onNavigate}
        onOpenAnimal={onOpenAnimal}
        onOpenHealthReference={onOpenHealthReference}
        onOpenImportExportHub={onOpenImportExportHub}
        overlayDeps={overlayDeps}
        hubBlockDeps={hubBlockDeps}
        speciesSettingsSection={speciesSettingsSection}
        backupDrillReminder={backupDrillReminder}
        snapshot={snapshot}
        onSaveAnimalDraft={(draft) => store.saveAnimal(draft)}
      />
    </div>
  );
}
