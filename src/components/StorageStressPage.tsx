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
 */

import { AlertTriangle, ArrowLeft, Download, Flame, Gauge, ShieldCheck, Trash2 } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  STORAGE_STRESS_PRESETS,
  STRESS_SPECIES,
  buildStorageStressDataset,
  classifyStorageStressFailure,
  countKeeperRowsInStressWorkspace,
  findStorageStressPreset,
  isStorageStressRowId,
  selectStorageStressIds,
  type StorageStressCounts,
  type StorageStressDataset,
  type StorageStressFailureKind,
  type StorageStressPresetId,
} from '../domain/storageStress';
import type {
  Animal,
  AnimalPhoto,
  BreedingRecord,
  SpeciesProfile,
  WorkspaceSnapshot,
} from '../domain/models';
import type {
  WorkspaceStoreDataFacade,
  WorkspaceStoreShellFacade,
} from '../hooks/workspaceStore/storeFacades';
import { exportWorkspaceBackupJson } from '../domain/syncAndExports';
import { STORAGE_STRESS_STORAGE_PORT } from '../app/ports/storageStress';
import { downloadTextFile } from '../utils/webFileActions';

/**
 * The adapter methods the page calls, narrowed to the rows it owns. The store's domain adapter
 * satisfies this structurally; naming it here keeps the page off the storage module's types.
 */
export interface StorageStressAdapterPort {
  saveSpeciesProfile(profile: SpeciesProfile): Promise<void>;
  deleteSpeciesProfile(id: string): Promise<void>;
  saveAnimalsBatch(rows: Animal[]): Promise<void>;
  saveBreeding(row: BreedingRecord): Promise<void>;
  saveAnimalPhotosBatch(rows: AnimalPhoto[]): Promise<void>;
  deleteAnimalsBatch(ids: string[]): Promise<void>;
  deleteBreeding(id: string): Promise<void>;
  deleteAnimalPhoto(id: string): Promise<void>;
}

/** The store members this page is allowed to reach, named through the app's store facades. */
export type StorageStressStorePort = Pick<WorkspaceStoreShellFacade, 'snapshot'> &
  Pick<WorkspaceStoreDataFacade, 'storageStressAdapter'>;

interface StorageStressPageProps {
  /** Closes the page and returns to the Admin room. */
  onBackToAdmin: () => void;
  /** Passed from the Admin screen; absent only in a bare render test. */
  store: StorageStressStorePort;
}

/** The browser's breadcrumb, so a run that kills the tab is still named after the reload. */
const LAST_RUN_KEY = 'pedigree.storageStress.lastRun.v1';

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';
const BUTTON_CLASS =
  'min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center justify-center gap-1.5';

type RunPhase = 'idle' | 'backup' | 'building' | 'writing' | 'estimate' | 'done' | 'failed';

interface RunReport {
  readonly presetId: StorageStressPresetId;
  readonly rows: number;
  readonly elapsedMs: number;
  readonly bytesOnDisk: number | null;
  readonly estimateUnsupported: boolean;
}

interface FailureReport {
  readonly kind: StorageStressFailureKind;
  readonly message: string;
  readonly rows: number;
  readonly presetId: StorageStressPresetId;
}

interface CrashReport {
  readonly presetId: string;
  readonly rows: number;
  readonly startedAt: string;
}

interface LastRunMarker {
  readonly presetId: string;
  readonly rows: number;
  readonly startedAt: string;
}

function readLastRunMarker(): LastRunMarker | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(LAST_RUN_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const record = parsed as Record<string, unknown>;
    if (typeof record.presetId !== 'string') return null;
    if (typeof record.startedAt !== 'string') return null;
    const rows = Number(record.rows);
    if (!Number.isFinite(rows)) return null;
    return { presetId: record.presetId, rows, startedAt: record.startedAt };
  } catch {
    // A blocked or corrupt marker only costs the crash notice.
    return null;
  }
}

function writeLastRunMarker(marker: LastRunMarker | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (marker === null) {
      window.localStorage.removeItem(LAST_RUN_KEY);
    } else {
      window.localStorage.setItem(LAST_RUN_KEY, JSON.stringify(marker));
    }
  } catch {
    // The marker is a courtesy, not the run.
  }
}

/** Lets the browser paint between chunks, so a long run never looks like a hang. */
function yieldToUi(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

function formatBytes(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes)) return 'not reported';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KiB', 'MiB', 'GiB', 'TiB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unit]}`;
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.max(0, Math.round(ms))} ms`;
  const seconds = ms / 1000;
  if (seconds < 60) return `${seconds.toFixed(1)} s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes} min ${Math.round(seconds - minutes * 60)} s`;
}

/** What one button writes, as the button prints it. */
function describeCounts(counts: StorageStressCounts): string {
  return `${counts.animals.toLocaleString('en-US')} animals · ${counts.breedings.toLocaleString(
    'en-US'
  )} litters · ${counts.weighIns.toLocaleString('en-US')} weigh-ins · ${counts.photos.toLocaleString(
    'en-US'
  )} photos (${formatBytes(counts.photos * counts.photoBytes)} of image)`;
}

function presetTotalRows(presetId: StorageStressPresetId): number {
  const preset = findStorageStressPreset(presetId);
  if (!preset) return 0;
  return preset.counts.animals + preset.counts.breedings + preset.counts.weighIns + preset.counts.photos;
}

/** The dataset's rows as the tables they belong to, for write and delete alike. */
interface StressRows {
  readonly animals: readonly Animal[];
  readonly breedings: readonly BreedingRecord[];
  readonly photos: readonly AnimalPhoto[];
}

function rowsFromDataset(dataset: StorageStressDataset): StressRows {
  return {
    animals: dataset.animals,
    breedings: dataset.breedings,
    photos: dataset.photos,
  };
}

/** Rows the live snapshot already holds for this tool, gathered for Export and Clear. */
function rowsFromSnapshot(snapshot: WorkspaceSnapshot | null): StressRows {
  if (!snapshot) return { animals: [], breedings: [], photos: [] };
  return {
    animals: snapshot.animals.filter((row) => isStorageStressRowId(row.id)),
    breedings: snapshot.breedings.filter((row) => isStorageStressRowId(row.id)),
    photos: (snapshot.animalPhotos ?? []).filter((row) => isStorageStressRowId(row.id)),
  };
}

function mergeRows(primary: StressRows, extra: StressRows): StressRows {
  const seenAnimals = new Set(primary.animals.map((row) => row.id));
  const seenBreedings = new Set(primary.breedings.map((row) => row.id));
  const seenPhotos = new Set(primary.photos.map((row) => row.id));
  return {
    animals: [
      ...primary.animals,
      ...extra.animals.filter((row) => !seenAnimals.has(row.id)),
    ],
    breedings: [
      ...primary.breedings,
      ...extra.breedings.filter((row) => !seenBreedings.has(row.id)),
    ],
    photos: [...primary.photos, ...extra.photos.filter((row) => !seenPhotos.has(row.id))],
  };
}

export function StorageStressPage({ onBackToAdmin, store }: StorageStressPageProps) {
  const snapshot = store?.snapshot ?? null;
  const mountedRef = useRef(true);
  const lastDatasetRef = useRef<StorageStressDataset | null>(null);
  const [phase, setPhase] = useState<RunPhase>('idle');
  const [activePreset, setActivePreset] = useState<StorageStressPresetId | null>(null);
  const [rowsWritten, setRowsWritten] = useState(0);
  const [rowsPlanned, setRowsPlanned] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [report, setReport] = useState<RunReport | null>(null);
  const [failure, setFailure] = useState<FailureReport | null>(null);
  const [refusal, setRefusal] = useState<{ count: number } | null>(null);
  const [backupAt, setBackupAt] = useState<string | null>(null);
  const [crash, setCrash] = useState<CrashReport | null>(() => readLastRunMarker());

  const busy = phase !== 'idle' && phase !== 'done' && phase !== 'failed';

  /** The one open adapter, or a named refusal. Never a silent no-op. */
  const requireAdapter = useCallback((): StorageStressAdapterPort => {
    const adapter = store.storageStressAdapter() as StorageStressAdapterPort | null;
    if (!adapter) throw new Error('The local database is not open.');
    return adapter;
  }, [store]);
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

  const markedRows = useMemo(() => selectStorageStressIds(snapshot), [snapshot]);

  const deviceLine = useMemo(() => STORAGE_STRESS_STORAGE_PORT.describeDevice(), []);

  const startTimer = useCallback(() => {
    startedAtRef.current = Date.now();
    setElapsedMs(0);
    if (timerRef.current !== null) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      if (!mountedRef.current) return;
      setElapsedMs(Date.now() - startedAtRef.current);
    }, 200);
  }, []);

  const stopTimer = useCallback((finalMs: number) => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setElapsedMs(finalMs);
  }, []);

  const readStorageEstimate = useCallback(
    () => STORAGE_STRESS_STORAGE_PORT.readUsageBytes(),
    []
  );

  const handleRun = useCallback(
    async (presetId: StorageStressPresetId) => {
      if (busy) return;
      const dataset = buildStorageStressDataset(presetId);
      if (!dataset) return;

      const keeper = countKeeperRowsInStressWorkspace(snapshot);
      if (keeper > 0) {
        setRefusal({ count: keeper });
        setFailure(null);
        setReport(null);
        return;
      }
      setRefusal(null);
      setFailure(null);
      setReport(null);
      setBackupAt(null);
      setCrash(null);
      setActivePreset(presetId);
      setRowsWritten(0);
      setRowsPlanned(presetTotalRows(presetId));
      setPhase('backup');
      startTimer();

      const markerRows = presetTotalRows(presetId);
      writeLastRunMarker({
        presetId,
        rows: markerRows,
        startedAt: new Date().toISOString(),
      });

      let written = 0;
      try {
        if (!STORAGE_STRESS_STORAGE_PORT.hasLocalBackupStore()) {
          throw new Error(
            'This browser has no local backup store, so a pre-run backup cannot be taken.'
          );
        }
        if (snapshot) {
          await STORAGE_STRESS_STORAGE_PORT.saveRollingBackup(snapshot);
        }
        if (!mountedRef.current) return;
        setBackupAt(new Date().toLocaleTimeString());

        setPhase('building');
        await yieldToUi();
        const rows = rowsFromDataset(dataset);
        lastDatasetRef.current = dataset;

        setPhase('writing');
        const adapter = requireAdapter();
        await adapter.saveSpeciesProfile(dataset.speciesProfile);

        const singleGo = presetId === 'detonate';
        const animalChunk = singleGo ? rows.animals.length : 250;
        for (let index = 0; index < rows.animals.length; index += animalChunk) {
          const chunk = rows.animals.slice(index, index + animalChunk);
          await adapter.saveAnimalsBatch([...chunk]);
          written += chunk.length;
          if (mountedRef.current) setRowsWritten(written);
          if (!singleGo) await yieldToUi();
        }

        const breedingChunk = singleGo ? rows.breedings.length : 50;
        for (let index = 0; index < rows.breedings.length; index += breedingChunk) {
          const chunk = rows.breedings.slice(index, index + breedingChunk);
          for (const row of chunk) await adapter.saveBreeding(row);
          written += chunk.length + chunk.length * 3;
          if (mountedRef.current) setRowsWritten(written);
          if (!singleGo) await yieldToUi();
        }

        await adapter.saveAnimalPhotosBatch([...rows.photos]);
        written += rows.photos.length;
        if (mountedRef.current) setRowsWritten(written);

        setPhase('estimate');
        const bytesOnDisk = await readStorageEstimate();
        const elapsed = Date.now() - startedAtRef.current;
        writeLastRunMarker(null);
        if (!mountedRef.current) return;
        stopTimer(elapsed);
        setReport({
          presetId,
          rows: written,
          elapsedMs: elapsed,
          bytesOnDisk,
          estimateUnsupported: bytesOnDisk === null,
        });
        setPhase('done');
      } catch (error) {
        const named = classifyStorageStressFailure(error);
        const elapsed = Date.now() - startedAtRef.current;
        writeLastRunMarker(null);
        if (!mountedRef.current) return;
        stopTimer(elapsed);
        setFailure({ kind: named.kind, message: named.message, rows: written, presetId });
        setPhase('failed');
      }
    },
    [busy, readStorageEstimate, requireAdapter, snapshot, startTimer, store, stopTimer]
  );

  const handleClear = useCallback(async () => {
    if (busy) return;
    setFailure(null);
    setReport(null);
    setRefusal(null);
    const fromSnapshot = rowsFromSnapshot(snapshot);
    const fromDataset = lastDatasetRef.current
      ? rowsFromDataset(lastDatasetRef.current)
      : { animals: [], breedings: [], photos: [] };
    const merged = mergeRows(fromSnapshot, fromDataset);
    const profileIds: string[] = (snapshot?.speciesProfiles ?? [])
      .filter((row) => isStorageStressRowId(row.id))
      .map((row) => row.id);
    if (lastDatasetRef.current) {
      const datasetProfile = lastDatasetRef.current.speciesProfile.id;
      if (!profileIds.includes(datasetProfile)) profileIds.push(datasetProfile);
    }
    if (
      merged.animals.length === 0 &&
      merged.breedings.length === 0 &&
      merged.photos.length === 0 &&
      profileIds.length === 0
    ) {
      return;
    }
    setPhase('writing');
    startTimer();
    try {
      const adapter = requireAdapter();
      for (const row of merged.photos) await adapter.deleteAnimalPhoto(row.id);
      if (merged.animals.length > 0) {
        await adapter.deleteAnimalsBatch(merged.animals.map((row) => row.id));
      }
      for (const row of merged.breedings) await adapter.deleteBreeding(row.id);
      for (const id of profileIds) await adapter.deleteSpeciesProfile(id);
      lastDatasetRef.current = null;
      const elapsed = Date.now() - startedAtRef.current;
      if (!mountedRef.current) return;
      stopTimer(elapsed);
      setRowsWritten(0);
      setPhase('done');
    } catch (error) {
      const named = classifyStorageStressFailure(error);
      const elapsed = Date.now() - startedAtRef.current;
      if (!mountedRef.current) return;
      stopTimer(elapsed);
      setFailure({ kind: named.kind, message: named.message, rows: 0, presetId: 'small' });
      setPhase('failed');
    }
  }, [busy, requireAdapter, snapshot, startTimer, store, stopTimer]);

  const handleExport = useCallback(async () => {
    if (busy || !snapshot) return;
    const fromSnapshot = rowsFromSnapshot(snapshot);
    const fromDataset = lastDatasetRef.current
      ? rowsFromDataset(lastDatasetRef.current)
      : { animals: [], breedings: [], photos: [] };
    const merged = mergeRows(fromSnapshot, fromDataset);
    if (
      merged.animals.length === 0 &&
      merged.breedings.length === 0 &&
      merged.photos.length === 0
    ) {
      return;
    }
    const generatedProfile = lastDatasetRef.current ? lastDatasetRef.current.speciesProfile : null;
    const profile =
      generatedProfile ??
      snapshot.speciesProfiles.find((row) => row.name === STRESS_SPECIES) ??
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

  const failureTitle = (kind: StorageStressFailureKind): string => {
    if (kind === 'quota') return 'Quota exceeded';
    if (kind === 'contiguous') return 'Storage engine refused one contiguous block';
    return 'The write was refused';
  };

  const markedCount =
    markedRows.animalIds.length + markedRows.breedingIds.length + markedRows.photoIds.length;

  return (
    <section className="space-y-5" aria-labelledby="storage-stress-title">
      <header className={`${CARD_CLASS} flex flex-wrap items-start justify-between gap-3`}>
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 shrink-0 text-[var(--workspace-terracotta)]" aria-hidden="true" />
            <h1
              id="storage-stress-title"
              className="font-display text-xl font-bold text-[var(--workspace-ink)]"
            >
              Storage Stress
            </h1>
          </div>
          <p className="max-w-2xl text-xs leading-relaxed text-[var(--workspace-muted)]">
            Writes fake herd records into their own species so you can see where this device breaks.
            The app keeps the whole database in memory and writes it out whole whenever fast storage
            is unavailable, which is every browser and every Apple device.
          </p>
        </div>
        <button type="button" onClick={onBackToAdmin} className={BUTTON_CLASS}>
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Back to Admin</span>
        </button>
      </header>

      <section className={`${CARD_CLASS} space-y-2`} aria-labelledby="storage-stress-workspace-title">
        <h2
          id="storage-stress-workspace-title"
          className="font-display text-sm font-bold text-[var(--workspace-ink)]"
        >
          Workspace: {STRESS_SPECIES}
        </h2>
        <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
          Its own species, created for this purpose. Every row it writes has the id prefix{' '}
          <code className="font-mono">stress-</code> and the tag{' '}
          <code className="font-mono">storage-stress-generated</code>, so Clear removes exactly these
          rows and nothing else. Keeper rows found there:{' '}
          <strong className="text-[var(--workspace-ink)]">{keeperRows}</strong>. Marked rows now:{' '}
          <strong className="text-[var(--workspace-ink)]">{markedCount}</strong>.
        </p>
        {keeperRows > 0 ? (
          <p className="rounded-xl border border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] p-3 text-[11px] leading-relaxed text-[var(--workspace-ink)]">
            <strong>Refused:</strong> the {STRESS_SPECIES} species holds {keeperRows} row
            {keeperRows === 1 ? '' : 's'} this tool did not make. This tool never writes into a
            workspace that holds the keeper&apos;s records. Move those rows, then run again.
          </p>
        ) : null}
        {refusal ? (
          <p className="rounded-xl border border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] p-3 text-[11px] leading-relaxed text-[var(--workspace-ink)]">
            Refused before writing: {refusal.count} keeper row
            {refusal.count === 1 ? '' : 's'} in {STRESS_SPECIES}. Nothing was written.
          </p>
        ) : null}
      </section>

      <section className={`${CARD_CLASS} space-y-3`} aria-labelledby="storage-stress-run-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="storage-stress-run-title"
            className="font-display text-sm font-bold text-[var(--workspace-ink)]"
          >
            Write a set
          </h2>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono text-[var(--workspace-muted)]">
            <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
            {deviceLine}
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {STORAGE_STRESS_PRESETS.map((preset) => {
            const isDetonate = preset.id === 'detonate';
            return (
              <button
                key={preset.id}
                type="button"
                disabled={busy || keeperRows > 0}
                onClick={() => void handleRun(preset.id)}
                className={`${BUTTON_CLASS} flex-col items-start text-left disabled:opacity-50 ${
                  isDetonate
                    ? 'border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)]'
                    : ''
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--workspace-ink)]">
                  {isDetonate ? <Flame className="h-4 w-4" aria-hidden="true" /> : null}
                  {preset.id === 'small'
                    ? 'Small'
                    : preset.id === 'medium'
                      ? 'Medium'
                      : preset.id === 'large'
                        ? 'Large'
                        : 'Detonate'}
                </span>
                <span className="text-[10px] font-normal leading-relaxed text-[var(--workspace-muted)]">
                  {describeCounts(preset.counts)}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy || markedCount === 0}
            onClick={() => void handleClear()}
            className={`${BUTTON_CLASS} disabled:opacity-50`}
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Clear the marked rows</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleExport()}
            className={`${BUTTON_CLASS} disabled:opacity-50`}
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Export the bloat workspace</span>
          </button>
          <span className="inline-flex items-center gap-1.5 text-[10px] text-[var(--workspace-muted)]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {backupAt
              ? `Local backup finished at ${backupAt}.`
              : 'A local backup is taken before the first write.'}
          </span>
        </div>
      </section>

      {busy ? (
        <section className={`${CARD_CLASS} space-y-2`} aria-labelledby="storage-stress-progress-title">
          <h2
            id="storage-stress-progress-title"
            className="font-display text-sm font-bold text-[var(--workspace-ink)]"
          >
            Working: {phase}
          </h2>
          <p className="font-mono text-xs tabular-nums text-[var(--workspace-ink)]">
            {rowsWritten.toLocaleString('en-US')} of {rowsPlanned.toLocaleString('en-US')} rows ·{' '}
            {formatDuration(elapsedMs)}
          </p>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-[var(--workspace-subtle)]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={Math.max(1, rowsPlanned)}
            aria-valuenow={rowsWritten}
          >
            <div
              className="h-full bg-[var(--workspace-sage)] transition-[width] duration-150"
              style={{
                width: `${Math.min(100, Math.round((rowsWritten / Math.max(1, rowsPlanned)) * 100))}%`,
              }}
            />
          </div>
        </section>
      ) : null}

      {crash ? (
        <section
          className={`${CARD_CLASS} space-y-1 border-[var(--workspace-danger)]`}
          aria-labelledby="storage-stress-crash-title"
        >
          <h2
            id="storage-stress-crash-title"
            className="font-display text-sm font-bold text-[var(--workspace-ink)]"
          >
            Last run did not finish: crash
          </h2>
          <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
            The page started a {crash.presetId} run of {crash.rows.toLocaleString('en-US')} rows at{' '}
            {new Date(crash.startedAt).toLocaleString()} and never reported back, so the tab or the
            device stopped it. Clear the marked rows before the next run.
          </p>
        </section>
      ) : null}

      {report ? (
        <section
          className={`${CARD_CLASS} space-y-1`}
          aria-labelledby="storage-stress-report-title"
        >
          <h2
            id="storage-stress-report-title"
            className="font-display text-sm font-bold text-[var(--workspace-ink)]"
          >
            Finished: {report.presetId}
          </h2>
          <p className="text-[11px] leading-relaxed text-[var(--workspace-ink)]">
            {report.rows.toLocaleString('en-US')} rows written in {formatDuration(report.elapsedMs)}.
            Bytes on disk from navigator.storage.estimate():{' '}
            {report.estimateUnsupported ? 'not reported by this browser' : formatBytes(report.bytesOnDisk)}.
            Device: {deviceLine}.
          </p>
          <p className="text-[10px] leading-relaxed text-[var(--workspace-muted)]">
            Reload the app to open the bloated workspace. On Apple devices the memory part of the
            device line is expected to be blank.
          </p>
        </section>
      ) : null}

      {failure ? (
        <section
          className={`${CARD_CLASS} space-y-1 border-[var(--workspace-danger)]`}
          aria-labelledby="storage-stress-failure-title"
        >
          <h2
            id="storage-stress-failure-title"
            className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[var(--workspace-ink)]"
          >
            <AlertTriangle className="h-4 w-4 text-[var(--workspace-danger)]" aria-hidden="true" />
            Failed: {failureTitle(failure.kind)}
          </h2>
          <p className="text-[11px] leading-relaxed text-[var(--workspace-ink)]">
            {failure.rows.toLocaleString('en-US')} rows written before the failure, {failure.presetId}{' '}
            set, after {formatDuration(elapsedMs)}. Message: {failure.message}
          </p>
          <p className="text-[10px] leading-relaxed text-[var(--workspace-muted)]">
            Clear the marked rows removed the partial set, then try a smaller size.
          </p>
        </section>
      ) : null}
    </section>
  );
}
