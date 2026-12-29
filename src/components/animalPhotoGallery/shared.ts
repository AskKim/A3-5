/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { ComponentType } from 'react';
import type { PhotoCompareDialogProps } from '../PhotoCompareDialog';
import type { Animal, AnimalPhoto } from '../../domain/models';
import type { ImageOptimizationPresetId } from '../../domain/imageOptimizationSpec';

export const MAX_DECODED_GALLERY_PHOTOS = 3;

export const RESTORE_PHOTO_HINT =
  'Restore a Photos Folder Backup or Complete Backup (.ZIP) to view this image.';

export interface AnimalPhotoGalleryProps {
  animal: Animal;
  photos: AnimalPhoto[];
  optimizationPresetId?: ImageOptimizationPresetId;
  onLoadFullPhoto?: (photoId: string) => Promise<string | null>;
  onReleaseFullPhoto?: (photoId: string) => void;
  onAddPhotos: (
    payloads: Array<import('../../domain/imageOptimizationSpec').OptimizedImagePayload & { caption?: string }>
  ) => Promise<void> | void;
  onSetPrimary: (photoId: string) => Promise<void> | void;
  onUpdateCaption: (photoId: string, caption: string) => Promise<void> | void;
  onDeletePhoto: (photoId: string) => Promise<void> | void;
  inspectRequest?: { photoId: string; token: number } | null;
  photosOff?: boolean;
}

export type CompareDialogComponent = ComponentType<PhotoCompareDialogProps> | null;
