# `src/components/animalPhotoGallery/` — Animal Photo Gallery

The animal photo gallery split parts. Callers keep their public props and export names; behaviour, wording, ids and test selectors stay the same.

| File | Owns |
| --- | --- |
| `AnimalPhotoEmptyState.tsx` | The empty photo drop zone, or the photos-off notice on a low-memory device. |
| `AnimalPhotoLightbox.tsx` | The full-screen photo viewer with step arrows, caption and close button. |
| `AnimalPhotoPrimaryPicker.tsx` | The primary-photo prompt, Compare 2 Photos button and thumbnail strip shown with 2+ photos. |
| `AnimalPhotoShowcase.tsx` | The active photo tile with cover controls, step arrows, caption editor and delete confirmation. |
| `AnimalPhotoUploadHeader.tsx` | The animal photo section header, upload button, footprint line and error notices. |
| `animalPhotoGalleryTypes.ts` | Shared types for the animal photo gallery. |
| `galleryText.ts` | The restore hint shown when a synced photo has no bytes on this device. |
| `photoDisplayPrefs.ts` | Remembers, per animal, the keeper's cover photo focal point. |
| `useAnimalPhotoGalleryHandlers.ts` | Handlers for the animal photo gallery. |
| `useAnimalPhotoGalleryHydration.ts` | Photo hydration effects for the gallery. |
| `useAnimalPhotoGalleryState.ts` | State for the animal photo gallery. |