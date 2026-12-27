/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The inputs the Admin Quick Add panel takes from the Add Animal dialog.
 * PART 2 — FOR AI / DEVELOPERS: Standalone prop contract for the `admin` plugin package. Only
 * domain types cross the boundary, and the test seams keep structural shapes, so the contract
 * loads no host module at runtime.
 */

import type { Animal, AnimalPhoto, SpeciesProfile, WorkspaceSnapshot } from '../domain/models';

/** Structural copy of the write adapter seam; the panel never imports the host port for it. */
export interface AdminQuickAddPanelAdapter {
  saveAnimalsBatch(rows: Animal[]): Promise<void>;
  saveAnimalPhotosBatch(rows: AnimalPhoto[]): Promise<void>;
  deleteAnimalsBatch(ids: string[]): Promise<void>;
  deleteAnimalPhotosBatch?(ids: string[]): Promise<void>;
  deleteAnimalPhoto?(id: string): Promise<void>;
}

/** Structural copy of one generated quick-add pack photo. */
export interface AdminQuickAddPanelPackPhoto {
  readonly id: string;
  readonly fileName: string;
  readonly mimeType: string;
  readonly width: number;
  readonly height: number;
  readonly originalBytes?: number;
  readonly storedBytes?: number;
  readonly thumbnailDataUrl?: string;
  readonly dataUrl: string;
}

/** Structural copy of the cached pack load result used by the test seam. */
export interface AdminQuickAddPanelPackLoad {
  readonly photos: AdminQuickAddPanelPackPhoto[];
  readonly source: 'cache' | 'none';
}

export interface AdminQuickAddPanelProps {
  readonly speciesProfile: SpeciesProfile;
  readonly snapshot: WorkspaceSnapshot;
  readonly onRefreshWorkspace?: () => Promise<void> | void;
  /** Test seam: real screens use the open adapter from the Storage Stress port. */
  readonly adapter?: AdminQuickAddPanelAdapter | null;
  /** Test seam: real screens read the device cache only. */
  readonly loadPack?: () => Promise<AdminQuickAddPanelPackLoad>;
  /** Test seam for reproducible batches. */
  readonly now?: () => number;
  readonly random?: () => number;
}
