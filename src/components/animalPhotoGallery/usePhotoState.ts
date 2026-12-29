/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { useEffect, useRef, useState, type ComponentType } from 'react';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import {
  calculateSavingsPercent,
  resolveImageOptimizationPreset,
} from '../../domain/imageOptimizationSpec';
import { Animal, AnimalPhoto } from '../../domain/models';
import type { PhotoCompareDialogProps } from '../PhotoCompareDialog';
import { revokeBlobUrlIfNeeded } from '../../app/ports/photoHydration';
import {
  detectCurrentDeviceTierForPhotos,
  PHOTO_OFF_DEVICE_SENTENCE,
  photoOffNoticeForAssessment,
} from '../../app/ports/imageOptimizer';
import { type AnimalPhotoGalleryProps } from './shared';
import { usePhotoHydration } from './usePhotoHydration';

export function usePhotoState(props: AnimalPhotoGalleryProps) {
  const {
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
  } = props;

  const fileInputRef = useRef<HTMLInputElement | null>(null);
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
    ? activePhoto.dataUrl || '' // filled below after hydration
    : '';
  const activePhotoHasDataUrl = Boolean(activePhoto?.dataUrl);

  const hydration = usePhotoHydration(
    animal,
    activePhoto?.id ?? null,
    activePhotoHasDataUrl,
    onLoadFullPhoto,
    onReleaseFullPhoto,
    setUploadError
  );
  const {
    hydratedUrls,
    setHydratedUrls,
    loadingPhotoId,
    setLoadingPhotoId,
    hydratedUrlsRef,
    onReleaseFullPhotoRef,
  } = hydration;

  // fix activePhotoSrc now that hydratedUrls available
  const activePhotoSrcResolved = activePhoto
    ? activePhoto.dataUrl || hydratedUrls[activePhoto.id] || activePhoto.thumbnailDataUrl
    : '';

  const activeSavingsPct = activePhoto
    ? calculateSavingsPercent(activePhoto.originalBytes, activePhoto.storedBytes)
    : 0;
  const activeMetaName = activePhoto?.originalFileName || 'Synced photo metadata';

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

  useEffect(() => {
    hydratedUrlsRef.current = hydratedUrls;
  }, [hydratedUrls]);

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
    // refs
    fileInputRef,
    uploadLock,
    deletingPhotoRef,
    deletePhotoButtonRef,
    cancelDeletePhotoButtonRef,
    addPhotosButtonRef,
    restoreDeletePhotoFocusRef,
    captionPulseTimerRef,
    hydratedUrlsRef: hydration.hydratedUrlsRef,
    onReleaseFullPhotoRef: hydration.onReleaseFullPhotoRef,
    photosRef,
    lastInspectTokenRef,
    lightboxDialogRef,
    // state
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
    // derived
    preset,
    photoOffNotice,
    activePhoto,
    activeIndex,
    activePhotoSrc: activePhotoSrcResolved,
    activeSavingsPct,
    activeMetaName,
    totalOrigBytes,
    totalStoredBytes,
    totalSavingsPct,
    // handlers (state-side)
    nudgePhoto,
    errorText,
    // props (for actions)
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
    // hydration
    inFlightPhotoIdsRef: hydration.inFlightPhotoIdsRef,
    hydrationQueueRef: hydration.hydrationQueueRef,
    isMountedRef: hydration.isMountedRef,
    activeAnimalIdRef: hydration.activeAnimalIdRef,
  };
}
