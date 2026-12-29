/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The photo gallery on an animal profile: it shrinks each picture as it is added and opens it larger on tap.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Per-Animal Multi-Photo Gallery, Live Optimizer & Lightbox (`src/components/AnimalPhotoGallery.tsx`).
 */
import type { AnimalPhotoGalleryProps } from './animalPhotoGallery/shared';
import { MAX_DECODED_GALLERY_PHOTOS } from './animalPhotoGallery/shared';
import { useAnimalPhotoGallery } from './animalPhotoGallery/useAnimalPhotoGallery';
import { PhotoControls } from './animalPhotoGallery/PhotoControls';
import { PhotoStage } from './animalPhotoGallery/PhotoStage';
import { PhotoPrimarySelector } from './animalPhotoGallery/PhotoPrimarySelector';
import { PhotoLightbox } from './animalPhotoGallery/PhotoLightbox';

export { MAX_DECODED_GALLERY_PHOTOS };

export function AnimalPhotoGallery(props: AnimalPhotoGalleryProps) {
  const g = useAnimalPhotoGallery(props);
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        g.setIsDragOver(true);
      }}
      onDragLeave={() => g.setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        g.setIsDragOver(false);
        if (!g.photoOffNotice && e.dataTransfer.files?.length) {
          void g.processFiles(e.dataTransfer.files);
        }
      }}
      className={`space-y-3 border-b border-[var(--workspace-border)] pb-5 transition-colors ${
        g.isDragOver ? 'bg-[var(--workspace-sage-tint)]/30 rounded-xl p-3 -mx-3' : ''
      }`}
    >
      {!g.photoOffNotice && (
        <input
          ref={g.fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              void g.processFiles(e.target.files);
            }
            e.target.value = '';
          }}
        />
      )}

      <PhotoControls g={g} />

      {g.photos.length === 0 && !g.photoOffNotice && null}

      {g.photos.length === 0 ? null : g.activePhoto && (
        <div className="space-y-2.5">
          <PhotoStage g={g} />
          {g.photos.length >= 2 && <PhotoPrimarySelector g={g} />}
        </div>
      )}

      {g.lightboxOpen && g.activePhoto && <PhotoLightbox g={g} />}

      {g.CompareDialog && (
        <g.CompareDialog photos={g.photos} onClose={() => g.setCompareDialog(null)} />
      )}
    </div>
  );
}
