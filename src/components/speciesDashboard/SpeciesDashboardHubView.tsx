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

import { Sparkles } from 'lucide-react';
import { type ComponentProps, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { isAppRouteEnabled, isModulePanelOn } from '@app/ModuleHider';
import { lazyNamedRoute } from '@utils/lazyRoute';
import { getSafeSessionStorage } from '../../app/ports/storageProbes';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import type { HealthReport } from '../../domain/dataHealthCheck';
import {
  collectSampleManagedAnimalIds,
  EDIT_PAIRING_SESSION_KEY,
  isSampleTestingId,
  type WorkspaceSnapshot,
} from '../../domain/models';
import { SpeciesHubBlockMap, type SpeciesHubBlockDeps } from '../SpeciesHubBlocks';
import type { SpeciesDashboardStoreProps } from '../speciesDashboardStoreProps';
import { DashboardLayoutPresetsBar } from './DashboardLayoutPresetsBar';
import { FirstRunBackupCard } from './FirstRunBackupCard';
import { getHealthWatchStorageKey, loadHealthWatchPins } from '../../domain/healthWatchPins';
import { PinnedMemoCard } from './PinnedMemoCard';
import { SampleHerdTourCard } from './SampleHerdTourCard';
import { SpeciesAttentionAlerts } from './SpeciesAttentionAlerts';
import { WithdrawalPoster } from '../WithdrawalPoster';
import {
  SpeciesDashboardOverlays,
  type SpeciesDashboardOverlayDeps,
} from './SpeciesDashboardOverlays';
import { SpeciesPulseStrip } from './SpeciesPulseStrip';
import { ROW_BETWEEN_CLASS } from './dashboardClasses';
import type { SpeciesDashboardFormState } from './useSpeciesDashboardFormState';
import type { SpeciesDashboardHandlers } from './useSpeciesDashboardHandlers';
import type { SpeciesDashboardState } from './useSpeciesDashboardState';

const SchedulerGantt = lazyNamedRoute<
  ComponentProps<typeof import('../SchedulerGantt')['SchedulerGantt']>
>(() => import('../SchedulerGantt'), 'SchedulerGantt', 'Scheduler Gantt');

const HerdTidyWizardModal = lazyNamedRoute<
  ComponentProps<typeof import('../diagnostics/HerdTidyWizardModal')['HerdTidyWizardModal']>
>(() => import('../diagnostics/HerdTidyWizardModal'), 'HerdTidyWizardModal', 'Tidy Herd Wizard');

// WO-86 + OFFLINE-SURFACE-1: the Health Watch card stays out of the precache, so the Species Hub
// only loads its chunk when the keeper toggles Health Watch from Quick Actions.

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
    onOpenImportExportHub?: SpeciesDashboardStoreProps['onOpenImportExportHub'];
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
  onOpenImportExportHub?: SpeciesDashboardStoreProps['onOpenImportExportHub'];
  overlayDeps: SpeciesDashboardOverlayDeps;
  hubBlockDeps: SpeciesHubBlockDeps;
  speciesSettingsSection: ReactNode;
  backupDrillReminder?: ReactNode;
  snapshot: WorkspaceSnapshot;
  onSaveAnimalDraft: (draft: AnimalSaveDraft) => Promise<string | null>;
}

export function SpeciesDashboardHubView({
  state,
  form,
  onNavigate,
  onOpenAnimal,
  onOpenHealthReference,
  onOpenImportExportHub,
  overlayDeps,
  hubBlockDeps,
  speciesSettingsSection,
  backupDrillReminder,
  snapshot,
  onSaveAnimalDraft,
}: SpeciesDashboardHubViewProps) {
  const [tidyOpen, setTidyOpen] = useState(false);
  const [healthWatchUi, setHealthWatchUi] = useState<typeof import('../HealthWatchUi') | null>(null);
  const [healthWatchOpen, setHealthWatchOpen] = useState(false);
  const [healthWatchLoadFailed, setHealthWatchLoadFailed] = useState(false);
  const tidyOpenerRef = useRef<HTMLButtonElement | null>(null);
  const { openBinder } = form;
  const handleToggleHealthWatch = () => {
    if (healthWatchOpen) {
      setHealthWatchOpen(false);
      setHealthWatchLoadFailed(false);
      return;
    }
    setHealthWatchOpen(true);
    if (healthWatchUi) return;
    setHealthWatchLoadFailed(false);
    void import('../HealthWatchUi')
      .then((module) => setHealthWatchUi(() => module))
      .catch(() => setHealthWatchLoadFailed(true));
  };
  const HealthWatchCard = healthWatchUi?.HealthWatchCard;
  const {
    speciesProfile,
    animals,
    activeGestations,
    openTasksCount,
    feedSummary,
    crm: crmSummary,
    activeData,
    alert: attentionAlert,
    cagesOccupancySummary,
    conflicted: conflictedAnimalCount,
    activeConflicted: activeConflictAnimalCount,
    locateConflicts: onLocateConflicts,
    orderedBlockIds,
    visibleBlockIds,
    hiddenEnabledCount,
    activeDashboardPreset,
    applyDashboardPreset,
    showAllDashboardBlocks,
  } = state;

  const [healthWatchCount, setHealthWatchCount] = useState<number>(() =>
    loadHealthWatchPins(speciesProfile.name).length
  );
  useEffect(() => {
    const syncCount = () => {
      setHealthWatchCount(loadHealthWatchPins(speciesProfile.name).length);
    };
    syncCount();
    const expectedKey = getHealthWatchStorageKey(speciesProfile.name);
    const onStorage = (event: StorageEvent) => {
      if (event.key === expectedKey || event.key === null) {
        syncCount();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [speciesProfile.name]);

  const [healthScan, setHealthScan] = useState<{
    report: HealthReport | null;
    tidyCount: number;
  }>({ report: null, tidyCount: 0 });
  const healthReport = healthScan.report;
  const tidyCount = healthScan.tidyCount;

  useEffect(() => {
    let cancelled = false;
    let idleId: number | null = null;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const runScan = () => {
      void Promise.all([
        import('../../domain/dataHealthCheck'),
        import('../../domain/dataHealthFixers'),
      ])
        .then(([checkMod, fixersMod]) => {
          if (cancelled) return;
          const report = checkMod.analyzeWorkspaceDataHealth(snapshot);
          const count = fixersMod.countTotalTidyItems(
            fixersMod.buildTidyGroups(report, speciesProfile.name, snapshot)
          );
          if (!cancelled) {
            setHealthScan({ report, tidyCount: count });
          }
        })
        .catch(() => {
          // Optional tidy check banner; never block the dashboard if deferred loading fails.
        });
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      idleId = win.requestIdleCallback(runScan, { timeout: 1200 });
    } else {
      timerId = setTimeout(runScan, 0);
    }

    return () => {
      cancelled = true;
      if (idleId !== null && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
      if (timerId !== null) {
        clearTimeout(timerId);
      }
    };
  }, [
    speciesProfile.name,
    snapshot.animals,
    snapshot.breedings,
    snapshot.careLogs,
    snapshot.animalPhotos,
    snapshot.speciesProfiles,
    snapshot.settings,
    snapshot.woolHarvests,
  ]);

  const isActiveSpeciesSampleMode = useMemo(() => {
    const managed = collectSampleManagedAnimalIds(snapshot.animals ?? animals);
    return animals.some((a) => !a.deletedAtIso && (isSampleTestingId(a.id) || managed.has(a.id)));
  }, [animals, snapshot.animals]);

  return (
    <div className="space-y-6">
      <SampleHerdTourCard isSampleMode={isActiveSpeciesSampleMode} onNavigate={onNavigate} />

      <FirstRunBackupCard
        snapshot={snapshot}
        backupSyncStatus={state.backupSyncStatus}
        onOpenBackup={() => {
          if (onOpenImportExportHub) onOpenImportExportHub('backup');
          else onNavigate('importExport');
        }}
      />

      {backupDrillReminder}

      <PinnedMemoCard
        speciesProfile={speciesProfile}
        onOpenMemo={() => onNavigate('memo')}
      />

      <SpeciesPulseStrip
        onNavigate={onNavigate}
        onOpenHealthReference={onOpenHealthReference}
        openBinder={openBinder}
        activeGestations={activeGestations}
        openTasksCount={openTasksCount}
        healthWatchCount={healthWatchCount}
        healthWatchOpen={healthWatchOpen}
        onToggleHealthWatch={handleToggleHealthWatch}
        healthWatchPanel={
          healthWatchOpen && HealthWatchCard ? (
            <HealthWatchCard
              species={speciesProfile.name}
              animals={animals}
              todayIso={state.today}
              onOpenAnimal={onOpenAnimal}
              onPinsChange={setHealthWatchCount}
              onClose={() => setHealthWatchOpen(false)}
            />
          ) : healthWatchOpen && !HealthWatchCard && healthWatchLoadFailed ? (
            <p
              role="status"
              aria-live="polite"
              className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-3 text-xs text-[var(--workspace-muted)]"
            >
              Could not load Health Watch right now. Try again when online or reload the page.
            </p>
          ) : null
        }
        feedSummary={feedSummary}
        crmSummary={crmSummary}
        activeData={activeData}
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

      {tidyCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)]">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[var(--workspace-ink)]">
              5-Minute Tidy Check
            </div>
            <p className="text-xs text-[var(--workspace-muted)]">
              {tidyCount} quick {speciesProfile.name.toLowerCase()} record item
              {tidyCount === 1 ? '' : 's'} ready to review inline.
            </p>
          </div>
          <button
            ref={tidyOpenerRef}
            type="button"
            onClick={() => setTidyOpen(true)}
            className="min-h-11 min-w-11 px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Tidy Herd ({tidyCount})</span>
          </button>
        </div>
      )}

      {tidyOpen && healthReport && (
        <HerdTidyWizardModal
          report={healthReport}
          activeSpecies={speciesProfile.name}
          speciesProfile={speciesProfile}
          snapshot={snapshot}
          onSaveAnimalDraft={onSaveAnimalDraft}
          onOpenAnimal={onOpenAnimal}
          onClose={() => {
            setTidyOpen(false);
            queueMicrotask(() => tidyOpenerRef.current?.focus());
          }}
        />
      )}

      {/* Main Reorderable Subunit Blocks */}
      <div className="space-y-3">
        <div className={ROW_BETWEEN_CLASS}>
          <h2 className="font-display text-base sm:text-lg font-semibold">
            {speciesProfile.name} Hub Modules
          </h2>
          <span className="text-xs text-[var(--workspace-muted)]">
            Use ↑ ↓ arrows<span className="hidden sm:inline"> (or drag a block)</span> to sort
          </span>
        </div>

        <DashboardLayoutPresetsBar
          enabledBlockIds={orderedBlockIds}
          activePreset={activeDashboardPreset}
          hiddenEnabledCount={hiddenEnabledCount}
          onApplyPreset={applyDashboardPreset}
          onShowAll={showAllDashboardBlocks}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <SpeciesHubBlockMap
            deps={{ ...hubBlockDeps, orderedBlockIds: visibleBlockIds }}
            blockIds={visibleBlockIds}
          />
        </div>
      </div>

      {/* Dedicated Per-Species Hub Settings at Bottom */}
      {speciesSettingsSection}

      <SpeciesDashboardOverlays deps={overlayDeps} />
    </div>
  );
}
