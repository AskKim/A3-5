/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Which platform importer is active and the list of importers the build offers.
 * PART 2 — FOR AI / DEVELOPERS: Platform-selection concern split out of `useExternalImporterBindings`.
 */

import { useId, useState } from 'react';
import { getPlatformImporterById, PLATFORM_IMPORTERS } from '../../domain/importers/registry';
import type { ExternalImporterPanelProps } from './externalImporterTypes';

export function useExternalImporterPlatform(
  availablePlatformIds: ExternalImporterPanelProps['availablePlatformIds']
) {
  const baseId = useId();
  const platformImporters = availablePlatformIds
    ? PLATFORM_IMPORTERS.filter((entry) => availablePlatformIds.includes(entry.id))
    : PLATFORM_IMPORTERS;
  const fallbackPlatformId = platformImporters[0]?.id ?? PLATFORM_IMPORTERS[0].id;
  const [selectedPlatformId, setSelectedPlatformId] = useState<string>(fallbackPlatformId);
  // A hidden platform leaves the selector without a stale value: the first visible one takes over.
  const activePlatformId = platformImporters.some((entry) => entry.id === selectedPlatformId)
    ? selectedPlatformId
    : fallbackPlatformId;
  const importer = getPlatformImporterById(activePlatformId);

  return {
    activePlatformId,
    baseId,
    fallbackPlatformId,
    importer,
    platformImporters,
    selectedPlatformId,
    setSelectedPlatformId,
  };
}
