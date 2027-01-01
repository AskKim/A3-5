/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Storage Stress run state and its run loop: fixed-size write, growing edge run, Clear, Export, timer and run record.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved out of `src/components/StorageStressPage.tsx` (R10(a)); state, hooks, dependency arrays, phases and messages are unchanged.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  STORAGE_STRESS_GROWTH,
  buildStorageStressDataset,
  buildStorageStressGrowthDataset,
  classifyStorageStressFailure,
  countKeeperRowsBlockingStorageStress,
  countKeeperRowsInStressWorkspace,
  describeStorageStressSpaceRefusal,
  estimateStorageStressGrowthBytes,
  estimateStorageStressRunBytes,
  isStorageStressSpeciesProfile,
  selectStorageStressIds,
  storageStressGrowthBatches,
  storageStressGrowthCapReason,
  storageStressGrowthTotalRows,
  type StorageStressFailure,
  type StorageStressGrowthBatch,
  type StorageStressGrowthCapReason,
  type StorageStressPresetId,
  type StorageStressRowSet,
} from '@domain/storageStress';
import type {
  AdminStorageStressAdapterPort,
  AdminStorageStressServices,
} from '../../domain/adminPluginTypes';
import { exportWorkspaceBackupJson } from '@domain/syncAndExports';
import { downloadTextFile } from '@utils/webFileActions';
import { formatLocalTime } from '../../domain/localeFormatter';
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  NO_LOCAL_BACKUP_STORE_MESSAGE,
  presetPhotoBytes,
  presetPhotoTextBytes,
  presetTotalRows,
  yieldToUi,
} from './format';
import { HEARTBEAT_MS, RUN_STALL_MS, readLastRunRecord, writeLastRunRecord } from './lastRunRecord';
import { readOutsideTools } from './outsideTools';
import { gatherStressProfileIds, gatherStressRows } from './stressRows';
import type {
  ClearedReport,
  EdgeReport,
  FailureReport,
  LastRunRecord,
  RunLabel,
  RunPhase,
  RunReport,
  StorageStressStorePort,
} from './types';

export function useStorageStressRun(
  store: StorageStressStorePort,
  deviceLine: string,
  services: AdminStorageStressServices
) {
  const {
    storagePort,
    getAdapter,
    run,
    getLocalStorage,
    outsideToolsRaw,
  } = services;
  const snapshot = store?.snapshot ?? null;
  const mountedRef = useRef(true);
  const lastDatasetRef = useRef<StorageStressRowSet | null>(null);
  /** Every batch a growth run wrote, so Clear names rows the snapshot never showed. */
  const edgeDatasetsRef = useRef<StorageStressRowSet[]>([]);
  const [phase, setPhase] = useState<RunPhase>('idle');
  const [activePreset, setActivePreset] = useState<StorageStressPresetId | null>(null);
  const [rowsWritten, setRowsWritten] = useState(0);
  const [rowsPlanned, setRowsPlanned] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [report, setReport] = useState<RunReport | null>(null);
  /** Only the keeper's own Dismiss removes the last numbers after a run. */
  const [numbersDismissed, setNumbersDismissed] = useState(false);
  const [failure, setFailure] = useState<FailureReport | null>(null);
  const [refusal, setRefusal] = useState<{ count: number } | null>(null);
  const [backupAt, setBackupAt] = useState<string | null>(null);
  const [clearedReport, setClearedReport] = useState<{
    rows: number;
    elapsedMs: number;
    /** Signed change in the browser's whole-site estimate (`usageAfter - usageBefore`), or `null`. */
    estimateChangeBytes: number | null;
  } | null>(null);
  /** Rows Clear is removing and how many are left, so the panel counts down. */
  const [clearPlanned, setClearPlanned] = useState(0);
  const [clearDone, setClearDone] = useState(0);
  const [rowsBeforeRun, setRowsBeforeRun] = useState(0);
  /** The one sentence a run says when the device cannot hold it. */
  const [spaceRefusal, setSpaceRefusal] = useState<string | null>(null);
  /** The destructive press waiting for a yes. `null` means no question is open. */
  const [pendingPress, setPendingPress] = useState<'detonate' | 'clear' | 'edge' | null>(null);
  /** What the growing run found: the rows and bytes at the refusal, or at its own stop. */
  const [edgeReport, setEdgeReport] = useState<EdgeReport | null>(null);
  const [lastRun, setLastRun] = useState<LastRunRecord | null>(() => readLastRunRecord(getLocalStorage));
  const [recordRefused, setRecordRefused] = useState(false);
  const rowsWrittenRef = useRef(0);
  const lastHeartbeatRef = useRef(0);
  const lastProgressAtRef = useRef(0);
  const recordBaseRef = useRef<{
    deviceLine: string;
    presetId: RunLabel;
    startedAtIso: string;
  } | null>(null);

  const busy = phase !== 'idle' && phase !== 'done' && phase !== 'failed';

  /**
   * The live counter and its time stay on screen after a run ends, so the keeper can write the
   * figure down or compare it with another phone. A finished panel may scroll away; these numbers
   * do not disappear on their own.
   */
  const showLastNumbers =
    !busy && !numbersDismissed && rowsPlanned > 0 && (report !== null || failure !== null);
  const promisedPhotoBytes = report ? presetPhotoBytes(report.presetId) : null;
  const promisedPhotoTextBytes = report ? presetPhotoTextBytes(report.presetId) : null;

  /**
   * The one open adapter, or a named refusal. Never a silent no-op. The handle comes from the page's
   * own port, which reads the registry the store publishes: no store key, no second connection.
   */
  const requireAdapter = useCallback((): AdminStorageStressAdapterPort => {
    const adapter = getAdapter();
    if (!adapter) throw new Error('The local database is not open.');
    return adapter;
  }, [getAdapter]);
  const startedAtRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current !== null) clearInterval(timerRef.current);
    };
  }, []);

  const keeperRows = useMemo(
    () => countKeeperRowsInStressWorkspace(snapshot),
    [snapshot]
  );
  /** Keeper rows in the stress species or using its reserved id shapes: every write is refused. */
  const blockingKeeperRows = useMemo(
    () => countKeeperRowsBlockingStorageStress(snapshot),
    [snapshot]
  );

  const snapshotMarkedCount = useMemo(() => {
    const ids = selectStorageStressIds(snapshot);
    return ids.animalIds.length + ids.breedingIds.length + ids.photoIds.length + ids.profileIds.length;
  }, [snapshot]);

  /** The growing sizes and their total, so the question before the press carries real figures. */
  const edgeBatches = useMemo(() => storageStressGrowthBatches(), []);
  const edgeEstimateBytes = useMemo(() => estimateStorageStressGrowthBytes(edgeBatches), [edgeBatches]);
  /** The batches the row cap allows the question to promise, and the last animal count in them. */
  const edgeReachable = useMemo(() => {
    let rows = 0;
    let count = 0;
    let lastAnimals = 0;
    for (const batch of edgeBatches) {
      if (rows + batch.rows > STORAGE_STRESS_GROWTH.capRows) break;
      rows += batch.rows;
      count += 1;
      lastAnimals = batch.animals;
    }
    return { rows, count, lastAnimals };
  }, [edgeBatches]);

  const outsideTools = useMemo(
    () => readOutsideTools(outsideToolsRaw),
    [outsideToolsRaw]
  );

  /**
   * Writes the run record again: synchronously, so a run that kills the tab leaves its own last
   * heartbeat behind. `endedAs` closes the record instead of leaving it open.
   */
  const persistRun = useCallback((endedAs: 'finished' | 'failed' | null) => {
    const base = recordBaseRef.current;
    if (!base) return;
    const nowIso = new Date().toISOString();
    writeLastRunRecord({
      schema: 1,
      deviceLine: base.deviceLine,
      presetId: base.presetId,
      startedAtIso: base.startedAtIso,
      heartbeatAtIso: nowIso,
      rowsWritten: rowsWrittenRef.current,
      elapsedMs: Math.max(0, performance.now() - startedAtRef.current),
      endedAtIso: endedAs === null ? null : nowIso,
      endedAs,
    }, getLocalStorage);
  }, [getLocalStorage]);

  const startTimer = useCallback(() => {
    startedAtRef.current = performance.now();
    lastHeartbeatRef.current = startedAtRef.current;
    lastProgressAtRef.current = startedAtRef.current;
    setElapsedMs(0);
    if (timerRef.current !== null) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      if (!mountedRef.current) return;
      const now = performance.now();
      setElapsedMs(now - startedAtRef.current);
      if (now - lastHeartbeatRef.current >= HEARTBEAT_MS) {
        lastHeartbeatRef.current = now;
        persistRun(null);
      }
      if (now - lastProgressAtRef.current >= RUN_STALL_MS) {
        // The device stopped answering. Stop spinning, keep what was written, and say so.
        if (timerRef.current !== null) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        persistRun('failed');
        const stalledMs = Math.max(0, now - startedAtRef.current);
        setElapsedMs(stalledMs);
        setFailure({
          kind: 'write',
          message: `The device stopped responding for ${Math.round(RUN_STALL_MS / 60_000)} minutes, so this run was stopped. The rows it wrote are kept; Clear removes them.`,
          rows: rowsWrittenRef.current,
          presetId: recordBaseRef.current?.presetId ?? 'small',
          elapsedMs: stalledMs,
        });
        setPhase('failed');
      }
    }, 200);
  }, [persistRun]);

  const stopTimer = useCallback((finalMs: number) => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setElapsedMs(finalMs);
  }, []);

  const readStorageEstimate = useCallback(
    () => storagePort.readUsageBytes(),
    []
  );

  const handleRun = useCallback(
    async (presetId: StorageStressPresetId) => {
      if (busy) return;
      setPendingPress(null);
      const dataset = buildStorageStressDataset(presetId);
      if (!dataset) return;

      const keeper = countKeeperRowsBlockingStorageStress(snapshot);
      if (keeper > 0) {
        setRefusal({ count: keeper });
        setFailure(null);
        setReport(null);
        return;
      }
      // Fail fast, in words, before the disk is full: one sentence with the free space, the space
      // needed and the two ways forward. Nothing is written, not even the run record.
      const neededBytes = estimateStorageStressRunBytes(presetId);
      const storageEstimate = await storagePort.readStorageEstimate().catch(
        () => null
      );
      if (storageEstimate) {
        const freeBytes = Math.max(0, storageEstimate.quotaBytes - storageEstimate.usageBytes);
        if (freeBytes < neededBytes) {
          setSpaceRefusal(describeStorageStressSpaceRefusal({ freeBytes, neededBytes }));
          setFailure(null);
          setReport(null);
          setPhase('idle');
          return;
        }
      }
      setSpaceRefusal(null);

      // The record goes down before anything else, so a run that kills the tab still names itself.
      const startedAtIso = new Date().toISOString();
      recordBaseRef.current = { deviceLine, presetId, startedAtIso };
      rowsWrittenRef.current = 0;
      const recorded = writeLastRunRecord({
        schema: 1,
        deviceLine,
        presetId,
        startedAtIso,
        heartbeatAtIso: startedAtIso,
        rowsWritten: 0,
        elapsedMs: 0,
        endedAtIso: null,
        endedAs: null,
      }, getLocalStorage);
      if (!recorded) {
        recordBaseRef.current = null;
        setRecordRefused(true);
        setPhase('idle');
        return;
      }

      setRecordRefused(false);
      setLastRun(null);
      setRefusal(null);
      setFailure(null);
      setReport(null);
      setClearedReport(null);
      setEdgeReport(null);
      edgeDatasetsRef.current = [];
      setBackupAt(null);
      setNumbersDismissed(false);
      setActivePreset(presetId);
      setRowsWritten(0);
      setRowsPlanned(presetTotalRows(presetId));
      // Rows already in the set are not rows this run wrote; the progress line names both.
      setRowsBeforeRun(snapshotMarkedCount);
      setClearPlanned(0);
      setClearDone(0);
      setPhase('backup');
      startTimer();

      let written = 0;
      let lastProgress = 0;
      try {
        if (!storagePort.hasLocalBackupStore()) {
          throw new Error(
            NO_LOCAL_BACKUP_STORE_MESSAGE
          );
        }
        if (snapshot) {
          await storagePort.saveRollingBackup(snapshot);
        }
        if (!mountedRef.current) return;
        setBackupAt(formatLocalTime(new Date()));

        setPhase('building');
        await yieldToUi();

        setPhase('writing');
        const adapter = requireAdapter();
        // Only the rows count from here: the pre-run backup is not part of what this set cost.
        storagePort.resetRunBytesWritten();
        written = await run.writeRun(adapter, dataset, (done) => {
          lastProgress = done;
          rowsWrittenRef.current = done;
          lastProgressAtRef.current = performance.now();
          if (mountedRef.current) setRowsWritten(done);
        });
        lastDatasetRef.current = dataset;

        setPhase('estimate');
        const bytesOnDisk = await readStorageEstimate();
        const bytesWritten = storagePort.readRunBytesWritten();
        const elapsed = performance.now() - startedAtRef.current;
        persistRun('finished');
        if (!mountedRef.current) return;
        stopTimer(elapsed);
        setReport({
          presetId,
          rows: written,
          elapsedMs: elapsed,
          bytesOnDisk,
          estimateUnsupported: bytesOnDisk === null,
          bytesWritten,
          rowsAlreadyOnDisk: snapshotMarkedCount,
        });
        setPhase('done');
      } catch (error) {
        // Not silent: the failure is named on screen and closed in the run record.
        const named = classifyStorageStressFailure(error);
        const elapsed = performance.now() - startedAtRef.current;
        persistRun('failed');
        if (!mountedRef.current) return;
        // The phase always settles. A failure that returned early left the page busy for ever:
        // the bar full, the counter frozen and every button greyed with no message.
        stopTimer(elapsed);
        // Only the tables that were saved stay marked, so Clear never names unwritten rows.
        lastDatasetRef.current = run.rowSetWritten(dataset, lastProgress);
        setRowsWritten(lastProgress);
        setFailure({
          kind: named.kind,
          message: named.message,
          rows: lastProgress,
          presetId,
          elapsedMs: elapsed,
        });
        setPhase('failed');
      }
    },
    [
      busy,
      deviceLine,
      persistRun,
      readStorageEstimate,
      requireAdapter,
      snapshot,
      snapshotMarkedCount,
      startTimer,
      store,
      stopTimer,
    ]
  );

  /**
   * Writes growing batches until this browser refuses, then stops and names what it had written.
   *
   * There is no free-space refusal here, on purpose: the refusal is the measurement, so refusing
   * before it happens would answer the wrong question. The pre-run backup, the keeper-row refusal
   * and the run record work exactly as they do for a fixed size, so a run that kills the tab still
   * says what it was doing.
   */
  const handleFindEdge = useCallback(async () => {
    if (busy) return;
    setPendingPress(null);

    const keeper = countKeeperRowsBlockingStorageStress(snapshot);
    if (keeper > 0) {
      setRefusal({ count: keeper });
      setFailure(null);
      setReport(null);
      return;
    }

    const batches = storageStressGrowthBatches();
    const startedAtIso = new Date().toISOString();
    recordBaseRef.current = { deviceLine, presetId: 'edge', startedAtIso };
    rowsWrittenRef.current = 0;
    const recorded = writeLastRunRecord({
      schema: 1,
      deviceLine,
      presetId: 'edge',
      startedAtIso,
      heartbeatAtIso: startedAtIso,
      rowsWritten: 0,
      elapsedMs: 0,
      endedAtIso: null,
      endedAs: null,
    }, getLocalStorage);
    if (!recorded) {
      recordBaseRef.current = null;
      setRecordRefused(true);
      setPhase('idle');
      return;
    }

    setRecordRefused(false);
    setLastRun(null);
    setRefusal(null);
    setFailure(null);
    setReport(null);
    setClearedReport(null);
    setEdgeReport(null);
    setSpaceRefusal(null);
    setBackupAt(null);
    setNumbersDismissed(false);
    setActivePreset(null);
    lastDatasetRef.current = null;
    edgeDatasetsRef.current = [];
    setRowsWritten(0);
    setRowsPlanned(storageStressGrowthTotalRows());
    setRowsBeforeRun(snapshotMarkedCount);
    setClearPlanned(0);
    setClearDone(0);
    setPhase('backup');
    startTimer();

    let written = 0;
    let batchesDone = 0;
    let refused: StorageStressFailure | null = null;
    let refusedBatch: StorageStressGrowthBatch | null = null;
    let capReason: StorageStressGrowthCapReason = null;

    try {
      if (!storagePort.hasLocalBackupStore()) {
        throw new Error(
          NO_LOCAL_BACKUP_STORE_MESSAGE
        );
      }
      if (snapshot) {
        await storagePort.saveRollingBackup(snapshot);
      }
      if (!mountedRef.current) return;
      setBackupAt(formatLocalTime(new Date()));

      const adapter = requireAdapter();
      storagePort.resetRunBytesWritten();
      setPhase('writing');
      for (const batch of batches) {
        if (!mountedRef.current) return;
        // Stop before a batch that would pass the row cap or after the run's own byte count has
        // reached its cap. Re-check both before every batch so the cap is a stated limit, not a
        // surprise after one more huge write.
        const beforeCap = storageStressGrowthCapReason({
          rowsWritten: written,
          bytesWritten: storagePort.readRunBytesWritten(),
          nextBatchRows: batch.rows,
        });
        if (beforeCap) {
          capReason = beforeCap;
          break;
        }
        // The browser paints between batches, so a long run never looks like a hang.
        await yieldToUi();
        const dataset = buildStorageStressGrowthDataset(batch);
        let batchDone = 0;
        try {
          const rowsThisBatch = await run.writeRun(adapter, dataset, (done) => {
            batchDone = done;
            rowsWrittenRef.current = written + done;
            lastProgressAtRef.current = performance.now();
            if (mountedRef.current) setRowsWritten(written + done);
          });
          edgeDatasetsRef.current = [...edgeDatasetsRef.current, dataset];
          written += rowsThisBatch;
          batchesDone += 1;
          lastProgressAtRef.current = performance.now();
        } catch (error) {
          // The refusal is the answer: keep the tables this batch already saved and stop growing.
          // The tables it did not save are never marked, counted or named by Clear.
          const partial = run.rowSetWritten(dataset, batchDone);
          if (partial) edgeDatasetsRef.current = [...edgeDatasetsRef.current, partial];
          refused = classifyStorageStressFailure(error);
          refusedBatch = batch;
          break;
        }
        const afterCap = storageStressGrowthCapReason({
          rowsWritten: written,
          bytesWritten: storagePort.readRunBytesWritten(),
        });
        if (afterCap) {
          capReason = afterCap;
          break;
        }
      }

      if (!mountedRef.current) return;
      setPhase('estimate');
      const bytesOnDisk = await readStorageEstimate();
      const bytesWritten = storagePort.readRunBytesWritten();
      const elapsed = performance.now() - startedAtRef.current;
      // A cap stop is a normal end, not a failure; only a real refusal is recorded as failed.
      persistRun(refused ? 'failed' : 'finished');
      if (!mountedRef.current) return;
      stopTimer(elapsed);
      setRowsWritten(written);
      setEdgeReport({
        rows: refused
          ? edgeDatasetsRef.current.reduce(
              (sum, dataset) =>
                sum +
                dataset.animals.length +
                dataset.breedings.length +
                dataset.photos.length,
              edgeDatasetsRef.current.length ? 1 : 0
            )
          : written,
        bytesWritten,
        bytesOnDisk,
        elapsedMs: elapsed,
        batchesDone,
        refusedBatch,
        refusalKind: refused ? refused.kind : null,
        refusalMessage: refused ? refused.message : null,
        capReason,
      });
      setPhase(refused ? 'failed' : 'done');
    } catch (error) {
      // A refusal before the loop (no backup store, no adapter) is named like any other failure.
      const named = classifyStorageStressFailure(error);
      const elapsed = performance.now() - startedAtRef.current;
      persistRun('failed');
      if (!mountedRef.current) return;
      stopTimer(elapsed);
      setFailure({
        kind: named.kind,
        message: named.message,
        rows: written,
        presetId: 'edge',
        elapsedMs: elapsed,
      });
      setPhase('failed');
    }
  }, [
    busy,
    deviceLine,
    persistRun,
    readStorageEstimate,
    requireAdapter,
    snapshot,
    snapshotMarkedCount,
    startTimer,
    stopTimer,
  ]);

  const handleClear = useCallback(async () => {
    if (busy) return;
    setPendingPress(null);
    setFailure(null);
    setReport(null);
    setClearedReport(null);
    setEdgeReport(null);
    setRefusal(null);
    setNumbersDismissed(false);
    const merged = gatherStressRows(snapshot, lastDatasetRef.current, edgeDatasetsRef.current);
    const profileIds = gatherStressProfileIds(
      snapshot,
      lastDatasetRef.current,
      edgeDatasetsRef.current
    );
    if (
      merged.animals.length === 0 &&
      merged.breedings.length === 0 &&
      merged.photos.length === 0 &&
      profileIds.length === 0
    ) {
      return;
    }
    const totalRows =
      merged.animals.length + merged.breedings.length + merged.photos.length + profileIds.length;
    const usageBefore = await storagePort.readUsageBytes().catch(() => null);
    setSpaceRefusal(null);
    setClearPlanned(totalRows);
    setClearDone(0);
    setPhase('removing');
    startTimer();
    let removedSoFar = 0;
    try {
      const adapter = requireAdapter();
      const removed = await run.removeRun(
      adapter,
        {
          animalIds: merged.animals.map((row) => row.id),
          breedingIds: merged.breedings.map((row) => row.id),
          photoIds: merged.photos.map((row) => row.id),
          profileIds,
        },
        (done) => {
          removedSoFar = done;
          lastProgressAtRef.current = performance.now();
          if (mountedRef.current) setClearDone(done);
        }
      );
      lastDatasetRef.current = null;
      edgeDatasetsRef.current = [];
      // The app keeps a second, whole-workspace copy as the JSON fallback mirror, photo text
      // included. Deleting the marked rows leaves its bytes on disk, which is why Clear freed so
      // little; the mirror is regenerated on the next write, so it can go.
      await storagePort.releaseStressCopies().catch(() => undefined);
      const usageAfter = await storagePort.readUsageBytes().catch(() => null);
      // Signed on purpose: the whole-site estimate can stay flat or rise while rows are deleted,
      // because the SQLite image keeps its size until later writes reuse the freed pages.
      const estimateChangeBytes =
        usageBefore !== null && usageAfter !== null ? usageAfter - usageBefore : null;
      const elapsed = performance.now() - startedAtRef.current;
      stopTimer(elapsed);
      setRowsWritten(0);
      setClearDone(totalRows);
      setClearedReport({ rows: removed, elapsedMs: elapsed, estimateChangeBytes });
      setPhase('done');
    } catch (error) {
      // Not silent: Clear reports the refused delete on screen like a refused write.
      const named = classifyStorageStressFailure(error);
      const elapsed = performance.now() - startedAtRef.current;
      stopTimer(elapsed);
      setFailure({
        kind: named.kind,
        message: named.message,
        rows: removedSoFar,
        presetId: 'clear',
        elapsedMs: elapsed,
      });
      setPhase('failed');
    }
  }, [busy, requireAdapter, snapshot, startTimer, stopTimer]);

  const handleExport = useCallback(async () => {
    if (busy || !snapshot) return;
    const merged = gatherStressRows(snapshot, lastDatasetRef.current, edgeDatasetsRef.current);
    if (
      merged.animals.length === 0 &&
      merged.breedings.length === 0 &&
      merged.photos.length === 0
    ) {
      return;
    }
    const generatedProfile = lastDatasetRef.current
      ? lastDatasetRef.current.speciesProfile
      : (edgeDatasetsRef.current[0]?.speciesProfile ?? null);
    const profile =
      generatedProfile ??
      snapshot.speciesProfiles.find((row) => isStorageStressSpeciesProfile(row)) ??
      null;
    const exportSnapshot: WorkspaceSnapshot = {
      ...snapshot,
      animals: [...merged.animals],
      breedings: [...merged.breedings],
      animalPhotos: [...merged.photos],
      speciesProfiles: profile ? [profile] : [],
    };
    const json = exportWorkspaceBackupJson(exportSnapshot);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    await downloadTextFile(`storage-stress-${stamp}.JSON`, json, 'application/json');
  }, [busy, snapshot]);


  // One source of truth for the card, the Clear question and Clear itself: the distinct generated
  // rows in the snapshot plus the rows this page really wrote (a refused batch only contributes
  // the tables it already saved). A profile id counts once, and a row is counted only when its
  // table's strict generated-row predicate accepts it.
  const lastMarkedDataset = lastDatasetRef.current;
  const edgeMarkedDatasets = edgeDatasetsRef.current;
  const markedCount = useMemo(() => {
    if (clearedReport !== null) return 0;
    const merged = gatherStressRows(snapshot, lastMarkedDataset, edgeMarkedDatasets);
    const profileIds = gatherStressProfileIds(snapshot, lastMarkedDataset, edgeMarkedDatasets);
    return merged.animals.length + merged.breedings.length + merged.photos.length + profileIds.length;
  }, [snapshot, clearedReport, lastMarkedDataset, edgeMarkedDatasets]);
  return {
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
  };
}
