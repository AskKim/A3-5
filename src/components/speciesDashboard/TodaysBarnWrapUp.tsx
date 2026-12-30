/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A calm "Today's Wrap-Up" button that opens a read-only sheet of what was
 * logged today in the barn, and one Back Up Now button to save a full backup file.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WO-84 dashboard card/sheet. Opening the sheet never writes data: the counts come from the pure
 * `buildDailyBarnWrapUp` helper over the streams the dashboard already holds. Back Up Now reuses
 * `saveBackupNowAction` (`src/app/backupNowAction.ts`) and records the export on the store.
 */

import { useId, useMemo, useState } from 'react';
import { CalendarCheck, Download } from 'lucide-react';
import { saveBackupNowAction } from '../../app/backupNowAction';
import {
  buildDailyBarnWrapUp,
  type BarnWrapUpGroup,
} from '../../domain/dailyBarnWrapUp';
import type {
  Animal,
  BreedingRecord,
  CareLog,
  WorkspaceSnapshot,
  WorkspaceTask,
} from '../../domain/models';
import type { SpeciesDashboardStoreProps } from '../speciesDashboardStoreProps';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogShell } from '../DialogShell';

const CARD_CLASS =
  'flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-3.5';
const BUTTON_CLASS =
  'min-h-11 min-w-11 px-4 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-[var(--workspace-ink)] text-xs font-semibold inline-flex items-center gap-1.5';
const PRIMARY_BUTTON_CLASS =
  'min-h-11 min-w-11 px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60';
const PANEL_CLASS =
  'w-full max-w-lg max-h-[85vh] overflow-y-auto space-y-4 rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4';
const GROUP_HEADING_CLASS =
  'text-xs font-semibold uppercase tracking-wide text-[var(--workspace-muted)]';

interface TodaysBarnWrapUpProps {
  todayIso: string;
  activeData: {
    animals: Animal[];
    tasks: WorkspaceTask[];
    breedings: BreedingRecord[];
    careLogs: CareLog[];
  };
  snapshot: WorkspaceSnapshot;
  store: Pick<
    SpeciesDashboardStoreProps['store'],
    'hydrateSnapshotForExport' | 'recordBackupExport'
  >;
}

function WrapUpGroupBlock({
  title,
  group,
  emptyText,
}: {
  title: string;
  group: BarnWrapUpGroup;
  emptyText: string;
}) {
  return (
    <section className="space-y-1">
      <h3 className={GROUP_HEADING_CLASS}>
        {title} · {group.count}
      </h3>
      {group.items.length === 0 ? (
        <p className="text-xs text-[var(--workspace-muted)]">{emptyText}</p>
      ) : (
        <ul className="list-disc pl-5 text-sm text-[var(--workspace-ink)] space-y-0.5">
          {group.items.map((item, index) => (
            <li key={`${item}-${index}`}>{item}</li>
          ))}
          {group.overflowCount > 0 && (
            <li className="text-[var(--workspace-muted)]">+{group.overflowCount} more</li>
          )}
        </ul>
      )}
    </section>
  );
}

export function TodaysBarnWrapUp({
  todayIso,
  activeData,
  snapshot,
  store,
}: TodaysBarnWrapUpProps) {
  const [open, setOpen] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupMessage, setBackupMessage] = useState('');
  const [backupError, setBackupError] = useState('');
  const headingId = useId();

  const wrapUp = useMemo(() => {
    const weightLogs = activeData.careLogs.filter(
      (log) => log.type === 'Weight Check' && log.weightGrams > 0
    );
    const careEntries = activeData.careLogs.filter((log) => log.type !== 'Weight Check');
    return buildDailyBarnWrapUp({
      todayIso,
      animals: activeData.animals,
      tasks: activeData.tasks,
      breedings: activeData.breedings,
      careEntries,
      weightLogs,
    });
  }, [todayIso, activeData.animals, activeData.tasks, activeData.breedings, activeData.careLogs]);

  const closeSheet = () => {
    setOpen(false);
    setBackupError('');
  };

  const dialogRef = useAccessibleDialog({
    isOpen: open,
    onClose: closeSheet,
  });

  const handleBackupNow = async () => {
    if (backupBusy) return;
    setBackupBusy(true);
    setBackupError('');
    setBackupMessage('');
    try {
      const hydrateSnapshotForExport = store.hydrateSnapshotForExport;
      const result = await saveBackupNowAction({
        liveSnapshot: snapshot,
        hydrateSnapshotForExport: hydrateSnapshotForExport
          ? () => hydrateSnapshotForExport(snapshot)
          : undefined,
      });
      await store.recordBackupExport?.('json', result.filename);
      setBackupMessage(
        `Saved ${result.filename} (${result.animals} animal${result.animals === 1 ? '' : 's'}).`
      );
    } catch (err: unknown) {
      // The sheet shows this failure in its alert line; no backup file was written.
      setBackupError(err instanceof Error && err.message ? err.message : 'Could not save a backup.');
    } finally {
      setBackupBusy(false);
    }
  };

  return (
    <>
      <div className={CARD_CLASS}>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[var(--workspace-ink)]">End of day</p>
          <p className="text-xs text-[var(--workspace-muted)]">
            {wrapUp.isEmpty
              ? 'Quiet day in the barn.'
              : `${wrapUp.totalLogged} logged today, ${wrapUp.slippedTasks.count} slipped.`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className={BUTTON_CLASS}
        >
          <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Today&apos;s Wrap-Up</span>
        </button>
      </div>

      {open && (
        <DialogShell
          dialogRef={dialogRef}
          ariaLabelledBy={headingId}
          onBackdropDismiss={closeSheet}
          className="fixed inset-0 z-(--z-modal) flex items-end sm:items-center justify-center bg-black/60 p-3"
        >
          <div className={PANEL_CLASS}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 id={headingId} className="font-display text-lg font-semibold text-[var(--workspace-ink)]">
                  Today&apos;s Barn Wrap-Up
                </h2>
                <p className="text-xs text-[var(--workspace-muted)]">{wrapUp.todayIso}</p>
              </div>
              <button type="button" onClick={closeSheet} className={BUTTON_CLASS}>
                Close
              </button>
            </div>

            {wrapUp.isEmpty ? (
              <p className="text-sm text-[var(--workspace-ink)]">Quiet day in the barn.</p>
            ) : (
              <>
                <WrapUpGroupBlock
                  title="Weights"
                  group={wrapUp.weights}
                  emptyText="No weights logged today."
                />
                <WrapUpGroupBlock
                  title="Chores completed"
                  group={wrapUp.tasksCompleted}
                  emptyText="No chores completed today."
                />
                <WrapUpGroupBlock
                  title="Breedings & births"
                  group={wrapUp.breedingsBirths}
                  emptyText="No breedings or births logged today."
                />
                <WrapUpGroupBlock
                  title="Care & treatments"
                  group={wrapUp.treatments}
                  emptyText="No care entries logged today."
                />
              </>
            )}

            <WrapUpGroupBlock
              title="Slipped / overdue chores"
              group={wrapUp.slippedTasks}
              emptyText="Nothing has slipped."
            />

            <div className="space-y-2 border-t border-[var(--workspace-border)] pt-3">
              <button
                type="button"
                onClick={() => void handleBackupNow()}
                disabled={backupBusy}
                aria-busy={backupBusy}
                className={PRIMARY_BUTTON_CLASS}
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{backupBusy ? 'Backing Up…' : 'Back Up Now'}</span>
              </button>
              {backupError && <p role="alert" className="text-xs text-[var(--workspace-ink)]">{backupError}</p>}
              {backupMessage && (
                <p role="status" aria-live="polite" className="text-xs text-[var(--workspace-ink)]">
                  {backupMessage}
                </p>
              )}
            </div>
          </div>
        </DialogShell>
      )}
    </>
  );
}
