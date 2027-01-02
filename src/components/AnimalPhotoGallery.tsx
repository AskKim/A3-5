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

import { AnimalPhotoEmptyState } from './animalPhotoGallery/AnimalPhotoEmptyState';
import { AnimalPhotoLightbox } from './animalPhotoGallery/AnimalPhotoLightbox';
import { AnimalPhotoPrimaryPicker } from './animalPhotoGallery/AnimalPhotoPrimaryPicker';
import { AnimalPhotoShowcase } from './animalPhotoGallery/AnimalPhotoShowcase';
import { AnimalPhotoUploadHeader } from './animalPhotoGallery/AnimalPhotoUploadHeader';
import { readPhotoFocalPoint, writePhotoFocalPoint } from './animalPhotoGallery/photoDisplayPrefs';
import { useAnimalPhotoGalleryState } from './animalPhotoGallery/useAnimalPhotoGalleryState';
import { useAnimalPhotoGalleryHydration } from './animalPhotoGallery/useAnimalPhotoGalleryHydration';
import { useAnimalPhotoGalleryHandlers } from './animalPhotoGallery/useAnimalPhotoGalleryHandlers';
import type { AnimalPhotoGalleryProps } from './animalPhotoGallery/animalPhotoGalleryTypes';
import { type PhotoFocalPoint } from '../domain/photoOrder';

export { MAX_DECODED_GALLERY_PHOTOS } from './animalPhotoGallery/useAnimalPhotoGalleryState';
export type { AnimalPhotoGalleryProps } from './animalPhotoGallery/animalPhotoGalleryTypes';


export function AnimalPhotoGallery(props: AnimalPhotoGalleryProps) {
  const s = useAnimalPhotoGalleryState(props);
  useAnimalPhotoGalleryHydration(s, props);
  const h = useAnimalPhotoGalleryHandlers(s, props);

  const {
    animal,
  } = props;

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        s.setIsDragOver(true);
      }}
      onDragLeave={() => s.setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        s.setIsDragOver(false);
        if (!s.photoOffNotice && e.dataTransfer.files?.length) {
          void h.processFiles(e.dataTransfer.files);
        }
      }}
      className={`space-y-3 border-b border-[var(--workspace-border)] pb-5 transition-colors ${
        s.isDragOver ? 'bg-[var(--workspace-sage-tint)]/30 rounded-xl p-3 -mx-3' : ''
      }`}
    >
      {!s.photoOffNotice && (
        <>
          <input
            ref={s.fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                void h.processFiles(e.target.files);
              }
              e.target.value = '';
            }}
          />
          <input
            ref={s.cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                void h.processFiles(e.target.files);
              }
              e.target.value = '';
            }}
          />
        </>
      )}

      <AnimalPhotoUploadHeader
        addPhotosButtonRef={s.addPhotosButtonRef}
        fileInputRef={s.fileInputRef}
        cameraInputRef={s.cameraInputRef}
        isOptimizing={s.isOptimizing}
        optimizeStatus={s.optimizeStatus}
        preset={s.preset}
        photos={s.photos}
        animalName={animal.name}
        totalStoredBytes={s.totalStoredBytes}
        totalSavingsPct={s.totalSavingsPct}
        totalOrigBytes={s.totalOrigBytes}
        photoOffNotice={s.photoOffNotice}
        uploadError={s.uploadError}
      />

      {s.photos.length === 0 ? (
        <AnimalPhotoEmptyState
          photoOffNotice={s.photoOffNotice}
          fileInputRef={s.fileInputRef}
          animal={animal}
          preset={s.preset}
        />
      ) : (
        s.activePhoto && (
          <div className="space-y-2.5">
            <AnimalPhotoShowcase
              activePhoto={s.activePhoto}
              activePhotoSrc={s.activePhotoSrc}
              activeMetaName={s.activeMetaName}
              animal={animal}
              loadingPhotoId={s.loadingPhotoId}
              hydratedUrls={s.hydratedUrls}
              photos={s.photos}
              activeSavingsPct={s.activeSavingsPct}
              captionDraft={s.captionDraft}
              setCaptionDraft={s.setCaptionDraft}
              captionSavedPulse={s.captionSavedPulse}
              commitCaptionIfChanged={h.commitCaptionIfChanged}
              confirmDeleteId={s.confirmDeleteId}
              setConfirmDeleteId={s.setConfirmDeleteId}
              deletingPhotoId={s.deletingPhotoId}
              cancelDeletePhotoButtonRef={s.cancelDeletePhotoButtonRef}
              deletePhotoButtonRef={s.deletePhotoButtonRef}
              restoreDeletePhotoFocusRef={s.restoreDeletePhotoFocusRef}
              handleDeletePhoto={h.handleDeletePhoto}
              handleSetPrimaryPhoto={h.handleSetPrimaryPhoto}
              setLightboxOpen={s.setLightboxOpen}
              nudgePhoto={s.nudgePhoto}
            />

            {s.photos.length >= 2 && (
              <AnimalPhotoPrimaryPicker
                photos={s.photos}
                activePhoto={s.activePhoto}
                showPrimaryPrompt={s.showPrimaryPrompt}
                setShowPrimaryPrompt={s.setShowPrimaryPrompt}
                openCompare={h.openCompare}
                setSelectedPhotoId={s.setSelectedPhotoId}
                handleSetPrimaryPhoto={h.handleSetPrimaryPhoto}
                onMovePhoto={h.handleMovePhoto}
              />
            )}

            <select
              key={animal.id}
              aria-label="Cover Focal Point"
              defaultValue={readPhotoFocalPoint(animal.id)}
              onChange={(event) =>
                writePhotoFocalPoint(animal.id, event.target.value as PhotoFocalPoint)
              }
              className="min-h-11 border"
            >
              {['Top', 'Center', 'Left', 'Right'].map((label) => (
                <option key={label} value={label.toLowerCase()}>
                  {label}
                </option>
              ))}
            </select>

            {s.reorderAnnouncement && (
              <output aria-live="polite" className="sr-only">
                {s.reorderAnnouncement}
              </output>
            )}
          </div>
        )
      )}

      <AnimalPhotoLightbox
        lightboxOpen={s.lightboxOpen}
        activePhoto={s.activePhoto}
        lightboxDialogRef={s.lightboxDialogRef}
        animal={animal}
        photos={s.photos}
        activeIndex={s.activeIndex}
        activePhotoSrc={s.activePhotoSrc}
        activeMetaName={s.activeMetaName}
        uploadError={s.uploadError}
        setLightboxOpen={s.setLightboxOpen}
        setSelectedPhotoId={s.setSelectedPhotoId}
      />

      {s.CompareDialog && (
        <s.CompareDialog photos={s.photos} onClose={() => s.setCompareDialog(null)} />
      )}
    </div>
  );
}
