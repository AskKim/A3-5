/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The dashboard page itself — the summary strip, the needs-attention notices, the reorderable hub module grid, the species settings section and the overlays.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved unchanged out of `src/components/SpeciesDashboardScreen.tsx`: the two deps builders and
 * the hub view JSX. The builders spread the state, form and handler objects into the same deps
 * objects the screen built before, so every panel still gets the same values.
 */

import type { ComponentProps, ReactNode } from 'react';
import { isAppRouteEnabled, isModulePanelOn } from '@app/ModuleHider';
import { lazyNamedRoute } from '@utils/lazyRoute';
import { getSafeSessionStorage } from '../../app/ports/storageProbes';
import { EDIT_PAIRING_SESSION_KEY } from '../../domain/models';
import { SpeciesHubBlockMap, type SpeciesHubBlockDeps } from '../SpeciesHubBlocks';
import type { SpeciesDashboardStoreProps } from '../speciesDashboardStoreProps';
import { SpeciesAttentionAlerts } from './SpeciesAttentionAlerts';
import { WithdrawalPoster } from '../WithdrawalPoster';
import {
  SpeciesDashboardOverlays,
  type SpeciesDashboardOverlayDeps,
} from './SpeciesDashboardOverlays';
import { SpeciesPulseStrip } from './SpeciesPulseStrip';
import type { SpeciesDashboardFormState } from './useSpeciesDashboardFormState';
import type { SpeciesDashboardHandlers } from './useSpeciesDashboardHandlers';
import type { SpeciesDashboardState } from './useSpeciesDashboardState';

const SchedulerGantt = lazyNamedRoute<
  ComponentProps<typeof import('../SchedulerGantt')['SchedulerGantt']>
>(() => import('../SchedulerGantt'), 'SchedulerGantt', 'Scheduler Gantt');

export function buildSpeciesDashboardOverlayDeps(
  state: SpeciesDashboardState,
  form: SpeciesDashboardFormState,
  handlers: SpeciesDashboardHandlers,
  extras: {
    isPinned: SpeciesDashboardStoreProps['isPinned'];
    onNavigate: SpeciesDashboardStoreProps['onNavigate'];
    onOpenAnimal: SpeciesDashboardStoreProps['onOpenAnimal'];
    onOpenImportExportHub: SpeciesDashboardStoreProps['onOpenImportExportHub'];
    onOpenSettings: SpeciesDashboardStoreProps['onOpenSettings'];
  }
): SpeciesDashboardOverlayDeps {
  return { ...state, ...form, ...handlers, ...extras };
}

export function buildSpeciesDashboardHubBlockDeps(
  state: SpeciesDashboardState,
  form: SpeciesDashboardFormState,
  handlers: SpeciesDashboardHandlers,
  extras: {
    onNavigate: SpeciesDashboardStoreProps['onNavigate'];
    onOpenAnimal: SpeciesDashboardStoreProps['onOpenAnimal'];
  }
): SpeciesHubBlockDeps {
  const { onNavigate } = extras;
  return {
    ...state,
    ...form,
    ...handlers,
    ...extras,
    SchedulerGantt,
    onEditBreeding: (breedingId: string) => {
      try {
        getSafeSessionStorage()?.setItem(EDIT_PAIRING_SESSION_KEY, breedingId);
      } catch {
        // Blocked storage: open the breeding page without a preselected row.
      }
      onNavigate('breeding');
    },
    // The one launcher on this hub that opens `shows`; it leaves with that module.
    onOpenShows: isAppRouteEnabled('shows') ? () => onNavigate('shows') : undefined,
  };
}

interface SpeciesDashboardHubViewProps {
  state: SpeciesDashboardState;
  form: SpeciesDashboardFormState;
  onNavigate: SpeciesDashboardStoreProps['onNavigate'];
  onOpenAnimal: SpeciesDashboardStoreProps['onOpenAnimal'];
  onOpenHealthReference: SpeciesDashboardStoreProps['onOpenHealthReference'];
  overlayDeps: SpeciesDashboardOverlayDeps;
  hubBlockDeps: SpeciesHubBlockDeps;
  speciesSettingsSection: ReactNode;
}

export function SpeciesDashboardHubView({
  state,
  form,
  onNavigate,
  onOpenAnimal,
  onOpenHealthReference,
  overlayDeps,
  hubBlockDeps,
  speciesSettingsSection,
}: SpeciesDashboardHubViewProps) {
  const { openBinder } = form;
  const {
    speciesProfile,
    animals,
    herdCount: activeHerdCount,
    activeGestations,
    openTasksCount,
    cages,
    upcoming: upcomingShows,
    feedSummary,
    crm: crmSummary,
    activeData,
    settings,
    alert: attentionAlert,
    cagesOccupancySummary,
    conflicted: conflictedAnimalCount,
    activeConflicted: activeConflictAnimalCount,
    locateConflicts: onLocateConflicts,
    orderedBlockIds,
  } = state;
  return (
    <div className="space-y-6">
      <SpeciesPulseStrip
        onNavigate={onNavigate}
        onOpenHealthReference={onOpenHealthReference}
        openBinder={openBinder}
        speciesProfile={speciesProfile}
        animals={animals}
        activeHerdCount={activeHerdCount}
        activeGestations={activeGestations}
        openTasksCount={openTasksCount}
        cages={cages}
        upcomingShows={upcomingShows}
        feedSummary={feedSummary}
        crmSummary={crmSummary}
        activeData={activeData}
        settings={settings}
      />

      {isModulePanelOn('withdrawal-poster') && <WithdrawalPoster state={state} />}

      <SpeciesAttentionAlerts
        speciesProfile={speciesProfile}
        attentionAlert={attentionAlert}
        cagesOccupancySummary={cagesOccupancySummary}
        conflictedAnimalCount={conflictedAnimalCount}
        activeConflictAnimalCount={activeConflictAnimalCount}
        onLocateConflicts={onLocateConflicts}
        onOpenAnimal={onOpenAnimal}
        onNavigate={onNavigate}
      />
      {/* Main Reorderable Subunit Blocks */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base sm:text-lg font-semibold">
            {speciesProfile.name} Hub Modules
          </h2>
          <span className="text-xs text-[var(--workspace-muted)]">
            Use ↑ ↓ arrows<span className="hidden sm:inline"> (or drag a block)</span> to sort
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {<SpeciesHubBlockMap deps={hubBlockDeps} blockIds={orderedBlockIds} />}
        </div>
      </div>

      {/* Dedicated Per-Species Hub Settings at Bottom */}
      {speciesSettingsSection}

      <SpeciesDashboardOverlays deps={overlayDeps} />
    </div>
  );
}
