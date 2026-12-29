/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the single-animal transfer file.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `buildSingleAnimalTransferJson` moved verbatim out of `src/domain/syncAndExports.ts` (R10(a));
 * the barrel re-exports it at the same path.
 */

import { WorkspaceSnapshot, buildEmptyFallbackSettings, isSameSpecies } from '../models';
import { exportWorkspaceBackupJson } from './backupEnvelope';

/**
 * Single-animal transfer file: one animal's record, photos, tasks and care rows in a standard
 * backup JSON, carrying the source's real settings and species stamps so a merge keeps the
 * receiving herd's own newer settings and memo.
 */
export function buildSingleAnimalTransferJson(snapshot: WorkspaceSnapshot, animalId: string): string {
  const animal = snapshot.animals.find((a) => a.id === animalId);
  if (!animal) throw new Error('Select an animal to export a single-animal transfer file.');
  return exportWorkspaceBackupJson({
    settings: {
      ...buildEmptyFallbackSettings(),
      workspaceName: snapshot.settings.workspaceName,
      breederName: snapshot.settings.breederName,
      updatedAt: snapshot.settings.updatedAt,
    },
    speciesProfiles: snapshot.speciesProfiles.filter((sp) =>
      isSameSpecies(sp.name, animal.species)
    ),
    animals: [animal],
    animalPhotos: (snapshot.animalPhotos ?? [])
      .filter((p) => p.animalId === animal.id && Boolean(p.dataUrl || p.thumbnailDataUrl))
      .map((p) => ({ ...p, dataUrl: p.dataUrl || p.thumbnailDataUrl })),
    cages: [],
    breedings: [],
    tasks: snapshot.tasks.filter((t) => t.linkedAnimalId === animal.id),
    careLogs: snapshot.careLogs.filter((l) => l.animalId === animal.id),
    shows: [],
    feedBatches: [],
    feedAllocations: [],
    ledgerEntries: [],
    processingLogs: [],
    youthProjectBooks: [],
    clientContacts: [],
    waitlistEntries: [],
    animalReservations: [],
    woolHarvests: [],
    mileageLogs: [],
    journalEntries: [],
    judgeClubs: [],
    judgeAssignments: [],
    judgeExpenses: [],
  }, { transferShape: 'single-animal' });
}
