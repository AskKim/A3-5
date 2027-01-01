/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One button on the species dashboard that opens the camera, then asks which animal the photo is for before saving it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Quick Snap Animal Photo shortcut for WO-76. Opens a hidden `capture="environment"` file input,
 * shrinks the photo through the shared `validatePhotoFiles` / `optimizePhotoFiles` port helpers,
 * then opens a compact confirmation sheet with a thumbnail, animal picker, optional caption and
 * Save/Cancel. Cancel and Escape close the sheet without saving and without error noise.
 */
import { useRef, useState } from 'react';
import { resolveImageOptimizationPreset, type ImageOptimizationPresetId, type OptimizedImagePayload } from '../../domain/imageOptimizationSpec';
import {
  optimizePhotoFiles,
  PHOTO_PREPARE_FAILED_SENTENCE,
  validatePhotoFiles,
} from '../../app/ports/imageOptimizer';
import type { Animal } from '../../domain/models';
import { resolveDefaultPhotoTargetId } from '../../domain/quickSnapPhotoTarget';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogShell } from '../DialogShell';

const BTN = 'min-h-11 min-w-11 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-4 font-semibold';
const PRIMARY = 'min-h-11 min-w-11 rounded-xl bg-[var(--workspace-sage)] px-4 font-semibold text-[var(--workspace-on-sage)]';
const FIELD = 'min-h-11 w-full rounded-xl min-w-0 border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3';
const LABEL = 'block text-xs font-semibold text-[var(--workspace-muted)]';

interface QuickSnapPhotoButtonProps {
  animals: Animal[];
  recentAnimalId: string | null;
  optimizationPresetId?: ImageOptimizationPresetId;
  onSavePhoto: (
    animal: Animal,
    payload: OptimizedImagePayload & { caption?: string }
  ) => Promise<void>;
}

export function QuickSnapPhotoButton({
  animals,
  recentAnimalId,
  optimizationPresetId,
  onSavePhoto,
}: QuickSnapPhotoButtonProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [pending, setPending] = useState<OptimizedImagePayload | null>(null);
  const [targetId, setTargetId] = useState('');
  const [caption, setCaption] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const preset = resolveImageOptimizationPreset(optimizationPresetId);
  const selectableAnimals = animals.filter((animal) => !animal.deletedAtIso);

  const closeSheet = () => {
    setPending(null);
    setErrorMessage('');
  };

  const dialogRef = useAccessibleDialog({
    isOpen: Boolean(pending),
    onClose: closeSheet,
  });

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    // A cancelled picker delivers no file; return with no noise.
    if (!file) return;
    setErrorMessage('');
    setStatusMessage('');
    try {
      const validation = validatePhotoFiles([file]);
      if (validation.error) {
        setErrorMessage(validation.error);
        return;
      }
      const { optimizedBatch, error } = await optimizePhotoFiles(validation.files, preset);
      const payload = optimizedBatch[0];
      if (payload) {
        setPending(payload);
        setTargetId(resolveDefaultPhotoTargetId(selectableAnimals, recentAnimalId));
        setCaption('');
        return;
      }
      if (error) setErrorMessage(PHOTO_PREPARE_FAILED_SENTENCE);
    } catch {
      setErrorMessage(PHOTO_PREPARE_FAILED_SENTENCE);
    }
  };

  const handleSave = async () => {
    if (!pending || isSaving) return;
    const target = selectableAnimals.find((animal) => animal.id === targetId);
    if (!target) {
      setErrorMessage('Choose an animal to attach this photo to.');
      return;
    }
    setIsSaving(true);
    setErrorMessage('');
    try {
      const trimmedCaption = caption.trim();
      await onSavePhoto(target, {
        ...pending,
        ...(trimmedCaption ? { caption: trimmedCaption } : {}),
      });
      setPending(null);
      setStatusMessage(`Photo saved to ${target.name}.`);
    } catch (err) {
      setErrorMessage(err instanceof Error && err.message ? err.message : 'Could not save the photo. Try again.');
    } finally {
      setIsSaving(false);
    }
  };


  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(event) => {
          void handleFileChange(event);
        }}
      />
      <button
        type="button"
        onClick={() => {
          setErrorMessage('');
          setStatusMessage('');
          inputRef.current?.click();
        }}
        className="inline-flex min-h-11 min-w-11 items-center gap-2 border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-3 font-semibold text-[var(--workspace-ink)]"
      >
        Snap Animal Photo
      </button>

      {errorMessage && !pending && (
        <p role="alert" className="text-xs font-medium text-[var(--workspace-danger)]">{errorMessage}</p>
      )}
      {statusMessage && (
        <p role="status" aria-live="polite">{statusMessage}</p>
      )}

      {pending && (
        <DialogShell
          dialogRef={dialogRef}
          ariaLabel="Attach Photo to Animal"
          className="fixed inset-0 z-(--z-modal) flex items-end justify-center bg-black/60"
        >
          <div className="w-full max-w-md space-y-3 rounded-t-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4">
            <h2 className="text-sm font-semibold text-[var(--workspace-ink)]">Attach Photo to Animal</h2>
            <img
              src={pending.thumbnailDataUrl || pending.dataUrl}
              alt="New photo preview"
              className="h-16 w-16 border border-[var(--workspace-border)] object-cover"
            />
            <div>
              <label htmlFor="quick-snap-animal" className={LABEL}>Attach to Animal</label>
              <select
                id="quick-snap-animal"
                value={targetId}
                onChange={(event) => setTargetId(event.target.value)}
                className={FIELD}
              >
                <option value="" disabled>Choose an animal</option>
                {selectableAnimals.map((animal) => (
                  <option key={animal.id} value={animal.id}>
                    {animal.name}{animal.tattoo ? ` (${animal.tattoo})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="quick-snap-caption" className={LABEL}>Caption (optional)</label>
              <input
                id="quick-snap-caption"
                value={caption}
                onChange={(event) => setCaption(event.target.value)}
                className={FIELD}
              />
            </div>
            {errorMessage && <p role="alert">{errorMessage}</p>}
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button type="button" onClick={closeSheet} disabled={isSaving} className={BTN}>Cancel</button>
              <button
                type="button"
                onClick={() => {
                  void handleSave();
                }}
                disabled={isSaving || !targetId}
                className={PRIMARY}
              >
                Save Photo
              </button>
            </div>
          </div>
        </DialogShell>
      )}
    </div>
  );
}
