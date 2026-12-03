/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the contract the importer sections share.
 * PART 2 — FOR AI / DEVELOPERS: the props interface only.
 */

import type { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import type { DeviceCapabilityAssessment } from '../../domain/deviceCapability';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import type { ConflictSelectionMap } from '../../domain/importers/conflictResolver';

export interface ExternalImporterPanelProps {
  snapshot: WorkspaceSnapshot;
  activeSpeciesName: string;
  deviceCapabilityAssessment?: DeviceCapabilityAssessment;
  externalOcrPreview?: {
    key: string;
    preview: PlatformImportPreview;
  } | null;
  onClearExternalOcrPreview?: () => void;
  /** Platform importer ids whose modules are active; omitted means every registered importer. */
  availablePlatformIds?: readonly string[];
  onCommitImport: (
    preview: PlatformImportPreview,
    optimizedPhotos: AnimalPhoto[],
    conflictSelections: ConflictSelectionMap
  ) => Promise<void>;
}
