/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The inputs the Storage Forecast card takes from the Device Storage section.
 * PART 2 — FOR AI / DEVELOPERS: Standalone prop contract for the `storage-forecast` plugin package.
 * Only types cross the boundary, so no host module is loaded at runtime.
 */

import type { AnimalPhoto } from '../../domain/models';
import type { StorageProtectionStatus } from '../../app/ports/storageProtection';

export interface StorageForecastCardProps {
  readonly storageStatus: StorageProtectionStatus | null;
  readonly allPhotos: readonly AnimalPhoto[];
  readonly totalStoredPhotoBytes: number;
  readonly totalWorkspaceRecords: number;
  readonly onOpenImportExportHub?: (section?: 'backup') => void;
}
