/**
 * PART 1 — FOR HUMANS: Photo hydration effects for the gallery.
 * PART 2 — FOR AI / DEVELOPERS: Photo hydration effects for the gallery.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { useEffect } from 'react';
import { getDiagnosticsPort } from '../../app/ports/diagnostics';
import { revokeBlobUrlIfNeeded } from '../../app/ports/photoHydration';
import type { AnimalPhotoGalleryProps } from './animalPhotoGalleryTypes';
import type { useAnimalPhotoGalleryState } from './useAnimalPhotoGalleryState';

type S = ReturnType<typeof useAnimalPhotoGalleryState>;

export function useAnimalPhotoGalleryHydration(s: S, props: AnimalPhotoGalleryProps) {
  const { animal, onLoadFullPhoto } = props;
  const { activePhoto, hydratedUrlsRef, inFlightPhotoIdsRef, hydrationQueueRef, isMountedRef, activeAnimalIdRef, setHydratedUrls, setLoadingPhotoId, setUploadError } = s;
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
          const keep = Math.max(0, 2);
          const evicted = entries.slice(0, Math.max(0, entries.length - keep));
          for (const [evictedId, evictedUrl] of evicted) {
            revokeBlobUrlIfNeeded(evictedUrl);
            s.onReleaseFullPhotoRef.current?.(evictedId);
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
}
