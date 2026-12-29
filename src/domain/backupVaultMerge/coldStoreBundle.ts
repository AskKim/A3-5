/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Packs retired animals, photos and care logs into a cold-store ZIP bundle.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Builds the bundle metadata, index entry and ZIP bytes from snapshot records.
 */

import { strToU8, zipSync, Zippable } from 'fflate';
import type { BackupPhotoManifestEntry } from '../backupArchive';
import { dataUrlToBinary } from '@engine/binaryEncoding';
import { sha256HexTextStream } from '@engine/primitives/crypto';
import { sanitizeColdKey } from '../inputSanitization';
import { Animal, AnimalPhoto, AnimalStatus, BiologicalSex, CareLog, CURRENT_BACKUP_SCHEMA_VERSION, generateUuid, nowIsoUtc, WorkspaceSnapshot } from '../models';
import { sanitizeArchiveSegment, computePedigreeReferencedIds } from './exportCanary';

interface ColdStoreAnimalSummary {
  id: string;
  name: string;
  tattoo: string;
  species: string;
  breed: string;
  variety: string;
  sex: BiologicalSex;
  status: AnimalStatus;
  birthDateIso: string;
  soldDateIso?: string;
  deceasedDateIso?: string;
  buyerName?: string;
  deathCause?: string;
  hasPedigreeStubInDb: boolean;
}

/** Index entry for one archived herd bundle. */
export interface ColdStoreIndexEntry {
  coldKey: string;
  fileName: string;
  createdAtIso: string;
  schemaVersion: number;
  byteSize: number;
  checksumSha256: string;
  speciesSummary: string[];
  animalCount: number;
  photoCount: number;
  careLogCount: number;
  animals: ColdStoreAnimalSummary[];
}

/** Decoded cold-store bundle ready to merge back into the workspace. */
export interface UnpackedColdStoreBundle {
  coldKey: string;
  createdAtIso: string;
  schemaVersion: number;
  checksumSha256: string;
  animals: Animal[];
  animalPhotos: AnimalPhoto[];
  careLogs: CareLog[];
  /**
   * Photo rows the manifest named but that could not be read as an image. A manifest row is a claim,
   * not proof: a text file relabelled `image/webp` is refused here and named for the keeper.
   */
  refusedPhotos?: Array<{ archivePath: string; fileName: string; reason: 'missing' | 'not-a-raster-image' | 'svg' }>;
}

/** Cold-store bundle plus the metadata written with it. */
interface BuiltColdBundleResult {
  coldKey: string;
  fileName: string;
  zipBytes: Uint8Array;
  indexEntry: ColdStoreIndexEntry;
  nextActiveSnapshot: WorkspaceSnapshot;
  stubAnimalIds: string[];
  removedAnimalIds: string[];
}

/** Builds the canary marker for an export of this snapshot. */
export function buildColdStoreBundle(
  snapshot: WorkspaceSnapshot,
  targetAnimalIds: string[],
  createdAtIso: string = nowIsoUtc(),
  options: { coldKey?: string } = {}
): BuiltColdBundleResult {
  const requestedSet = new Set(targetAnimalIds);
  const targets = snapshot.animals.filter((a) => requestedSet.has(a.id));
  if (targets.length === 0) {
    throw new Error('Select at least one animal to offload into OPFS cold store.');
  }

  const targetIdSet = new Set(targets.map((a) => a.id));
  const referencedAncestors = computePedigreeReferencedIds(snapshot.animals, targetIdSet);

  const stamp = createdAtIso.replace(/[-:T.Z]/g, '').slice(0, 14);
  const firstAnimal = targets[0];
  const baseSlug =
    targets.length === 1
      ? sanitizeArchiveSegment(`${firstAnimal.species}-${firstAnimal.tattoo || firstAnimal.name}`, 'animal')
      : sanitizeArchiveSegment(`${firstAnimal.species}-cohort-${targets.length}`, 'cohort');
  const coldKey = sanitizeColdKey(options.coldKey) || `cold-${stamp}-${baseSlug}-${generateUuid().slice(0, 6)}`;
  const fileName = `${coldKey}.cold.zip`;

  const offloadedPhotos = (snapshot.animalPhotos ?? []).filter((p) => targetIdSet.has(p.animalId));
  const offloadedLogs = snapshot.careLogs.filter((l) => targetIdSet.has(l.animalId));

  const zipFiles: Zippable = {};
  const photoManifest: BackupPhotoManifestEntry[] = [];
  const usedPaths = new Set<string>();
  const storedAnimals: Animal[] = targets.map((a) => ({
    ...a,
    offloadedColdKey: undefined,
    offloadedAtIso: undefined,
  }));

  const targetById = new Map(targets.map((a) => [a.id, a]));
  for (let i = 0; i < offloadedPhotos.length; i++) {
    const p = offloadedPhotos[i];
    const srcUrl = p.dataUrl || p.thumbnailDataUrl;
    const decoded = srcUrl ? dataUrlToBinary(srcUrl, p.mimeType) : null;
    if (!decoded || decoded.bytes.byteLength === 0) continue;

    const ext = decoded.mimeType.includes('png')
      ? 'png'
      : decoded.mimeType.includes('jpeg') || decoded.mimeType.includes('jpg')
      ? 'jpg'
      : 'webp';
    let photoPath = `photos/${sanitizeArchiveSegment(p.animalId, 'animal')}/${String(i + 1).padStart(2, '0')}.${ext}`;
    while (usedPaths.has(photoPath)) {
      photoPath = `photos/${sanitizeArchiveSegment(p.animalId, 'animal')}/${String(i + 1).padStart(2, '0')}-${generateUuid().slice(0, 4)}.${ext}`;
    }
    usedPaths.add(photoPath);

    zipFiles[photoPath] = [decoded.bytes, { level: 0 }];
    const parentAnimal = targetById.get(p.animalId);
    photoManifest.push({
      id: p.id,
      species: p.species,
      animalId: p.animalId,
      animalName: parentAnimal?.name || '',
      animalTattoo: parentAnimal?.tattoo || '',
      isPrimary: p.isPrimary,
      sortOrder: p.sortOrder,
      caption: p.caption,
      originalFileName: p.originalFileName || `${i + 1}.${ext}`,
      mimeType: decoded.mimeType,
      width: p.width,
      height: p.height,
      originalBytes: p.originalBytes,
      storedBytes: decoded.bytes.byteLength,
      archivePath: photoPath,
      thumbnailDataUrl: p.thumbnailDataUrl || '',
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    });
  }

  const payload = {
    format: 'pedigree-cold-store-cohort-v1',
    package: 'Pedigree',
    _schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
    coldKey,
    createdAtIso,
    animals: storedAnimals,
    careLogs: offloadedLogs,
    photoManifest,
  };
  const payloadStr = JSON.stringify(payload, null, 2);
  const checksumSha256 = sha256HexTextStream(payloadStr);

  // Splice the checksum into the already-serialized payload instead of re-stringifying the
  // whole cohort (and its photo manifest) a second time. The pretty-printed object always ends
  // with `\n}` and `checksumSha256` is the last key, so this reproduces `JSON.stringify({...payload, checksumSha256}, null, 2)` byte for byte.
  const bundleEnvelopeStr = payloadStr.endsWith('\n}')
    ? `${payloadStr.slice(0, -2)},\n  "checksumSha256": ${JSON.stringify(checksumSha256)}\n}`
    : JSON.stringify({ ...payload, checksumSha256 }, null, 2);
  zipFiles['cold-store-bundle.json'] = [strToU8(bundleEnvelopeStr), { level: 6 }];
  zipFiles['README.txt'] = [
    strToU8(
      [
        'The Free Pedigree Project — OPFS Cold Store Animal / Cohort Bundle',
        `Cold store key: ${coldKey}`,
        `Offloaded at: ${createdAtIso}`,
        `Animals: ${storedAnimals.map((a) => `${a.name} (${a.tattoo || a.status})`).join(', ')}`,
        `Photos: ${photoManifest.length} · Care Logs: ${offloadedLogs.length}`,
      ].join('\n')
    ),
    { level: 6 },
  ];

  const zipBytes = zipSync(zipFiles);

  const stubAnimalIds: string[] = [];
  const removedAnimalIds: string[] = [];
  const nextAnimals: Animal[] = [];

  for (const animal of snapshot.animals) {
    if (!targetIdSet.has(animal.id)) {
      nextAnimals.push(animal);
      continue;
    }
    if (referencedAncestors.has(animal.id)) {
      stubAnimalIds.push(animal.id);
      nextAnimals.push({
        id: animal.id,
        tattoo: animal.tattoo,
        name: animal.name,
        species: animal.species,
        breed: animal.breed,
        variety: animal.variety,
        sex: animal.sex,
        status:
          animal.status === 'Active' || animal.status === 'Junior' || animal.status === 'Kit'
            ? 'Archived'
            : animal.status,
        archived: true,
        needsAttention: false,
        ignoredConflicts: [],
        birthDateIso: animal.birthDateIso,
        weightGrams: animal.weightGrams,
        genotype: animal.genotype,
        genotypeRaw: animal.genotypeRaw,
        rufusLevel: animal.rufusLevel,
        registrationNumber: animal.registrationNumber,
        grandChampionNumber: animal.grandChampionNumber,
        legsCount: animal.legsCount,
        cageLocation: '',
        breederName: animal.breederName,
        ownerName: animal.ownerName,
        ownershipType: animal.ownershipType,
        deceasedDateIso: animal.deceasedDateIso,
        deathCause: animal.deathCause,
        soldDateIso: animal.soldDateIso,
        buyerName: animal.buyerName,
        sireId: animal.sireId,
        damId: animal.damId,
        notes: `[Offloaded to the cold store (${coldKey})]`,
        offloadedColdKey: coldKey,
        offloadedAtIso: createdAtIso,
        createdAt: animal.createdAt,
        updatedAt: createdAtIso,
      });
    } else {
      removedAnimalIds.push(animal.id);
    }
  }

  const stubSet = new Set(stubAnimalIds);
  const nextSnapshot: WorkspaceSnapshot = {
    ...snapshot,
    animals: nextAnimals,
    animalPhotos: (snapshot.animalPhotos ?? []).filter((p) => !targetIdSet.has(p.animalId)),
    careLogs: snapshot.careLogs.filter((l) => !targetIdSet.has(l.animalId)),
  };

  const speciesSummary = Array.from(new Set(storedAnimals.map((a) => a.species).filter(Boolean)));
  const indexEntry: ColdStoreIndexEntry = {
    coldKey,
    fileName,
    createdAtIso,
    schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
    byteSize: zipBytes.byteLength,
    checksumSha256,
    speciesSummary,
    animalCount: storedAnimals.length,
    photoCount: photoManifest.length,
    careLogCount: offloadedLogs.length,
    animals: storedAnimals.map((a) => ({
      id: a.id,
      name: a.name,
      tattoo: a.tattoo,
      species: a.species,
      breed: a.breed,
      variety: a.variety,
      sex: a.sex,
      status: a.status,
      birthDateIso: a.birthDateIso,
      soldDateIso: a.soldDateIso,
      deceasedDateIso: a.deceasedDateIso,
      buyerName: a.buyerName,
      deathCause: a.deathCause,
      hasPedigreeStubInDb: stubSet.has(a.id),
    })),
  };

  return {
    coldKey,
    fileName,
    zipBytes,
    indexEntry,
    nextActiveSnapshot: nextSnapshot,
    stubAnimalIds,
    removedAnimalIds,
  };
}

/**
 * Validates one `cold-store-bundle.json` root: the forward-schema refusal comes first, then the checksum
 * every bundle this build writes carries. A bundle without a checksum
 * was edited, rebuilt by something else, or relabelled to an older stamp, so it is refused rather than accepted as "nothing to
 * verify" — the silent path that used to let an unverifiable archive restore clean.
 */
