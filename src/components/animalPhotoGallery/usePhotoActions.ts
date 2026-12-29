/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { usePhotoState } from './usePhotoState';
import { getImageOptimizerPort } from '../../app/ports/imageOptimizer';
import { revokeBlobUrlIfNeeded } from '../../app/ports/photoHydration';
import {
  isImageFileLike,
  MAX_PHOTO_BATCH_COUNT,
  MAX_PHOTO_UPLOAD_BYTES,
  rasterMimeTypeFromBytes,
  sanitizeFileName,
  validateUploadFileSize,
} from '../../domain/inputSanitization';
import { BRIEF_FEEDBACK_MS } from '@utils/timingConstants';

type PhotoState = ReturnType<typeof usePhotoState>;

export function usePhotoActions(state: PhotoState) {
  const {
    animal,
    photos,
    optimizationPresetId: _presetId,
    onAddPhotos,
    onSetPrimary,
    onUpdateCaption,
    onDeletePhoto,
    photoOffNotice,
    preset,
    uploadLock,
    fileInputRef,
    // state setters
    setUploadError,
    setIsOptimizing,
    setOptimizeStatus,
    setShowPrimaryPrompt,
    setHydratedUrls,
    setCaptionSavedPulse,
    captionPulseTimerRef,
    deletingPhotoRef,
    setDeletingPhotoId,
    restoreDeletePhotoFocusRef,
    setConfirmDeleteId,
    setCompareDialog,
  } = state;

  // keep unused stable
  void _presetId;
  void fileInputRef;

  const openCompare = () => {
    void import('../PhotoCompareDialog').then(
      (module) => setCompareDialog(() => module.default),
      () => setUploadError('Photo Compare needs internet.')
    );
  };

  const commitCaptionIfChanged = async () => {
    const { activePhoto, captionDraft } = state;
    if (!activePhoto) return;
    const trimmed = captionDraft.trim();
    if (trimmed === activePhoto.caption) return;
    try {
      await onUpdateCaption(activePhoto.id, trimmed);
      setCaptionSavedPulse(true);
      if (captionPulseTimerRef.current !== null) {
        clearTimeout(captionPulseTimerRef.current);
      }
      captionPulseTimerRef.current = setTimeout(() => {
        captionPulseTimerRef.current = null;
        setCaptionSavedPulse(false);
      }, BRIEF_FEEDBACK_MS);
    } catch { // Surfaced to the user via setUploadError.
      setUploadError('Could not save the photo caption. Try again.');
    }
  };

  const handleSetPrimaryPhoto = async (photoId: string) => {
    try {
      setUploadError(null);
      await onSetPrimary(photoId);
    } catch { // Surfaced to the user via setUploadError.
      setUploadError('Could not make this the primary photo. Try again.');
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    if (deletingPhotoRef.current) return;
    deletingPhotoRef.current = true;
    setDeletingPhotoId(photoId);
    try {
      setUploadError(null);
      await onDeletePhoto(photoId);
      setHydratedUrls((prev: Record<string, string>) => {
        const existing = prev[photoId];
        if (!existing) return prev;
        revokeBlobUrlIfNeeded(existing);
        const next = { ...prev };
        delete next[photoId];
        return next;
      });
    } catch { // Surfaced to the user via setUploadError.
      setUploadError('Could not delete this photo. Try again.');
    } finally {
      deletingPhotoRef.current = false;
      setDeletingPhotoId(null);
      restoreDeletePhotoFocusRef.current = true;
      setConfirmDeleteId(null);
    }
  };

  const processFiles = async (fileList: FileList | File[]) => {
    if (photoOffNotice) return;
    const pickedFiles = Array.from(fileList ?? []).filter((f): f is File => Boolean(f));
    try {
      await state.uploadLock.runLocked(async () => {
        const files = pickedFiles.filter(isImageFileLike);
        if (files.length === 0) {
          setUploadError('Please choose one or more image files (JPG, PNG, WebP, AVIF, GIF, BMP, HEIC, HEIF).');
          return;
        }
        if (files.length > MAX_PHOTO_BATCH_COUNT) {
          setUploadError(
            `Selected ${files.length} images. To protect mobile browser memory, please add up to ${MAX_PHOTO_BATCH_COUNT} photos per batch.`
          );
          return;
        }
        for (const file of files) {
          const sizeCheck = validateUploadFileSize(
            file.name,
            file.size,
            MAX_PHOTO_UPLOAD_BYTES,
            'a photo upload'
          );
          if (!sizeCheck.ok) {
            setUploadError(sizeCheck.error);
            return;
          }
        }
        setUploadError(null);
        setIsOptimizing(true);
        const optimizedBatch: import('../../domain/imageOptimizationSpec').OptimizedImagePayload[] = [];
        const failedNames: string[] = [];
        const failedReasons: string[] = [];
        try {
          for (let i = 0; i < files.length; i++) {
            setOptimizeStatus(`Optimizing ${i + 1} of ${files.length} (${preset.maxDimension}px)...`);
            const head = new Uint8Array(await files[i].slice(0, 16).arrayBuffer());
            if (!rasterMimeTypeFromBytes(head)) {
              failedNames.push(sanitizeFileName(files[i].name));
              continue;
            }
            try {
              const result = await getImageOptimizerPort().optimizeImageFile(files[i], preset.id);
              optimizedBatch.push(result);
            } catch (err) { // Decode failure counted per file; not surfaced here.
              const reason = err instanceof Error ? err.message : '';
              if (reason.includes('too large to add')) {
                failedReasons.push(reason);
              } else {
                failedNames.push(sanitizeFileName(files[i].name));
              }
            }
          }
          if (optimizedBatch.length > 0) {
            try {
              await onAddPhotos(optimizedBatch);
              if (photos.length + optimizedBatch.length >= 2) {
                setShowPrimaryPrompt(true);
              }
            } catch (err) { // Surfaced to the user via setUploadError.
              setUploadError(state.errorText(err, 'Could not save the photos. Try again.'));
              return;
            }
          }
          if (failedReasons.length > 0 || failedNames.length > 0) {
            setUploadError(
              failedReasons.slice(0, 3).join(' ') +
                (failedNames.length > 0
                  ? `${failedReasons.length > 0 ? ' ' : ''}Could not decode ${failedNames.length} file(s): ${failedNames.slice(0, 3).join(', ')}. ${failedNames.length === 1 ? 'This file is not a readable image.' : 'These files are not readable images.'}`
                  : '')
            );
          }
        } finally {
          setIsOptimizing(false);
          setOptimizeStatus('');
        }
      });
    } catch (err) { // Surfaced to the user via setUploadError.
      setIsOptimizing(false);
      setOptimizeStatus('');
      setUploadError(state.errorText(err, 'Could not add the photos. Try again.'));
    }
  };

  return {
    openCompare,
    commitCaptionIfChanged,
    handleSetPrimaryPhoto,
    handleDeletePhoto,
    processFiles,
  };
}
