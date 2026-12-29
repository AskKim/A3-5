/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The photo gallery on an animal profile: it shrinks each picture as it is added and opens it larger on tap.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Per-Animal Multi-Photo Gallery, Live Optimizer & Lightbox (`src/components/AnimalPhotoGallery.tsx`).
 *
 * Directly optimizes end-user camera/file uploads through `optimizeImageFile` using the workspace's
 * active compression preset, displays real-time byte savings, supports multiple photos per animal,
 * cover/primary photo selection, captions, and full-screen inspection.
 */

import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import {
  calculateSavingsPercent,
  ImageOptimizationPresetId,
  OptimizedImagePayload,
  resolveImageOptimizationPreset,
} from '../domain/imageOptimizationSpec';
import {
  isImageFileLike,
  MAX_PHOTO_BATCH_COUNT,
  MAX_PHOTO_UPLOAD_BYTES,
  rasterMimeTypeFromBytes,
  sanitizeFileName,
  validateUploadFileSize,
} from '../domain/inputSanitization';
import { Animal, AnimalPhoto } from '../domain/models';
import {
  applyPhotoOrder,
  focalClassFor,
  movePhotoItem,
  type PhotoFocalPoint,
  type PhotoMoveDirection,
} from '../domain/photoOrder';
import {
  PHOTO_FOCAL_CHANGE_EVENT,
  readPhotoFocalPoint,
  readPhotoOrder,
  writePhotoFocalPoint,
  writePhotoOrder,
} from './animalPhotoGallery/photoDisplayPrefs';
import type { PhotoCompareDialogProps } from './PhotoCompareDialog';
import { getDiagnosticsPort } from '../app/ports/diagnostics';
import { revokeBlobUrlIfNeeded } from '../app/ports/photoHydration';
import {
  detectCurrentDeviceTierForPhotos,
  getImageOptimizerPort,
  PHOTO_OFF_DEVICE_SENTENCE,
  photoOffNoticeForAssessment,
} from '../app/ports/imageOptimizer';
import { BRIEF_FEEDBACK_MS } from '@utils/timingConstants';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { AnimalPhotoEmptyState } from './animalPhotoGallery/AnimalPhotoEmptyState';
import { AnimalPhotoLightbox } from './animalPhotoGallery/AnimalPhotoLightbox';
import { AnimalPhotoPrimaryPicker } from './animalPhotoGallery/AnimalPhotoPrimaryPicker';
import { AnimalPhotoShowcase } from './animalPhotoGallery/AnimalPhotoShowcase';
import { AnimalPhotoUploadHeader } from './animalPhotoGallery/AnimalPhotoUploadHeader';

interface AnimalPhotoGalleryProps {
  animal: Animal;
  photos: AnimalPhoto[];
  optimizationPresetId?: ImageOptimizationPresetId;
  onLoadFullPhoto?: (photoId: string) => Promise<string | null>;
  /**
   * Drops this photo's payload from the app's photo cache. The gallery calls it for every photo it
   * lets go — evicted from the window, left with the animal, or left with the profile — so the cache
   * holds only photos some screen is showing. A photo let go this way is read from storage again
   * when the profile is reopened.
   */
  onReleaseFullPhoto?: (photoId: string) => void;
  onAddPhotos: (
    payloads: Array<OptimizedImagePayload & { caption?: string }>
  ) => Promise<void> | void;
  onSetPrimary: (photoId: string) => Promise<void> | void;
  onUpdateCaption: (photoId: string, caption: string) => Promise<void> | void;
  onDeletePhoto: (photoId: string) => Promise<void> | void;
  /**
   * The profile header's photo door. Each new token opens this gallery's full-size viewer on the
   * named photo, so a keeper at the top of a phone-width page reaches the photo without scrolling
   * down to the gallery. The token is what opens it, not the object: a re-render of the profile
   * must not reopen a viewer the keeper just closed.
   */
  inspectRequest?: { photoId: string; token: number } | null;
  /** Set by a low-tier check when animal photos are off on this device. */
  photosOff?: boolean;
}

/**
 * How many full-size photos this gallery keeps decoded at once. One is the photo on screen; the
 * other two are the ones the keeper just stepped back through. A stored photo costs about 1.6 MB
 * once its payload is decoded (`docs/agent/state/MEMORY_MAP.md`, step 4), so this number is a memory
 * choice, not a layout one: raise it and a big gallery holds more decoded images, lower it to 1 and
 * every step back re-reads the photo from local storage. Change this line only.
 */
export const MAX_DECODED_GALLERY_PHOTOS = 3;

const FOCAL_POINT_OPTIONS: Array<{ point: PhotoFocalPoint; label: string }> = [
  { point: 'top', label: 'Top' },
  { point: 'center', label: 'Center' },
  { point: 'left', label: 'Left' },
  { point: 'right', label: 'Right' },
];

export function AnimalPhotoGallery({
  animal,
  photos: photosProp,
  optimizationPresetId,
  onLoadFullPhoto,
  onReleaseFullPhoto,
  onAddPhotos,
  onSetPrimary,
  onUpdateCaption,
  onDeletePhoto,
  inspectRequest,
  photosOff,
}: AnimalPhotoGalleryProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  // Ref lock, not state: two picker events in one frame both run before React re-renders, so a state
  // flag would let the second batch through and add every photo twice.
  const uploadLock = useAsyncSubmitLock();
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [isOptimizing, setIsOptimizing] = useState<boolean>(false);
  const [optimizeStatus, setOptimizeStatus] = useState<string>('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingPhotoId, setDeletingPhotoId] = useState<string | null>(null);
  const deletingPhotoRef = useRef(false);
  const deletePhotoButtonRef = useRef<HTMLButtonElement | null>(null);
  const cancelDeletePhotoButtonRef = useRef<HTMLButtonElement | null>(null);
  const addPhotosButtonRef = useRef<HTMLButtonElement | null>(null);
  const restoreDeletePhotoFocusRef = useRef(false);
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);
  const [captionDraft, setCaptionDraft] = useState<string>('');
  const [captionSavedPulse, setCaptionSavedPulse] = useState<boolean>(false);
  const [showPrimaryPrompt, setShowPrimaryPrompt] = useState<boolean>(false);
  const [hydratedUrls, setHydratedUrls] = useState<Record<string, string>>({});
  const [loadingPhotoId, setLoadingPhotoId] = useState<string | null>(null);
  const [CompareDialog, setCompareDialog] = useState<ComponentType<PhotoCompareDialogProps> | null>(null);
  const [photoOrderIds, setPhotoOrderIds] = useState<string[]>(() => readPhotoOrder(animal.id));
  const [focalPoint, setFocalPoint] = useState<PhotoFocalPoint>(() => readPhotoFocalPoint(animal.id));
  const [reorderAnnouncement, setReorderAnnouncement] = useState<string>('');

  useEffect(() => {
    setPhotoOrderIds(readPhotoOrder(animal.id));
    setFocalPoint(readPhotoFocalPoint(animal.id));
    setReorderAnnouncement('');
  }, [animal.id]);

  useEffect(() => {
    const onFocalChange = (event: Event) => {
      const detail = (event as CustomEvent<{ animalId?: unknown }>).detail;
      if (detail && detail.animalId === animal.id) {
        setFocalPoint(readPhotoFocalPoint(animal.id));
      }
    };
    window.addEventListener(PHOTO_FOCAL_CHANGE_EVENT, onFocalChange);
    return () => window.removeEventListener(PHOTO_FOCAL_CHANGE_EVENT, onFocalChange);
  }, [animal.id]);

  // The keeper's saved order wins; a reorder that reaches position 1 also makes that photo primary.
  const photos = useMemo(
    () => applyPhotoOrder(photosProp, photoOrderIds),
    [photosProp, photoOrderIds]
  );

  const preset = resolveImageOptimizationPreset(optimizationPresetId);
  const photoOffNotice =
    photosOff === undefined
      ? photoOffNoticeForAssessment({ tier: detectCurrentDeviceTierForPhotos() })
      : photosOff
        ? PHOTO_OFF_DEVICE_SENTENCE
        : null;

  const activePhoto: AnimalPhoto | null =
    photos.find((p) => p.id === selectedPhotoId) || photos[0] || null;
  const activeIndex = activePhoto ? photos.findIndex((p) => p.id === activePhoto.id) : -1;
  const activePhotoSrc = activePhoto
    ? activePhoto.dataUrl || hydratedUrls[activePhoto.id] || activePhoto.thumbnailDataUrl
    : '';
  const activeSavingsPct = activePhoto
    ? calculateSavingsPercent(activePhoto.originalBytes, activePhoto.storedBytes)
    : 0;
  const activeMetaName = activePhoto?.originalFileName || 'Synced photo metadata';

  // Move the active photo by one step, wrapping around the strip.
  const nudgePhoto = (step: number) => {
    const target = photos[(activeIndex + step + photos.length) % photos.length];
    if (target) setSelectedPhotoId(target.id);
  };
  const errorText = (err: unknown, fallback: string) =>
    err instanceof Error && err.message ? err.message : fallback;

  const photosRef = useRef(photos);
  photosRef.current = photos;
  const lastInspectTokenRef = useRef(0);
  useEffect(() => {
    if (!inspectRequest || inspectRequest.token === lastInspectTokenRef.current) return;
    lastInspectTokenRef.current = inspectRequest.token;
    if (!photosRef.current.some((photo) => photo.id === inspectRequest.photoId)) return;
    setSelectedPhotoId(inspectRequest.photoId);
    setLightboxOpen(true);
  }, [inspectRequest]);

  const lightboxDialogRef = useAccessibleDialog({
    isOpen: Boolean(lightboxOpen && activePhoto),
    onClose: () => setLightboxOpen(false),
  });

  const openCompare = () => {
    void import('./PhotoCompareDialog').then(
      (module) => setCompareDialog(() => module.default),
      () => setUploadError('Photo Compare needs internet.')
    );
  };

  // The photo delete confirmation replaces the Delete photo button in place: move focus to Cancel
  // while it is open, and put it back on the Delete photo button (or Add Photos if the last photo
  // is gone) when the confirmation closes.
  useEffect(() => {
    if (confirmDeleteId) {
      cancelDeletePhotoButtonRef.current?.focus();
      return;
    }
    if (!restoreDeletePhotoFocusRef.current) return;
    restoreDeletePhotoFocusRef.current = false;
    const target = deletePhotoButtonRef.current?.isConnected
      ? deletePhotoButtonRef.current
      : addPhotosButtonRef.current;
    target?.focus({ preventScroll: true });
  }, [confirmDeleteId]);

  const captionPulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hydratedUrlsRef = useRef<Record<string, string>>({});
  // A stable handle, so the unmount effect never re-runs because a caller passed a new closure.
  const onReleaseFullPhotoRef = useRef(onReleaseFullPhoto);
  onReleaseFullPhotoRef.current = onReleaseFullPhoto;
  const inFlightPhotoIdsRef = useRef<Set<string>>(new Set());
  const hydrationQueueRef = useRef<Promise<void>>(Promise.resolve());
  const isMountedRef = useRef(true);
  const activeAnimalIdRef = useRef(animal.id);
  activeAnimalIdRef.current = animal.id;

  useEffect(() => {
    hydratedUrlsRef.current = hydratedUrls;
  }, [hydratedUrls]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (captionPulseTimerRef.current !== null) {
        clearTimeout(captionPulseTimerRef.current);
      }
      for (const [photoId, url] of Object.entries(hydratedUrlsRef.current)) {
        revokeBlobUrlIfNeeded(url);
        onReleaseFullPhotoRef.current?.(photoId);
      }
      hydratedUrlsRef.current = {};
    };
  }, []);

  // Clear per-animal resolved full-res image URLs when switching animals
  useEffect(() => {
    inFlightPhotoIdsRef.current.clear();
    setHydratedUrls((prev) => {
      for (const [photoId, url] of Object.entries(prev)) {
        revokeBlobUrlIfNeeded(url);
        onReleaseFullPhotoRef.current?.(photoId);
      }
      hydratedUrlsRef.current = {};
      return {};
    });
    setLoadingPhotoId(null);
  }, [animal.id]);

  // Lazily and sequentially fetch full-resolution URL from SQLite when viewing a dehydrated photo
  const activePhotoId = activePhoto?.id ?? null;
  const activePhotoHasDataUrl = Boolean(activePhoto?.dataUrl);
  useEffect(() => {
    if (
      !activePhotoId ||
      activePhotoHasDataUrl ||
      hydratedUrlsRef.current[activePhotoId] ||
      inFlightPhotoIdsRef.current.has(activePhotoId) ||
      !onLoadFullPhoto
    ) {
      return;
    }
    let cancelled = false;
    const targetId = activePhotoId;
    const expectedAnimalId = animal.id;
    inFlightPhotoIdsRef.current.add(targetId);
    setLoadingPhotoId(targetId);

    const runLoad = async () => {
      if (cancelled || !isMountedRef.current || activeAnimalIdRef.current !== expectedAnimalId) {
        inFlightPhotoIdsRef.current.delete(targetId);
        return;
      }
      try {
        const resolved = await onLoadFullPhoto(targetId);
        if (
          cancelled ||
          !isMountedRef.current ||
          activeAnimalIdRef.current !== expectedAnimalId
        ) {
          revokeBlobUrlIfNeeded(resolved);
          return;
        }
        if (!resolved) return;
        setHydratedUrls((prev) => {
          if (prev[targetId] === resolved) return prev;
          if (prev[targetId]) {
            revokeBlobUrlIfNeeded(prev[targetId]);
          }
          const entries = Object.entries(prev).filter(([k]) => k !== targetId);
          // The photo that just arrived is the one on screen, so only the cap minus one older decode
          // may stay beside it; the rest are released here, not kept for the rest of the visit.
          const keep = Math.max(0, MAX_DECODED_GALLERY_PHOTOS - 1);
          const evicted = entries.slice(0, Math.max(0, entries.length - keep));
          for (const [evictedId, evictedUrl] of evicted) {
            revokeBlobUrlIfNeeded(evictedUrl);
            onReleaseFullPhotoRef.current?.(evictedId);
          }
          const trimmed = entries.slice(-keep);
          const next = Object.fromEntries([...trimmed, [targetId, resolved]]);
          hydratedUrlsRef.current = next;
          return next;
        });
      } catch (err) {
        getDiagnosticsPort().logDiagnosticEvent({
          level: 'warn',
          category: 'media',
          message: `Failed to load full-resolution photo "${targetId}"`,
          error: err,
        });
        if (!cancelled && isMountedRef.current && activeAnimalIdRef.current === expectedAnimalId) {
          setUploadError(
            'Could not open this photo. Try again, or close other tabs to free memory.'
          );
        }
      } finally {
        inFlightPhotoIdsRef.current.delete(targetId);
        if (!cancelled && isMountedRef.current) {
          setLoadingPhotoId((curr) => (curr === targetId ? null : curr));
        }
      }
    };

    hydrationQueueRef.current = hydrationQueueRef.current.then(runLoad, runLoad);
    return () => {
      cancelled = true;
    };
  }, [activePhotoId, activePhotoHasDataUrl, animal.id, onLoadFullPhoto]);

  // Reset active selection and caption draft when switching animals or active photo
  useEffect(() => {
    setConfirmDeleteId(null);
    setUploadError(null);
    if (photos.length > 0 && (!selectedPhotoId || !photos.some((p) => p.id === selectedPhotoId))) {
      setSelectedPhotoId(photos[0].id);
    } else if (photos.length === 0) {
      setSelectedPhotoId(null);
    }
  }, [animal.id, photos, selectedPhotoId]);

  useEffect(() => {
    setCaptionDraft(activePhoto?.caption || '');
  }, [activePhoto?.id, activePhoto?.caption]);

  // Arrow-key navigation when Lightbox is open (Escape + focus trap handled by useAccessibleDialog)
  useEffect(() => {
    if (!lightboxOpen || photos.length <= 1) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        nudgePhoto(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        nudgePhoto(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, photos, activeIndex]);

  const totalOrigBytes = photos.reduce((acc, p) => acc + (p.originalBytes || 0), 0);
  const totalStoredBytes = photos.reduce((acc, p) => acc + (p.storedBytes || 0), 0);
  const totalSavingsPct = calculateSavingsPercent(totalOrigBytes, totalStoredBytes);

  const processFiles = async (fileList: FileList | File[]) => {
    if (photoOffNotice) return;
    // Keep the picked files before the input clears its live FileList during the first await.
    const pickedFiles = Array.from(fileList ?? []).filter((f): f is File => Boolean(f));
    try {
      await uploadLock.runLocked(async () => {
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
        const optimizedBatch: OptimizedImagePayload[] = [];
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
            } catch (err) {
              const reason = err instanceof Error ? err.message : '';
              // A pixel-limit refusal already names the dimension problem; everything else is a decode failure.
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
            } catch (err) {
              // The store has already reported the failure; keep the plain message at the control.
              setUploadError(errorText(err, 'Could not save the photos. Try again.'));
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
    } catch (err) {
      // Shown beside the photo controls; the animal page stays open for another try.
      setIsOptimizing(false);
      setOptimizeStatus('');
      setUploadError(errorText(err, 'Could not add the photos. Try again.'));
    }
  };

  const commitCaptionIfChanged = async () => {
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
    } catch {
      // Surfaced to user via setUploadError.
      setUploadError('Could not save the photo caption. Try again.');
    }
  };

  const handleSetPrimaryPhoto = async (photoId: string) => {
    try {
      setUploadError(null);
      await onSetPrimary(photoId);
    } catch {
      // Surfaced to user via setUploadError.
      setUploadError('Could not make this the primary photo. Try again.');
    }
  };

  const handleMovePhoto = (photoId: string, direction: PhotoMoveDirection) => {
    const fromIndex = photos.findIndex((photo) => photo.id === photoId);
    if (fromIndex < 0) return;
    const nextOrder = movePhotoItem(photos, fromIndex, direction);
    if (nextOrder[fromIndex]?.id === photoId) return;
    const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1;
    const nextIds = nextOrder.map((photo) => photo.id);
    setPhotoOrderIds(nextIds);
    writePhotoOrder(animal.id, nextIds);
    setReorderAnnouncement(
      `Moved photo ${fromIndex + 1} ${direction === 'up' ? 'earlier' : 'later'} to position ${
        toIndex + 1
      } of ${nextOrder.length}.`
    );
    // Position 1 is the cover position, so the Herd card follows the new first photo.
    const firstPhoto = nextOrder[0];
    if (firstPhoto && !firstPhoto.isPrimary) {
      void handleSetPrimaryPhoto(firstPhoto.id);
    }
  };

  const handleFocalPointChange = (point: PhotoFocalPoint) => {
    setFocalPoint(point);
    writePhotoFocalPoint(animal.id, point);
    const label = FOCAL_POINT_OPTIONS.find((option) => option.point === point)?.label ?? point;
    setReorderAnnouncement(`Cover focal point set to ${label}.`);
  };

  const handleDeletePhoto = async (photoId: string) => {
    if (deletingPhotoRef.current) return;
    deletingPhotoRef.current = true;
    setDeletingPhotoId(photoId);
    try {
      setUploadError(null);
      await onDeletePhoto(photoId);
      setHydratedUrls((prev) => {
        const existing = prev[photoId];
        if (!existing) return prev;
        revokeBlobUrlIfNeeded(existing);
        const next = { ...prev };
        delete next[photoId];
        return next;
      });
    } catch {
      // Surfaced to user via setUploadError.
      setUploadError('Could not delete this photo. Try again.');
    } finally {
      deletingPhotoRef.current = false;
      setDeletingPhotoId(null);
      restoreDeletePhotoFocusRef.current = true;
      setConfirmDeleteId(null);
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        if (!photoOffNotice && e.dataTransfer.files?.length) {
          void processFiles(e.dataTransfer.files);
        }
      }}
      className={`space-y-3 border-b border-[var(--workspace-border)] pb-5 transition-colors ${
        isDragOver ? 'bg-[var(--workspace-sage-tint)]/30 rounded-xl p-3 -mx-3' : ''
      }`}
    >
      {!photoOffNotice && (
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              void processFiles(e.target.files);
            }
            e.target.value = '';
          }}
        />
      )}

      <AnimalPhotoUploadHeader
        addPhotosButtonRef={addPhotosButtonRef}
        fileInputRef={fileInputRef}
        isOptimizing={isOptimizing}
        optimizeStatus={optimizeStatus}
        preset={preset}
        photos={photos}
        totalStoredBytes={totalStoredBytes}
        totalSavingsPct={totalSavingsPct}
        totalOrigBytes={totalOrigBytes}
        photoOffNotice={photoOffNotice}
        uploadError={uploadError}
      />

      {/* Empty State Dropzone */}
      {photos.length === 0 ? (
        <AnimalPhotoEmptyState
          photoOffNotice={photoOffNotice}
          fileInputRef={fileInputRef}
          animal={animal}
          preset={preset}
        />
      ) : (
        activePhoto && (
          <div className="space-y-2.5">
            <AnimalPhotoShowcase
              activePhoto={activePhoto}
              activePhotoSrc={activePhotoSrc}
              activeMetaName={activeMetaName}
              animal={animal}
              loadingPhotoId={loadingPhotoId}
              hydratedUrls={hydratedUrls}
              photos={photos}
              activeSavingsPct={activeSavingsPct}
              captionDraft={captionDraft}
              setCaptionDraft={setCaptionDraft}
              captionSavedPulse={captionSavedPulse}
              commitCaptionIfChanged={commitCaptionIfChanged}
              confirmDeleteId={confirmDeleteId}
              setConfirmDeleteId={setConfirmDeleteId}
              deletingPhotoId={deletingPhotoId}
              cancelDeletePhotoButtonRef={cancelDeletePhotoButtonRef}
              deletePhotoButtonRef={deletePhotoButtonRef}
              restoreDeletePhotoFocusRef={restoreDeletePhotoFocusRef}
              handleDeletePhoto={handleDeletePhoto}
              handleSetPrimaryPhoto={handleSetPrimaryPhoto}
              setLightboxOpen={setLightboxOpen}
              nudgePhoto={nudgePhoto}
            />

            {/* Primary Photo Prompt & Quick Selector when 2+ Photos Exist */}
            {photos.length >= 2 && (
              <AnimalPhotoPrimaryPicker
                photos={photos}
                activePhoto={activePhoto}
                showPrimaryPrompt={showPrimaryPrompt}
                setShowPrimaryPrompt={setShowPrimaryPrompt}
                openCompare={openCompare}
                setSelectedPhotoId={setSelectedPhotoId}
                handleSetPrimaryPhoto={handleSetPrimaryPhoto}
                onMovePhoto={handleMovePhoto}
              />
            )}

            {/* Cover Focal Point: only changes the CSS crop position, never the stored photo */}
            <div
              role="group"
              aria-label="Cover Focal Point"
              className="p-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs space-y-2"
            >
              <div>
                <div className="font-semibold text-[var(--workspace-ink)]">Cover Focal Point</div>
                <p className="text-[11px] text-[var(--workspace-muted)]">
                  Choose which part of the cover photo stays visible on square Herd cards.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {FOCAL_POINT_OPTIONS.map(({ point, label }) => {
                  const selected = focalPoint === point;
                  return (
                    <button
                      key={point}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleFocalPointChange(point)}
                      className={`min-h-11 min-w-11 px-3 rounded-lg border text-xs ${
                        selected
                          ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] font-semibold text-[var(--workspace-ink)]'
                          : 'border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-[var(--workspace-muted)]">
                Herd card preview uses: {focalClassFor(focalPoint)}
              </p>
            </div>

            {reorderAnnouncement && (
              <span role="status" aria-live="polite" className="sr-only">
                {reorderAnnouncement}
              </span>
            )}
          </div>
        )
      )}

      {/* Full-Screen Lightbox Modal */}
      <AnimalPhotoLightbox
        lightboxOpen={lightboxOpen}
        activePhoto={activePhoto}
        lightboxDialogRef={lightboxDialogRef}
        animal={animal}
        photos={photos}
        activeIndex={activeIndex}
        activePhotoSrc={activePhotoSrc}
        activeMetaName={activeMetaName}
        uploadError={uploadError}
        setLightboxOpen={setLightboxOpen}
        setSelectedPhotoId={setSelectedPhotoId}
      />

      {CompareDialog && (
        <CompareDialog photos={photos} onClose={() => setCompareDialog(null)} />
      )}
    </div>
  );
}
