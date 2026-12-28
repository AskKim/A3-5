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

import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ComponentType } from 'react';
import {
  calculateSavingsPercent,
  formatByteSizePure,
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
import { DialogShell } from './DialogShell';
import { SaveFailureNotice } from './SaveFailureNotice';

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

const RESTORE_PHOTO_HINT =
  'Restore a Photos Folder Backup or Complete Backup (.ZIP) to view this image.';

export function AnimalPhotoGallery({
  animal,
  photos,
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

      {/* Section Header & Upload Action */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold">
              Animal Photos ({photos.length})
            </h3>
            <span className="px-2 py-0.5 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono text-[10px] text-[var(--workspace-muted)]">
              Auto-Optimize: {preset.maxDimension}px WebP
            </span>
          </div>
          {photos.length > 0 && (
            <p className="text-[11px] text-[var(--workspace-muted)] font-mono mt-0.5">
              Stored footprint: {formatByteSizePure(totalStoredBytes)}
              {totalSavingsPct > 0
                ? ` · Saved ${totalSavingsPct}% (from ${formatByteSizePure(totalOrigBytes)})`
                : ''}
            </p>
          )}
        </div>

        {!photoOffNotice && (
          <button
            ref={addPhotosButtonRef}
            type="button"
            disabled={isOptimizing}
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Camera className="w-3.5 h-3.5" aria-hidden="true" />
            {isOptimizing ? optimizeStatus || 'Optimizing...' : '+ Add Photos'}
          </button>
        )}
      </div>

      {photoOffNotice && photos.length > 0 && (
        <p className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3 py-2 text-xs leading-relaxed text-[var(--workspace-ink)] break-words">
          {photoOffNotice}
        </p>
      )}

      {/* The photo saves (add, cover, caption, delete) report here, under the photo controls. */}
      <SaveFailureNotice scope="photos" />

      {uploadError && (
        <div
          role="alert"
          className="p-2.5 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs break-words"
        >
          {uploadError}
        </div>
      )}

      {photos.length === 0 && !photoOffNotice && (
        <p className="text-xs text-[var(--workspace-muted)]">
          No photos yet. Use the button below to add photos of this rabbit.
        </p>
      )}

      {/* Empty State Dropzone */}
      {photos.length === 0 ? (
        photoOffNotice ? (
          <p className="w-full p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs leading-relaxed text-[var(--workspace-ink)] break-words">
            {photoOffNotice}
          </p>
        ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="photo-dropzone w-full p-2 rounded-xl bg-[var(--workspace-canvas)] border border-dashed border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] transition-colors text-left flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4 text-[var(--workspace-muted)]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-[var(--workspace-ink)] break-words">
                Add 1 or multiple photos for {animal.name}
              </div>
              <div className="text-[11px] text-[var(--workspace-muted)] break-words whitespace-normal">
                Drop images or tap to browse · Resized &amp; compressed ({preset.typicalSizeHint})
              </div>
            </div>
          </div>
          <Sparkles className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
        </button>
        )
      ) : (
        activePhoto && (
          <div className="space-y-2.5">
            {/* Active Photo Showcase Card */}
            <div className="rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] overflow-hidden">
              <div className="relative bg-black/20 flex items-center justify-center max-h-72 overflow-hidden group">
                {activePhotoSrc ? (
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    aria-label={`Inspect ${activePhoto.caption || `${animal.name} photo`} full size`}
                    className="max-h-72 min-h-[24px] flex items-center justify-center cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
                  >
                    <img
                      src={activePhotoSrc}
                      alt={activePhoto.caption || `${animal.name} photo`}
                      className="max-h-72 w-auto object-contain select-none"
                    />
                  </button>
                ) : (
                  <div className="w-full py-10 px-4 flex flex-col items-center justify-center text-center gap-1.5 text-xs text-white/85">
                    <Camera className="w-6 h-6 text-white/70" aria-hidden="true" />
                    <div className="font-medium max-w-full break-words">
                      {activeMetaName}
                    </div>
                    <p className="text-[11px] text-white/65 max-w-xs">
                      Photo metadata synced. {RESTORE_PHOTO_HINT}
                    </p>
                  </div>
                )}
                {loadingPhotoId === activePhoto.id && !activePhoto.dataUrl && !hydratedUrls[activePhoto.id] && (
                  <span
                    role="status"
                    className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-medium"
                  >
                    Loading full photo...
                  </span>
                )}

                {/* Top-Left Cover Status / Set Primary Action */}
                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                  {activePhoto.isPrimary ? (
                    <span className="px-2.5 py-1 rounded-lg bg-black/70 text-white text-[11px] font-semibold inline-flex items-center gap-1 backdrop-blur-xs">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                      Cover Photo
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleSetPrimaryPhoto(activePhoto.id)}
                      className="min-h-[44px] px-2.5 py-1 rounded-lg bg-black/70 hover:bg-black/85 text-white text-[11px] font-medium inline-flex items-center gap-1 backdrop-blur-xs"
                    >
                      <Star className="w-3 h-3" aria-hidden="true" />
                      Set as Cover
                    </button>
                  )}
                </div>

                {/* Top-Right Fullscreen Zoom Button */}
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="Inspect full size"
                  className="absolute top-2.5 right-2.5 min-h-[44px] min-w-[44px] rounded-lg bg-black/70 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-xs"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>

                {/* Prev/Next Overlay Arrows when Multiple Photos Exist */}
                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => nudgePhoto(-1)}
                      aria-label="Previous photo"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => nudgePhoto(1)}
                      aria-label="Next photo"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              {/* Caption Editor + Compression Metadata Bar */}
              <div className="p-2.5 border-t border-[var(--workspace-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  <input
                    type="text"
                    aria-label="Photo caption"
                    placeholder="Add photo caption (e.g. Side profile, Left ear tattoo)..."
                    value={captionDraft}
                    onChange={(e) => setCaptionDraft(e.target.value)}
                    onBlur={() => void commitCaptionIfChanged()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    className="w-full min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                  />
                  {captionSavedPulse && (
                    <span className="text-[11px] text-[var(--workspace-sage)] inline-flex items-center gap-0.5 shrink-0">
                      <Check className="w-3 h-3" />
                      Saved
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                  <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                    {activePhoto.width > 0 ? `${activePhoto.width}×${activePhoto.height} · ` : ''}
                    {formatByteSizePure(activePhoto.storedBytes)}
                    {activeSavingsPct > 0 ? ` (-${activeSavingsPct}%)` : ''}
                  </span>

                  {confirmDeleteId === activePhoto.id ? (
                    <div
                      onKeyDown={(event) => {
                        if (event.key !== 'Escape') return;
                        event.stopPropagation();
                        restoreDeletePhotoFocusRef.current = true;
                        setConfirmDeleteId(null);
                      }}
                      className="flex flex-wrap items-center justify-end gap-1"
                    >
                      <span role="alert" className="text-[11px] text-[var(--workspace-danger)] w-full text-right">
                        Delete this photo? This cannot be undone.
                      </span>
                      <button
                        type="button"
                        disabled={deletingPhotoId !== null}
                        onClick={() => void handleDeletePhoto(activePhoto.id)}
                        className="min-h-[44px] px-2 py-0.5 rounded-md bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-[11px] font-semibold disabled:opacity-55"
                      >
                        Yes, delete
                      </button>
                      <button
                        ref={cancelDeletePhotoButtonRef}
                        type="button"
                        disabled={deletingPhotoId !== null}
                        onClick={() => {
                          restoreDeletePhotoFocusRef.current = true;
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[44px] px-2 py-0.5 rounded-md border border-[var(--workspace-border)] text-[11px] disabled:opacity-55"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      ref={deletePhotoButtonRef}
                      type="button"
                      onClick={() => setConfirmDeleteId(activePhoto.id)}
                      aria-label="Delete photo"
                      className="min-h-[44px] min-w-[44px] rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Primary Photo Prompt & Quick Selector when 2+ Photos Exist */}
            {photos.length >= 2 && (
              <div
                className={`p-3 rounded-xl border text-xs space-y-2 ${
                  showPrimaryPrompt
                    ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)]'
                    : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[var(--workspace-ink)]">
                      {showPrimaryPrompt
                        ? 'Choose Your Primary Photo (Multiple Photos Uploaded)'
                        : 'Primary Photo for Profile & Printed Pedigree'}
                    </div>
                    <p className="text-[11px] text-[var(--workspace-muted)]">
                      Tap any thumbnail below to preview it, and use Set Primary to choose the photo that
                      prints on official pedigrees.
                    </p>
                  </div>
                  {showPrimaryPrompt && (
                    <button
                      type="button"
                      onClick={() => setShowPrimaryPrompt(false)}
                      className="min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium"
                    >
                      Done
                    </button>
                  )}
                </div>

                <button
                  onClick={openCompare}
                  className="min-h-11 px-3 rounded border font-semibold"
                >
                  Compare 2 Photos
                </button>

                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {photos.map((p, idx) => {
                    const isCurrent = p.id === activePhoto.id;
                    return (
                      <div key={p.id} className="flex flex-col items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSelectedPhotoId(p.id)}
                          className={`relative w-14 h-14 rounded-xl overflow-hidden border-2 transition-all ${
                            isCurrent
                              ? 'border-[var(--workspace-sage)] scale-[1.02]'
                              : 'border-[var(--workspace-border)] opacity-75 hover:opacity-100'
                          }`}
                        >
                          {p.thumbnailDataUrl || p.dataUrl ? (
                            <img
                              src={p.thumbnailDataUrl || p.dataUrl}
                              alt={p.caption || `Photo ${idx + 1}`}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span
                              title="Photo metadata synced — restore ZIP backup for image"
                              className="w-full h-full flex items-center justify-center bg-[var(--workspace-canvas)] text-[var(--workspace-muted)]"
                            >
                              <Camera className="w-4 h-4" aria-hidden="true" />
                            </span>
                          )}
                          {p.isPrimary && (
                            <span
                              title="Primary photo"
                              className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 flex items-center justify-center"
                            >
                              <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={p.isPrimary}
                          onClick={() => {
                            void handleSetPrimaryPhoto(p.id);
                            setSelectedPhotoId(p.id);
                            setShowPrimaryPrompt(false);
                          }}
                          className={`min-h-[44px] px-2 py-0.5 rounded text-[10px] font-medium whitespace-nowrap ${
                            p.isPrimary
                              ? 'text-[var(--workspace-sage)] font-semibold'
                              : 'border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
                          }`}
                        >
                          {p.isPrimary ? 'Primary ★' : 'Set Primary'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )
      )}

      {/* Full-Screen Lightbox Modal */}
      {lightboxOpen && activePhoto && (
        <DialogShell
          dialogRef={lightboxDialogRef}
          ariaLabel={`${animal.name} photo viewer`}
          onBackdropDismiss={() => setLightboxOpen(false)}
          className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/85 backdrop-blur-xs flex flex-col items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl w-full flex flex-col items-center gap-3"
          >
            <div className="w-full flex items-center justify-between gap-2 text-white text-xs px-1">
              <div className="min-w-0 flex-1">
                <div
                  className="truncate"
                  title={`${animal.name}${activePhoto.caption ? ` — ${activePhoto.caption}` : ''}`}
                >
                  <span className="font-semibold">{animal.name}</span>
                  {activePhoto.caption ? ` — ${activePhoto.caption}` : ''}{' '}
                  <span className="text-white/65 font-mono">
                    ({activeIndex + 1}/{photos.length} · {activePhoto.width}×{activePhoto.height} ·{' '}
                    {formatByteSizePure(activePhoto.storedBytes)})
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close photo viewer"
                className="min-h-[44px] min-w-[44px] rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {uploadError && (
              <div
                role="alert"
                className="w-11/12 max-w-md px-2.5 py-2 rounded-lg bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[var(--workspace-ink)] text-xs text-center break-words"
              >
                {uploadError}
              </div>
            )}

            <div className="relative w-full flex items-center justify-center">
              {activePhotoSrc ? (
                <img
                  src={activePhotoSrc}
                  alt={activePhoto.caption || animal.name}
                  className="max-h-[78vh] max-w-full rounded-xl object-contain"
                />
              ) : (
                <div className="p-8 rounded-xl bg-black/50 border border-white/15 text-center text-white/85 text-xs space-y-1.5">
                  <Camera className="w-7 h-7 mx-auto text-white/70" aria-hidden="true" />
                  <div className="font-medium max-w-full break-words">
                    {activeMetaName}
                  </div>
                  <div className="text-[11px] text-white/65">{RESTORE_PHOTO_HINT}</div>
                </div>
              )}
              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const prev = photos[(activeIndex - 1 + photos.length) % photos.length];
                      if (prev) setSelectedPhotoId(prev.id);
                    }}
                    aria-label="Previous photo"
                    className="absolute left-2 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = photos[(activeIndex + 1) % photos.length];
                      if (next) setSelectedPhotoId(next.id);
                    }}
                    aria-label="Next photo"
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </DialogShell>
      )}

      {CompareDialog && (
        <CompareDialog photos={photos} onClose={() => setCompareDialog(null)} />
      )}
    </div>
  );
}
