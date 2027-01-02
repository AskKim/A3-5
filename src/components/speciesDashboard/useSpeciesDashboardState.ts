/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The dashboard's shared state — the species data, counts, summaries and reorder state every part of the hub reads.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved unchanged out of `src/components/SpeciesDashboardScreen.tsx`: the derived values, memos,
 * reorder state and lock handles the screen kept inline, with the same dependencies and guards.
 */

import { useCallback, useId, useMemo, useState } from 'react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { useAsyncKeyedLock, useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { normalizeCalendarImportSettings } from '../../domain/calendarImportSettings';
import {
  computeHiddenBlocksForPreset,
  loadDashboardHiddenBlocks,
  moveVisibleDashboardBlockInOrder,
  resolveActiveDashboardPreset,
  resolveVisibleDashboardBlocks,
  saveDashboardHiddenBlocks,
  type SelectableDashboardPresetId,
} from '../../domain/dashboardPresets';
import {
  countSpeciesNonTestingRecords,
  normalizeFeedPurgeWindowDays,
  normalizeSpeciesHubBlockOrder,
  type SpeciesHubBlockId,
} from '../../domain/models';
import type { SyncConflictEntry } from '../../domain/syncOutbox';
import {
  bindSpeciesDashboardActions,
  type SpeciesDashboardStoreProps,
} from '../speciesDashboardStoreProps';
import { useSpeciesDashboardDerived } from './useSpeciesDashboardDerived';
import { useTodayDateIso } from '../../hooks/useTodayDateIso';

/** Reorderable hub blocks that belong to a module; `tasks` stays a core shell block. */
const HUB_BLOCK_MODULE_IDS: Partial<Record<SpeciesHubBlockId, string>> = {
  breedings: 'breeding',
  cages: 'cages',
  feed: 'feed',
  shows: 'shows',
};

const EMPTY_SYNC_CONFLICTS: SyncConflictEntry[] = [];
const NO_CONFLICT_REVIEW = async () => {};

export function useSpeciesDashboardState(
  store: SpeciesDashboardStoreProps['store'],
  snapshot: SpeciesDashboardStoreProps['snapshot'],
  activeData: SpeciesDashboardStoreProps['activeData'],
  evaluateCrmFollowUpReminders: typeof import('@askkim/pedigree-crm/clientCrm')['evaluateCrmFollowUpReminders'],
  evaluateFeedInventorySummary: typeof import('@askkim/pedigree-feed/feedInventory')['evaluateFeedInventorySummary']
) {
  const {
    onMigrateAnimalsSpecies,
    onMoveHubBlock,
    onReorderHubBlocks,
    onExportTaskToCalendar,
    onLocateConflicts,
  } = bindSpeciesDashboardActions(store, snapshot);
  const settings = snapshot.settings;
  // The calendar codes the species modal edits live in this block, so the dashboard reads them the
  // same way Settings does.
  const calendarImportSettings = useMemo(
    () => normalizeCalendarImportSettings(settings.calendarImport),
    [settings.calendarImport]
  );
  const existingSpeciesNames = useMemo(
    () => snapshot.speciesProfiles.map((sp) => sp.name),
    [snapshot.speciesProfiles]
  );
  const { deviceId, syncOperations, highlightedTaskId, highlightedCageId, backupSyncStatus } = store;
  // No conflict review reaches the hub: the shell supplies no conflicts and no review handlers.
  const syncConflicts = EMPTY_SYNC_CONFLICTS;
  const onResolveSyncConflict = NO_CONFLICT_REVIEW;
  const onDismissSyncConflict = NO_CONFLICT_REVIEW;
  const {
    speciesProfile,
    animals,
    breedings,
    tasks,
    cages,
    shows,
    feedBatches,
    feedAllocations,
    herdById,
    conflictedAnimalCount,
    activeConflictAnimalCount,
    testingRecordCount,
    totalRecordCount,
  } = activeData;
  const today = useTodayDateIso();
  const baseId = useId();
  const feedSummary = useMemo(
    () =>
      evaluateFeedInventorySummary({
        batches: feedBatches,
        allocations: feedAllocations,
        speciesName: speciesProfile.name,
        purgeWindowDays: normalizeFeedPurgeWindowDays(settings.feedTagPurgeWindowDays),
        todayIso: today,
      }),
    [feedBatches, feedAllocations, speciesProfile.name, settings.feedTagPurgeWindowDays, today]
  );
  const crmSummary = useMemo(
    () =>
      evaluateCrmFollowUpReminders({
        clients: activeData.clientContacts,
        waitlistEntries: activeData.waitlistEntries,
        reservations: activeData.animalReservations,
        currencyCode: settings.currencyCode,
        todayIso: today,
      }),
    [
      activeData.clientContacts,
      activeData.waitlistEntries,
      activeData.animalReservations,
      settings.currencyCode,
      today,
    ]
  );

  const nonTestingCount = useMemo(
    () => countSpeciesNonTestingRecords(snapshot, speciesProfile.name),
    [snapshot, speciesProfile.name]
  );
  const canRemoveEmptySpecies = totalRecordCount === 0 && existingSpeciesNames.length > 1;
  const [draggedBlockId, setDraggedBlockId] = useState<SpeciesHubBlockId | null>(null);
  const [dragOverBlockId, setDragOverBlockId] = useState<SpeciesHubBlockId | null>(null);

  const spKey = speciesProfile.name.trim().toLowerCase();
  const rawBlockOrder = settings.speciesHubBlockOrder?.[spKey];
  const fullOrderedBlockIds = useMemo(
    () => normalizeSpeciesHubBlockOrder(rawBlockOrder),
    [rawBlockOrder]
  );
  const orderedBlockIds = useMemo(
    () =>
      fullOrderedBlockIds.filter((blockId) => {
        const moduleId = HUB_BLOCK_MODULE_IDS[blockId];
        return moduleId === undefined || isAppRouteEnabled(moduleId);
      }),
    [fullOrderedBlockIds]
  );

  const [hiddenPresetState, setHiddenPresetState] = useState<{
    speciesKey: string;
    hidden: SpeciesHubBlockId[];
  }>(() => ({
    speciesKey: spKey,
    hidden: loadDashboardHiddenBlocks(spKey),
  }));

  const loadedHiddenForSpecies = useMemo(
    () => loadDashboardHiddenBlocks(spKey),
    [spKey]
  );
  const hiddenBlockIds =
    hiddenPresetState.speciesKey === spKey ? hiddenPresetState.hidden : loadedHiddenForSpecies;

  const visibleBlockIds = useMemo(
    () => resolveVisibleDashboardBlocks(orderedBlockIds, new Set(hiddenBlockIds)),
    [orderedBlockIds, hiddenBlockIds]
  );

  const hiddenEnabledCount = orderedBlockIds.length - visibleBlockIds.length;
  const activeDashboardPreset = useMemo(
    () => resolveActiveDashboardPreset(visibleBlockIds, orderedBlockIds),
    [visibleBlockIds, orderedBlockIds]
  );

  const moveVisibleHubBlock = (
    blockId: SpeciesHubBlockId,
    direction: 'up' | 'down' | 'top'
  ) => {
    if (visibleBlockIds.length === fullOrderedBlockIds.length) {
      return onMoveHubBlock(blockId, direction);
    }
    const nextOrder = moveVisibleDashboardBlockInOrder(
      fullOrderedBlockIds,
      visibleBlockIds,
      blockId,
      direction
    );
    if (!nextOrder) return Promise.resolve();
    return onReorderHubBlocks(nextOrder);
  };

  const applyDashboardPreset = useCallback(
    (presetId: SelectableDashboardPresetId) => {
      const nextHidden = computeHiddenBlocksForPreset(presetId, orderedBlockIds);
      saveDashboardHiddenBlocks(spKey, nextHidden);
      setHiddenPresetState({ speciesKey: spKey, hidden: nextHidden });
    },
    [orderedBlockIds, spKey]
  );

  const showAllDashboardBlocks = useCallback(() => {
    saveDashboardHiddenBlocks(spKey, []);
    setHiddenPresetState({ speciesKey: spKey, hidden: [] });
  }, [spKey]);

  const appBaseUrl = useMemo(() => {
    if (typeof window === 'undefined' || !window.location) return '';
    return `${window.location.origin}${window.location.pathname}`;
  }, []);

  const taskSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const cageSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const taskToggleLock = useAsyncKeyedLock();
  const breedingRecalcLock = useAsyncKeyedLock();
  const cageAssignLock = useAsyncKeyedLock();

  const activeHerdCount = activeData.activeAnimals.length;
  const speciesDashboardDerived = useSpeciesDashboardDerived(
    animals,
    breedings,
    tasks,
    cages,
    shows,
    speciesProfile,
    herdById,
    today
  );

  // One flag for the hub's empty state: the page it swaps in carries the one "Add sample data"
  // button, so the settings strip below must not offer the same action a second time.
  const hubIsEmpty = animals.length === 0 && breedings.length === 0 && tasks.length === 0;

  return {
    onMigrateAnimalsSpecies,
    onMoveHubBlock: moveVisibleHubBlock,
    reorderBlocks: onReorderHubBlocks,
    onExportTaskToCalendar,
    locateConflicts: onLocateConflicts,
    settings,
    calendarImportSettings,
    existingSpeciesNames,
    deviceId,
    syncOperations,
    highlightedTaskId,
    highlightedCageId,
    backupSyncStatus,
    syncConflicts,
    onResolveSyncConflict,
    onDismissSyncConflict,
    speciesProfile,
    animals,
    breedings,
    tasks,
    cages,
    shows,
    feedBatches,
    herdById,
    conflicted: conflictedAnimalCount,
    activeConflicted: activeConflictAnimalCount,
    testingRecordCount,
    totalRecordCount,
    today,
    baseId,
    feedSummary,
    crm: crmSummary,
    nonTestingCount,
    canRemoveEmptySpecies,
    draggedBlockId,
    setDraggedBlockId,
    dragOverBlockId,
    setDragOverBlockId,
    orderedBlockIds,
    visibleBlockIds,
    hiddenEnabledCount,
    activeDashboardPreset,
    applyDashboardPreset,
    showAllDashboardBlocks,
    baseUrl: appBaseUrl,
    taskSubmitLock,
    cageSubmitLock,
    taskToggleLock,
    breedingRecalcLock,
    cageAssignLock,
    herdCount: activeHerdCount,
    ...speciesDashboardDerived,
    hubIsEmpty,
    snapshot,
    store,
    activeData,
  };
}

export type SpeciesDashboardState = ReturnType<typeof useSpeciesDashboardState>;
