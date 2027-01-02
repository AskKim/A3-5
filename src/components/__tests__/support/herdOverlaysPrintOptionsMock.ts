/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Light sync/export mock for the herd overlays suite: same effective pedigree print-option
 * merge, without importing the binder, backup-parse and markup builder graph.
 */
import type { CareLog, ShowEvent, WoolHarvest } from '../../../domain/models';
import type { PedigreePrintOptions } from '../../../domain/syncAndExports';

export function buildEffectivePedigreePrintOptions(
  pedigreePrintOptions: PedigreePrintOptions,
  shows: ShowEvent[],
  careLogs: CareLog[],
  woolHarvests: WoolHarvest[],
  woolModuleVisible: boolean,
  familyPortraitPhotosByAnimalId: Record<string, string>
): PedigreePrintOptions {
  return {
    ...pedigreePrintOptions,
    shows,
    careLogs,
    woolHarvests: woolModuleVisible ? woolHarvests : [],
    woolModuleVisible,
    ancestorPhotosByAnimalId:
      pedigreePrintOptions.layoutPreset === 'family_portrait'
        ? familyPortraitPhotosByAnimalId
        : undefined,
  };
}
