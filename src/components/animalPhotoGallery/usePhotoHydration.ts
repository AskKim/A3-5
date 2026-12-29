/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { useEffect, useRef, useState } from 'react';
import { Animal, AnimalPhoto } from '../../domain/models';
import { getDiagnosticsPort } from '../../app/ports/diagnostics';
import { revokeBlobUrlIfNeeded } from '../../app/ports/photoHydration';
import { MAX_DECODED_GALLERY_PHOTOS } from './shared';

export function usePhotoHydration(
  animal: Animal,
  activePhotoId: string | null,
  activePhotoHasDataUrl: boolean,
  onLoadFullPhoto?: (photoId: string) => Promise<string | null>,
  onReleaseFullPhoto?: (photoId: string) => void,
  setUploadError?: (msg: string | null) => void
) {
  const [hydratedUrls, setHydratedUrls] = useState<Record<string, string>>({});
  const [loadingPhotoId, setLoadingPhotoId] = useState<string | null>(null);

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
  }, [animal.id]);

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
        if (!cancelled && isMountedRef.current && activeAnimalIdRef.current === expectedAnimalId && setUploadError) {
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

  return {
    hydratedUrls,
    setHydratedUrls,
    loadingPhotoId,
    setLoadingPhotoId,
    hydratedUrlsRef,
    onReleaseFullPhotoRef,
    inFlightPhotoIdsRef,
    hydrationQueueRef,
    isMountedRef,
    activeAnimalIdRef,
  };
}
