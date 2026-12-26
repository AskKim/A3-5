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

import { useEffect, useMemo, useState } from 'react';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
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

interface AdminQuickAddPanelProps {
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

const BUTTON_CLASS = 'min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold';
const COUNT_ERROR = 'Enter 1–200.';
const CUSTOM_BUTTON_CLASS =
  'min-h-[38px] rounded-lg bg-[var(--workspace-sage)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-55';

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
  const submitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const [error, setError] = useState<string | null>(null);
  const [packPhotos, setPackPhotos] = useState<AdminQuickAddPhoto[]>([]);
  const [packLoading, setPackLoading] = useState(true);
  const [added, setAdded] = useState<{ a: string[]; p: string[] }>({ a: [], p: [] });
  const [cleared, setCleared] = useState<{ a: string[]; p: string[] }>({ a: [], p: [] });

  useEffect(() => {
    let active = true;
    void loadPack().then((loaded) => {
      if (active) {
        setPackPhotos(loaded.photos);
        setPackLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [loadPack]);

  const custom = Number(customCount);
  const customInRange =
    selectedPreset !== null ||
    (Number.isInteger(custom) &&
      custom >= ADMIN_QUICK_ADD_CUSTOM_MIN &&
      custom <= ADMIN_QUICK_ADD_CUSTOM_MAX);
  const count = selectedPreset ?? clampAdminQuickAddCount(custom || 1);
  const shownError = customInRange ? error : COUNT_ERROR;
  const { animalIds, photoIds } = useMemo(() => {
    const baseIds = selectAdminQuickAddIds(snapshot);
    return {
      animalIds: [...new Set([...baseIds.animalIds, ...added.a])].filter(
        (id) => !cleared.a.includes(id)
      ),
      photoIds: [...new Set([...baseIds.photoIds, ...added.p])].filter(
        (id) => !cleared.p.includes(id)
      ),
    };
  }, [snapshot, added, cleared]);
  const clearableCount = animalIds.length + photoIds.length;
  const resolveAdapter = (): AdminQuickAddWriteAdapter | null =>
    adapter === undefined ? getStorageStressAdapter() : adapter;

  const handleAdd = async () => {
    setError(null);
    if (!customInRange) {
      setError(COUNT_ERROR);
      return;
    }
    const writeAdapter = resolveAdapter();
    if (!writeAdapter) {
      setError('Database not ready.');
      return;
    }
    await submitLock.runLocked(async () => {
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
        await writeAdminQuickAddBatch(writeAdapter, batch);
        setAdded((prev) => ({
          a: [...prev.a, ...batch.animals.map((row) => row.id)],
          p: [...prev.p, ...batch.photos.map((row) => row.id)],
        }));
        await onRefreshWorkspace?.();
      } catch (err) {
        // Shown in the panel alert; the workspace refresh and other rows stay untouched.
        setError(err instanceof Error && err.message ? err.message : 'Could not add.');
      } finally {
        setBusy(false);
      }
    });
  };

  const handleClear = async () => {
    setError(null);
    if (clearableCount === 0) return;
    const writeAdapter = resolveAdapter();
    if (!writeAdapter) {
      setError('Database not ready.');
      return;
    }
    setBusy(true);
    const ids = { animalIds, photoIds };
    try {
      await clearAdminQuickAddIds(writeAdapter, ids);
      setCleared((prev) => ({
        a: [...prev.a, ...animalIds],
        p: [...prev.p, ...photoIds],
      }));
      await onRefreshWorkspace?.();
    } catch (err) {
      // Shown in the panel alert; only the confirmed qadd ids were attempted.
      setError(err instanceof Error && err.message ? err.message : 'Clear stopped.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={BUTTON_CLASS}
      >
        Admin Quick Add
      </button>
      {open ? (
        <div
          role="region"
          aria-label="Admin Quick Add panel"
          className="order-last basis-full rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-2 space-y-1"
        >
          <p className="text-[var(--workspace-muted)]">
            Random test rabbits for {speciesProfile.name}: qadd- ids, {ADMIN_QUICK_ADD_TAG} tag;
            Clear removes only those.
          </p>
          <div className="flex flex-wrap items-end gap-2">
            <span className="font-semibold">Count:</span>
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
                className={`min-h-[34px] min-w-[38px] rounded-lg border px-2.5 text-xs font-semibold ${
                  selectedPreset === preset
                    ? 'bg-[var(--workspace-sage)] text-white'
                    : 'bg-[var(--workspace-surface)]'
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
                className="w-20 min-h-[34px] rounded-lg border bg-[var(--workspace-surface)] px-2 font-mono"
              />
            </label>
          </div>
          <p className="text-[var(--workspace-muted)]" role="note">
            {packLoading
              ? 'Checking photo pack…'
              : packPhotos.length > 0
                ? `Photo pack: ${packPhotos.length} cached.`
                : 'No cached pack — text-only works. Download on Admin → Installer builds.'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy || submitLock.isSubmitting || !customInRange}
              onClick={() => void handleAdd()}
              className={CUSTOM_BUTTON_CLASS}
            >
              {busy || submitLock.isSubmitting
                ? 'Working…'
                : `Add ${count} quick-add rabbit${count > 1 ? 's' : ''}`}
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
          {shownError && (
            <p role="alert" className="text-[var(--workspace-danger)]">
              {shownError}
            </p>
          )}
        </div>
      ) : null}
    </>
  );
}
