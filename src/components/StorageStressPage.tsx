/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Admin Storage Stress page: buttons that write fake herd data to find where a small device runs out of room, and a Clear button that removes only the rows this tool made.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin Storage Stress page (`StorageStressPage`): buttons write named amounts of fake herd data
 * into their own species to find where a tight device breaks, and Clear removes only what this tool
 * made. Mounted by `AdminScreen` as a full-page admin-cluster view (no module id or route, imported
 * only by AdminScreen, so it leaves the build when `admin` is hidden — see `storageStressHiding.test.ts`).
 *
 * Safety rules: write only into `STRESS_SPECIES`, its own workspace, and marker rows; refuse and
 * show the count when that species holds a keeper row; take a local backup through the app's
 * rolling-vault path first and refuse when it is unavailable, saying on screen when it finished;
 * never catch a failure silently — name every failure with its numbers. Writes go through
 * `runStorageStressBatch`, the store's one passthrough to the open adapter, so it never opens a
 * second database connection. The run state/loop live in `storageStress/useStorageStressRun`, pure
 * helpers/types beside it, panels under `storageStress/`; this file keeps the order/exact markup.
 */

import { useMemo } from 'react';
import { estimateStorageStressRunBytes } from '../domain/storageStress';
import { FactoryResetPanel } from './FactoryResetPanel';
import { presetTotalRows } from './storageStress/format';
import { useStorageStressRun } from './storageStress/useStorageStressRun';
import { StorageStressHeader } from './storageStress/StorageStressHeader';
import { LastRunPanel } from './storageStress/LastRunPanel';
import { WorkspacePanel } from './storageStress/WorkspacePanel';
import { WriteSetPanel } from './storageStress/WriteSetPanel';
import { RemoveSetPanel } from './storageStress/RemoveSetPanel';
import { ProgressPanel } from './storageStress/ProgressPanel';
import { EdgeReportPanel } from './storageStress/EdgeReportPanel';
import { LastNumbersPanel } from './storageStress/LastNumbersPanel';
import { ClearedPanel } from './storageStress/ClearedPanel';
import { FinishedReportPanel } from './storageStress/FinishedReportPanel';
import { FailurePanel } from './storageStress/FailurePanel';
import { OutsideToolsPanel } from './storageStress/OutsideToolsPanel';
import type { StorageStressStorePort } from './storageStress/types';
import type { StorageStressPageProps } from './storageStress/types';

export type { StorageStressStorePort } from './storageStress/types';

export function StorageStressPage({ onBackToAdmin, store, services }: StorageStressPageProps) {
  const snapshot = store?.snapshot ?? null;
  const deviceLine = useMemo(() => services.storagePort.describeDevice(), [services.storagePort]);
  /** What the Detonate question promises, in the same figures the run and its report use. */
  const detonateRows = presetTotalRows('detonate');
  const detonateNeedsBytes = estimateStorageStressRunBytes('detonate');
  const {
    phase,
    activePreset,
    rowsWritten,
    rowsPlanned,
    elapsedMs,
    report,
    setNumbersDismissed,
    failure,
    refusal,
    backupAt,
    clearedReport,
    clearPlanned,
    clearDone,
    rowsBeforeRun,
    spaceRefusal,
    pendingPress,
    setPendingPress,
    edgeReport,
    lastRun,
    recordRefused,
    busy,
    showLastNumbers,
    promisedPhotoBytes,
    promisedPhotoTextBytes,
    keeperRows,
    blockingKeeperRows,
    edgeBatches,
    edgeEstimateBytes,
    edgeReachable,
    outsideTools,
    handleRun,
    handleFindEdge,
    handleClear,
    handleExport,
    markedCount,
  } = useStorageStressRun(store, deviceLine, services);

  return (
    <section className="space-y-5" aria-labelledby="storage-stress-title">
      <StorageStressHeader onBackToAdmin={onBackToAdmin} />

      {/* A stressed device is exactly where a keeper needs the one clean start: the same shared
          action as the Settings page, never a second wipe. */}
      <FactoryResetPanel snapshot={snapshot} testId="storage-stress-factory-reset" />

      {lastRun ? <LastRunPanel lastRun={lastRun} /> : null}

      <WorkspacePanel
        keeperRows={keeperRows}
        markedCount={markedCount}
        blockingKeeperRows={blockingKeeperRows}
        refusal={refusal}
        spaceRefusal={spaceRefusal}
        recordRefused={recordRefused}
      />

      <WriteSetPanel
        busy={busy}
        blockingKeeperRows={blockingKeeperRows}
        deviceLine={deviceLine}
        pendingPress={pendingPress}
        setPendingPress={setPendingPress}
        handleRun={handleRun}
        handleFindEdge={handleFindEdge}
        handleExport={handleExport}
        detonateRows={detonateRows}
        detonateNeedsBytes={detonateNeedsBytes}
        edgeReachable={edgeReachable}
        edgeBatches={edgeBatches}
        edgeEstimateBytes={edgeEstimateBytes}
        backupAt={backupAt}
      />

      <RemoveSetPanel
        busy={busy}
        markedCount={markedCount}
        pendingPress={pendingPress}
        setPendingPress={setPendingPress}
        handleClear={handleClear}
      />

      {busy ? (
        <ProgressPanel
          phase={phase}
          clearPlanned={clearPlanned}
          clearDone={clearDone}
          elapsedMs={elapsedMs}
          rowsWritten={rowsWritten}
          rowsPlanned={rowsPlanned}
          rowsBeforeRun={rowsBeforeRun}
        />
      ) : null}

      {edgeReport ? (
        <EdgeReportPanel
          edgeReport={edgeReport}
          edgeBatches={edgeBatches}
          markedCount={markedCount}
        />
      ) : null}

      {showLastNumbers ? (
        <LastNumbersPanel
          activePreset={activePreset}
          setNumbersDismissed={setNumbersDismissed}
          rowsWritten={rowsWritten}
          rowsPlanned={rowsPlanned}
          rowsBeforeRun={rowsBeforeRun}
          elapsedMs={elapsedMs}
        />
      ) : null}

      {clearedReport ? <ClearedPanel clearedReport={clearedReport} /> : null}

      {report ? (
        <FinishedReportPanel
          report={report}
          deviceLine={deviceLine}
          promisedPhotoBytes={promisedPhotoBytes}
          promisedPhotoTextBytes={promisedPhotoTextBytes}
        />
      ) : null}

      {failure ? <FailurePanel failure={failure} /> : null}

      <OutsideToolsPanel outsideTools={outsideTools} />
    </section>
  );
}
