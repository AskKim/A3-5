/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds and checks single-animal offline transfer files
 * (`.pedigree-transfer.json`) so one animal and its 3- or 4-generation pedigree
 * can move between devices with zero cloud and zero private seller data.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript transfer packet codec (`src/domain/transferPacket.ts`).
 * Zero DOM/React imports. Documented format contract:
 *
 * Format: `free-pedigree-transfer`, Version: `1`, Max size: `2 MB` UTF-8.
 * Nodes are flat (`nodes[]`, max 15 for 3-gen / 31 for 4-gen), deduplicated for
 * linebred shared ancestors, linked via `sireLocalId` / `damLocalId` referencing
 * `packetLocalId`. Optional `photoDataUrl` is allowed ONLY on the subject node
 * and strictly validated as base64 `image/jpeg`, `image/png`, or `image/webp`
 * including decoded magic-byte verification.
 *
 * Privacy contract: NEVER includes CRM data, buyer contacts, sale/purchase/asking
 * prices, sale notes, private care/internal notes, unrelated herd animals, or
 * fabricated genotypes.
 */
import { randomHexToken } from '@engine/primitives/randomToken';
import { formatCompactCarrierDisclosure } from './carrierGenetics';
import { formatGrandChampionNumber } from './grandChampionLabel';
import type { PlatformImportPreview, StagedImportedPhoto } from './importers/importerTypes';
import {
  collectSampleManagedAnimalIds,
  isSameSpecies,
  isSampleTestingId,
  normalizeBreedKey,
  type Animal,
  type WorkspaceSnapshot,
} from './models';
import { buildPedigreeSlots, buildSpeciesHerdMap } from './pedigreeCalculator';
import { formatLegCount } from '@askkim/pedigree-shows/showResults';
import {
  MAX_TRANSFER_PACKET_BYTES,
  TRANSFER_PACKET_FORMAT,
  TRANSFER_PACKET_VERSION,
  clampTransferTimestamp,
  cleanOptionalText,
  decodeBase64ToBytes,
  isValidTransferPhotoDataUrl,
  normalizeSex,
  parseWeightGramsFromPacket,
  sanitizeSafeFileStem,
  utf8ByteLength,
} from './transferPacketCodec';
import type {
  BuildTransferPacketOptions,
  PedigreeTransferPacketV1,
  TransferAnimalNode,
  TransferPacketDuplicateMatch,
  TransferPacketImportPlan,
} from './transferPacketCodec';

export {
  TRANSFER_PACKET_FORMAT,
  TRANSFER_PACKET_VERSION,
  MAX_TRANSFER_PACKET_BYTES,
  TRANSFER_PACKET_EXTENSION,
} from './transferPacketCodec';
export type { PedigreeTransferPacketV1, TransferPacketImportPlan } from './transferPacketCodec';
export { buildTransferPacketFileName, isValidTransferPhotoDataUrl } from './transferPacketCodec';

const TRANSFER_PACKET_PLATFORM_ID = 'transfer-packet' as const;

function buildShowHonorsList(animal: Animal): string[] | undefined {
  const honors: string[] = [];
  const gc = formatGrandChampionNumber(animal.grandChampionNumber);
  if (gc) honors.push(gc);
  if (Number.isFinite(animal.legsCount) && animal.legsCount > 0) {
    honors.push(formatLegCount(animal.legsCount));
  }
  return honors.length > 0 ? honors : undefined;
}

function buildCarrierDisclosureList(
  animal: Animal,
  herdById: Map<string, Animal>
): string[] | undefined {
  const compact = formatCompactCarrierDisclosure(animal, {
    herdById,
    includeLineage: false,
    includeCleared: true,
  });
  if (!compact) return undefined;
  const items = compact
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean);
  return items.length > 0 ? items : undefined;
}

/**
 * Builds a single-animal `.pedigree-transfer.json` packet with 3- or 4-gen closure.
 * Deduplicates linebred shared ancestors and excludes every private seller field.
 */
export function buildAnimalTransferPacket(
  snapshot: Pick<WorkspaceSnapshot, 'animals' | 'animalPhotos'>,
  subjectAnimalId: string,
  options: BuildTransferPacketOptions
): PedigreeTransferPacketV1 {
  const subject = snapshot.animals.find((a) => a.id === subjectAnimalId);
  if (!subject) {
    throw new Error('Selected animal was not found in this herd. Refresh the herd list and choose the animal again.');
  }
  const maxGenerations: 3 | 4 = options.maxGenerations === 4 ? 4 : 3;
  const herdById = buildSpeciesHerdMap(snapshot.animals, subject.species);
  const slots = buildPedigreeSlots(subject, herdById, maxGenerations);

  // Dedupe linebred shared ancestors while preserving stable order (subject first).
  const orderedAnimals: Animal[] = [subject];
  const seenIds = new Set<string>([subject.id]);
  for (const slot of slots) {
    if (!slot.animal || seenIds.has(slot.animal.id)) continue;
    if (orderedAnimals.length >= (maxGenerations === 3 ? 15 : 31)) break;
    seenIds.add(slot.animal.id);
    orderedAnimals.push(slot.animal);
  }

  const localIdByAnimalId = new Map<string, string>();
  orderedAnimals.forEach((animal, idx) => {
    localIdByAnimalId.set(animal.id, `p${idx + 1}`);
  });

  // Optional subject-only photo.
  let safePhotoUrl: string | undefined;
  if (options.includePhoto) {
    const candidatePhoto =
      options.subjectPhotoDataUrl ??
      snapshot.animalPhotos?.find((p) => p.animalId === subject.id && p.isPrimary)?.dataUrl ??
      snapshot.animalPhotos?.find((p) => p.animalId === subject.id)?.dataUrl;
    if (candidatePhoto && isValidTransferPhotoDataUrl(candidatePhoto)) {
      safePhotoUrl = candidatePhoto;
    }
  }

  const nodes: TransferAnimalNode[] = orderedAnimals.map((animal) => {
    const isSubject = animal.id === subject.id;
    const node: TransferAnimalNode = {
      packetLocalId: localIdByAnimalId.get(animal.id) ?? 'p1',
      name: animal.name.trim() || animal.tattoo.trim() || 'Unnamed',
      species: animal.species.trim(),
    };
    const breed = cleanOptionalText(animal.breed, 100);
    const variety = cleanOptionalText(animal.variety, 100);
    const sex = cleanOptionalText(animal.sex, 24);
    const dob = cleanOptionalText(animal.birthDateIso, 20);
    const tattoo = cleanOptionalText(animal.tattoo, 64);
    const sourceFarm = cleanOptionalText(animal.breederName, 120);
    const regNumber = cleanOptionalText(animal.registrationNumber, 80);
    // Never fabricate homozygosity when genotype is absent.
    const genotypeText = cleanOptionalText(animal.genotypeRaw, 200);
    const carrierDisclosures = buildCarrierDisclosureList(animal, herdById);
    const showHonors = buildShowHonorsList(animal);

    if (breed) node.breed = breed;
    if (variety) node.variety = variety;
    if (sex) node.sex = sex;
    if (dob) node.dob = dob;
    if (tattoo) node.tattoo = tattoo;
    if (Number.isFinite(animal.weightGrams) && animal.weightGrams > 0) {
      node.weight = `${Math.round(animal.weightGrams)}g`;
    }
    const sireLocalId = animal.sireId ? localIdByAnimalId.get(animal.sireId) : undefined;
    const damLocalId = animal.damId ? localIdByAnimalId.get(animal.damId) : undefined;
    if (sireLocalId && sireLocalId !== node.packetLocalId) node.sireLocalId = sireLocalId;
    if (damLocalId && damLocalId !== node.packetLocalId) node.damLocalId = damLocalId;
    if (sourceFarm) node.sourceFarm = sourceFarm;
    if (regNumber) node.regNumber = regNumber;
    if (genotypeText) node.genotypeText = genotypeText;
    if (carrierDisclosures) node.carrierDisclosures = carrierDisclosures;
    if (showHonors) node.showHonors = showHonors;
    if (isSubject && safePhotoUrl) node.photoDataUrl = safePhotoUrl;

    return node;
  });

  const packet: PedigreeTransferPacketV1 = {
    format: TRANSFER_PACKET_FORMAT,
    version: TRANSFER_PACKET_VERSION,
    exportedAt: options.nowIso ?? new Date().toISOString(),
    species: subject.species.trim(),
    maxGenerations,
    subjectLocalId: 'p1',
    nodes,
  };

  // If photo pushed packet above 2 MB, omit photo automatically so packet stays shareable.
  if (safePhotoUrl && utf8ByteLength(JSON.stringify(packet)) > MAX_TRANSFER_PACKET_BYTES) {
    delete packet.nodes[0].photoDataUrl;
  }

  return packet;
}


export { validateTransferPacket } from './transferPacketCodec';

/**
 * Plans importing a validated packet into `targetSpecies`.
 * Refuses species mismatch, assigns fresh local IDs, flags duplicates & sample ancestors,
 * and clamps future timestamps without ever converting or deleting existing animals.
 */
export function planTransferPacketImport(
  packet: PedigreeTransferPacketV1,
  targetSpecies: string,
  existingAnimals: readonly Animal[],
  options?: {
    nowMs?: number;
    generateId?: () => string;
  }
): TransferPacketImportPlan {
  if (!isSameSpecies(packet.species, targetSpecies)) {
    return {
      ok: false,
      error: `Species mismatch: this packet is for ${packet.species}, not ${targetSpecies}. Switch to ${packet.species} before importing.`,
    };
  }

  const nowMs = options?.nowMs ?? Date.now();
  const { iso: exportedAt, clamped: timestampClamped } = clampTransferTimestamp(
    packet.exportedAt,
    nowMs
  );
  const nowIso = new Date(nowMs).toISOString();
  const makeId = options?.generateId ?? (() => `tp_${randomHexToken(6)}`);

  const idMap: Record<string, string> = {};
  for (const node of packet.nodes) {
    idMap[node.packetLocalId] = makeId();
  }

  const sameSpeciesExisting = existingAnimals.filter((a) => isSameSpecies(a.species, targetSpecies));
  const sampleIds = collectSampleManagedAnimalIds(existingAnimals);
  const duplicateMatches: TransferPacketDuplicateMatch[] = [];
  const sampleAncestorWarnings: string[] = [];

  let parentLinksResolved = 0;
  const animals: Animal[] = packet.nodes.map((node) => {
    const newId = idMap[node.packetLocalId];
    const sireId = node.sireLocalId ? idMap[node.sireLocalId] ?? '' : '';
    const damId = node.damLocalId ? idMap[node.damLocalId] ?? '' : '';
    if (sireId) parentLinksResolved += 1;
    if (damId) parentLinksResolved += 1;

    const tatKey = normalizeBreedKey(node.tattoo || '');
    const nameKey = normalizeBreedKey(node.name || '');

    for (const existing of sameSpeciesExisting) {
      const existingTatKey = normalizeBreedKey(existing.tattoo || '');
      const existingNameKey = normalizeBreedKey(existing.name || '');
      const matchedByTattoo = Boolean(tatKey && existingTatKey && tatKey === existingTatKey);
      const matchedByName = !matchedByTattoo && Boolean(nameKey && existingNameKey && nameKey === existingNameKey);
      if (matchedByTattoo || matchedByName) {
        const isSampleMatch = isSampleTestingId(existing.id) || sampleIds.has(existing.id);
        duplicateMatches.push({
          packetLocalId: node.packetLocalId,
          incomingName: node.name,
          incomingTattoo: node.tattoo || '',
          existingAnimalId: existing.id,
          existingName: existing.name,
          existingTattoo: existing.tattoo || '',
          matchReason: matchedByTattoo ? 'tattoo' : 'name',
          isSampleMatch,
        });
        if (isSampleMatch) {
          sampleAncestorWarnings.push(
            `Incoming "${node.name}" matches sample animal "${existing.name}". Your existing sample animal will not be changed or deleted.`
          );
        }
        break;
      }
    }

    const publicSummaryParts: string[] = [];
    if (node.carrierDisclosures && node.carrierDisclosures.length > 0) {
      publicSummaryParts.push(`Disclosures: ${node.carrierDisclosures.join(', ')}`);
    }
    if (node.showHonors && node.showHonors.length > 0) {
      publicSummaryParts.push(`Show Honors: ${node.showHonors.join(', ')}`);
    }

    return {
      id: newId,
      tattoo: node.tattoo || '',
      name: node.name,
      species: targetSpecies.trim(),
      breed: node.breed || '',
      variety: node.variety || '',
      sex: normalizeSex(node.sex),
      status: node.packetLocalId === packet.subjectLocalId ? 'Active' : 'Archived',
      archived: node.packetLocalId !== packet.subjectLocalId,
      birthDateIso: node.dob || '',
      weightGrams: parseWeightGramsFromPacket(node.weight),
      genotype: [],
      genotypeRaw: node.genotypeText || '',
      registrationNumber: node.regNumber || '',
      grandChampionNumber: '',
      legsCount: 0,
      cageLocation: '',
      breederName: node.sourceFarm || '',
      ownerName: '',
      sireId,
      damId,
      notes: publicSummaryParts.join('\n'),
      createdAt: exportedAt,
      updatedAt: nowIso,
    };
  });

  const subjectNode = packet.nodes.find((n) => n.packetLocalId === packet.subjectLocalId);
  return {
    ok: true,
    targetSpecies: targetSpecies.trim(),
    exportedAt,
    timestampClamped,
    subjectAnimalId: idMap[packet.subjectLocalId],
    idMap,
    animals,
    duplicateMatches,
    sampleAncestorWarnings,
    subjectPhotoDataUrl: subjectNode?.photoDataUrl,
    parentLinksResolved,
  };
}

/**
 * Converts a validated packet import plan into the existing `PlatformImportPreview`
 * contract so committing reuses the atomic importer save path (and WO-04 `importBatchId` rollback).
 */
export function buildTransferPacketImportPreview(
  packet: PedigreeTransferPacketV1,
  plan: Extract<TransferPacketImportPlan, { ok: true }>,
  fileName: string
): PlatformImportPreview {
  const stagedPhotos: StagedImportedPhoto[] = [];
  if (plan.subjectPhotoDataUrl) {
    const decoded = decodeBase64ToBytes(plan.subjectPhotoDataUrl);
    const subject = plan.animals.find((a) => a.id === plan.subjectAnimalId);
    if (decoded && subject) {
      const ext =
        decoded.mime === 'image/png' ? 'png' : decoded.mime === 'image/webp' ? 'webp' : 'jpg';
      stagedPhotos.push({
        id: `tp_photo_${randomHexToken(4)}`,
        species: plan.targetSpecies,
        animalId: subject.id,
        animalName: subject.name,
        isPrimary: true,
        sortOrder: 0,
        caption: '',
        originalFileName: `${sanitizeSafeFileStem(subject.name)}.${ext}`,
        entryPath: fileName,
        mimeHint: decoded.mime,
        bytes: decoded.bytes,
      });
    }
  }

  const warnings: string[] = [];
  if (plan.timestampClamped) {
    warnings.push('Future export date on this packet was adjusted to today.');
  }
  for (const warn of plan.sampleAncestorWarnings) {
    warnings.push(warn);
  }
  if (plan.duplicateMatches.length > 0) {
    warnings.push(
      `${plan.duplicateMatches.length} incoming animal${plan.duplicateMatches.length === 1 ? '' : 's'} matched an existing tattoo or name. Imported copies get fresh local IDs so nothing is overwritten.`
    );
  }

  return {
    platformId: TRANSFER_PACKET_PLATFORM_ID,
    platformName: 'Transfer Packet',
    archiveNames: [fileName],
    diagnostics: [
      {
        archiveName: fileName,
        entryPath: fileName,
        classification: 'animals',
        rowCount: plan.animals.length,
        animalsRead: plan.animals.length,
        headers: ['name', 'tattoo', 'species', 'sex', 'dob', 'breed', 'variety', 'sire', 'dam'],
        matchedColumns: ['name', 'tattoo', 'species', 'sex', 'dob', 'breed', 'variety', 'sire', 'dam'],
        unmappedColumns: [],
      },
    ],
    stagedPhotos,
    stagedPhotosRawBytes: stagedPhotos.reduce((acc, p) => acc + p.bytes.byteLength, 0),
    missingPhotoZipRefsCount: 0,
    deferredMediaCount: 0,
    deferredMediaBytes: 0,
    deferredMediaSampleNames: [],
    deferredManifestRowCount: 0,
    animalsWithMultipleImagesCount: 0,
    warnings,
    speciesDetected: [packet.species],
    newSpeciesProfiles: [],
    animals: plan.animals,
    matchedExistingAnimalsCount: 0,
    conflicts: [],
    parentLinksResolved: plan.parentLinksResolved,
    placeholderAncestorsCreated: 0,
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    schemaDiagnosticReport: `Transfer Packet v${packet.version} · ${packet.maxGenerations}-gen · ${plan.animals.length} nodes`,
  };
}


interface EmergencyHerdSummaryRow {
  id: string;
  name: string;
  tattoo: string;
  sex: string;
  sireLabel: string;
  damLabel: string;
  birthDateIso: string;
  status: string;
}

/**
 * Dependency-light emergency printable summary rows for a single species (Slice D).
 */
export function buildEmergencyHerdSummaryRows(
  animals: readonly Animal[],
  species: string
): EmergencyHerdSummaryRow[] {
  const sameSpecies = animals.filter((a) => isSameSpecies(a.species, species));
  const byId = new Map(sameSpecies.map((a) => [a.id, a]));
  const formatParent = (id: string): string => {
    if (!id) return '—';
    const parent = byId.get(id);
    if (!parent) return '—';
    return parent.tattoo ? `${parent.name} (${parent.tattoo})` : parent.name;
  };
  return sameSpecies
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((animal) => ({
      id: animal.id,
      name: animal.name,
      tattoo: animal.tattoo || '—',
      sex: animal.sex,
      sireLabel: formatParent(animal.sireId),
      damLabel: formatParent(animal.damId),
      birthDateIso: animal.birthDateIso || '—',
      status: animal.archived ? 'Archived' : animal.status,
    }));
}
