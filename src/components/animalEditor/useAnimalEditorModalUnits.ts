/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor modal's unsaved-changes guard and its photo picker, kept together as two small hooks.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useAnimalEditorModalState.ts`; the close guard and the photo picker share one file
 * so the bundle does not pay for two more module wrappers. Behaviour, focus moves, limits and
 * keeper messages are unchanged.
 */
import { useEffect, useRef, useState, type RefObject } from 'react';
import { onBeforeUnload } from '@utils/browserUiHelpers';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import type { useAnimalEditorForm } from './useAnimalEditorForm';
import {
  ImageOptimizationPresetId,
  OptimizedImagePayload,
  resolveImageOptimizationPreset,
} from '../../domain/imageOptimizationSpec';
import {
  MAX_PHOTO_BATCH_COUNT,
  MAX_PHOTO_UPLOAD_BYTES,
  validateUploadFileSize,
} from '../../domain/inputSanitization';
import {
  detectCurrentDeviceTierForPhotos,
  getImageOptimizerPort,
  photoOffNoticeForAssessment,
} from '../../app/ports/imageOptimizer';

export interface AnimalEditorCloseGuardParams {
  form: ReturnType<typeof useAnimalEditorForm>;
  onClose: () => void;
  nameInputRef: RefObject<HTMLInputElement | null>;
}

export function useAnimalEditorCloseGuard(
  form: ReturnType<typeof useAnimalEditorForm>,
  onClose: () => void,
  nameInputRef: RefObject<HTMLInputElement | null>
) {
  const { tattoo, name, breed, variety, sex, status, archived, birthDateIso, genotypeRaw } = form;
  // Back and Escape must not throw away typed fields. One snapshot of everything the keeper can type
  // decides whether there is anything to lose, and the warning below names the animal.
  const typedSnapshot = JSON.stringify([
    tattoo, name, breed, variety, sex, status, archived, birthDateIso, form.weightInput, genotypeRaw,
    form.registrationNumber, form.legsCount, form.cageLocation, form.breederName, form.ownerName, form.culled, form.cullKind,
    form.cullDateIso, form.cullReason, form.deceasedDateIso, form.deathCause, form.soldDateIso, form.salePriceInput,
    form.purchaseCostInput, form.buyerName, form.forSale, form.askingPriceInput, form.saleNotes, form.sireId, form.damId, form.notes,
  ]);
  const openedSnapshotRef = useRef(typedSnapshot);
  const hasUnsavedTypedFields = typedSnapshot !== openedSnapshotRef.current;
  useEffect(() => {
    if (!hasUnsavedTypedFields) return;
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasUnsavedTypedFields]);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [deletedNotice, setDeletedNotice] = useState<string | null>(null);
  const confirmDiscardRowRef = useRef<HTMLDivElement | null>(null);
  const lastEditedFieldRef = useRef<HTMLElement | null>(null);
  // The unsaved-changes ask joins the footer outside the form order; move focus into the ask row.
  useEffect(() => {
    if (!confirmDiscard) return;
    confirmDiscardRowRef.current?.focus();
  }, [confirmDiscard]);
  const returnToEditedField = () => {
    const field = lastEditedFieldRef.current;
    if (field && field.isConnected) field.focus();
  };

  const requestClose = () => {
    if (deletedNotice) {
      onClose();
      return;
    }
    if (confirmDiscard) {
      setConfirmDiscard(false);
      returnToEditedField();
      return;
    }
    if (typedSnapshot !== openedSnapshotRef.current) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  };
  const dialogRef = useAccessibleDialog({
    isOpen: true,
    onClose: requestClose,
    initialFocusRef: nameInputRef,
  });

  return [
    confirmDiscard,
    setConfirmDiscard,
    deletedNotice,
    setDeletedNotice,
    confirmDiscardRowRef,
    lastEditedFieldRef,
    returnToEditedField,
    requestClose,
    dialogRef,
  ] as const;
}

export interface AnimalEditorPhotoPickerParams {
  optimizationPresetId?: ImageOptimizationPresetId;
}

export function useAnimalEditorPhotoPicker(optimizationPresetId?: ImageOptimizationPresetId) {
  const [stagedPhotos, setStagedPhotos] = useState<OptimizedImagePayload[]>([]);
  const photosOffNotice = photoOffNoticeForAssessment({ tier: detectCurrentDeviceTierForPhotos() });
  const [isOptimizingPhotos, setIsOptimizingPhotos] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const activePreset = resolveImageOptimizationPreset(optimizationPresetId);

  const handleSelectModalPhotos = async (files: FileList | null) => {
    if (photosOffNotice) return;
    // The file input clears its live FileList right after this call, so keep the chosen files
    // before the first await; otherwise the next loop pass reads `undefined.name`.
    const selectedFiles = Array.from(files ?? []).filter((file): file is File => Boolean(file));
    if (selectedFiles.length === 0) return;
    setIsOptimizingPhotos(true);
    setPhotoError(null);
    try {
      const next: OptimizedImagePayload[] = [];
      const failures: string[] = [];
      const countToProcess = Math.min(selectedFiles.length, MAX_PHOTO_BATCH_COUNT);
      if (selectedFiles.length > MAX_PHOTO_BATCH_COUNT) {
        failures.push(
          `Selected ${selectedFiles.length} photos; processing the first ${MAX_PHOTO_BATCH_COUNT} per batch.`
        );
      }
      for (let i = 0; i < countToProcess; i++) {
        const file = selectedFiles[i];
        if (!file) continue;
        const sizeCheck = validateUploadFileSize(
          file.name,
          file.size,
          MAX_PHOTO_UPLOAD_BYTES,
          'an animal photo'
        );
        if (!sizeCheck.ok) {
          failures.push(sizeCheck.error);
          continue;
        }
        try {
          const opt = await getImageOptimizerPort().optimizeImageFile(file, activePreset.id);
          next.push(opt);
        } catch (err) {
          // Recorded in failures list surfaced to user after batch completes.
          // A pixel-limit refusal already names the real problem; keep its words.
          const reason = err instanceof Error ? err.message : '';
          failures.push(
            reason.includes('too large to add')
              ? reason
              : `Could not prepare "${file.name}" as a photo. Choose a JPG, PNG, or WebP image and try again.`
          );
        }
      }
      if (next.length > 0) {
        setStagedPhotos((prev) => [...prev, ...next]);
      }
      if (failures.length > 0) {
        setPhotoError(failures[0]);
      }
    } catch {
      // Shown beside the photo controls; the animal stays open for another try.
      setPhotoError(
        'Could not prepare the selected photos. Choose a JPG, PNG, or WebP image and try again.'
      );
    } finally {
      setIsOptimizingPhotos(false);
    }
  };

  return [
    stagedPhotos,
    setStagedPhotos,
    photosOffNotice,
    isOptimizingPhotos,
    photoError,
    photoInputRef,
    activePreset,
    handleSelectModalPhotos,
  ] as const;
}
