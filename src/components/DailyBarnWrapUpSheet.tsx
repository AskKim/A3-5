/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The calm "Today's Wrap-Up" sheet: what was logged today, what slipped to
 * tomorrow, and one Back Up Now button. Opening it changes nothing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WO-84 lazy sheet. Loaded on demand by `TodaysWrapUpLauncher` through dynamic `import()` and kept
 * out of the service-worker precache in vite.config.ts. The summary is built read-only from the
 * species data already on the dashboard; the one button calls the existing `saveBackupNowAction`.
 * Escape closes the dialog and focus returns to the opener button.
 */
import { useId, useMemo, useState } from 'react';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { saveBackupNowAction } from '../app/backupNowAction';
import {
  buildDailyBarnWrapUp,
  type DailyBarnWrapUpGroup,
} from '../domain/dailyBarnWrapUp';
import type { SpeciesDashboardState } from './speciesDashboard/useSpeciesDashboardState';
import { MorningBarnBriefingCard } from './MorningBarnBriefingCard';

export interface DailyBarnWrapUpSheetProps {
  state: SpeciesDashboardState;
  onClose: () => void;
}

function WrapUpGroupBlock({
  label,
  group,
  emptyText,
}: {
  label: string;
  group: DailyBarnWrapUpGroup;
  emptyText: string;
}) {
  return (
    <section className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-1">
      <h3 className="text-sm font-semibold text-[var(--workspace-ink)] flex items-center justify-between gap-2">
        <span>{label}</span>
        <span className="text-xs text-[var(--workspace-muted)]">{group.count}</span>
      </h3>
      {group.count === 0 ? (
        <p className="text-xs text-[var(--workspace-muted)]">{emptyText}</p>
      ) : (
        <>
          <ul className="list-disc pl-5 text-xs text-[var(--workspace-ink)] space-y-0.5">
            {group.items.map((item, index) => (
              <li key={`${item}-${index}`}>{item}</li>
            ))}
          </ul>
          {group.moreCount > 0 && (
            <p className="text-xs text-[var(--workspace-muted)]">+{group.moreCount} more</p>
          )}
        </>
      )}
    </section>
  );
}

export default function DailyBarnWrapUpSheet({
  state,
  onClose,
}: DailyBarnWrapUpSheetProps) {
  const { today: todayIso, activeData, snapshot: liveSnapshot, store } = state;
  const { animals, tasks, breedings, careLogs } = activeData;
  const titleId = useId();
  const dialogRef = useAccessibleDialog<HTMLDivElement>({ isOpen: true, onClose });
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupStatus, setBackupStatus] = useState('');
  const [backupError, setBackupError] = useState('');

  const wrapUp = useMemo(
    () =>
      buildDailyBarnWrapUp({
        todayIso,
        animals,
        tasks,
        breedings,
        careEntries: careLogs,
        weightLogs: careLogs.filter((log) => log.type === 'Weight Check'),
      }),
    [todayIso, animals, tasks, breedings, careLogs]
  );

  const handleBackupNow = async () => {
    if (backupBusy) return;
    setBackupBusy(true);
    setBackupError('');
    setBackupStatus('');
    try {
      const result = await saveBackupNowAction({
        liveSnapshot,
        hydrateSnapshotForExport: () => store.hydrateSnapshotForExport(liveSnapshot),
      });
      setBackupStatus(
        `Saved ${result.filename} (${result.animals} animal${result.animals === 1 ? '' : 's'}).`
      );
    } catch (error) {
      // The failure is shown to the keeper in this sheet's error line.
      setBackupError(
        error instanceof Error && error.message
          ? error.message
          : 'Could not save a workspace backup.'
      );
    } finally {
      setBackupBusy(false);
    }
  };

  const { weights, tasksCompleted, breedings: breedingGroup, treatments } = wrapUp.loggedToday;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-ink)] p-4 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h2 id={titleId} className="font-display text-lg font-semibold">
              Today's Wrap-Up
            </h2>
            <p className="text-xs text-[var(--workspace-muted)]">
              A calm look at what was logged today and what slipped to tomorrow.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Today's Wrap-Up"
            className="min-h-11 min-w-11 px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-semibold shrink-0"
          >
            Close
          </button>
        </div>

        <MorningBarnBriefingCard
          todayIso={todayIso}
          speciesProfile={activeData.speciesProfile}
          animals={animals}
          tasks={tasks}
          breedings={breedings}
          careLogs={careLogs}
          snapshot={liveSnapshot}
        />

        {wrapUp.isQuietDay ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3">
            <p className="text-sm text-[var(--workspace-muted)]">
              Quiet day in the barn. Close this sheet, then add or open an animal in Herd to log today's care.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 min-w-11 px-3 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold"
            >
              Close
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <WrapUpGroupBlock
              label="Weights"
              group={weights}
              emptyText="No weights logged today."
            />
            <WrapUpGroupBlock
              label="Tasks completed"
              group={tasksCompleted}
              emptyText="No tasks completed today."
            />
            <WrapUpGroupBlock
              label="Breedings & births"
              group={breedingGroup}
              emptyText="No breedings or births today."
            />
            <WrapUpGroupBlock
              label="Treatments"
              group={treatments}
              emptyText="No treatments logged today."
            />
          </div>
        )}

        <WrapUpGroupBlock
          label="Slipped to tomorrow"
          group={wrapUp.slippedToTomorrow}
          emptyText="Nothing slipped to tomorrow."
        />

        <section className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[var(--workspace-ink)]">Save a backup</h3>
              <p className="text-xs text-[var(--workspace-muted)]">
                One press saves a full backup file on this device.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleBackupNow()}
              disabled={backupBusy}
              className="min-h-11 min-w-11 px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
            >
              {backupBusy ? 'Backing Up…' : 'Back Up Now'}
            </button>
          </div>
          {backupStatus && (
            <p
              role="status"
              aria-live="polite"
              className="text-xs font-medium text-[var(--workspace-ink)]"
            >
              {backupStatus}
            </p>
          )}
          {backupError && (
            <p role="alert" className="text-xs font-medium text-[var(--workspace-terracotta)]">
              {backupError}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
