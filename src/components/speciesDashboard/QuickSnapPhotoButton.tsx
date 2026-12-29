/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One button on the species dashboard that opens the camera, then asks which animal the photo is for before saving it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Quick Snap Animal Photo shortcut for WO-76. Triggers a hidden `capture="environment"` file
 * input, shrinks the photo through the shared `runPhotoUploadPipeline` helper, then opens a
 * compact confirmation sheet with a thumbnail, animal picker, optional caption and Save/Cancel.
 * Cancel and Escape close the sheet without saving and without error noise.
 */
import { Camera, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import type { ImageOptimizationPresetId, OptimizedImagePayload } from '../../domain/imageOptimizationSpec';
import { resolveImageOptimizationPreset } from '../../domain/imageOptimizationSpec';
import type { Animal } from '../../domain/models';
import { resolveDefaultPhotoTargetId } from '../../domain/quickSnapPhotoTarget';
import {
  detectCurrentDeviceTierForPhotos,
  photoOffNoticeForAssessment,
} from '../../app/ports/imageOptimizer';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogShell } from '../DialogShell';
import { runPhotoUploadPipeline } from '../photoUploadPipeline';

interface QuickSnapPhotoButtonProps {
  animals: Animal[];
  recentAnimalId: string | null;
  optimizationPresetId?: ImageOptimizationPresetId;
  onSavePhoto: (
    animal: Animal,
    payload: OptimizedImagePayload & { caption?: string }
  ) => Promise<void>;
}

interface PendingSnap {
  payload: OptimizedImagePayload;
  previewUrl: string;
}

export function QuickSnapPhotoButton({
  animals,
  recentAnimalId,
  optimizationPresetId,
  onSavePhoto,
}: QuickSnapPhotoButtonProps) {
  const baseId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const snapButtonRef = useRef<HTMLButtonElement | null>(null);
  const [pending, setPending] = useState<PendingSnap | null>(null);
  const [targetId, setTargetId] = useState<string>('');
  const [caption, setCaption] = useState<string>('');
  const [isWorking, setIsWorking] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>('');

  const preset = resolveImageOptimizationPreset(optimizationPresetId);
  const selectableAnimals = animals.filter((animal) => !animal.deletedAtIso);

  const closeSheet = () => {
    setPending(null);
    setTargetId('');
    setCaption('');
    setErrorMessage('');
    queueMicrotask(() => snapButtonRef.current?.focus({ preventScroll: true }));
  };

  const dialogRef = useAccessibleDialog({
    isOpen: Boolean(pending),
    onClose: () => {
      if (isSaving) return;
      closeSheet();
    },
  });

  const handleOpenPicker = () => {
    if (isWorking) return;
    setErrorMessage('');
    setStatusMessage('');
    const offNotice = photoOffNoticeForAssessment({ tier: detectCurrentDeviceTierForPhotos() });
    if (offNotice) {
      setErrorMessage(offNotice);
      return;
    }
    inputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    // A cancelled picker delivers no file; return with no noise.
    if (!file) return;
    setIsWorking(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const result = await runPhotoUploadPipeline([file], preset);
      const payload = result.optimizedBatch[0];
      if (payload) {
        setPending({ payload, previewUrl: payload.thumbnailDataUrl || payload.dataUrl });
        setTargetId(resolveDefaultPhotoTargetId(selectableAnimals, recentAnimalId));
        setCaption('');
        return;
      }
      if (result.error) setErrorMessage(result.error);
    } catch (err) {
      setErrorMessage(
        err instanceof Error && err.message
          ? err.message
          : 'Could not read that photo. Try again.'
      );
    } finally {
      setIsWorking(false);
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
        ...pending.payload,
        ...(trimmedCaption ? { caption: trimmedCaption } : {}),
      });
      setPending(null);
      setTargetId('');
      setCaption('');
      setStatusMessage(`Photo saved to ${target.name}.`);
      queueMicrotask(() => snapButtonRef.current?.focus({ preventScroll: true }));
    } catch (err) {
      setErrorMessage(
        err instanceof Error && err.message
          ? err.message
          : 'Could not save the photo. Try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const animalSelectId = `${baseId}-animal`;
  const captionId = `${baseId}-caption`;
  const sheetTitleId = `${baseId}-sheet-title`;

  return (
    <div className="space-y-2">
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
        ref={snapButtonRef}
        type="button"
        onClick={handleOpenPicker}
        disabled={isWorking}
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-3 py-2 text-sm font-semibold text-[var(--workspace-ink)] transition-colors hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)] disabled:opacity-50"
      >
        <Camera className="h-4 w-4 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
        <span>{isWorking ? 'Preparing photo...' : 'Snap Animal Photo'}</span>
      </button>

      {errorMessage && !pending && (
        <p role="alert" className="text-xs text-[var(--workspace-danger,var(--workspace-ink))] break-words">
          {errorMessage}
        </p>
      )}

      {statusMessage && (
        <p role="status" aria-live="polite" className="text-xs font-medium text-[var(--workspace-ink)] break-words">
          {statusMessage}
        </p>
      )}

      {pending && (
        <DialogShell
          dialogRef={dialogRef}
          ariaLabelledBy={sheetTitleId}
          onBackdropDismiss={() => {
            if (!isSaving) closeSheet();
          }}
          className="fixed inset-0 z-(--z-modal) flex items-end justify-center bg-black/60 sm:items-center"
        >
          <div className="w-full max-w-md rounded-t-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:rounded-2xl max-h-[85vh] overflow-y-auto scrollbar-themed">
            <div className="mb-3 flex items-start justify-between gap-2">
              <h2 id={sheetTitleId} className="text-base font-semibold text-[var(--workspace-ink)]">
                Attach Photo to Animal
              </h2>
              <button
                type="button"
                onClick={closeSheet}
                disabled={isSaving}
                aria-label="Close photo sheet"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-[var(--workspace-muted)] hover:bg-[var(--workspace-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <img
                  src={pending.previewUrl}
                  alt="New photo preview"
                  className="h-16 w-16 shrink-0 rounded-lg border border-[var(--workspace-border)] object-cover"
                />
                <p className="min-w-0 text-xs text-[var(--workspace-muted)] break-words">
                  Photo ready. Choose which animal it belongs to.
                </p>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor={animalSelectId}
                  className="block text-xs font-semibold text-[var(--workspace-muted)]"
                >
                  Attach to Animal
                </label>
                <select
                  id={animalSelectId}
                  value={targetId}
                  onChange={(event) => setTargetId(event.target.value)}
                  className="min-h-11 w-full min-w-0 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3 text-sm font-medium text-[var(--workspace-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
                >
                  <option value="" disabled>
                    Choose an animal
                  </option>
                  {selectableAnimals.map((animal) => (
                    <option key={animal.id} value={animal.id}>
                      {animal.name}
                      {animal.tattoo ? ` (${animal.tattoo})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor={captionId}
                  className="block text-xs font-semibold text-[var(--workspace-muted)]"
                >
                  Caption (optional)
                </label>
                <input
                  id={captionId}
                  type="text"
                  value={caption}
                  onChange={(event) => setCaption(event.target.value)}
                  placeholder="Add a short note"
                  className="min-h-11 w-full min-w-0 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3 text-sm text-[var(--workspace-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
                />
              </div>

              {errorMessage && (
                <p role="alert" className="text-xs text-[var(--workspace-danger,var(--workspace-ink))] break-words">
                  {errorMessage}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeSheet}
                  disabled={isSaving}
                  className="min-h-11 min-w-11 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-4 text-sm font-semibold text-[var(--workspace-ink)] transition-colors hover:bg-[var(--workspace-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void handleSave();
                  }}
                  disabled={isSaving || !targetId}
                  className="min-h-11 min-w-11 rounded-xl bg-[var(--workspace-sage)] px-4 text-sm font-semibold text-[var(--workspace-on-sage)] transition-colors hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)] focus-visible:ring-offset-2 disabled:opacity-50"
                >
                  {isSaving ? 'Saving...' : 'Save Photo'}
                </button>
              </div>
            </div>
          </div>
        </DialogShell>
      )}
    </div>
  );
}
