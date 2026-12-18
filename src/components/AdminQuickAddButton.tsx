/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Admin Quick Add button in the Add Rabbit Record header. It belongs to
 * the admin module, opens a small panel, and adds a chosen number of varied test rabbits without
 * leaving the form.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin-owned panel mounted on the Add form. `MODULE_MOUNTED_PANELS.admin` stubs this file to
 * `() => null` in a keeper build, so none of its code enters the entry chunk. At runtime the
 * component renders nothing unless `isAppRouteEnabled('admin')` is true. Generated rows go through
 * the same `onSaveAnimal` and `onSaveCareLog` paths the screens use, and Clear removes only rows
 * accepted by `selectQuickAddRows` (qadd animal id plus the `admin-quick-add` tag).
 */

import { Plus, Trash2, Upload } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  QUICK_ADD_COUNT_PRESETS,
  QUICK_ADD_CUSTOM_MAX,
  QUICK_ADD_CUSTOM_MIN,
  buildQuickAddBatch,
  isQuickAddAnimal,
  resolveQuickAddCount,
  selectQuickAddRows,
  type QuickAddCareLogDraft,
  type QuickAddPhotoPack,
} from '../domain/adminQuickAdd';
import type { AnimalSaveDraft } from '../domain/animalConflicts';
import type { OptimizedImagePayload } from '../domain/imageOptimizationSpec';
import type { Animal, AnimalPhoto, CareLog, SpeciesProfile, WorkspaceSnapshot } from '../domain/models';
import { isAppRouteEnabled } from '../app/ModuleHider';
import {
  loadQuickAddPhotoPack,
  loadQuickAddPhotoPackFromFile,
} from '../app/ports/adminQuickAdd';
import { getStorageStressAdapter } from '../app/ports/storageStress';

export interface AdminQuickAddButtonProps {
  readonly profile: SpeciesProfile;
  readonly animals: Animal[];
  readonly photos?: AnimalPhoto[];
  readonly careLogs?: CareLog[];
  readonly snapshot?: WorkspaceSnapshot;
  readonly breeder: string;
  readonly owner: string;
  readonly onSave: (
    draft: AnimalSaveDraft,
    pendingPhotos?: Array<OptimizedImagePayload & { caption?: string }>
  ) => Promise<string | null | void> | string | null | void;
  readonly onSaveLog?: (
    draft: QuickAddCareLogDraft
  ) => Promise<boolean | void> | boolean | void;
  readonly onAfterClear?: () => Promise<void> | void;
}

type PackStatus = 'idle' | 'loading' | 'ready' | 'unavailable';

interface QuickAddResult {
  readonly kind: 'added' | 'cleared' | 'error';
  readonly added?: number;
  readonly cleared?: number;
  readonly photos?: number;
  readonly careLogs?: number;
  readonly elapsedMs?: number;
  readonly textOnly?: boolean;
  readonly message?: string;
}

function localTodayIso(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function formatMs(ms: number): string {
  if (ms < 1000) return `${Math.max(0, Math.round(ms))} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

function yieldToUi(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

export function AdminQuickAddButton({
  profile,
  animals,
  photos = [],
  careLogs = [],
  snapshot,
  breeder,
  owner,
  onSave,
  onSaveLog,
  onAfterClear,
}: AdminQuickAddButtonProps) {
  const enabled = isAppRouteEnabled('admin');
  const [open, setOpen] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<number | null>(10);
  const [customCount, setCustomCount] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<QuickAddResult | null>(null);
  const [pack, setPack] = useState<QuickAddPhotoPack | null>(null);
  const [packStatus, setPackStatus] = useState<PackStatus>('idle');
  const [packMessage, setPackMessage] = useState('');
  const packFileRef = useRef<HTMLInputElement | null>(null);
  const seedCounterRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!enabled || !open || packStatus !== 'idle') return;
    const controller = new AbortController();
    setPackStatus('loading');
    void loadQuickAddPhotoPack({ signal: controller.signal }).then((loaded) => {
      if (!mountedRef.current) return;
      if (loaded.ok) {
        setPack(loaded.pack);
        setPackStatus('ready');
        setPackMessage(
                      loaded.source === 'cache'
            ? `Photo pack ready: ${loaded.pack.photos.length} photo${loaded.pack.photos.length === 1 ? '' : 's'}, cached on this device.`
            : `Photo pack downloaded and cached: ${loaded.pack.photos.length} photo${loaded.pack.photos.length === 1 ? '' : 's'}.`
        );
      } else {
        setPack(null);
        setPackStatus('unavailable');
        setPackMessage(loaded.message);
      }
    });
    return () => controller.abort();
  }, [enabled, open, packStatus]);

  const snapshotForClear = useMemo(
    () =>
      snapshot ?? {
        animals,
        animalPhotos: photos,
        careLogs,
      },
    [snapshot, animals, photos, careLogs]
  );

  const clearable = useMemo(
    () => selectQuickAddRows(snapshotForClear),
    [snapshotForClear]
  );
  const clearableTotal =
    clearable.animalIds.length + clearable.photoIds.length + clearable.careLogIds.length;

  if (!enabled) return null;

  const nextSeed = (): number => {
    seedCounterRef.current = (seedCounterRef.current + 1) >>> 0;
    const mixed =
      (Date.now() ^ Math.floor(Math.random() * 0xffffffff) ^ (seedCounterRef.current * 0x9e3779b1)) >>>
      0;
    return mixed || seedCounterRef.current || 1;
  };

  const handleAdd = async () => {
    if (busy) return;
    const count = resolveQuickAddCount(selectedPreset, customCount);
    if (count === null) {
      setResult({
        kind: 'error',
        message: `Enter a whole number from ${QUICK_ADD_CUSTOM_MIN} to ${QUICK_ADD_CUSTOM_MAX}.`,
      });
      return;
    }
    setBusy(true);
    setResult(null);
    const started = Date.now();
    const batch = buildQuickAddBatch({
      count,
      seed: nextSeed(),
      speciesProfile: profile,
      existingAnimals: animals,
      photoPack: pack,
      breederName: breeder,
      ownerName: owner,
      todayIso: localTodayIso(),
    });
    let added = 0;
    let photos = 0;
    let careLogs = 0;
    let failures = 0;
    try {
      for (let index = 0; index < batch.records.length; index += 1) {
        const record = batch.records[index]!;
        try {
          const saved = await onSave(
            record.draft,
            record.photos.length > 0 ? record.photos : undefined
          );
          if (saved === null) {
            failures += 1;
          } else {
            added += 1;
            photos += record.photos.length;
            const savedId =
              typeof saved === 'string' && saved.trim() ? saved.trim() : record.id;
            if (onSaveLog) {
              for (const log of record.careLogs) {
                try {
                  const savedLog = await onSaveLog({ ...log, animalId: savedId });
                  if (savedLog !== false) careLogs += 1;
                } catch {
                  // A refused care log does not undo the animal that already saved.
                }
              }
            }
          }
        } catch {
          // One rejected save is counted and does not stop the batch.
          failures += 1;
        }
        if (index > 0 && index % 10 === 0) await yieldToUi();
      }
      if (!mountedRef.current) return;
      setResult({
        kind: 'added',
        added,
        photos,
        careLogs,
        elapsedMs: Date.now() - started,
        textOnly: !batch.usedPhotoPack,
        ...(failures > 0
          ? { message: `${failures} record${failures === 1 ? '' : 's'} did not save and can be tried again.` }
          : {}),
      });
    } catch (error) {
      // The panel shows the error; busy is cleared in finally.
      if (!mountedRef.current) return;
      setResult({
        kind: 'error',
        added,
        elapsedMs: Date.now() - started,
        message: error instanceof Error ? error.message : 'Could not add these rabbits.',
      });
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  const handleClear = async () => {
    if (busy) return;
    const rows = selectQuickAddRows(snapshotForClear);
    const total = rows.animalIds.length + rows.photoIds.length + rows.careLogIds.length;
    if (total === 0) {
      setResult({ kind: 'cleared', cleared: 0, elapsedMs: 0, message: 'Nothing to clear.' });
      return;
    }
    setBusy(true);
    setResult(null);
    const started = Date.now();
    try {
      const adapter = getStorageStressAdapter();
      if (!adapter) throw new Error('The local database is not open.');
      if (rows.photoIds.length > 0) {
        if (adapter.deleteAnimalPhotosBatch) {
          await adapter.deleteAnimalPhotosBatch(rows.photoIds);
        } else {
          for (const id of rows.photoIds) await adapter.deleteAnimalPhoto(id);
        }
      }
      if (adapter.deleteCareLog) {
        for (const id of rows.careLogIds) await adapter.deleteCareLog(id);
      }
      if (rows.animalIds.length > 0) {
        await adapter.deleteAnimalsBatch(rows.animalIds);
      }
      await onAfterClear?.();
      if (!mountedRef.current) return;
      setResult({
        kind: 'cleared',
        cleared: total,
        elapsedMs: Date.now() - started,
      });
    } catch (error) {
      // Clear failure is shown in the result panel; some generated rows may remain.
      if (!mountedRef.current) return;
      setResult({
        kind: 'error',
        message:
          error instanceof Error
            ? `Clear failed: ${error.message}`
            : 'Clear failed. Some generated rows may remain.',
      });
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  const handlePackFile = async (file: File | undefined) => {
    if (!file) return;
    const loaded = await loadQuickAddPhotoPackFromFile(file);
    if (!mountedRef.current) return;
    if (loaded.ok) {
      setPack(loaded.pack);
      setPackStatus('ready');
      setPackMessage(
        `Photo pack loaded and cached: ${loaded.pack.photos.length} photo${loaded.pack.photos.length === 1 ? '' : 's'}.`
      );
    } else {
      setPackStatus(pack ? 'ready' : 'unavailable');
      setPackMessage(loaded.message);
    }
  };

  const photoCount = pack?.photos.length ?? 0;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Admin Quick Add"
        title="Admin Quick Add"
        className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5 whitespace-nowrap"
      >
        <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Admin Quick Add</span>
      </button>

      {open ? (
        <section
          aria-label="Admin Quick Add panel"
          className="absolute right-0 top-full mt-2 z-30 w-[min(92vw,42rem)] max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] shadow-xl p-3 sm:p-4 space-y-3 text-left"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--workspace-ink)]">
                Admin Quick Add
              </h3>
              <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
                Adds varied test {profile.name.toLowerCase()} records tagged{' '}
                <code className="font-mono">admin-quick-add</code> with ids starting{' '}
                <code className="font-mono">qadd-</code>. They save and back up like normal records;
                Clear removes only those rows.
              </p>
            </div>
            <span className="text-[10px] font-mono text-[var(--workspace-muted)]">
              {photoCount > 0
                ? `${photoCount} photos ready`
                : packStatus === 'loading'
                  ? 'checking photo pack…'
                  : 'no photo pack'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 min-w-0 space-y-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="How many to add">
                {QUICK_ADD_COUNT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={selectedPreset === preset}
                    onClick={() => {
                      setSelectedPreset(preset);
                      setCustomCount('');
                    }}
                    className={`min-h-[36px] px-3 py-1 rounded-lg border text-xs font-semibold ${
                      selectedPreset === preset
                        ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                        : 'border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--workspace-muted)]">
                  <span>Custom</span>
                  <input
                    type="number"
                    min={QUICK_ADD_CUSTOM_MIN}
                    max={QUICK_ADD_CUSTOM_MAX}
                    inputMode="numeric"
                    value={customCount}
                    aria-label="Custom rabbit count"
                    placeholder="1–500"
                    onChange={(event) => {
                      setCustomCount(event.target.value);
                      setSelectedPreset(null);
                    }}
                    className="w-20 min-h-[36px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs text-[var(--workspace-ink)]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleAdd()}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{busy ? 'Working…' : 'Add'}</span>
                </button>
                <button
                  type="button"
                  disabled={busy || clearableTotal === 0}
                  onClick={() => void handleClear()}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Clear generated rows{clearableTotal > 0 ? ` (${clearableTotal})` : ''}</span>
                </button>
              </div>

              <div className="space-y-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
                <p>
                  {packStatus === 'ready'
                    ? packMessage
                    : packStatus === 'loading'
                      ? 'Looking for the cached photo pack…'
                      : packStatus === 'unavailable'
                        ? `No photo pack downloaded yet, so rabbits are added without photos. ${packMessage} Download it from Admin → Installer builds, then load that file here.`
                        : 'Photo pack is checked when this panel opens. Without it, rabbits are added without photos.'}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={packFileRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = '';
                      void handlePackFile(file);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => packFileRef.current?.click()}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold inline-flex items-center gap-1.5"
                  >
                    <Upload className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Load photo pack file</span>
                  </button>
                </div>
              </div>
            </div>

            {result ? (
              <div
                role="status"
                aria-live="polite"
                className="sm:w-56 shrink-0 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-2 text-xs leading-relaxed text-[var(--workspace-ink)]"
              >
                {result.kind === 'added' ? (
                  <>
                    <p className="font-semibold">
                      Added {result.added ?? 0} rabbit{result.added === 1 ? '' : 's'} in{' '}
                      {formatMs(result.elapsedMs ?? 0)}.
                    </p>
                    <p className="text-[11px] text-[var(--workspace-muted)]">
                      {result.photos ?? 0} photo{(result.photos ?? 0) === 1 ? '' : 's'} ·{' '}
                      {result.careLogs ?? 0} care log{(result.careLogs ?? 0) === 1 ? '' : 's'}.
                      {result.textOnly
                        ? ' No photo pack yet, so these were added without photos.'
                        : ''}
                    </p>
                    {result.message ? (
                      <p className="text-[11px] text-[var(--workspace-danger)]">{result.message}</p>
                    ) : null}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleClear()}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Trash2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                  </>
                ) : null}
                {result.kind === 'cleared' ? (
                  <>
                    <p className="font-semibold">
                      Cleared {result.cleared ?? 0} generated row
                      {(result.cleared ?? 0) === 1 ? '' : 's'} in {formatMs(result.elapsedMs ?? 0)}.
                    </p>
                    <p className="text-[11px] text-[var(--workspace-muted)]">
                      {result.message ?? 'Keeper records were not touched.'}
                    </p>
                  </>
                ) : null}
                {result.kind === 'error' ? (
                  <p className="text-[var(--workspace-danger)]">{result.message}</p>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
