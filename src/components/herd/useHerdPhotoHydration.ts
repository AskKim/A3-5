/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd screen's photo-hydration effects: the print preview's pedigree or
 * birth-certificate photo, the family portrait's family photos, the batch-print photos and the
 * breeder showcase photos.
 * PART 2 — FOR AI / DEVELOPERS: The photo-hydration effects split out of HerdScreen (R9 herd child).
 */

import { useEffect } from 'react';
import { getBatchPrintLayoutSpec } from '../../domain/batchPrint';
import { isAnimalAvailableForSale } from '../../domain/models';
import type { Animal, WorkspaceSnapshot } from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { HerdScreenStore } from '../herdScreenStoreProps';
import type { useHerdPrintState } from './useHerdPrintState';

export function useHerdPhotoHydration(
  printState: ReturnType<typeof useHerdPrintState>,
  store: HerdScreenStore,
  primaryPhotoByAnimalId: ActiveSpeciesData['primaryPhotoByAnimalId'],
  allAnimals: Animal[],
  isConstrainedDevice: boolean,
  snapshot: WorkspaceSnapshot,
  speciesProfile: ActiveSpeciesData['speciesProfile']
) {
  const [
    , , pedigreePrintOptions, , previewDoc, , showcaseOptions, , showcaseHydratedPhotos, setShowcaseHydratedPhotos,
    birthCertOptions, , , setFamilyPortraitPhotosByAnimalId, , , pedigreeIncludePhotoOverride, ,
    hydratedPedigreePhoto, setHydratedPedigreePhoto, batchPrintSubjects, , batchPrintOptions, ,
    batchHydratedPhotos, setBatchHydratedPhotos, , setBatchPhotoHydrating,
  ] = printState;

  useEffect(() => {
    const photoSubject = previewDoc?.pedigreeSubject ?? previewDoc?.birthCertSubject;
    const shouldIncludePhoto = previewDoc?.pedigreeSubject
      ? pedigreeIncludePhotoOverride
      : previewDoc?.birthCertSubject
        ? birthCertOptions.includePrimaryPhoto
        : false;
    if (!photoSubject || !shouldIncludePhoto) {
      if (hydratedPedigreePhoto !== null) {
        setHydratedPedigreePhoto(null);
      }
      return;
    }
    const primary = primaryPhotoByAnimalId.get(photoSubject.id);
    if (!primary || primary.dataUrl || !store.loadAnimalPhotoDataUrl) return;
    if (hydratedPedigreePhoto?.photoId === primary.id) return;
    let cancelled = false;
    void store.loadAnimalPhotoDataUrl(primary.id).then((resolved) => {
      if (!cancelled && resolved) {
        setHydratedPedigreePhoto({ photoId: primary.id, dataUrl: resolved });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    previewDoc,
    pedigreeIncludePhotoOverride,
    birthCertOptions.includePrimaryPhoto,
    primaryPhotoByAnimalId,
    store.loadAnimalPhotoDataUrl,
    hydratedPedigreePhoto,
  ]);

  useEffect(() => {
    if (
      !previewDoc?.isPedigree ||
      !previewDoc.pedigreeSubject ||
      pedigreePrintOptions.layoutPreset !== 'family_portrait'
    ) {
      setFamilyPortraitPhotosByAnimalId((prev) => (Object.keys(prev).length === 0 ? prev : {}));
      return;
    }
    const animalById = new Map<string, Animal>(allAnimals.map((a) => [a.id, a]));
    const subj = previewDoc.pedigreeSubject;
    const sire = subj.sireId ? animalById.get(subj.sireId) : undefined;
    const dam = subj.damId ? animalById.get(subj.damId) : undefined;
    const familyIds = [
      subj.id,
      sire?.id,
      dam?.id,
      sire?.sireId,
      sire?.damId,
      dam?.sireId,
      dam?.damId,
    ].filter((id): id is string => Boolean(id));

    const nextImmediate: Record<string, string> = {};
    const photoIdsToHydrate: Array<{ animalId: string; photoId: string }> = [];
    for (const animalId of familyIds) {
      const rec = primaryPhotoByAnimalId.get(animalId);
      if (!rec) continue;
      if (rec.dataUrl) {
        nextImmediate[animalId] = rec.dataUrl;
      } else {
        if (rec.thumbnailDataUrl) nextImmediate[animalId] = rec.thumbnailDataUrl;
        photoIdsToHydrate.push({ animalId, photoId: rec.id });
      }
    }
    setFamilyPortraitPhotosByAnimalId(nextImmediate);

    if (photoIdsToHydrate.length === 0) return;
    let cancelled = false;
    void store.loadAnimalPhotoDataUrlsBatch(photoIdsToHydrate.map((x) => x.photoId)).then((loadedMap) => {
      if (cancelled) return;
      setFamilyPortraitPhotosByAnimalId((prev) => {
        const merged = { ...prev };
        for (const item of photoIdsToHydrate) {
          if (loadedMap[item.photoId]) {
            merged[item.animalId] = loadedMap[item.photoId];
          }
        }
        return merged;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [
    previewDoc,
    pedigreePrintOptions.layoutPreset,
    allAnimals,
    primaryPhotoByAnimalId,
    store.loadAnimalPhotoDataUrlsBatch,
  ]);

  useEffect(() => {
    if (!batchPrintSubjects || batchPrintSubjects.length === 0 || !batchPrintOptions.includePhotos) {
      setBatchPhotoHydrating(false);
      return;
    }
    const layoutSpec = getBatchPrintLayoutSpec(batchPrintOptions.layout);
    if (!layoutSpec.prefersFullResPhotos) {
      setBatchPhotoHydrating(false);
      return;
    }

    const missingPhotoIds: string[] = [];
    for (const animal of batchPrintSubjects) {
      if (missingPhotoIds.length >= 40) break;
      const primary = primaryPhotoByAnimalId.get(animal.id);
      if (primary && !primary.dataUrl && !(primary.id in batchHydratedPhotos)) {
        missingPhotoIds.push(primary.id);
      }
    }
    if (missingPhotoIds.length === 0) {
      setBatchPhotoHydrating(false);
      return;
    }

    let cancelled = false;
    setBatchPhotoHydrating(true);

    const hydrate = async () => {
      try {
        const nextEntries: Record<string, string> = {};
        if (store.loadAnimalPhotoDataUrlsBatch) {
          const loaded = await store.loadAnimalPhotoDataUrlsBatch(missingPhotoIds);
          for (const photoId of missingPhotoIds) {
            nextEntries[photoId] = loaded[photoId] || '';
          }
        } else if (store.loadAnimalPhotoDataUrl) {
          for (const photoId of missingPhotoIds) {
            if (cancelled) return;
            const url = await store.loadAnimalPhotoDataUrl(photoId);
            nextEntries[photoId] = url || '';
          }
        }
        if (!cancelled && Object.keys(nextEntries).length > 0) {
          setBatchHydratedPhotos((prev) => ({ ...prev, ...nextEntries }));
        }
      } catch {
        // Fall back cleanly to thumbnails when full-res hydration fails
      } finally {
        if (!cancelled) {
          setBatchPhotoHydrating(false);
        }
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [
    batchPrintSubjects,
    batchPrintOptions.includePhotos,
    batchPrintOptions.layout,
    primaryPhotoByAnimalId,
    batchHydratedPhotos,
    store.loadAnimalPhotoDataUrlsBatch,
    store.loadAnimalPhotoDataUrl,
  ]);

  useEffect(() => {
    if (!previewDoc?.isShowcase || !showcaseOptions.includePhotos || isConstrainedDevice) {
      return;
    }
    const missingIds: string[] = [];
    const targetAnimals = snapshot.animals.filter(
      (a) =>
        isAnimalAvailableForSale(a) &&
        (showcaseOptions.scopeAllSpecies || a.species === speciesProfile.name)
    );
    const targetAnimalIdSet = new Set(targetAnimals.map((a) => a.id));
    for (const p of snapshot.animalPhotos) {
      if (missingIds.length >= 40) break;
      if (!targetAnimalIdSet.has(p.animalId)) continue;
      if (!p.dataUrl && !(p.id in showcaseHydratedPhotos)) {
        missingIds.push(p.id);
      }
    }
    if (missingIds.length === 0) return;

    let cancelled = false;
    const hydrateShowcasePhotos = async () => {
      try {
        if (store.loadAnimalPhotoDataUrlsBatch) {
          const loaded = await store.loadAnimalPhotoDataUrlsBatch(missingIds);
          if (!cancelled && Object.keys(loaded).length > 0) {
            setShowcaseHydratedPhotos((prev) => ({ ...prev, ...loaded }));
          }
        } else if (store.loadAnimalPhotoDataUrl) {
          const entries: Record<string, string> = {};
          for (const pid of missingIds) {
            if (cancelled) return;
            const url = await store.loadAnimalPhotoDataUrl(pid);
            if (url) entries[pid] = url;
          }
          if (!cancelled && Object.keys(entries).length > 0) {
            setShowcaseHydratedPhotos((prev) => ({ ...prev, ...entries }));
          }
        }
      } catch {
        // Keep thumbnails cleanly if hydration fails
      }
    };
    void hydrateShowcasePhotos();
    return () => {
      cancelled = true;
    };
  }, [
    previewDoc?.isShowcase,
    showcaseOptions.includePhotos,
    showcaseOptions.scopeAllSpecies,
    isConstrainedDevice,
    snapshot.animals,
    snapshot.animalPhotos,
    speciesProfile.name,
    showcaseHydratedPhotos,
    store.loadAnimalPhotoDataUrlsBatch,
    store.loadAnimalPhotoDataUrl,
  ]);
}
