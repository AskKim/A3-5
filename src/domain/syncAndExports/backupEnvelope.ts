/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the JSON backup envelope, strips sample data, and streams backup chunks.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Backup envelope context, `stripSampleDataFromSnapshot`, `exportWorkspaceBackupJson` and
 * `generateWorkspaceBackupJsonChunks` moved verbatim out of `src/domain/syncAndExports.ts` (R10(a));
 * the barrel re-exports the three public functions at the same path.
 */

import {
  BACKUP_ENVELOPE_FORMAT_VERSION,
  CURRENT_BACKUP_SCHEMA_VERSION,
  SpeciesProfile,
  WorkspaceSnapshot,
  collectSampleManagedAnimalIds,
  isAnimalArchived,
  isAnimalInHerd,
  isSampleTestingId,
  nowIsoUtc,
} from '../models';
import { sanitizeSpeciesMemo } from '../speciesMemo';
import { sealBackupPayload } from '../backupIntegrity';
import { SpeciesBackupReason } from './speciesBackup';

const JSON_STREAM_CHUNK_TARGET_CHARS = 64 * 1024;

function buildWorkspaceBackupEnvelopeContext(
  snapshot: WorkspaceSnapshot,
  extraMeta?: {
    backupScope?: 'workspace' | 'species';
    backupReason?: SpeciesBackupReason;
    targetSpecies?: string;
    /** True when this file was written without photo image data. */
    photosOmitted?: boolean;
  }
) {
  const sortedAnimals = [...snapshot.animals].sort((a, b) => {
    const spCmp = (a.species || '').localeCompare(b.species || '');
    if (spCmp !== 0) return spCmp;
    const archDiff = (isAnimalArchived(a) ? 1 : 0) - (isAnimalArchived(b) ? 1 : 0);
    if (archDiff !== 0) return archDiff;
    return (a.name || '').localeCompare(b.name || '');
  });

  const activeAnimalsCount = sortedAnimals.filter((a) => isAnimalInHerd(a)).length;
  const archivedAnimalsCount = sortedAnimals.length - activeAnimalsCount;

  const bySpeciesMap = new Map<
    string,
    { species: string; totalAnimals: number; activeAnimals: number; archivedAnimals: number }
  >();
  for (const sp of snapshot.speciesProfiles) {
    bySpeciesMap.set(sp.name.trim().toLowerCase(), {
      species: sp.name,
      totalAnimals: 0,
      activeAnimals: 0,
      archivedAnimals: 0,
    });
  }
  for (const a of sortedAnimals) {
    const key = (a.species || 'Other').trim().toLowerCase();
    const bucket = bySpeciesMap.get(key) || {
      species: a.species || 'Other',
      totalAnimals: 0,
      activeAnimals: 0,
      archivedAnimals: 0,
    };
    bucket.totalAnimals += 1;
    if (isAnimalArchived(a)) {
      bucket.archivedAnimals += 1;
    } else {
      bucket.activeAnimals += 1;
    }
    bySpeciesMap.set(key, bucket);
  }

  const exportedSpeciesProfiles: SpeciesProfile[] = snapshot.speciesProfiles.map((sp) => ({
    ...sp,
    memoText: sanitizeSpeciesMemo(sp.memoText),
    memoUpdatedAt: typeof sp.memoUpdatedAt === 'string' ? sp.memoUpdatedAt : '',
  }));

  const exportedAtIsoUtc = nowIsoUtc();
  const headerPayload = {
    format: 'pedigree-backup',
    package: 'Pedigree',
    version: BACKUP_ENVELOPE_FORMAT_VERSION,
    _schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
    exportedAtIsoUtc,
    exportedAtLocal: new Date(exportedAtIsoUtc).toLocaleString('en-US'),
    ...(extraMeta ?? {}),
    workspaceSummary: {
      workspaceName: snapshot.settings.workspaceName,
      breederName: snapshot.settings.breederName,
      counts: {
        animals: sortedAnimals.length,
        activeAnimals: activeAnimalsCount,
        archivedAnimals: archivedAnimalsCount,
        speciesProfiles: exportedSpeciesProfiles.length,
        animalPhotos: (snapshot.animalPhotos ?? []).length,
        breedings: snapshot.breedings.length,
        tasks: snapshot.tasks.length,
        feedBatches: (snapshot.feedBatches ?? []).length,
        feedAllocations: (snapshot.feedAllocations ?? []).length,
        ledgerEntries: (snapshot.ledgerEntries ?? []).length,
        processingLogs: (snapshot.processingLogs ?? []).length,
        youthProjectBooks: (snapshot.youthProjectBooks ?? []).length,
        clientContacts: (snapshot.clientContacts ?? []).length,
        waitlistEntries: (snapshot.waitlistEntries ?? []).length,
        animalReservations: (snapshot.animalReservations ?? []).length,
        woolHarvests: (snapshot.woolHarvests ?? []).length,
        mileageLogs: (snapshot.mileageLogs ?? []).length,
        journalEntries: (snapshot.journalEntries ?? []).length,
        judgeClubs: (snapshot.judgeClubs ?? []).length,
        judgeAssignments: (snapshot.judgeAssignments ?? []).length,
        judgeExpenses: (snapshot.judgeExpenses ?? []).length,
      },
      bySpecies: Array.from(bySpeciesMap.values()),
    },
    settings: snapshot.settings,
  };

  return {
    headerPayload,
    exportedSpeciesProfiles,
    sortedAnimals,
  };
}

/**
 * Snapshot for a backup that excludes sample data. Removes sample-managed animals (built-in
 * samples and any animal with a sample parent) and sample rows, keeping the keeper's own records.
 */
export function stripSampleDataFromSnapshot(snapshot: WorkspaceSnapshot): WorkspaceSnapshot {
  const managedIds = collectSampleManagedAnimalIds(snapshot.animals);
  const removedBreedings = new Set<string>();
  for (const b of snapshot.breedings) if (isSampleTestingId(b.id)) removedBreedings.add(b.id);
  const removedBatches = new Set<string>();
  for (const f of snapshot.feedBatches ?? []) if (isSampleTestingId(f.id)) removedBatches.add(f.id);
  const ts = nowIsoUtc();
  const keep = <T extends { id: string }>(rows: readonly T[] | undefined): T[] =>
    (rows ?? []).filter((r) => !isSampleTestingId(r.id));
  const animals = snapshot.animals
    .filter((a) => !managedIds.has(a.id))
    .map((a) => {
      const clearSire = Boolean(a.sireId && managedIds.has(a.sireId));
      const clearDam = Boolean(a.damId && managedIds.has(a.damId));
      if (!clearSire && !clearDam) return a;
      return {
        ...a,
        sireId: clearSire ? '' : a.sireId,
        damId: clearDam ? '' : a.damId,
        updatedAt: ts,
      };
    });
  const animalPhotos = (snapshot.animalPhotos ?? []).filter(
    (p) => !isSampleTestingId(p.id) && !managedIds.has(p.animalId)
  );
  const cages = keep(snapshot.cages);
  const breedings = snapshot.breedings.filter((b) => !removedBreedings.has(b.id));
  const tasks = keep(snapshot.tasks).filter(
    (t) =>
      !(t.linkedAnimalId && managedIds.has(t.linkedAnimalId)) &&
      !(t.linkedBreedingId && removedBreedings.has(t.linkedBreedingId))
  );
  const careLogs = keep(snapshot.careLogs).filter((l) => !managedIds.has(l.animalId));
  const shows = keep(snapshot.shows).map((s) => {
    const enteredAnimalIds = s.enteredAnimalIds.filter((id) => !managedIds.has(id));
    if (enteredAnimalIds.length === s.enteredAnimalIds.length) return s;
    return { ...s, enteredAnimalIds, updatedAt: ts };
  });
  const feedBatches = (snapshot.feedBatches ?? []).filter((f) => !removedBatches.has(f.id));
  const feedAllocations = keep(snapshot.feedAllocations).filter(
    (fa) => !removedBatches.has(fa.feedBatchId)
  );
  const woolHarvests = keep(snapshot.woolHarvests).filter(
    (wh) => !managedIds.has(wh.animalId)
  );
  return {
    ...snapshot,
    animals,
    animalPhotos,
    cages,
    breedings,
    tasks,
    careLogs,
    shows,
    feedBatches,
    feedAllocations,
    ledgerEntries: keep(snapshot.ledgerEntries),
    processingLogs: keep(snapshot.processingLogs),
    youthProjectBooks: keep(snapshot.youthProjectBooks),
    clientContacts: keep(snapshot.clientContacts),
    waitlistEntries: keep(snapshot.waitlistEntries),
    animalReservations: keep(snapshot.animalReservations),
    woolHarvests,
    mileageLogs: keep(snapshot.mileageLogs),
    journalEntries: keep(snapshot.journalEntries),
    judgeClubs: keep(snapshot.judgeClubs),
    judgeAssignments: keep(snapshot.judgeAssignments),
    judgeExpenses: keep(snapshot.judgeExpenses),
  };
}

/**
 * Serializes the entire database into an open, human-readable JSON backup (schema v6; the legacy `version` stamp stays 5)
 * with summary metadata and deterministic sorting.
 */
export function exportWorkspaceBackupJson(
  snapshot: WorkspaceSnapshot,
  extraMeta?: {
    backupScope?: 'workspace' | 'species';
    backupReason?: SpeciesBackupReason;
    targetSpecies?: string;
    /** Marks a single-animal transfer file so the receiving door can name the shape it reads. */
    transferShape?: 'single-animal';
    /** False leaves sample animals (and any animal with a sample parent) out of the backup. */
    includeSampleData?: boolean;
    /**
     * True when the caller already removed photo image data from the snapshot, so the file says
     * plainly that it carries no photos and nobody reads an empty gallery as data loss.
     */
    photosOmitted?: boolean;
  }
): string {
  const source = extraMeta?.includeSampleData === false ? stripSampleDataFromSnapshot(snapshot) : snapshot;
  const { headerPayload, exportedSpeciesProfiles, sortedAnimals } =
    buildWorkspaceBackupEnvelopeContext(source, extraMeta);

  const payload = {
    ...headerPayload,
    speciesProfiles: exportedSpeciesProfiles,
    animals: sortedAnimals,
    animalPhotos: source.animalPhotos ?? [],
    cages: source.cages,
    breedings: source.breedings,
    tasks: source.tasks,
    careLogs: source.careLogs,
    shows: source.shows,
    feedBatches: source.feedBatches ?? [],
    feedAllocations: source.feedAllocations ?? [],
    ledgerEntries: source.ledgerEntries ?? [],
    processingLogs: source.processingLogs ?? [],
    youthProjectBooks: source.youthProjectBooks ?? [],
    clientContacts: source.clientContacts ?? [],
    waitlistEntries: source.waitlistEntries ?? [],
    animalReservations: source.animalReservations ?? [],
    woolHarvests: source.woolHarvests ?? [],
    mileageLogs: source.mileageLogs ?? [],
    journalEntries: source.journalEntries ?? [],
    judgeClubs: source.judgeClubs ?? [],
    judgeAssignments: source.judgeAssignments ?? [],
    judgeExpenses: source.judgeExpenses ?? [],
  };
  return JSON.stringify(sealBackupPayload(payload), null, 2);
}

/**
 * Streams a full JSON v5 backup incrementally in bounded (~64 KB) string chunks so large
 * photo-inclusive backups never materialize a monolithic string in JS heap beforehand.
 */
export function* generateWorkspaceBackupJsonChunks(
  snapshot: WorkspaceSnapshot,
  extraMeta?: {
    backupScope?: 'workspace' | 'species';
    backupReason?: SpeciesBackupReason;
    targetSpecies?: string;
    includeSampleData?: boolean;
    /** True when this file was written without photo image data. */
    photosOmitted?: boolean;
  },
  chunkTargetChars: number = JSON_STREAM_CHUNK_TARGET_CHARS
): Generator<string, void, unknown> {
  const targetChars = Math.max(4096, chunkTargetChars);
  const source = extraMeta?.includeSampleData === false ? stripSampleDataFromSnapshot(snapshot) : snapshot;
  const { headerPayload, exportedSpeciesProfiles, sortedAnimals } =
    buildWorkspaceBackupEnvelopeContext(source, extraMeta);

  const sections: ReadonlyArray<{ key: string; items: readonly unknown[] }> = [
    { key: 'speciesProfiles', items: exportedSpeciesProfiles },
    { key: 'animals', items: sortedAnimals },
    { key: 'animalPhotos', items: source.animalPhotos ?? [] },
    { key: 'cages', items: source.cages },
    { key: 'breedings', items: source.breedings },
    { key: 'tasks', items: source.tasks },
    { key: 'careLogs', items: source.careLogs },
    { key: 'shows', items: source.shows },
    { key: 'feedBatches', items: source.feedBatches ?? [] },
    { key: 'feedAllocations', items: source.feedAllocations ?? [] },
    { key: 'ledgerEntries', items: source.ledgerEntries ?? [] },
    { key: 'processingLogs', items: source.processingLogs ?? [] },
    { key: 'youthProjectBooks', items: source.youthProjectBooks ?? [] },
    { key: 'clientContacts', items: source.clientContacts ?? [] },
    { key: 'waitlistEntries', items: source.waitlistEntries ?? [] },
    { key: 'animalReservations', items: source.animalReservations ?? [] },
    { key: 'woolHarvests', items: source.woolHarvests ?? [] },
    { key: 'mileageLogs', items: source.mileageLogs ?? [] },
    { key: 'journalEntries', items: source.journalEntries ?? [] },
    { key: 'judgeClubs', items: source.judgeClubs ?? [] },
    { key: 'judgeAssignments', items: source.judgeAssignments ?? [] },
    { key: 'judgeExpenses', items: source.judgeExpenses ?? [] },
  ];

  const sealable = {
    ...headerPayload,
    speciesProfiles: exportedSpeciesProfiles,
    animals: sortedAnimals,
    animalPhotos: source.animalPhotos ?? [],
    cages: source.cages,
    breedings: source.breedings,
    tasks: source.tasks,
    careLogs: source.careLogs,
    shows: source.shows,
    feedBatches: source.feedBatches ?? [],
    feedAllocations: source.feedAllocations ?? [],
    ledgerEntries: source.ledgerEntries ?? [],
    processingLogs: source.processingLogs ?? [],
    youthProjectBooks: source.youthProjectBooks ?? [],
    clientContacts: source.clientContacts ?? [],
    waitlistEntries: source.waitlistEntries ?? [],
    animalReservations: source.animalReservations ?? [],
    woolHarvests: source.woolHarvests ?? [],
    mileageLogs: source.mileageLogs ?? [],
    journalEntries: source.journalEntries ?? [],
    judgeClubs: source.judgeClubs ?? [],
    judgeAssignments: source.judgeAssignments ?? [],
    judgeExpenses: source.judgeExpenses ?? [],
  };
  const sealed = sealBackupPayload(sealable);
  const headerWithSeal = {
    ...headerPayload,
    _backupByteLength: sealed._backupByteLength,
    _backupSha256: sealed._backupSha256,
  };
  const headerJson = JSON.stringify(headerWithSeal, null, 2);
  let buffer = headerJson.slice(0, -1).trimEnd() + ',\n';

  for (let sIdx = 0; sIdx < sections.length; sIdx++) {
    const { key, items } = sections[sIdx];
    const isLastSection = sIdx === sections.length - 1;
    const sectionTrailer = isLastSection ? '\n' : ',\n';

    if (items.length === 0) {
      buffer += `  ${JSON.stringify(key)}: []${sectionTrailer}`;
      if (buffer.length >= targetChars) {
        yield buffer;
        buffer = '';
      }
      continue;
    }

    buffer += `  ${JSON.stringify(key)}: [\n`;
    for (let i = 0; i < items.length; i++) {
      const rawItem = JSON.stringify(items[i], null, 2) ?? 'null';
      const indentedItem = `    ${rawItem.replace(/\n/g, '\n    ')}`;
      buffer += indentedItem;
      buffer += i < items.length - 1 ? ',\n' : '\n';
      if (buffer.length >= targetChars) {
        yield buffer;
        buffer = '';
      }
    }
    buffer += `  ]${sectionTrailer}`;
    if (buffer.length >= targetChars) {
      yield buffer;
      buffer = '';
    }
  }

  buffer += '}';
  if (buffer.length > 0) {
    yield buffer;
  }
}
