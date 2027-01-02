/**
 * PART 1 — FOR HUMANS: State for the animal photo gallery.
 * PART 2 — FOR AI / DEVELOPERS: State for the animal photo gallery.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { useEffect, useRef, useState, type ComponentType } from 'react';
import {
  calculateSavingsPercent,
  resolveImageOptimizationPreset,
} from '../../domain/imageOptimizationSpec';
import { Animal, AnimalPhoto } from '../../domain/models';
import type { PhotoCompareDialogProps } from '../PhotoCompareDialog';
import { getDiagnosticsPort } from '../../app/ports/diagnostics';
import { revokeBlobUrlIfNeeded } from '../../app/ports/photoHydration';
import {
  detectCurrentDeviceTierForPhotos,
  photoOffNoticeForAssessment,
  PHOTO_OFF_DEVICE_SENTENCE,
} from '../../app/ports/imageOptimizer';
import { BRIEF_FEEDBACK_MS } from '@utils/timingConstants';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type { AnimalPhotoGalleryProps } from './animalPhotoGalleryTypes';

export const MAX_DECODED_GALLERY_PHOTOS = 3;

export function useAnimalPhotoGalleryState(props: AnimalPhotoGalleryProps) {
  const {
    animal,
    photos: photosProp,
    optimizationPresetId,
    onLoadFullPhoto,
    onReleaseFullPhoto,
    inspectRequest,
    photosOff,
  } = props;

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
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
  const [moveOrder, setMoveOrder] = useState<AnimalPhoto[] | null>(null);
  const [reorderAnnouncement, setReorderAnnouncement] = useState('');

  const photos = moveOrder ?? photosProp;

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
    setMoveOrder(null);
  }, [animal.id]);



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

  const nudgePhoto = (step: number) => {
    const target = photos[(activeIndex + step + photos.length) % photos.length];
    if (target) setSelectedPhotoId(target.id);
  };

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

  return {
    fileInputRef,
    cameraInputRef,
    uploadLock,
    selectedPhotoId,
    setSelectedPhotoId,
    isOptimizing,
    setIsOptimizing,
    optimizeStatus,
    setOptimizeStatus,
    uploadError,
    setUploadError,
    isDragOver,
    setIsDragOver,
    confirmDeleteId,
    setConfirmDeleteId,
    deletingPhotoId,
    setDeletingPhotoId,
    deletingPhotoRef,
    deletePhotoButtonRef,
    cancelDeletePhotoButtonRef,
    addPhotosButtonRef,
    restoreDeletePhotoFocusRef,
    lightboxOpen,
    setLightboxOpen,
    captionDraft,
    setCaptionDraft,
    captionSavedPulse,
    setCaptionSavedPulse,
    showPrimaryPrompt,
    setShowPrimaryPrompt,
    hydratedUrls,
    setHydratedUrls,
    loadingPhotoId,
    setLoadingPhotoId,
    CompareDialog,
    setCompareDialog,
    moveOrder,
    setMoveOrder,
    reorderAnnouncement,
    setReorderAnnouncement,
    nudgePhoto,
    photos,
    preset,
    photoOffNotice,
    activePhoto,
    activeIndex,
    activePhotoSrc,
    activeSavingsPct,
    activeMetaName,
    photosRef,
    lastInspectTokenRef,
    lightboxDialogRef,
    captionPulseTimerRef,
    hydratedUrlsRef,
    onReleaseFullPhotoRef,
    inFlightPhotoIdsRef,
    hydrationQueueRef,
    isMountedRef,
    activeAnimalIdRef,
    totalOrigBytes,
    totalStoredBytes,
    totalSavingsPct,
  };
}
