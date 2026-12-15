/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pure TypeScript SHA-256, export canary, and archived-herd bundle packager/merger.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted from `src/domain/backupVault.ts` (pure TypeScript + `fflate`, zero browser DOM dependencies).
 */

import { strFromU8, strToU8, zipSync, Zippable } from 'fflate';
import { formatTagMatches } from './formatTags';
import type { BackupPhotoManifestEntry } from './backupArchive';
import { binaryToDataUrl, dataUrlToBinary } from '@engine/binaryEncoding';
import { sha256HexTextStream } from '@engine/primitives/crypto';
import {
  isSvgImageInput,
  MAX_JSON_BACKUP_BYTES,
  MAX_ZIP_ARCHIVE_BYTES,
  safeUnzipArchive,
  sanitizePlainText,
  sanitizeSafeRasterImageDataUrl,
  sanitizeSingleLineText,
  validateUploadFileSize,
} from './inputSanitization';
import {
  Animal,
  AnimalPhoto,
  AnimalStatus,
  assertSchemaNotFromBefore,
  assertSchemaNotFromFuture,
  BACKUP_ENVELOPE_FORMAT_VERSION,
  BiologicalSex,
  buildEmptyFallbackSettings,
  CareLog,
  CURRENT_BACKUP_SCHEMA_VERSION,
  generateUuid,
  isSameSpecies,
  nowIsoUtc,
  PREDEFINED_SPECIES_PRESETS,
  readDeclaredSchemaVersion,
  WorkspaceSettings,
  WorkspaceSnapshot,
} from './models';
import { parseWorkspaceBackupJson } from './syncAndExports';

export interface ExportCanaryProbe {
  format: 'pedigree-canary-v1';
  _schemaVersion: number;
  createdAtIso: string;
  workspaceName: string;
  animalCount: number;
  speciesCount: number;
  sampleAnimalIds: string[];
  sampleAnimalNames: string[];
  checksumSha256: string;
}

/** Whether the export canary survived the round trip. */
export interface ExportCanaryVerificationResult {
  ok: boolean;
  reason?: string;
}

/** Summary row describing one archived animal. */
export interface ColdStoreAnimalSummary {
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
export interface BuiltColdBundleResult {
  coldKey: string;
  fileName: string;
  zipBytes: Uint8Array;
  indexEntry: ColdStoreIndexEntry;
  nextActiveSnapshot: WorkspaceSnapshot;
  stubAnimalIds: string[];
  removedAnimalIds: string[];
}

// ---------------------------------------------------------------------------
// Pure TypeScript FIPS 180-4 SHA-256 Digest (zero WebCrypto/DOM dependencies)
// ---------------------------------------------------------------------------

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const SHA256_INIT = new Uint32Array([
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
]);

/** SHA-256 hex digest of text or bytes, with no Node crypto dependency. */
export function sha256HexPure(input: string | Uint8Array): string {
  const bytes = typeof input === 'string' ? strToU8(input) : input;
  const len = bytes.length;
  const bitLenHi = Math.floor((len * 8) / 0x100000000);
  const bitLenLo = (len * 8) >>> 0;

  const fullBlocksEnd = Math.floor(len / 64) * 64;
  const rem = len - fullBlocksEnd;
  const tailBlocks = rem < 56 ? 1 : 2;
  const tail = new Uint8Array(tailBlocks * 64);
  if (rem > 0) {
    tail.set(bytes.subarray(fullBlocksEnd));
  }
  tail[rem] = 0x80;

  const tailView = new DataView(tail.buffer);
  tailView.setUint32(tail.length - 8, bitLenHi, false);
  tailView.setUint32(tail.length - 4, bitLenLo, false);

  const srcView =
    fullBlocksEnd > 0
      ? new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
      : null;

  const h = new Uint32Array(SHA256_INIT);
  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  const processBlock = (view: DataView, offset: number) => {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h[0];
    let b = h[1];
    let c = h[2];
    let d = h[3];
    let e = h[4];
    let f = h[5];
    let g = h[6];
    let hh = h[7];

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  };

  if (srcView) {
    for (let offset = 0; offset < fullBlocksEnd; offset += 64) {
      processBlock(srcView, offset);
    }
  }
  for (let offset = 0; offset < tail.length; offset += 64) {
    processBlock(tailView, offset);
  }

  let hex = '';
  for (let i = 0; i < 8; i++) {
    hex += h[i].toString(16).padStart(8, '0');
  }
  return hex;
}

/** Builds the canary marker for an export of this snapshot. */
export function buildExportCanaryProbe(snapshot: WorkspaceSnapshot): ExportCanaryProbe {
  const sample = (snapshot.animals || []).slice(0, 12);
  const sampleAnimalIds = sample.map((a) => a.id);
  const sampleAnimalNames = sample.map((a) => a.name);
  const workspaceName = snapshot.settings?.workspaceName || 'My Workspace';
  const animalCount = (snapshot.animals || []).length;
  const speciesCount = (snapshot.speciesProfiles || []).length;
  const bodyToHash = JSON.stringify({
    workspaceName,
    animalCount,
    speciesCount,
    sampleAnimalIds,
    sampleAnimalNames,
  });
  return {
    format: 'pedigree-canary-v1',
    _schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
    createdAtIso: nowIsoUtc(),
    workspaceName,
    animalCount,
    speciesCount,
    sampleAnimalIds,
    sampleAnimalNames,
    checksumSha256: sha256HexTextStream(bodyToHash),
  };
}

/** Checks that an exported snapshot still round-trips its canary. */
export function verifyExportCanaryRoundTrip(
  expected: ExportCanaryProbe,
  roundTrippedJson: string
): ExportCanaryVerificationResult {
  try {
    const parsed = JSON.parse(roundTrippedJson) as Partial<ExportCanaryProbe>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, reason: 'Canary file did not parse into an object.' };
    }
    if (!formatTagMatches(parsed.format, 'pedigree-canary-v1')) {
      return { ok: false, reason: 'Canary format header mismatch after OPFS read-back.' };
    }
    if (parsed._schemaVersion !== expected._schemaVersion) {
      return { ok: false, reason: 'Canary schema version drifted on OPFS read-back.' };
    }
    if (!Array.isArray(parsed.sampleAnimalIds) || !Array.isArray(parsed.sampleAnimalNames)) {
      return { ok: false, reason: 'Canary collections missing after OPFS read-back.' };
    }
    const recomputed = sha256HexPure(
      JSON.stringify({
        workspaceName: parsed.workspaceName || '',
        animalCount: Number(parsed.animalCount) || 0,
        speciesCount: Number(parsed.speciesCount) || 0,
        sampleAnimalIds: parsed.sampleAnimalIds,
        sampleAnimalNames: parsed.sampleAnimalNames,
      })
    );
    if (
      recomputed !== expected.checksumSha256 ||
      parsed.checksumSha256 !== expected.checksumSha256 ||
      parsed.animalCount !== expected.animalCount ||
      parsed.speciesCount !== expected.speciesCount ||
      parsed.sampleAnimalIds.length !== expected.sampleAnimalIds.length ||
      parsed.sampleAnimalIds.some((id, idx) => id !== expected.sampleAnimalIds[idx]) ||
      parsed.sampleAnimalNames.some((n, idx) => n !== expected.sampleAnimalNames[idx])
    ) {
      return { ok: false, reason: 'Canary checksum or record payload mismatch on OPFS read-back.' };
    }
    return { ok: true };
  } catch (err) {
    // Returned { ok: false, reason } surfaces canary probe failure to caller.
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'Canary probe verification threw unexpectedly.',
    };
  }
}

// ---------------------------------------------------------------------------
// Cold store Packager (`/cold` Offload & Pedigree-Stub-Safe Restore)
// ---------------------------------------------------------------------------

function sanitizeArchiveSegment(raw: string, fallback: string): string {
  const cleaned = (raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 44);
  return cleaned || fallback;
}

/**
 * Walks pedigree ancestor links from all remaining (non-offloaded) animals so any target animal
 * appearing anywhere in an active pedigree ancestor chain retains a lightweight Pedigree Reference stub
 * in SQLite/IndexedDB (keeping multi-generation COI & pedigrees 100% unbroken).
 */
export function computePedigreeReferencedIds(
  allAnimals: Animal[],
  offloadingIds: Set<string>
): Set<string> {
  const byId = new Map(allAnimals.map((a) => [a.id, a]));
  const needed = new Set<string>();
  const queue: string[] = [];

  for (const a of allAnimals) {
    if (!offloadingIds.has(a.id)) {
      if (a.sireId) queue.push(a.sireId);
      if (a.damId) queue.push(a.damId);
    }
  }

  const visited = new Set<string>();
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (!id || visited.has(id)) continue;
    visited.add(id);
    if (offloadingIds.has(id)) {
      needed.add(id);
    }
    const node = byId.get(id);
    if (node) {
      if (node.sireId) queue.push(node.sireId);
      if (node.damId) queue.push(node.damId);
    }
  }

  return needed;
}

/** Packages retired animals into a cold-store bundle. */
export function buildColdStoreBundle(
  snapshot: WorkspaceSnapshot,
  targetAnimalIds: string[],
  createdAtIso: string = nowIsoUtc()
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
  const coldKey = `cold-${stamp}-${baseSlug}-${generateUuid().slice(0, 6)}`;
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
 * every bundle this build writes carries. A bundle that claims the current schema without a checksum
 * was edited or rebuilt by something else, so it is refused rather than accepted as "nothing to
 * verify" — the silent path that used to let an unverifiable archive restore clean.
 */
function validateArchiveBundleRoot(parsed: Record<string, unknown>): {
  declaredSchemaVersion: number | null;
} {
  const declaredSchemaVersion = readDeclaredSchemaVersion(parsed);
  assertSchemaNotFromFuture(declaredSchemaVersion, 'cold-store bundle');
  assertSchemaNotFromBefore(declaredSchemaVersion, 'cold-store bundle');

  const declaredChecksum =
    typeof parsed.checksumSha256 === 'string' ? parsed.checksumSha256.trim().toLowerCase() : '';
  const declaresCurrentSchema =
    declaredSchemaVersion !== null && declaredSchemaVersion >= CURRENT_BACKUP_SCHEMA_VERSION;
  if (!declaredChecksum && declaresCurrentSchema) {
    throw new Error(
      'Cold-store bundle is missing its SHA-256 checksum, so it cannot be verified. It was not restored — re-export it from the app instead.'
    );
  }
  if (declaredChecksum) {
    const verificationBody = JSON.stringify(
      {
        format: parsed.format,
        package: parsed.package,
        _schemaVersion: parsed._schemaVersion,
        coldKey: parsed.coldKey,
        createdAtIso: parsed.createdAtIso,
        animals: parsed.animals,
        careLogs: parsed.careLogs ?? [],
        photoManifest: parsed.photoManifest ?? [],
      },
      null,
      2
    );
    if (sha256HexPure(verificationBody) !== declaredChecksum) {
      throw new Error('Cold-store bundle checksum verification failed.');
    }
  }
  return { declaredSchemaVersion };
}

/**
 * Lightweight metadata-only extractor for `.cold.zip` files used during OPFS
 * `/cold` index self-healing so rebuilding the directory manifest never inflates
 * or base64-encodes binary photos.
 */
export function extractColdIndexMetadataOnly(
  zipBytes: Uint8Array,
  fileName: string
): ColdStoreIndexEntry {
  const sizeCheck = validateUploadFileSize(
    fileName || 'herd.cold.zip',
    zipBytes.byteLength,
    MAX_ZIP_ARCHIVE_BYTES,
    'an archived animal bundle'
  );
  if (!sizeCheck.ok) {
    throw new Error(sizeCheck.error);
  }

  const unzipped = safeUnzipArchive(zipBytes, {
    archiveName: fileName || 'herd.cold.zip',
    entryFilter: (entryPath) => entryPath === 'cold-store-bundle.json',
  });
  const bundleEntry = unzipped['cold-store-bundle.json'];
  if (!bundleEntry) {
    throw new Error('Archive ZIP is missing cold-store-bundle.json metadata.');
  }
  if (bundleEntry.byteLength > MAX_JSON_BACKUP_BYTES) {
    throw new Error('Cold-store bundle metadata exceeds the maximum safe JSON limit.');
  }

  const parsed = JSON.parse(strFromU8(bundleEntry)) as Record<string, unknown>;
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    Array.isArray(parsed) ||
    !formatTagMatches(parsed.format, 'pedigree-cold-store-cohort-v1') ||
    !Array.isArray(parsed.animals)
  ) {
    throw new Error('Cold-store bundle metadata has an invalid root structure.');
  }

  const { declaredSchemaVersion } = validateArchiveBundleRoot(parsed);

  const ts = nowIsoUtc();
  const fallback = buildEmptyFallbackSettings();
  const normalizedSnap = parseWorkspaceBackupJson(
    JSON.stringify({
      format: 'pedigree-backup',
      version: BACKUP_ENVELOPE_FORMAT_VERSION,
      // Carry the bundle's own stamp so the shared guard sees it: a synthesised "current" root is
      // exactly how a newer archive used to slip past the JSON check unnoticed.
      _schemaVersion: declaredSchemaVersion ?? CURRENT_BACKUP_SCHEMA_VERSION,
      settings: fallback,
      speciesProfiles: [],
      animals: parsed.animals,
      careLogs: Array.isArray(parsed.careLogs) ? parsed.careLogs : [],
      cages: [],
      breedings: [],
      tasks: [],
      shows: [],
      animalPhotos: [],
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
    }),
    fallback
  );
  const rawManifest = Array.isArray(parsed.photoManifest) ? parsed.photoManifest : [];

  return {
    coldKey: sanitizeSingleLineText(String(parsed.coldKey || ''), 160) || 'archive',
    fileName: sanitizeSingleLineText(fileName, 180) || 'herd.cold.zip',
    createdAtIso: sanitizeSingleLineText(String(parsed.createdAtIso || ts), 64) || ts,
    schemaVersion: declaredSchemaVersion ?? CURRENT_BACKUP_SCHEMA_VERSION,
    byteSize: zipBytes.byteLength,
    checksumSha256: String(parsed.checksumSha256 || ''),
    speciesSummary: Array.from(new Set(normalizedSnap.animals.map((a) => a.species).filter(Boolean))),
    animalCount: normalizedSnap.animals.length,
    photoCount: rawManifest.length,
    careLogCount: normalizedSnap.careLogs.length,
    animals: normalizedSnap.animals.map((a) => ({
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
      hasPedigreeStubInDb: false,
    })),
  };
}

/**
 * The image type the first bytes actually are, or null when they are not a raster image at all.
 * The manifest's `mimeType` is only a claim; this is the proof, so a renamed text file is refused.
 */
function rasterMimeTypeFromBytes(bytes: Uint8Array): string | null {
  const at = (i: number) => bytes[i] ?? 0;
  const ascii = (from: number, len: number) => String.fromCharCode(...bytes.slice(from, from + len));
  if (at(0) === 0x89 && at(1) === 0x50 && at(2) === 0x4e && at(3) === 0x47) return 'image/png';
  if (at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return 'image/jpeg';
  if (at(0) === 0x47 && at(1) === 0x49 && at(2) === 0x46 && at(3) === 0x38) return 'image/gif';
  if (at(0) === 0x42 && at(1) === 0x4d) return 'image/bmp';
  if (bytes.length >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') return 'image/webp';
  if (bytes.length >= 12 && ascii(4, 4) === 'ftyp') return 'image/avif';
  return null;
}

/** Decodes one archived animal bundle. */
export function unpackColdStoreBundle(
  zipBytes: Uint8Array,
  fallbackSettings: WorkspaceSettings = buildEmptyFallbackSettings()
): UnpackedColdStoreBundle {
  const sizeCheck = validateUploadFileSize(
    'herd.cold.zip',
    zipBytes.byteLength,
    MAX_ZIP_ARCHIVE_BYTES,
    'an archived animal bundle'
  );
  if (!sizeCheck.ok) {
    throw new Error(sizeCheck.error);
  }

  const unzipped = safeUnzipArchive(zipBytes, { archiveName: 'herd.cold.zip' });
  const bundleEntry = unzipped['cold-store-bundle.json'];
  if (!bundleEntry) {
    throw new Error('Archive ZIP is missing cold-store-bundle.json metadata.');
  }
  if (bundleEntry.byteLength > MAX_JSON_BACKUP_BYTES) {
    throw new Error('Cold-store bundle metadata exceeds the maximum safe JSON limit.');
  }

  const parsed = JSON.parse(strFromU8(bundleEntry)) as Record<string, unknown>;
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    Array.isArray(parsed) ||
    !formatTagMatches(parsed.format, 'pedigree-cold-store-cohort-v1') ||
    !Array.isArray(parsed.animals)
  ) {
    throw new Error('Cold-store bundle metadata has an invalid root structure.');
  }

  const { declaredSchemaVersion } = validateArchiveBundleRoot(parsed);

  // Re-normalize animals & care logs through existing pure parser
  const normalizedSnap = parseWorkspaceBackupJson(
    JSON.stringify({
      format: 'pedigree-backup',
      version: BACKUP_ENVELOPE_FORMAT_VERSION,
      // Carry the bundle's own stamp so the shared guard sees it: a synthesised "current" root is
      // exactly how a newer archive used to slip past the JSON check unnoticed.
      _schemaVersion: declaredSchemaVersion ?? CURRENT_BACKUP_SCHEMA_VERSION,
      settings: fallbackSettings,
      speciesProfiles: [],
      animals: parsed.animals,
      careLogs: Array.isArray(parsed.careLogs) ? parsed.careLogs : [],
      cages: [],
      breedings: [],
      tasks: [],
      shows: [],
      animalPhotos: [],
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
    }),
    fallbackSettings
  );

  const ts = nowIsoUtc();
  const reconstructedPhotos: AnimalPhoto[] = [];
  const rawManifest = Array.isArray(parsed.photoManifest) ? parsed.photoManifest : [];
  // The bundle carries no file name of its own; its cold-store key is how the keeper knows it.
  const archiveFileName =
    sanitizeSingleLineText(String(parsed.coldKey || ''), 160) || 'the archived herd bundle';
  const refusedPhotos: NonNullable<UnpackedColdStoreBundle['refusedPhotos']> = [];
  const refuse = (archivePath: string, reason: 'missing' | 'not-a-raster-image' | 'svg') =>
    refusedPhotos.push({ archivePath, fileName: archiveFileName, reason });
  for (let i = 0; i < rawManifest.length; i++) {
    const entry = rawManifest[i] as Record<string, unknown> | null | undefined;
    const archivePath = sanitizeSingleLineText(String(entry?.archivePath || ''), 300);
    if (!archivePath || !entry?.animalId) continue;
    const imgBytes = unzipped[archivePath];
    // A row that names no file is not a photo; say so rather than dropping it in silence.
    if (!imgBytes || imgBytes.byteLength === 0) {
      refuse(archivePath, 'missing');
      continue;
    }
    const declaredMimeType = sanitizeSingleLineText(String(entry.mimeType || 'image/webp'), 80) || 'image/webp';
    if (isSvgImageInput(declaredMimeType, archivePath, imgBytes)) {
      refuse(archivePath, 'svg');
      continue;
    }
    // The declared type is a claim. Read the bytes; a text file named as a photo is not a photo.
    const mimeType = rasterMimeTypeFromBytes(imgBytes);
    if (!mimeType) {
      refuse(archivePath, 'not-a-raster-image');
      continue;
    }
    const dataUrl = sanitizeSafeRasterImageDataUrl(binaryToDataUrl(mimeType, imgBytes));
    if (!dataUrl) {
      refuse(archivePath, 'not-a-raster-image');
      continue;
    }
    const safeThumb = sanitizeSafeRasterImageDataUrl(entry.thumbnailDataUrl) || dataUrl;
    reconstructedPhotos.push({
      id: sanitizeSingleLineText(String(entry.id || ''), 120) || generateUuid(),
      species: sanitizeSingleLineText(String(entry.species || 'Rabbit'), 100) || 'Rabbit',
      animalId: sanitizeSingleLineText(String(entry.animalId), 120),
      isPrimary: Boolean(entry.isPrimary),
      sortOrder: typeof entry.sortOrder === 'number' && Number.isFinite(entry.sortOrder) ? entry.sortOrder : i,
      caption: sanitizePlainText(String(entry.caption || ''), 2000),
      originalFileName: sanitizeSingleLineText(String(entry.originalFileName || ''), 260),
      mimeType,
      width: Math.max(0, Number(entry.width) || 0),
      height: Math.max(0, Number(entry.height) || 0),
      originalBytes: Math.max(0, Number(entry.originalBytes) || imgBytes.byteLength),
      storedBytes: imgBytes.byteLength,
      thumbnailDataUrl: safeThumb,
      dataUrl,
      createdAt: sanitizeSingleLineText(String(entry.createdAt || ts), 64) || ts,
      updatedAt: sanitizeSingleLineText(String(entry.updatedAt || ts), 64) || ts,
    });
  }

  return {
    coldKey: sanitizeSingleLineText(String(parsed.coldKey || ''), 160) || 'archive',
    createdAtIso: sanitizeSingleLineText(String(parsed.createdAtIso || ts), 64) || ts,
    schemaVersion: declaredSchemaVersion ?? CURRENT_BACKUP_SCHEMA_VERSION,
    checksumSha256: String(parsed.checksumSha256 || ''),
    animals: normalizedSnap.animals,
    animalPhotos: reconstructedPhotos,
    careLogs: normalizedSnap.careLogs,
    refusedPhotos,
  };
}

/** Merges a restored cold-store bundle back into a snapshot. */
export function mergeRestoredBundleIntoSnapshot(
  current: WorkspaceSnapshot,
  bundle: UnpackedColdStoreBundle,
  options: { restoreToActiveStatus?: boolean } = {}
): {
  nextSnapshot: WorkspaceSnapshot;
  restoredAnimalCount: number;
  restoredPhotoCount: number;
  restoredCareLogCount: number;
  /** Records kept because their id already exists outside this archive (live edits win). */
  skippedAnimalCount: number;
  skippedPhotoCount: number;
  skippedCareLogCount: number;
  skippedConflictCount: number;
  /** One sentence for the keeper naming the archive's photo rows that were refused, or an empty string. */
  refusedPhotoNote: string;
} {
  const ts = nowIsoUtc();
  const animalMap = new Map<string, Animal>(current.animals.map((a) => [a.id, a]));
  let restoredAnimalCount = 0;
  let skippedAnimalCount = 0;
  const restoredAnimalIds = new Set<string>();

  for (const rawAnimal of bundle.animals) {
    // Only the stripped stub this archive left behind may be replaced. A live animal that shares
    // the id is newer than the bundle, so restoring must never revert it silently.
    const existingAnimal = animalMap.get(rawAnimal.id);
    if (existingAnimal && existingAnimal.offloadedColdKey !== bundle.coldKey) {
      skippedAnimalCount += 1;
      continue;
    }
    const restored: Animal = {
      ...rawAnimal,
      status: options.restoreToActiveStatus ? 'Active' : rawAnimal.status,
      archived: options.restoreToActiveStatus ? false : rawAnimal.archived,
      offloadedColdKey: undefined,
      offloadedAtIso: undefined,
      updatedAt: ts,
    };
    // Ensure a missing species profile doesn't orphan the restored animal
    animalMap.set(restored.id, restored);
    restoredAnimalIds.add(restored.id);
    restoredAnimalCount++;
  }

  const photoMap = new Map<string, AnimalPhoto>(
    (current.animalPhotos ?? []).map((p) => [p.id, p])
  );
  let restoredPhotoCount = 0;
  let skippedPhotoCount = 0;
  for (const p of bundle.animalPhotos) {
    // Offloading removes a bundle's photos, so an id that still exists belongs to live data.
    if (photoMap.has(p.id)) {
      skippedPhotoCount += 1;
      continue;
    }
    photoMap.set(p.id, p);
    restoredPhotoCount++;
  }

  const logMap = new Map<string, CareLog>(current.careLogs.map((l) => [l.id, l]));
  let restoredCareLogCount = 0;
  let skippedCareLogCount = 0;
  for (const l of bundle.careLogs) {
    if (logMap.has(l.id)) {
      skippedCareLogCount += 1;
      continue;
    }
    logMap.set(l.id, l);
    restoredCareLogCount++;
  }

  // Reconcile speciesProfiles if an archived animal's species was previously deleted
  const nextSpecies = [...current.speciesProfiles];
  for (const a of bundle.animals) {
    if (!restoredAnimalIds.has(a.id)) continue;
    if (!nextSpecies.some((sp) => isSameSpecies(sp.name, a.species))) {
      const preset = PREDEFINED_SPECIES_PRESETS.find((p) => isSameSpecies(p.name, a.species));
      if (preset) {
        nextSpecies.push({
          ...preset,
          sortOrder: nextSpecies.length,
          createdAt: ts,
          updatedAt: ts,
        });
      }
    }
  }

  // The keeper is told which photo rows the archive named but could not supply. Silence here is how a
  // renamed note or a missing file used to disappear from a restore without a word.
  const refusedRows = bundle.refusedPhotos ?? [];
  const refusedPhotoNote = refusedRows.length
    ? ` ${refusedRows.length} photo file(s) named in ${refusedRows[0].fileName} were left out because they are missing or are not readable images (${refusedRows
        .slice(0, 3)
        .map((r) => r.archivePath)
        .join(', ')}${refusedRows.length > 3 ? ', and more' : ''}); every other record was restored.`
    : '';

  return {
    nextSnapshot: {
      ...current,
      speciesProfiles: nextSpecies,
      animals: Array.from(animalMap.values()),
      animalPhotos: Array.from(photoMap.values()),
      careLogs: Array.from(logMap.values()),
    },
    restoredAnimalCount,
    restoredPhotoCount,
    restoredCareLogCount,
    skippedAnimalCount,
    skippedPhotoCount,
    skippedCareLogCount,
    skippedConflictCount: skippedAnimalCount + skippedPhotoCount + skippedCareLogCount,
    refusedPhotoNote,
  };
}

export interface ColdStoreExportMergeResult {
  snapshot: WorkspaceSnapshot;
  /** Cold-store animals written into the export (new records, or full records replacing a stub). */
  coldAnimalCount: number;
  coldPhotoCount: number;
  coldCareLogCount: number;
  /** Bundle animals whose id already holds a live, non-cold-store record; the live copy wins. */
  skippedLiveConflictCount: number;
}

/**
 * Adds the cold-store bundles to a workspace snapshot for an export.
 *
 * A complete backup must hold every record the app holds, including animals and photos that were
 * offloaded to the cold store. Each cold-store animal keeps its own id, its ARBA registration
 * number, its status and its cold-store flag (`offloadedColdKey` / `offloadedAtIso`), and its
 * photos and care logs travel beside it. The live snapshot is never mutated. A live animal that
 * already shares an id and is not a stub of this bundle is kept as it is, the same rule the
 * restore path uses.
 */
export function mergeColdStoreBundlesIntoExportSnapshot(
  snapshot: WorkspaceSnapshot,
  bundles: readonly UnpackedColdStoreBundle[]
): ColdStoreExportMergeResult {
  const animalMap = new Map<string, Animal>(snapshot.animals.map((a) => [a.id, a]));
  const photoMap = new Map<string, AnimalPhoto>((snapshot.animalPhotos ?? []).map((p) => [p.id, p]));
  const logMap = new Map<string, CareLog>(snapshot.careLogs.map((l) => [l.id, l]));
  let coldAnimalCount = 0;
  let coldPhotoCount = 0;
  let coldCareLogCount = 0;
  let skippedLiveConflictCount = 0;

  for (const bundle of bundles) {
    for (const animal of bundle.animals) {
      const existing = animalMap.get(animal.id);
      if (existing && existing.offloadedColdKey !== bundle.coldKey) {
        skippedLiveConflictCount += 1;
        continue;
      }
      animalMap.set(animal.id, {
        ...animal,
        offloadedColdKey: bundle.coldKey,
        offloadedAtIso: bundle.createdAtIso,
      });
      coldAnimalCount += 1;
    }
    for (const photo of bundle.animalPhotos) {
      if (photoMap.has(photo.id)) continue;
      photoMap.set(photo.id, photo);
      coldPhotoCount += 1;
    }
    for (const log of bundle.careLogs) {
      if (logMap.has(log.id)) continue;
      logMap.set(log.id, log);
      coldCareLogCount += 1;
    }
  }

  return {
    snapshot:
      coldAnimalCount === 0 && coldPhotoCount === 0 && coldCareLogCount === 0
        ? snapshot
        : {
            ...snapshot,
            animals: Array.from(animalMap.values()),
            animalPhotos: Array.from(photoMap.values()),
            careLogs: Array.from(logMap.values()),
          },
    coldAnimalCount,
    coldPhotoCount,
    coldCareLogCount,
    skippedLiveConflictCount,
  };
}

/**
 * Releases a restored animal's cold-store flag when its bundle is not on this device.
 *
 * A backup made while an animal sat in the cold store carries the flag so a restore on the same
 * device keeps it linked to its bundle. On a new phone there is no bundle to load: leaving the flag
 * would show an empty offloaded stub, so the flag is cleared and the animal lands in the herd with
 * the same id, ARBA registration number, status, photos and care logs.
 */
export function reconcileRestoredColdStoreFlags(
  snapshot: WorkspaceSnapshot,
  availableColdKeys: ReadonlySet<string>
): { snapshot: WorkspaceSnapshot; releasedAnimalCount: number } {
  let releasedAnimalCount = 0;
  const animals = snapshot.animals.map((animal) => {
    if (!animal.offloadedColdKey) return animal;
    if (availableColdKeys.has(animal.offloadedColdKey)) return animal;
    releasedAnimalCount += 1;
    return {
      ...animal,
      offloadedColdKey: undefined,
      offloadedAtIso: undefined,
    };
  });
  return {
    snapshot: releasedAnimalCount > 0 ? { ...snapshot, animals } : snapshot,
    releasedAnimalCount,
  };
}
