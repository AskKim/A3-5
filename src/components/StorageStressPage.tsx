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

import { Activity, AlertTriangle, ArrowLeft, Download, ShieldCheck, Trash2 } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  STORAGE_STRESS_GROWTH,
  STORAGE_STRESS_PRESETS,
  STRESS_SPECIES,
  buildStorageStressDataset,
  buildStorageStressGrowthDataset,
  classifyStorageStressFailure,
  countKeeperRowsBlockingStorageStress,
  countKeeperRowsInStressWorkspace,
  countStorageStressRows,
  describeStorageStressGrowthCap,
  describeStorageStressSpaceRefusal,
  estimateStorageStressGrowthBytes,
  estimateStorageStressRunBytes,
  findStorageStressPreset,
  formatStorageStressBytes,
  isStorageStressAnimal,
  isStorageStressBreeding,
  isStorageStressPhoto,
  isStorageStressSpeciesProfile,
  selectStorageStressIds,
  storageStressGrowthBatches,
  storageStressGrowthCapReason,
  storageStressGrowthTotalRows,
  type StorageStressCounts,
  type StorageStressDataset,
  type StorageStressFailure,
  type StorageStressFailureKind,
  type StorageStressGrowthBatch,
  type StorageStressGrowthCapReason,
  type StorageStressPresetId,
  type StorageStressRowSet,
} from '../domain/storageStress';
import { removeStressRun, stressRowSetWritten, writeStressRun } from '../app/storageStressRun';
import type {
  Animal,
  AnimalPhoto,
  BreedingRecord,
  SpeciesProfile,
  WorkspaceSnapshot,
} from '../domain/models';
import type { WorkspaceStoreShellFacade } from '../hooks/workspaceStore/storeFacades';
import { exportWorkspaceBackupJson } from '../domain/syncAndExports';
import {
  STORAGE_STRESS_STORAGE_PORT,
  getStorageStressAdapter,
  type StorageStressAdapterPort,
} from '../app/ports/storageStress';
import { downloadTextFile } from '../utils/webFileActions';
import { FactoryResetPanel } from './FactoryResetPanel';
// Plain content, edited by the owner: the outside storage tools this page only links to.
import STORAGE_STRESS_SITES_RAW from '../app/adminDocs/storageStressSites.json?raw';

/** The store members this page is allowed to reach, named through the app's store facades. */
export type StorageStressStorePort = Pick<WorkspaceStoreShellFacade, 'snapshot'>;

interface StorageStressPageProps {
  /** Closes the page and returns to the Admin room. */
  onBackToAdmin: () => void;
  /** Passed from the Admin screen; absent only in a bare render test. */
  store: StorageStressStorePort;
}

/** One fixed key: the synchronous record of a run, so a hard crash cannot take it with it. */
const LAST_RUN_KEY = 'pedigree.storageStress.lastRun.v1';

/** How often the record is refreshed while a run goes. At most a second apart. */
const HEARTBEAT_MS = 900;

/**
 * A run that makes no progress for this long is stopped and named. Detonate measured 56 seconds on a
 * phone; five minutes of silence is a device that has stopped answering, not a slow write. Without
 * this the page sat with the bar full and Detonate greyed out, with no message and no way back.
 */
const RUN_STALL_MS = 5 * 60_000;

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';
const BUTTON_CLASS =
  'min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center justify-center gap-1.5';

type RunPhase =
  | 'idle'
  | 'backup'
  | 'building'
  | 'writing'
  | 'removing'
  | 'estimate'
  | 'done'
  | 'failed';

/** The plain word each size prints, on its button and in every report. */
const PRESET_LABELS: Record<StorageStressPresetId, string> = {
  small: 'Small',
  medium: 'Medium',
  large: 'Large',
  detonate: 'Detonate',
};

/** A run is one of the four fixed sizes, or the growing run that finds where the device stops. */
type RunLabel = StorageStressPresetId | 'edge';

/** The plain word each run prints in the Last run panel and its record. */
const RUN_LABELS: Record<RunLabel, string> = {
  ...PRESET_LABELS,
  edge: 'Find the edge',
};

/** One plain sentence per size, shown on the button before it runs. */
const PRESET_NOTES: Record<StorageStressPresetId, string> = {
  small: 'Quick check. Safe on any device, and the right place to start.',
  medium: 'A mid-range phone will pause while it writes.',
  large: 'A modern phone may stall. Clear it afterwards.',
  detonate: 'The largest set, in one go. It may stall or fail on a tight phone; that is the measurement.',
};

interface RunReport {
  readonly presetId: StorageStressPresetId;
  readonly rows: number;
  readonly elapsedMs: number;
  readonly bytesOnDisk: number | null;
  readonly estimateUnsupported: boolean;
  /** Bytes the database wrote during this run, counted at the adapter's one persistence seam. */
  readonly bytesWritten: number;
  /** Rows of this set that were already on disk when the run started. */
  readonly rowsAlreadyOnDisk: number;
}

interface FailureReport {
  readonly kind: StorageStressFailureKind;
  readonly message: string;
  readonly rows: number;
  /** The run that failed: a named size, the growing run, or Clear itself. */
  readonly presetId: RunLabel | 'clear';
  /** The time this failed operation took, captured at failure so a later run cannot change it. */
  readonly elapsedMs: number;
}

/**
 * What a "find the edge" run found. The two figures that answer the question are the rows on disk
 * when the write was refused and the bytes the run had written at that moment; `refusalKind` is
 * `null` when every batch fitted and the plan stopped first.
 */
interface EdgeReport {
  readonly rows: number;
  readonly bytesWritten: number;
  readonly bytesOnDisk: number | null;
  readonly elapsedMs: number;
  readonly batchesDone: number;
  readonly refusedBatch: StorageStressGrowthBatch | null;
  readonly refusalKind: StorageStressFailureKind | null;
  readonly refusalMessage: string | null;
  /** Which cap stopped the run, or `null` when no cap was reached. */
  readonly capReason: StorageStressGrowthCapReason;
}

/** The record a hard crash must not take with it. */
interface LastRunRecord {
  readonly schema: 1;
  /** The capability-card line, so a report from a borrowed phone carries its tier. */
  readonly deviceLine: string;
  readonly presetId: RunLabel;
  readonly startedAtIso: string;
  /** When the record was last refreshed; the close of the last heartbeat. */
  readonly heartbeatAtIso: string;
  readonly rowsWritten: number;
  readonly elapsedMs: number;
  /** `null` while the run is open: this is what marks a run the page never closed. */
  readonly endedAtIso: string | null;
  readonly endedAs: 'finished' | 'failed' | null;
}

/**
 * Writes the record synchronously, so nothing is queued behind the database write that is about to
 * die. Returns false when the browser will not take it: a full or blocked localStorage.
 */
function writeLastRunRecord(record: LastRunRecord): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(LAST_RUN_KEY, JSON.stringify(record));
    return true;
  } catch {
    // The caller turns false into the "no room for the run record" refusal on screen.
    return false;
  }
}

/** Reads the record, or `null` when there is none or it cannot be trusted. */
function readLastRunRecord(): LastRunRecord | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(LAST_RUN_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const record = parsed as Record<string, unknown>;
    if (typeof record.deviceLine !== 'string') return null;
    if (typeof record.presetId !== 'string') return null;
    if (!findStorageStressPreset(record.presetId) && record.presetId !== 'edge') return null;
    if (typeof record.startedAtIso !== 'string') return null;
    if (typeof record.heartbeatAtIso !== 'string') return null;
    const rowsWritten = Number(record.rowsWritten);
    const elapsedMs = Number(record.elapsedMs);
    if (!Number.isFinite(rowsWritten) || !Number.isFinite(elapsedMs)) return null;
    const endedAtIso = typeof record.endedAtIso === 'string' ? record.endedAtIso : null;
    const endedAs =
      record.endedAs === 'finished' || record.endedAs === 'failed' ? record.endedAs : null;
    return {
      schema: 1,
      deviceLine: record.deviceLine,
      presetId: record.presetId as RunLabel,
      startedAtIso: record.startedAtIso,
      heartbeatAtIso: record.heartbeatAtIso,
      rowsWritten,
      elapsedMs,
      endedAtIso,
      endedAs,
    };
  } catch {
    // A corrupt record only costs the last-run panel.
    return null;
  }
}

/** One outside storage tool, as the content file lists it. */
interface OutsideTool {
  readonly id: string;
  readonly name: string;
  readonly url: string;
  readonly does: string;
  readonly tidiesUp: string;
}

/** Parses the plain content file; a broken file shows no rows instead of breaking the page. */
function readOutsideTools(raw: string): { notice: string; tools: readonly OutsideTool[] } {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { notice: '', tools: [] };
    const source = parsed as { notice?: unknown; sites?: unknown };
    const notice = typeof source.notice === 'string' ? source.notice : '';
    const list = Array.isArray(source.sites) ? source.sites : [];
    const tools: OutsideTool[] = [];
    for (const entry of list) {
      if (!entry || typeof entry !== 'object') continue;
      const row = entry as Record<string, unknown>;
      if (typeof row.id !== 'string' || typeof row.name !== 'string') continue;
      if (typeof row.url !== 'string' || !/^https:\/\//.test(row.url)) continue;
      tools.push({
        id: row.id,
        name: row.name,
        url: row.url,
        does: typeof row.does === 'string' ? row.does : '',
        tidiesUp: typeof row.tidiesUp === 'string' ? row.tidiesUp : '',
      });
    }
    return { notice, tools };
  } catch {
    // A broken content file shows no rows; the section still says nothing here is ours.
    return { notice: '', tools: [] };
  }
}

/**
 * One question and two buttons, in the page rather than a browser dialog: it can be read by a
 * screen reader, cancelled, and tested. Nothing destructive runs until the keeper answers.
 */
function ConfirmPress({
  question,
  detail,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: {
  readonly question: string;
  readonly detail: string;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}): React.ReactElement {
  return (
    <div
      role="alertdialog"
      aria-label={question}
      className="space-y-2 rounded-xl border border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] p-3"
    >
      <p className="text-xs font-semibold leading-relaxed text-[var(--workspace-ink)]">
        {question}
      </p>
      <p className="text-[11px] leading-relaxed text-[var(--workspace-ink)]">{detail}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onConfirm} className={`${BUTTON_CLASS} font-bold`}>
          <span>{confirmLabel}</span>
        </button>
        <button type="button" onClick={onCancel} className={BUTTON_CLASS}>
          <span>{cancelLabel}</span>
        </button>
      </div>
    </div>
  );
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

/**
 * The browser's whole-site storage estimate change across a Clear, in words. Signed on purpose: the
 * figure is `usageAfter - usageBefore`, so a rise is not hidden as zero, and it is never called
 * space the rows returned because deleting rows does not shrink the SQLite image file.
 */
function describeEstimateChange(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes)) {
    return 'not reported by this browser before and after';
  }
  if (bytes === 0) return 'no change in the browser estimate';
  return `${formatBytes(Math.abs(bytes))} ${bytes > 0 ? 'up' : 'down'} in the browser estimate`;
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.max(0, Math.round(ms))} ms`;
  const seconds = ms / 1000;
  if (seconds < 60) return `${seconds.toFixed(1)} s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes} min ${Math.round(seconds - minutes * 60)} s`;
}

/** The figure the finished panel leads with: one decimal, so two phones compare honestly. */
function formatSeconds(ms: number): string {
  return `${(Math.max(0, ms) / 1000).toFixed(1)} seconds`;
}

/** Rows divided by the run's seconds, rounded. */
function rowsPerSecond(rows: number, elapsedMs: number): number {
  if (elapsedMs <= 0) return 0;
  return Math.round(rows / (elapsedMs / 1000));
}

/** The decoded image bytes a preset promises, or `null` for an id this build does not carry. */
function presetPhotoBytes(presetId: StorageStressPresetId): number | null {
  const preset = findStorageStressPreset(presetId);
  return preset ? preset.counts.photos * preset.counts.photoBytes : null;
}

/** The base64 text plus thumbnails one preset stores for its photos, counted the way the estimator does. */
function storedPhotoTextBytes(counts: StorageStressCounts): number {
  return counts.photos * (Math.ceil(counts.photoBytes / 3) * 4 + 2048);
}

/** The stored photo text a preset writes, or `null` for an id this build does not carry. */
function presetPhotoTextBytes(presetId: StorageStressPresetId): number | null {
  const preset = findStorageStressPreset(presetId);
  return preset ? storedPhotoTextBytes(preset.counts) : null;
}

/** What one button writes, as the button prints it. */
function describeCounts(counts: StorageStressCounts): string {
  return `${counts.animals.toLocaleString('en-US')} animals · ${counts.breedings.toLocaleString(
    'en-US'
  )} litters · ${counts.weighIns.toLocaleString('en-US')} weigh-ins · ${counts.photos.toLocaleString(
    'en-US'
  )} photos (${formatBytes(counts.photos * counts.photoBytes)} decoded · ${formatBytes(
    storedPhotoTextBytes(counts)
  )} stored as text)`;
}

function presetTotalRows(presetId: StorageStressPresetId): number {
  const preset = findStorageStressPreset(presetId);
  if (!preset) return 0;
  // One row per animal, breeding and photo, plus the species profile. Weigh-ins live inside their
  // breeding row, so they are not rows of their own (see `countStorageStressRows`).
  return preset.counts.animals + preset.counts.breedings + preset.counts.photos + 1;
}

/** The dataset's rows as the tables they belong to, for write and delete alike. */
interface StressRows {
  readonly animals: readonly Animal[];
  readonly breedings: readonly BreedingRecord[];
  readonly photos: readonly AnimalPhoto[];
}

function rowsFromDataset(dataset: StorageStressRowSet): StressRows {
  return {
    animals: dataset.animals.filter(isStorageStressAnimal),
    breedings: dataset.breedings.filter(isStorageStressBreeding),
    photos: dataset.photos.filter(isStorageStressPhoto),
  };
}

/** Rows the live snapshot already holds for this tool, gathered for Export and Clear. */
function rowsFromSnapshot(snapshot: WorkspaceSnapshot | null): StressRows {
  if (!snapshot) return { animals: [], breedings: [], photos: [] };
  return {
    animals: snapshot.animals.filter(isStorageStressAnimal),
    breedings: snapshot.breedings.filter(isStorageStressBreeding),
    photos: (snapshot.animalPhotos ?? []).filter(isStorageStressPhoto),
  };
}

/**
 * Every marked row this page can name: the snapshot's, the last fixed run's, and every growth
 * batch's. A growth run writes through the adapter, so the snapshot the page was handed may not hold
 * its later batches yet; without them Clear would leave rows behind.
 */
function gatherStressRows(
  snapshot: WorkspaceSnapshot | null,
  lastDataset: StorageStressRowSet | null,
  edgeDatasets: readonly StorageStressRowSet[]
): StressRows {
  let merged = rowsFromSnapshot(snapshot);
  if (lastDataset) merged = mergeRows(merged, rowsFromDataset(lastDataset));
  for (const dataset of edgeDatasets) merged = mergeRows(merged, rowsFromDataset(dataset));
  return merged;
}

/** The marked species-profile ids Clear removes, from the same three sources. */
function gatherStressProfileIds(
  snapshot: WorkspaceSnapshot | null,
  lastDataset: StorageStressRowSet | null,
  edgeDatasets: readonly StorageStressRowSet[]
): string[] {
  const ids: string[] = (snapshot?.speciesProfiles ?? [])
    .filter(isStorageStressSpeciesProfile)
    .map((row) => row.id);
  for (const dataset of [lastDataset, ...edgeDatasets]) {
    if (!dataset || !isStorageStressSpeciesProfile(dataset.speciesProfile)) continue;
    const id = dataset.speciesProfile.id;
    if (!ids.includes(id)) ids.push(id);
  }
  return ids;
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
  const [lastRun, setLastRun] = useState<LastRunRecord | null>(() => readLastRunRecord());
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
  const requireAdapter = useCallback((): StorageStressAdapterPort => {
    const adapter = getStorageStressAdapter();
    if (!adapter) throw new Error('The local database is not open.');
    return adapter;
  }, []);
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

  /** What the Detonate question promises, in the same figures the run and its report use. */
  const detonateRows = presetTotalRows('detonate');
  const detonateNeedsBytes = estimateStorageStressRunBytes('detonate');

  const snapshotMarkedCount = useMemo(() => {
    const ids = selectStorageStressIds(snapshot);
    return ids.animalIds.length + ids.breedingIds.length + ids.photoIds.length + ids.profileIds.length;
  }, [snapshot]);

  const deviceLine = useMemo(() => STORAGE_STRESS_STORAGE_PORT.describeDevice(), []);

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
    () => readOutsideTools(STORAGE_STRESS_SITES_RAW),
    []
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
      elapsedMs: Math.max(0, Date.now() - startedAtRef.current),
      endedAtIso: endedAs === null ? null : nowIso,
      endedAs,
    });
  }, []);

  const startTimer = useCallback(() => {
    startedAtRef.current = Date.now();
    lastHeartbeatRef.current = startedAtRef.current;
    lastProgressAtRef.current = startedAtRef.current;
    setElapsedMs(0);
    if (timerRef.current !== null) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      if (!mountedRef.current) return;
      const now = Date.now();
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
    () => STORAGE_STRESS_STORAGE_PORT.readUsageBytes(),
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
      const storageEstimate = await STORAGE_STRESS_STORAGE_PORT.readStorageEstimate().catch(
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
      });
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

        setPhase('writing');
        const adapter = requireAdapter();
        // Only the rows count from here: the pre-run backup is not part of what this set cost.
        STORAGE_STRESS_STORAGE_PORT.resetRunBytesWritten();
        written = await writeStressRun(adapter, dataset, (done) => {
          lastProgress = done;
          rowsWrittenRef.current = done;
          lastProgressAtRef.current = Date.now();
          if (mountedRef.current) setRowsWritten(done);
        });
        lastDatasetRef.current = dataset;

        setPhase('estimate');
        const bytesOnDisk = await readStorageEstimate();
        const bytesWritten = STORAGE_STRESS_STORAGE_PORT.readRunBytesWritten();
        const elapsed = Date.now() - startedAtRef.current;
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
        const elapsed = Date.now() - startedAtRef.current;
        persistRun('failed');
        if (!mountedRef.current) return;
        // The phase always settles. A failure that returned early left the page busy for ever:
        // the bar full, the counter frozen and every button greyed with no message.
        stopTimer(elapsed);
        // Only the tables that were saved stay marked, so Clear never names unwritten rows.
        lastDatasetRef.current = stressRowSetWritten(dataset, lastProgress);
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
    });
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

      const adapter = requireAdapter();
      STORAGE_STRESS_STORAGE_PORT.resetRunBytesWritten();
      setPhase('writing');
      for (const batch of batches) {
        if (!mountedRef.current) return;
        // Stop before a batch that would pass the row cap or after the run's own byte count has
        // reached its cap. Re-check both before every batch so the cap is a stated limit, not a
        // surprise after one more huge write.
        const beforeCap = storageStressGrowthCapReason({
          rowsWritten: written,
          bytesWritten: STORAGE_STRESS_STORAGE_PORT.readRunBytesWritten(),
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
          const rowsThisBatch = await writeStressRun(adapter, dataset, (done) => {
            batchDone = done;
            rowsWrittenRef.current = written + done;
            lastProgressAtRef.current = Date.now();
            if (mountedRef.current) setRowsWritten(written + done);
          });
          edgeDatasetsRef.current = [...edgeDatasetsRef.current, dataset];
          written += rowsThisBatch;
          batchesDone += 1;
          lastProgressAtRef.current = Date.now();
        } catch (error) {
          // The refusal is the answer: keep the tables this batch already saved and stop growing.
          // The tables it did not save are never marked, counted or named by Clear.
          const partial = stressRowSetWritten(dataset, batchDone);
          if (partial) edgeDatasetsRef.current = [...edgeDatasetsRef.current, partial];
          refused = classifyStorageStressFailure(error);
          refusedBatch = batch;
          break;
        }
        const afterCap = storageStressGrowthCapReason({
          rowsWritten: written,
          bytesWritten: STORAGE_STRESS_STORAGE_PORT.readRunBytesWritten(),
        });
        if (afterCap) {
          capReason = afterCap;
          break;
        }
      }

      if (!mountedRef.current) return;
      setPhase('estimate');
      const bytesOnDisk = await readStorageEstimate();
      const bytesWritten = STORAGE_STRESS_STORAGE_PORT.readRunBytesWritten();
      const elapsed = Date.now() - startedAtRef.current;
      // A cap stop is a normal end, not a failure; only a real refusal is recorded as failed.
      persistRun(refused ? 'failed' : 'finished');
      if (!mountedRef.current) return;
      stopTimer(elapsed);
      setRowsWritten(written);
      setEdgeReport({
        rows: written,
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
      const elapsed = Date.now() - startedAtRef.current;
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
    const usageBefore = await STORAGE_STRESS_STORAGE_PORT.readUsageBytes().catch(() => null);
    setSpaceRefusal(null);
    setClearPlanned(totalRows);
    setClearDone(0);
    setPhase('removing');
    startTimer();
    let removedSoFar = 0;
    try {
      const adapter = requireAdapter();
      const removed = await removeStressRun(
        adapter,
        {
          animalIds: merged.animals.map((row) => row.id),
          breedingIds: merged.breedings.map((row) => row.id),
          photoIds: merged.photos.map((row) => row.id),
          profileIds,
        },
        (done) => {
          removedSoFar = done;
          lastProgressAtRef.current = Date.now();
          if (mountedRef.current) setClearDone(done);
        }
      );
      lastDatasetRef.current = null;
      edgeDatasetsRef.current = [];
      // The app keeps a second, whole-workspace copy as the JSON fallback mirror, photo text
      // included. Deleting the marked rows leaves its bytes on disk, which is why Clear freed so
      // little; the mirror is regenerated on the next write, so it can go.
      await STORAGE_STRESS_STORAGE_PORT.releaseStressCopies().catch(() => undefined);
      const usageAfter = await STORAGE_STRESS_STORAGE_PORT.readUsageBytes().catch(() => null);
      // Signed on purpose: the whole-site estimate can stay flat or rise while rows are deleted,
      // because the SQLite image keeps its size until later writes reuse the freed pages.
      const estimateChangeBytes =
        usageBefore !== null && usageAfter !== null ? usageAfter - usageBefore : null;
      const elapsed = Date.now() - startedAtRef.current;
      stopTimer(elapsed);
      setRowsWritten(0);
      setClearDone(totalRows);
      setClearedReport({ rows: removed, elapsedMs: elapsed, estimateChangeBytes });
      setPhase('done');
    } catch (error) {
      // Not silent: Clear reports the refused delete on screen like a refused write.
      const named = classifyStorageStressFailure(error);
      const elapsed = Date.now() - startedAtRef.current;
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

  const failureTitle = (kind: StorageStressFailureKind): string => {
    if (kind === 'quota') return 'Quota exceeded';
    if (kind === 'contiguous') return 'Storage engine refused one contiguous block';
    return 'The write was refused';
  };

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

  return (
    <section className="space-y-5" aria-labelledby="storage-stress-title">
      <header className={`${CARD_CLASS} flex flex-wrap items-start justify-between gap-3`}>
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 shrink-0 text-[var(--workspace-terracotta)]" aria-hidden="true" />
            <h1
              id="storage-stress-title"
              className="font-display text-xl font-bold text-[var(--workspace-ink)]"
            >
              Storage Stress
            </h1>
          </div>
          <p className="max-w-2xl text-xs leading-relaxed text-[var(--workspace-muted)]">
            Writes fake herd records into their own species so you can see where this device breaks.
            One owner keeps the database under <code className="font-mono">/db</code> in the browser
            file system, or in IndexedDB on an older browser. Every save waits until it is written
            and read back the same, and every screen sees the rows the moment they change.
          </p>
        </div>
        <button type="button" onClick={onBackToAdmin} className={BUTTON_CLASS}>
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Back to Admin</span>
        </button>
      </header>

      {/* A stressed device is exactly where a keeper needs the one clean start: the same shared
          action as the Settings page, never a second wipe. */}
      <FactoryResetPanel snapshot={snapshot} testId="storage-stress-factory-reset" />

      {lastRun ? (
        <section
          className={`${CARD_CLASS} space-y-1 ${
            lastRun.endedAtIso === null ? 'border-[var(--workspace-danger)]' : ''
          }`}
          aria-labelledby="storage-stress-last-run-title"
        >
          <h2
            id="storage-stress-last-run-title"
            className="font-display text-sm font-bold text-[var(--workspace-ink)]"
          >
            Last run
          </h2>
          <p className="text-[11px] leading-relaxed text-[var(--workspace-ink)]">
            Device: {lastRun.deviceLine}. Size: {RUN_LABELS[lastRun.presetId]}. Last heartbeat:{' '}
            {new Date(lastRun.heartbeatAtIso).toLocaleString()} with{' '}
            {lastRun.rowsWritten.toLocaleString('en-US')} rows written in{' '}
            {formatDuration(lastRun.elapsedMs)}.
          </p>
          <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
            {lastRun.endedAtIso === null
              ? 'This run was cut off. The tab died or the device restarted before it finished. Clear the marked rows to recover the space.'
              : lastRun.endedAs === 'failed'
                ? `This run ended with a failure at ${new Date(lastRun.endedAtIso).toLocaleString()}.`
                : `This run ended normally at ${new Date(lastRun.endedAtIso).toLocaleString()}.`}
          </p>
        </section>
      ) : null}

      <section className={`${CARD_CLASS} space-y-2`} aria-labelledby="storage-stress-workspace-title">
        <h2
          id="storage-stress-workspace-title"
          className="font-display text-sm font-bold text-[var(--workspace-ink)]"
        >
          Species: {STRESS_SPECIES}
        </h2>
        <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
          Its own species, created for this purpose. Every row it writes has the id prefix{' '}
          <code className="font-mono">stress-</code>, a generated id shape for its table and the tag{' '}
          <code className="font-mono">storage-stress-generated</code>, so Clear removes exactly these
          rows and nothing else. Keeper rows found there:{' '}
          <strong className="text-[var(--workspace-ink)]">{keeperRows}</strong>. Rows Clear will
          remove now:{' '}
          <strong className="text-[var(--workspace-ink)]">{markedCount}</strong>.
        </p>
        {blockingKeeperRows > 0 ? (
          <p className="rounded-xl border border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] p-3 text-[11px] leading-relaxed text-[var(--workspace-ink)]">
            <strong>Refused:</strong> {blockingKeeperRows} keeper row
            {blockingKeeperRows === 1 ? '' : 's'} block this tool: inside {STRESS_SPECIES} or using
            an id shape it reserves. This tool never overwrites or removes a keeper row. Move those
            rows or change their ids, then run again.
          </p>
        ) : null}
        {refusal ? (
          <p className="rounded-xl border border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] p-3 text-[11px] leading-relaxed text-[var(--workspace-ink)]">
            Refused before writing: {refusal.count} keeper row
            {refusal.count === 1 ? '' : 's'} block the tool. Nothing was written.
          </p>
        ) : null}
        {spaceRefusal ? (
          <p
            role="alert"
            className="rounded-xl border border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] p-3 text-[11px] leading-relaxed text-[var(--workspace-ink)]"
          >
            <strong>Not started.</strong> {spaceRefusal}
          </p>
        ) : null}
        {recordRefused ? (
          <p className="rounded-xl border border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] p-3 text-[11px] leading-relaxed text-[var(--workspace-ink)]">
            <strong>No room for the run record.</strong> This browser&apos;s local storage is full, so
            the page cannot write down what it is about to do. Nothing was written. Clear space,
            then try again.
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
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            {deviceLine}
          </span>
        </div>
        <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
          Small is the default and the safest place to start. Each larger size says what it will do
          before you press it. Nothing runs by itself.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {STORAGE_STRESS_PRESETS.map((preset) => {
            const isDetonate = preset.id === 'detonate';
            const isSmall = preset.id === 'small';
            return (
              <button
                key={preset.id}
                type="button"
                disabled={busy || blockingKeeperRows > 0}
                onClick={() => {
                  if (isDetonate) {
                    setPendingPress('detonate');
                    return;
                  }
                  setPendingPress(null);
                  void handleRun(preset.id);
                }}
                className={`${BUTTON_CLASS} flex-col items-start text-left disabled:opacity-50 ${
                  isDetonate
                    ? 'border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)]'
                    : ''
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--workspace-ink)]">
                  {isDetonate ? <AlertTriangle className="h-4 w-4" aria-hidden="true" /> : null}
                  {PRESET_LABELS[preset.id]}
                  {isSmall ? (
                    <span className="rounded-full border border-[var(--workspace-sage)] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[var(--workspace-sage)]">
                      Default
                    </span>
                  ) : null}
                </span>
                <span className="text-[10px] font-normal leading-relaxed text-[var(--workspace-muted)]">
                  {describeCounts(preset.counts)}
                </span>
                <span className="text-[10px] font-normal leading-relaxed text-[var(--workspace-ink)]">
                  {PRESET_NOTES[preset.id]}
                </span>
              </button>
            );
          })}
        </div>
        {pendingPress === 'detonate' ? (
          <ConfirmPress
            question="Write the Detonate set?"
            detail={`It writes ${detonateRows.toLocaleString(
              'en-US'
            )} rows and needs about ${formatStorageStressBytes(
              detonateNeedsBytes
            )}. The app may become slow or fail; that is the measurement. This cannot be undone until you clear it.`}
            confirmLabel="Yes, write Detonate"
            cancelLabel="No, keep it clean"
            onConfirm={() => {
              setPendingPress(null);
              void handleRun('detonate');
            }}
            onCancel={() => setPendingPress(null)}
          />
        ) : null}
        <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
          Find the edge writes growing batches until this browser refuses or the tool reaches its cap
          of {describeStorageStressGrowthCap()}, then names the row count and the bytes at that
          point. Detonate is one fixed size; this one shows where a tight phone really stops.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy || blockingKeeperRows > 0}
            onClick={() => setPendingPress('edge')}
            className={`${BUTTON_CLASS} disabled:opacity-50`}
          >
            <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Find the edge</span>
          </button>
        </div>
        {pendingPress === 'edge' ? (
          <ConfirmPress
            question="Find where this phone stops?"
            detail={`It writes up to ${edgeReachable.rows.toLocaleString(
              'en-US'
            )} rows in ${edgeReachable.count.toLocaleString('en-US')} growing batches of ${(
              edgeBatches[0]?.animals ?? STORAGE_STRESS_GROWTH.startAnimals
            ).toLocaleString('en-US')} to ${edgeReachable.lastAnimals.toLocaleString(
              'en-US'
            )} animals (about ${formatStorageStressBytes(
              edgeEstimateBytes
            )} on disk if it reaches that size), and stops the moment the browser refuses or reaches the tool's cap: ${describeStorageStressGrowthCap()}. The app may become slow or fail; that is the measurement. Clear removes everything it wrote.`}
            confirmLabel="Yes, find the edge"
            cancelLabel="No, keep it clean"
            onConfirm={() => {
              setPendingPress(null);
              void handleFindEdge();
            }}
            onCancel={() => setPendingPress(null)}
          />
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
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

      <section
        className={`${CARD_CLASS} space-y-3 border-[var(--workspace-terracotta)]`}
        aria-labelledby="storage-stress-remove-title"
      >
        <h2
          id="storage-stress-remove-title"
          className="font-display text-sm font-bold text-[var(--workspace-ink)]"
        >
          Remove the set
        </h2>
        <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
          Clear deletes only rows this tool made in {STRESS_SPECIES}: the generated{' '}
          <code className="font-mono">stress-</code> ids carrying the{' '}
          <code className="font-mono">storage-stress-generated</code> tag, the photos they hold, the
          app&apos;s duplicate copy and the scratch files. Rows now marked:{' '}
          <strong className="text-[var(--workspace-ink)]">{markedCount.toLocaleString('en-US')}</strong>.
          Your own records are never touched.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy || markedCount === 0}
            onClick={() => setPendingPress('clear')}
            className={`${BUTTON_CLASS} disabled:opacity-50`}
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Clear the marked rows</span>
          </button>
        </div>
        {pendingPress === 'clear' ? (
          <ConfirmPress
            question={`Remove ${markedCount.toLocaleString('en-US')} marked rows?`}
            detail="This deletes the stress rows, the photos they hold, this app's duplicate copy and its scratch files. It cannot be undone; your own records are not touched."
            confirmLabel={`Yes, remove ${markedCount.toLocaleString('en-US')} rows`}
            cancelLabel="No, keep them"
            onConfirm={() => {
              setPendingPress(null);
              void handleClear();
            }}
            onCancel={() => setPendingPress(null)}
          />
        ) : null}
      </section>

      {busy ? (
        <section className={`${CARD_CLASS} space-y-2`} aria-labelledby="storage-stress-progress-title">
          <h2
            id="storage-stress-progress-title"
            className="font-display text-sm font-bold text-[var(--workspace-ink)]"
          >
            {phase === 'removing'
              ? `Removing ${clearPlanned.toLocaleString('en-US')} rows`
              : phase === 'backup'
                ? 'Taking a local backup'
                : phase === 'building'
                  ? 'Building the rows'
                  : phase === 'writing'
                    ? 'Writing the rows'
                    : phase === 'estimate'
                      ? 'Reading the space used'
                      : 'Working'}
          </h2>
          {phase === 'removing' ? (
            <p className="font-mono text-xs tabular-nums text-[var(--workspace-ink)]">
              {Math.max(0, clearPlanned - clearDone).toLocaleString('en-US')} left ·{' '}
              {formatDuration(elapsedMs)}
            </p>
          ) : (
            <p className="font-mono text-xs tabular-nums text-[var(--workspace-ink)]">
              {rowsWritten.toLocaleString('en-US')} of {rowsPlanned.toLocaleString('en-US')} rows
              this run · {rowsBeforeRun.toLocaleString('en-US')} already on disk ·{' '}
              {formatDuration(elapsedMs)}
            </p>
          )}
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-[var(--workspace-subtle)]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={Math.max(1, phase === 'removing' ? clearPlanned : rowsPlanned)}
            aria-valuenow={phase === 'removing' ? clearDone : rowsWritten}
          >
            <div
              className="h-full bg-[var(--workspace-sage)] transition-[width] duration-150"
              style={{
                width: `${Math.min(
                  100,
                  Math.round(
                    (phase === 'removing'
                      ? clearDone / Math.max(1, clearPlanned)
                      : rowsWritten / Math.max(1, rowsPlanned)) * 100
                  )
                )}%`,
              }}
            />
          </div>
        </section>
      ) : null}

      {edgeReport ? (
        <section
          className={`${CARD_CLASS} space-y-1 ${
            edgeReport.refusalKind ? 'border-[var(--workspace-danger)]' : ''
          }`}
          aria-labelledby="storage-stress-edge-title"
        >
          <h2
            id="storage-stress-edge-title"
            className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[var(--workspace-ink)]"
          >
            <Activity className="h-4 w-4 text-[var(--workspace-terracotta)]" aria-hidden="true" />
            {edgeReport.refusalKind
              ? 'Where this phone stopped'
              : edgeReport.capReason
                ? 'The tool stopped at its cap'
                : 'This phone held every batch'}
          </h2>
          <p className="text-sm font-semibold leading-relaxed text-[var(--workspace-ink)]">
            {edgeReport.refusalKind
              ? `Refused at ${edgeReport.rows.toLocaleString('en-US')} rows, in the ${(
                  edgeReport.refusedBatch?.animals ?? 0
                ).toLocaleString('en-US')}-animal batch.`
              : edgeReport.capReason
                ? "Stopped at the tool's cap; this phone did not refuse."
                : `No refusal: every batch fitted, ${edgeReport.rows.toLocaleString(
                    'en-US'
                  )} rows in all.`}
          </p>
          {edgeReport.capReason ? (
            <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              The cap is {describeStorageStressGrowthCap()}.
            </p>
          ) : null}
          <p className="text-[11px] leading-relaxed text-[var(--workspace-ink)]">
            {edgeReport.batchesDone.toLocaleString('en-US')} of{' '}
            {edgeBatches.length.toLocaleString('en-US')} batches written in{' '}
            {formatSeconds(edgeReport.elapsedMs)}. Bytes written by this run (includes rewrites):{' '}
            {formatStorageStressBytes(edgeReport.bytesWritten)}. Space this app uses in this
            browser:{' '}
            {edgeReport.bytesOnDisk === null
              ? 'not reported by this browser.'
              : `${formatBytes(edgeReport.bytesOnDisk)} from navigator.storage.estimate().`}
          </p>
          <p className="text-[10px] leading-relaxed text-[var(--workspace-muted)]">
            Bytes written counts every batch&apos;s write, and each batch rewrites the whole
            database image, so it is much larger than the space the rows finally take. The space
            figure is the browser&apos;s estimate for this whole site.
          </p>
          {edgeReport.refusalMessage ? (
            <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              The refusal: {edgeReport.refusalMessage}
            </p>
          ) : null}
          <p className="text-[10px] leading-relaxed text-[var(--workspace-muted)]">
            Rows marked for Clear: {markedCount.toLocaleString('en-US')}. Clear removes the stress
            rows, the photos they hold and this app&apos;s duplicate copy, then reports the space it
            freed.
          </p>
        </section>
      ) : null}

      {showLastNumbers ? (
        <section
          className={`${CARD_CLASS} space-y-2`}
          aria-labelledby="storage-stress-numbers-title"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="storage-stress-numbers-title"
              className="font-display text-sm font-bold text-[var(--workspace-ink)]"
            >
              Last numbers{activePreset ? `: ${PRESET_LABELS[activePreset]}` : ''}
            </h2>
            <button
              type="button"
              onClick={() => setNumbersDismissed(true)}
              className={`${BUTTON_CLASS} min-h-[40px]`}
            >
              <span>Dismiss</span>
            </button>
          </div>
          <p className="font-mono text-xs tabular-nums text-[var(--workspace-ink)]">
            {rowsWritten.toLocaleString('en-US')} of {rowsPlanned.toLocaleString('en-US')} rows
            this run · {rowsBeforeRun.toLocaleString('en-US')} already on disk ·{' '}
            {formatDuration(elapsedMs)}
          </p>
          <p className="text-[10px] leading-relaxed text-[var(--workspace-muted)]">
            The count and the time describe this run only. Rows that were already in the set are
            named apart from the rows it wrote. These stay on screen until you press Dismiss.
          </p>
        </section>
      ) : null}

      {clearedReport ? (
        <section
          className={`${CARD_CLASS} space-y-1`}
          aria-labelledby="storage-stress-cleared-title"
        >
          <h2
            id="storage-stress-cleared-title"
            className="font-display text-sm font-bold text-[var(--workspace-ink)]"
          >
            Cleared
          </h2>
          <p className="text-[11px] leading-relaxed text-[var(--workspace-ink)]">
            Removed {clearedReport.rows.toLocaleString('en-US')} rows in{' '}
            {formatDuration(clearedReport.elapsedMs)}. Whole-site browser storage estimate:{' '}
            {describeEstimateChange(clearedReport.estimateChangeBytes)}. It is the whole browser&apos;s
            footprint, not the space the rows returned: deleting rows leaves the SQLite file its size
            until later writes reuse the freed pages. Only rows this tool made were touched.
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
            Finished: {PRESET_LABELS[report.presetId]}
          </h2>
          <p className="text-sm font-semibold leading-relaxed text-[var(--workspace-ink)]">
            {report.rows.toLocaleString('en-US')} rows in {formatSeconds(report.elapsedMs)}
          </p>
          <p className="text-[11px] leading-relaxed text-[var(--workspace-ink)]">
            {rowsPerSecond(report.rows, report.elapsedMs).toLocaleString('en-US')} rows per second.
            Device: {deviceLine}.
          </p>
          <ul className="list-disc space-y-1 pl-4 text-[10px] leading-relaxed text-[var(--workspace-muted)]">
            <li>
              <strong>Rows:</strong> the animals, litters, photos and the one species row this run
              wrote. A litter counts once; its weigh-ins travel inside it, so this is not the number
              of database records.
            </li>
            <li>
              <strong>Seconds:</strong> from the local backup before the first write to the last
              write, on this device. They say how long the run took, not how fast the storage is.
            </li>
            <li>
              <strong>Rows per second:</strong> the rows above divided by those seconds, rounded.
              This is the figure to compare across phones.
            </li>
            <li>
              <strong>Space this app uses in this browser:</strong>{' '}
              {report.estimateUnsupported
                ? 'not reported by this browser.'
                : `${formatBytes(report.bytesOnDisk)} from navigator.storage.estimate(). It is the whole site's footprint, not this set's, and it can stay flat or go down between sizes.`}
            </li>
            <li>
              <strong>Bytes written by this run (includes rewrites):</strong>{' '}
              {formatStorageStressBytes(report.bytesWritten)} of database writes.{' '}
              {promisedPhotoBytes !== null
                ? `That covers the ${formatBytes(promisedPhotoBytes)} of decoded photo bytes this set writes (about ${formatBytes(
                    promisedPhotoTextBytes ?? 0
                  )} as base64 text in the database).`
                : ''}{' '}
              This is the cost of the rows above on this device, and the figure to compare between
              sizes: it grows with the set, not with the square of it.
            </li>
          </ul>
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
            {failure.presetId === 'clear'
              ? `Clear stopped after ${formatDuration(failure.elapsedMs)} with ${failure.rows.toLocaleString('en-US')} rows removed. Message: ${failure.message}`
              : `${failure.rows.toLocaleString('en-US')} rows written before the failure, ${RUN_LABELS[failure.presetId]} run, after ${formatDuration(failure.elapsedMs)}. Message: ${failure.message}`}
          </p>
          <p className="text-[10px] leading-relaxed text-[var(--workspace-muted)]">
            {failure.presetId === 'clear'
              ? 'The remaining marked rows stay on the page. Press Clear again to remove them.'
              : 'Clear the marked rows to remove the partial set, then try a smaller size.'}
          </p>
        </section>
      ) : null}

      <section className={`${CARD_CLASS} space-y-2`} aria-labelledby="storage-stress-sites-title">
        <h2
          id="storage-stress-sites-title"
          className="font-display text-sm font-bold text-[var(--workspace-ink)]"
        >
          Tools on other sites
        </h2>
        <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
          Not ours. Each one opens in a new tab, and this page never runs their code.
        </p>
        <p className="rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] p-3 text-[11px] font-semibold leading-relaxed text-[var(--workspace-ink)]">
          Hand-back warning: {outsideTools.notice ||
            'Clear any data a tool leaves on this device before the phone goes back to its owner.'}
        </p>
        <ul className="space-y-2">
          {outsideTools.tools.map((tool) => (
            <li
              key={tool.id}
              className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3"
            >
              <a
                href={tool.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-[var(--workspace-ink)] underline underline-offset-2"
              >
                {tool.name} ↗
              </a>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
                {tool.does} {tool.tidiesUp}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
