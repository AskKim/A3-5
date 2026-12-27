/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Admin Storage Stress page. Four buttons write named amounts of fake herd
 * data into their own species so the owner can find where a tight device breaks, one Detonate button
 * does it in one go, and Clear removes exactly what this tool made.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin Storage Stress page (`StorageStressPage`).
 *
 * Mounted by `AdminScreen` as a full-page view inside the admin cluster, like
 * `LostAndFoundPage` and `HumanAttentionRegisterPage`: it costs no module id and no route, it is
 * imported only by `AdminScreen`, and it therefore leaves the build when `admin` is hidden (the
 * admin route screen is stubbed whole). `src/app/__tests__/storageStressHiding.test.ts` holds that
 * line.
 *
 * The page is the only importer of `@domain/storageStress`, so nothing is generated at boot, on a
 * timer, or in the sample-data path.
 *
 * Safety rules this file must keep:
 * - It writes only into `STRESS_SPECIES`, its own workspace, and only rows carrying the marker.
 * - Before writing it refuses when that species already holds a keeper row, and shows the count.
 * - Before writing it takes a local backup through the app's own rolling-vault path, and refuses
 *   when that path is unavailable. It says on screen when the backup finished.
 * - It never catches a failure silently: every failure is named and shown with its numbers.
 *
 * Writes go through `runStorageStressBatch`, the store's one passthrough to the open adapter, so the
 * page never opens a second database connection.
 *
 * The page is a composition: the run state and the run loop live in
 * `storageStress/useStorageStressRun`, the pure helpers and types sit beside it, and each panel
 * lives in its own file under `storageStress/`. This file keeps the order and the exact markup.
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
