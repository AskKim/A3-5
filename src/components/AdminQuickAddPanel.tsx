/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Admin Quick Add button and panel on Add Rabbit Record. One press adds a
 * chosen count of random made-up rabbits; Clear removes only the rabbits this tool made.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin-owned mounted panel (`AdminQuickAddPanel`). `MODULE_MOUNTED_PANELS.admin` stubs this file
 * to `() => null` in a keeper build, and `ModuleOwned` drops it at runtime while `admin` is hidden.
 * It reaches the open adapter through the existing `getStorageStressAdapter` port and asks the
 * parent to refresh the snapshot after a direct batch write or clear.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ADMIN_QUICK_ADD_COUNT_PRESETS,
  ADMIN_QUICK_ADD_CUSTOM_MAX,
  ADMIN_QUICK_ADD_CUSTOM_MIN,
  ADMIN_QUICK_ADD_TAG,
  buildAdminQuickAddBatch,
  clampAdminQuickAddCount,
  selectAdminQuickAddIds,
  type AdminQuickAddPhoto,
} from '../domain/adminQuickAdd';
import type { SpeciesProfile, WorkspaceSnapshot } from '../domain/models';
import { getStorageStressAdapter } from '../app/ports/storageStress';
import {
  clearAdminQuickAddIds,
  writeAdminQuickAddBatch,
  type AdminQuickAddWriteAdapter,
} from '../app/ports/adminQuickAddRun';
import {
  loadCachedAdminQuickAddPack,
  type AdminQuickAddPackLoad,
} from '../app/adminQuickAddPack';

export interface AdminQuickAddPanelProps {
  readonly speciesProfile: SpeciesProfile;
  readonly snapshot: WorkspaceSnapshot;
  readonly onRefreshWorkspace?: () => Promise<void> | void;
  /** Test seam: real screens use the open adapter from the Storage Stress port. */
  readonly adapter?: AdminQuickAddWriteAdapter | null;
  /** Test seam: real screens read the device cache only. */
  readonly loadPack?: () => Promise<AdminQuickAddPackLoad>;
  /** Test seam for reproducible batches. */
  readonly now?: () => number;
  readonly random?: () => number;
}

const BUTTON_CLASS =
  'min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center justify-center gap-1.5';

function errorLine(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function AdminQuickAddPanel({
  speciesProfile,
  snapshot,
  onRefreshWorkspace,
  adapter,
  loadPack = loadCachedAdminQuickAddPack,
  now = Date.now,
  random,
}: AdminQuickAddPanelProps) {
  const [open, setOpen] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<number | null>(10);
  const [customCount, setCustomCount] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [packPhotos, setPackPhotos] = useState<AdminQuickAddPhoto[]>([]);
  const [packLoading, setPackLoading] = useState(true);
  const [generatedAnimalIds, setGeneratedAnimalIds] = useState<string[]>([]);
  const [generatedPhotoIds, setGeneratedPhotoIds] = useState<string[]>([]);
  const [clearedAnimalIds, setClearedAnimalIds] = useState<string[]>([]);
  const [clearedPhotoIds, setClearedPhotoIds] = useState<string[]>([]);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    let active = true;
    void loadPack()
      .then((loaded) => {
        if (!active) return;
        setPackPhotos(loaded.photos);
      })
      .catch(() => {
        if (active) setPackPhotos([]);
      })
      .finally(() => {
        if (active) setPackLoading(false);
      });
    return () => {
      active = false;
      mountedRef.current = false;
    };
  }, [loadPack]);

  const count =
    selectedPreset ?? clampAdminQuickAddCount(Number.parseInt(customCount, 10) || 1);
  const customInRange =
    selectedPreset !== null ||
    (Number.isInteger(Number(customCount)) &&
      Number(customCount) >= ADMIN_QUICK_ADD_CUSTOM_MIN &&
      Number(customCount) <= ADMIN_QUICK_ADD_CUSTOM_MAX);

  const selectedIds = useMemo(() => {
    const base = selectAdminQuickAddIds(snapshot);
    const clearedAnimals = new Set(clearedAnimalIds);
    const clearedPhotos = new Set(clearedPhotoIds);
    return {
      animalIds: Array.from(new Set([...base.animalIds, ...generatedAnimalIds])).filter(
        (id) => !clearedAnimals.has(id)
      ),
      photoIds: Array.from(new Set([...base.photoIds, ...generatedPhotoIds])).filter(
        (id) => !clearedPhotos.has(id)
      ),
    };
  }, [snapshot, generatedAnimalIds, generatedPhotoIds, clearedAnimalIds, clearedPhotoIds]);

  const clearableCount = selectedIds.animalIds.length + selectedIds.photoIds.length;
  const resolveAdapter = (): AdminQuickAddWriteAdapter | null =>
    adapter === undefined ? getStorageStressAdapter() : adapter;

  const handleAdd = async () => {
    setError(null);
    setStatus(null);
    if (!customInRange) {
      setError(
        `Enter a whole number from ${ADMIN_QUICK_ADD_CUSTOM_MIN} to ${ADMIN_QUICK_ADD_CUSTOM_MAX}.`
      );
      return;
    }
    const writeAdapter = resolveAdapter();
    if (!writeAdapter) {
      setError('The local database is not ready yet. Try again in a moment.');
      return;
    }
    setBusy(true);
    try {
      const batch = buildAdminQuickAddBatch({
        species: speciesProfile.name,
        count,
        photos: packPhotos,
        exampleBreeds: speciesProfile.exampleBreeds,
        now: new Date(now()).toISOString(),
        random,
      });
      const written = await writeAdminQuickAddBatch(writeAdapter, batch);
      if (!mountedRef.current) return;
      setGeneratedAnimalIds((prev) => [...prev, ...batch.animals.map((animal) => animal.id)]);
      setGeneratedPhotoIds((prev) => [...prev, ...batch.photos.map((photo) => photo.id)]);
      setClearedAnimalIds((prev) =>
        prev.filter((id) => !batch.animals.some((animal) => animal.id === id))
      );
      setClearedPhotoIds((prev) =>
        prev.filter((id) => !batch.photos.some((photo) => photo.id === id))
      );
      await onRefreshWorkspace?.();
      if (!mountedRef.current) return;
      setStatus(
        `Added ${written.animals} quick-add rabbit${written.animals === 1 ? '' : 's'}${
          written.photos > 0
            ? ` with ${written.photos} photo${written.photos === 1 ? '' : 's'}`
            : ' (text only)'
        }. Every row is tagged ${ADMIN_QUICK_ADD_TAG}.`
      );
    } catch (err) {
      if (mountedRef.current) {
        setError(errorLine(err, 'Could not add quick-add rabbits. Nothing was cleared.'));
      }
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  const handleClear = async () => {
    setError(null);
    setStatus(null);
    if (selectedIds.animalIds.length === 0 && selectedIds.photoIds.length === 0) return;
    const writeAdapter = resolveAdapter();
    if (!writeAdapter) {
      setError('The local database is not ready yet. Try again in a moment.');
      return;
    }
    setBusy(true);
    const ids = {
      animalIds: [...selectedIds.animalIds],
      photoIds: [...selectedIds.photoIds],
    };
    try {
      const removed = await clearAdminQuickAddIds(writeAdapter, ids);
      if (!mountedRef.current) return;
      setClearedAnimalIds((prev) => [...new Set([...prev, ...ids.animalIds])]);
      setClearedPhotoIds((prev) => [...new Set([...prev, ...ids.photoIds])]);
      setGeneratedAnimalIds((prev) => prev.filter((id) => !ids.animalIds.includes(id)));
      setGeneratedPhotoIds((prev) => prev.filter((id) => !ids.photoIds.includes(id)));
      await onRefreshWorkspace?.();
      if (!mountedRef.current) return;
      setStatus(
        `Cleared ${removed.animals} quick-add rabbit${removed.animals === 1 ? '' : 's'} and ${
          removed.photos
        } photo${removed.photos === 1 ? '' : 's'}. Other records were not touched.`
      );
    } catch (err) {
      if (mountedRef.current) {
        setError(errorLine(err, 'Clear stopped before finishing. Check the quick-add rows and try again.'));
      }
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={`${BUTTON_CLASS} whitespace-nowrap`}
      >
        Admin Quick Add
      </button>
      {open ? (
        <div
          role="region"
          aria-label="Admin Quick Add panel"
          className="order-last basis-full w-full rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-2 text-xs"
        >
          <p className="leading-relaxed text-[var(--workspace-muted)]">
            Adds random test rabbits to {speciesProfile.name}. Every rabbit gets a{' '}
            <code className="font-mono">qadd-</code> id and the{' '}
            <code className="font-mono">{ADMIN_QUICK_ADD_TAG}</code> tag. Clear removes only those
            rabbits; sample, stress and keeper rows stay.
          </p>
          <div className="flex flex-wrap items-end gap-2">
            <span className="font-semibold text-[var(--workspace-ink)]">Count:</span>
            {ADMIN_QUICK_ADD_COUNT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                aria-pressed={selectedPreset === preset}
                onClick={() => {
                  setSelectedPreset(preset);
                  setCustomCount('');
                  setError(null);
                }}
                className={`min-h-[34px] min-w-[38px] px-2.5 rounded-lg border text-xs font-semibold ${
                  selectedPreset === preset
                    ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                    : 'border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
                }`}
              >
                {preset}
              </button>
            ))}
            <label className="flex items-center gap-1.5">
              <span className="text-[var(--workspace-muted)]">Custom</span>
              <input
                type="number"
                min={ADMIN_QUICK_ADD_CUSTOM_MIN}
                max={ADMIN_QUICK_ADD_CUSTOM_MAX}
                step={1}
                value={customCount}
                onChange={(event) => {
                  setCustomCount(event.target.value);
                  setSelectedPreset(null);
                  setError(null);
                }}
                aria-label="Custom rabbit count"
                className="w-20 min-h-[34px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] font-mono tabular-nums"
              />
            </label>
          </div>
          <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]" role="note">
            {packLoading
              ? 'Checking the device for the quick-add photo pack…'
              : packPhotos.length > 0
                ? `Photo pack: ${packPhotos.length} cached photo${
                    packPhotos.length === 1 ? '' : 's'
                  } on this device.`
                : 'Photo pack: not cached on this device — text-only generation still works. Download it on Admin → Installer builds.'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy || !customInRange}
              onClick={() => void handleAdd()}
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-55"
            >
              {busy ? 'Working…' : `Add ${count} quick-add rabbits`}
            </button>
            <button
              type="button"
              disabled={busy || clearableCount === 0}
              onClick={() => void handleClear()}
              className={BUTTON_CLASS}
            >
              Clear quick-add rabbits ({clearableCount})
            </button>
          </div>
          {status ? (
            <p role="status" className="leading-relaxed text-[var(--workspace-ink)]">
              {status}
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="leading-relaxed text-[var(--workspace-danger)]">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
