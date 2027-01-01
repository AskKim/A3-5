/**
 * PART 1 — FOR HUMANS: Handlers for the animal photo gallery.
 * PART 2 — FOR AI / DEVELOPERS: Handlers for the animal photo gallery.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { movePhotoItem, type PhotoMoveDirection } from '../../domain/photoOrder';
import type { AnimalPhotoGalleryProps } from './animalPhotoGalleryTypes';
import type { useAnimalPhotoGalleryState } from './useAnimalPhotoGalleryState';
import {
  optimizePhotoFiles,
  validatePhotoFiles,
} from '../../app/ports/imageOptimizer';
import { BRIEF_FEEDBACK_MS } from '@utils/timingConstants';
import { revokeBlobUrlIfNeeded } from '../../app/ports/photoHydration';

type S = ReturnType<typeof useAnimalPhotoGalleryState>;

export function useAnimalPhotoGalleryHandlers(s: S, props: AnimalPhotoGalleryProps) {
  const {
    onAddPhotos,
    onSetPrimary,
    onUpdateCaption,
    onDeletePhoto,
  } = props;

  const errorText = (err: unknown, fallback: string) =>
    err instanceof Error && err.message ? err.message : fallback;

  const processFiles = async (fileList: FileList | File[]) => {
    if (s.photoOffNotice) return;
    const pickedFiles = Array.from(fileList ?? []).filter((f): f is File => Boolean(f));
    try {
      await s.uploadLock.runLocked(async () => {
        const validation = validatePhotoFiles(pickedFiles);
        if (validation.error) {
          s.setUploadError(validation.error);
          return;
        }
        s.setUploadError(null);
        s.setIsOptimizing(true);
        try {
          const { optimizedBatch, error } = await optimizePhotoFiles(
            validation.files,
            s.preset,
            s.setOptimizeStatus
          );

          if (optimizedBatch.length > 0) {
            try {
              await onAddPhotos(optimizedBatch);
              if (s.photos.length + optimizedBatch.length >= 2) {
                s.setShowPrimaryPrompt(true);
              }
            } catch (err) {
              // The store has already reported the failure; keep the plain message at the control.
              s.setUploadError(errorText(err, 'Could not save the photos. Try again.'));
              return;
            }
          }
          s.setUploadError(error);
        } finally {
          s.setIsOptimizing(false);
          s.setOptimizeStatus('');
        }
      });
    } catch (err) {
      // Shown beside the photo controls; the animal page stays open for another try.
      s.setIsOptimizing(false);
      s.setOptimizeStatus('');
      s.setUploadError(errorText(err, 'Could not add the photos. Try again.'));
    }
  };

  const commitCaptionIfChanged = async () => {
    if (!s.activePhoto) return;
    const trimmed = s.captionDraft.trim();
    if (trimmed === s.activePhoto.caption) return;
    s.setUploadError(null);
    try {
      await onUpdateCaption(s.activePhoto.id, trimmed);
      s.setCaptionSavedPulse(true);
      if (s.captionPulseTimerRef.current !== null) {
        clearTimeout(s.captionPulseTimerRef.current);
      }
      s.captionPulseTimerRef.current = setTimeout(() => {
        s.captionPulseTimerRef.current = null;
        s.setCaptionSavedPulse(false);
      }, BRIEF_FEEDBACK_MS);
    } catch (err) {
      // The alert below reports the failure to the keeper.
      s.setCaptionSavedPulse(false);
      const why = errorText(err, '');
      s.setUploadError(`Caption not saved${why ? `: ${why}` : ''}. Try again.`);
    }
  };

  const handleSetPrimaryPhoto = async (photoId: string) => {
    try {
      s.setUploadError(null);
      await onSetPrimary(photoId);
      s.setMoveOrder(null);
    } catch {
      // Surfaced to user via setUploadError.
      s.setUploadError('Could not make this the primary photo. Try again.');
    }
  };

  const handleMovePhoto = (photoId: string, direction: PhotoMoveDirection) => {
    const fromIndex = s.photos.findIndex((photo) => photo.id === photoId);
    const nextOrder = movePhotoItem(s.photos, fromIndex, direction);
    if (nextOrder[fromIndex] === s.photos[fromIndex]) return;
    s.setMoveOrder(nextOrder);
    s.setReorderAnnouncement(`Photo ${fromIndex + 1} ${direction}.`);
    if (!nextOrder[0].isPrimary) void handleSetPrimaryPhoto(nextOrder[0].id);
  };

  const handleDeletePhoto = async (photoId: string) => {
    if (s.deletingPhotoRef.current) return;
    s.deletingPhotoRef.current = true;
    s.setDeletingPhotoId(photoId);
    try {
      s.setUploadError(null);
      await onDeletePhoto(photoId);
      s.setHydratedUrls((prev) => {
        const existing = prev[photoId];
        if (!existing) return prev;
        revokeBlobUrlIfNeeded(existing);
        const next = { ...prev };
        delete next[photoId];
        return next;
      });
    } catch {
      // Surfaced to user via setUploadError.
      s.setUploadError('Could not delete this photo. Try again.');
    } finally {
      s.deletingPhotoRef.current = false;
      s.setDeletingPhotoId(null);
      s.restoreDeletePhotoFocusRef.current = true;
      s.setConfirmDeleteId(null);
    }
  };

  const openCompare = () => {
    void import('../PhotoCompareDialog').then(
      (module) => s.setCompareDialog(() => module.default),
      () => s.setUploadError('Photo Compare needs internet. Go online, then try again.')
    );
  };

  return {
    errorText,
    processFiles,
    commitCaptionIfChanged,
    handleSetPrimaryPhoto,
    handleMovePhoto,
    handleDeletePhoto,
    openCompare,
  };
}
