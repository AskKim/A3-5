/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The multi-photo animal gallery.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section of `src/components/herd/AnimalProfileView.tsx`, moved verbatim to
 * `src/components/herd/animalProfile/AnimalProfileGallery.tsx`.
 */
import { AnimalPhotoGallery } from '../../AnimalPhotoGallery';
import type { AnimalProfileViewDeps } from './types';

export function renderAnimalProfileGallery(
  deps: AnimalProfileViewDeps,
  inspectPhotoRequest: { photoId: string; token: number } | null,
  activeAnimal: AnimalProfileViewDeps['activeAnimal'],
  store: AnimalProfileViewDeps['store']
) {
  const { photosByAnimalId } = deps;
  return (
    /* Multi-Photo Optimized Animal Gallery */
    <AnimalPhotoGallery
      animal={activeAnimal}
      photos={photosByAnimalId.get(activeAnimal.id) || []}
      optimizationPresetId={deps.settings.imageOptimizationPreset}
      onLoadFullPhoto={store.loadAnimalPhotoDataUrl}
      onReleaseFullPhoto={store.forgetPhoto}
      onAddPhotos={async (payloads) => {
        await store.addOptimizedAnimalPhotos(activeAnimal, payloads);
      }}
      onSetPrimary={(photoId) => store.setPrimaryAnimalPhoto(activeAnimal.id, photoId)}
      onUpdateCaption={(photoId, caption) =>
        store.updateAnimalPhotoCaption(photoId, caption)
      }
      onDeletePhoto={(photoId) => store.deleteAnimalPhoto(photoId)}
      inspectRequest={inspectPhotoRequest}
    />
  );
}
