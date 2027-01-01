/**
 * PART 1 — FOR HUMANS: Shared types for the animal photo gallery.
 * PART 2 — FOR AI / DEVELOPERS: Shared types for the animal photo gallery.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { Animal, AnimalPhoto } from '../../domain/models';
import type { ImageOptimizationPresetId, OptimizedImagePayload } from '../../domain/imageOptimizationSpec';

export interface AnimalPhotoGalleryProps {
  animal: Animal;
  photos: AnimalPhoto[];
  optimizationPresetId?: ImageOptimizationPresetId;
  onLoadFullPhoto?: (photoId: string) => Promise<string | null>;
  onReleaseFullPhoto?: (photoId: string) => void;
  onAddPhotos: (
    payloads: Array<OptimizedImagePayload & { caption?: string }>
  ) => Promise<void> | void;
  onSetPrimary: (photoId: string) => Promise<void> | void;
  onUpdateCaption: (photoId: string, caption: string) => Promise<void> | void;
  onDeletePhoto: (photoId: string) => Promise<void> | void;
  inspectRequest?: { photoId: string; token: number } | null;
  photosOff?: boolean;
}
