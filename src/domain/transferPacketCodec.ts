/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Transfer packet constants, types, photo checks and packet validation.
 * PART 2 — FOR AI / DEVELOPERS: Codec and validation helpers split from `transferPacket.ts`; the entry re-exports its public names.
 */

import { isSameSpecies, type Animal, type BiologicalSex } from './models';

export const TRANSFER_PACKET_FORMAT = 'free-pedigree-transfer' as const;
export const TRANSFER_PACKET_VERSION = 1 as const;
export const MAX_TRANSFER_PACKET_BYTES = 2 * 1024 * 1024;
export const TRANSFER_PACKET_EXTENSION = '.pedigree-transfer.json' as const;

const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export interface TransferAnimalNode {
  packetLocalId: string;
  name: string;
  species: string;
  breed?: string;
  variety?: string;
  sex?: string;
  dob?: string;
  tattoo?: string;
  weight?: string;
  sireLocalId?: string;
  damLocalId?: string;
  sourceFarm?: string;
  regNumber?: string;
  genotypeText?: string;
  carrierDisclosures?: string[];
  showHonors?: string[];
  photoDataUrl?: string; // Subject only
}

export interface PedigreeTransferPacketV1 {
  format: typeof TRANSFER_PACKET_FORMAT;
  version: typeof TRANSFER_PACKET_VERSION;
  exportedAt: string;
  species: string;
  maxGenerations: 3 | 4;
  subjectLocalId: string;
  nodes: TransferAnimalNode[]; // Max 15 for 3-gen, max 31 for 4-gen
}

type TransferPacketValidationResult =
  | { ok: true; packet: PedigreeTransferPacketV1 }
  | { ok: false; error: string };

export interface TransferPacketDuplicateMatch {
  packetLocalId: string;
  incomingName: string;
  incomingTattoo: string;
  existingAnimalId: string;
  existingName: string;
  existingTattoo: string;
  matchReason: 'tattoo' | 'name';
  isSampleMatch: boolean;
}

export type TransferPacketImportPlan =
  | {
      ok: true;
      targetSpecies: string;
      exportedAt: string;
      timestampClamped: boolean;
      subjectAnimalId: string;
      idMap: Record<string, string>;
      animals: Animal[];
      duplicateMatches: TransferPacketDuplicateMatch[];
      sampleAncestorWarnings: string[];
      subjectPhotoDataUrl?: string;
      parentLinksResolved: number;
    }
  | {
      ok: false;
      error: string;
    };

export interface BuildTransferPacketOptions {
  maxGenerations: 3 | 4;
  includePhoto?: boolean;
  subjectPhotoDataUrl?: string | null;
  nowIso?: string;
}
export function utf8ByteLength(text: string): number {
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code <= 0x7f) bytes += 1;
    else if (code <= 0x7ff) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff) {
      bytes += 4;
      i += 1;
    } else bytes += 3;
  }
  return bytes;
}

export function cleanOptionalText(raw: string | undefined | null, maxLen = 200): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim().slice(0, maxLen);
  return trimmed ? trimmed : undefined;
}

export function sanitizeSafeFileStem(raw: string): string {
  const cleaned = (raw || 'animal')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'animal';
}

export function buildTransferPacketFileName(animalName: string, tattoo?: string): string {
  const stem = sanitizeSafeFileStem(
    [animalName, tattoo].filter((part) => Boolean(part && part.trim())).join('-')
  );
  return `${stem}${TRANSFER_PACKET_EXTENSION}`;
}

export function clampTransferTimestamp(rawIso: string, nowMs: number = Date.now()): {
  iso: string;
  clamped: boolean;
} {
  const parsed = Date.parse(rawIso);
  if (!Number.isFinite(parsed)) {
    return { iso: new Date(nowMs).toISOString(), clamped: true };
  }
  if (parsed > nowMs) {
    return { iso: new Date(nowMs).toISOString(), clamped: true };
  }
  return { iso: new Date(parsed).toISOString(), clamped: false };
}

function decodeBase64Prefix(b64: string, maxBytes: number): Uint8Array | null {
  const clean = b64.replace(/\s+/g, '');
  if (!clean || !/^[A-Za-z0-9+/]+={0,2}$/.test(clean) || clean.length % 4 === 1) {
    return null;
  }
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const out: number[] = [];
  for (let i = 0; i < clean.length && out.length < maxBytes; i += 4) {
    const c1 = clean[i];
    const c2 = clean[i + 1];
    const c3 = clean[i + 2];
    const c4 = clean[i + 3];
    const v1 = alphabet.indexOf(c1);
    const v2 = alphabet.indexOf(c2);
    if (v1 < 0 || v2 < 0) return null;
    const v3 = c3 === '=' || c3 === undefined ? -1 : alphabet.indexOf(c3);
    const v4 = c4 === '=' || c4 === undefined ? -1 : alphabet.indexOf(c4);
    if ((c3 && c3 !== '=' && v3 < 0) || (c4 && c4 !== '=' && v4 < 0)) return null;
    out.push((v1 << 2) | (v2 >> 4));
    if (v3 >= 0 && out.length < maxBytes) {
      out.push(((v2 & 15) << 4) | (v3 >> 2));
    }
    if (v4 >= 0 && out.length < maxBytes) {
      out.push(((v3 & 3) << 6) | v4);
    }
  }
  return new Uint8Array(out);
}

/**
 * Verifies a photo data URL has an allowed MIME type AND matching binary magic bytes.
 */
export function isValidTransferPhotoDataUrl(dataUrl: string): boolean {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return false;
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl);
  if (!match) return false;
  const mime = match[1].toLowerCase();
  const payload = match[2];
  const header = decodeBase64Prefix(payload, 16);
  if (!header || header.length < 12) return false;

  if (mime === 'image/jpeg') {
    return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  }
  if (mime === 'image/png') {
    return (
      header[0] === 0x89 &&
      header[1] === 0x50 &&
      header[2] === 0x4e &&
      header[3] === 0x47 &&
      header[4] === 0x0d &&
      header[5] === 0x0a &&
      header[6] === 0x1a &&
      header[7] === 0x0a
    );
  }
  if (mime === 'image/webp') {
    return (
      header[0] === 0x52 &&
      header[1] === 0x49 &&
      header[2] === 0x46 &&
      header[3] === 0x46 &&
      header[8] === 0x57 &&
      header[9] === 0x45 &&
      header[10] === 0x42 &&
      header[11] === 0x50
    );
  }
  return false;
}

export function decodeBase64ToBytes(dataUrl: string): { mime: string; bytes: Uint8Array } | null {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl);
  if (!match) return null;
  const mime = match[1].toLowerCase();
  const clean = match[2].replace(/\s+/g, '');
  const maxBytes = Math.ceil((clean.length * 3) / 4);
  const bytes = decodeBase64Prefix(clean, maxBytes);
  if (!bytes) return null;
  return { mime, bytes };
}


function hasForbiddenKeysDeep(value: unknown, seen = new Set<unknown>()): boolean {
  if (!value || typeof value !== 'object') return false;
  if (seen.has(value)) return false;
  seen.add(value);
  if (Array.isArray(value)) {
    for (const item of value) {
      if (hasForbiddenKeysDeep(item, seen)) return true;
    }
    return false;
  }
  const names = Object.getOwnPropertyNames(value);
  for (const key of names) {
    if (FORBIDDEN_OBJECT_KEYS.has(key)) return true;
    if (hasForbiddenKeysDeep((value as Record<string, unknown>)[key], seen)) return true;
  }
  return false;
}

function rawJsonHasForbiddenKey(rawJson: string): boolean {
  return /"(?:__proto__|constructor|prototype)"\s*:/.test(rawJson);
}


function detectAncestorCycle(nodesById: Map<string, TransferAnimalNode>): boolean {
  // 0 = unvisited, 1 = visiting, 2 = done
  const state = new Map<string, 0 | 1 | 2>();

  const dfs = (id: string): boolean => {
    const current = state.get(id) ?? 0;
    if (current === 1) return true;
    if (current === 2) return false;
    state.set(id, 1);
    const node = nodesById.get(id);
    if (node) {
      if (node.sireLocalId && dfs(node.sireLocalId)) return true;
      if (node.damLocalId && dfs(node.damLocalId)) return true;
    }
    state.set(id, 2);
    return false;
  };

  for (const id of nodesById.keys()) {
    if (dfs(id)) return true;
  }
  return false;
}

/**
 * Strictly validates an untrusted transfer packet (JSON string or parsed value).
 */

export function validateTransferPacket(raw: unknown): TransferPacketValidationResult {
  let parsed: unknown;
  if (typeof raw === 'string') {
    if (utf8ByteLength(raw) > MAX_TRANSFER_PACKET_BYTES) {
      return {
        ok: false,
        error: 'This transfer packet is too large (maximum size is 2 MB).',
      };
    }
    if (rawJsonHasForbiddenKey(raw)) {
      return {
        ok: false,
        error: 'This file contains unsafe property names and was rejected.',
      };
    }
    try {
      parsed = JSON.parse(raw);
    } catch {
      // The failure is returned to the caller as an explicit error/warning.
      return {
        ok: false,
        error: 'This file is not valid JSON. Pick a .pedigree-transfer.json file.',
      };
    }
  } else {
    try {
      const serialized = JSON.stringify(raw);
      if (typeof serialized !== 'string') {
        return { ok: false, error: 'This transfer packet could not be read.' };
      }
      if (utf8ByteLength(serialized) > MAX_TRANSFER_PACKET_BYTES) {
        return {
          ok: false,
          error: 'This transfer packet is too large (maximum size is 2 MB).',
        };
      }
    } catch {
      // The failure is returned to the caller as an explicit error/warning.
      return { ok: false, error: 'This transfer packet could not be read.' };
    }
    parsed = raw;
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'This transfer packet must be a JSON object.' };
  }

  if (hasForbiddenKeysDeep(parsed)) {
    return {
      ok: false,
      error: 'This file contains unsafe property names and was rejected.',
    };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.format !== TRANSFER_PACKET_FORMAT) {
    return {
      ok: false,
      error: 'This file is not a Free Pedigree transfer packet. Press Clear, then choose a .pedigree-transfer.json file.',
    };
  }
  if (typeof obj.version !== 'number' || obj.version !== TRANSFER_PACKET_VERSION) {
    if (typeof obj.version === 'number' && obj.version > TRANSFER_PACKET_VERSION) {
      return {
        ok: false,
        error: `This transfer packet uses a newer version (v${obj.version}). Update the app before importing it.`,
      };
    }
    return {
      ok: false,
      error: 'This transfer packet version is not supported.',
    };
  }
  if (obj.maxGenerations !== 3 && obj.maxGenerations !== 4) {
    return {
      ok: false,
      error: 'Transfer packet generation depth must be 3 or 4.',
    };
  }
  if (typeof obj.species !== 'string' || !obj.species.trim()) {
    return { ok: false, error: 'Transfer packet is missing its species.' };
  }
  if (typeof obj.exportedAt !== 'string' || !Number.isFinite(Date.parse(obj.exportedAt))) {
    return { ok: false, error: 'Transfer packet has an invalid export date.' };
  }
  if (typeof obj.subjectLocalId !== 'string' || !obj.subjectLocalId.trim()) {
    return { ok: false, error: 'Transfer packet is missing the subject animal ID.' };
  }
  if (!Array.isArray(obj.nodes) || obj.nodes.length === 0) {
    return { ok: false, error: 'Transfer packet does not contain any animal records.' };
  }

  const maxNodes = obj.maxGenerations === 3 ? 15 : 31;
  if (obj.nodes.length > maxNodes) {
    return {
      ok: false,
      error: `Transfer packet contains too many animals (${obj.nodes.length} for ${obj.maxGenerations} generations; max ${maxNodes}).`,
    };
  }

  const nodesById = new Map<string, TransferAnimalNode>();
  const cleanNodes: TransferAnimalNode[] = [];
  for (const rawNode of obj.nodes) {
    if (!rawNode || typeof rawNode !== 'object' || Array.isArray(rawNode)) {
      return { ok: false, error: 'Transfer packet contains a malformed animal record.' };
    }
    const rec = rawNode as Record<string, unknown>;
    if (typeof rec.packetLocalId !== 'string' || !rec.packetLocalId.trim()) {
      return { ok: false, error: 'An animal record in this packet is missing its local ID.' };
    }
    const localId = rec.packetLocalId.trim();
    if (nodesById.has(localId)) {
      return { ok: false, error: `Duplicate local ID "${localId}" found inside this packet.` };
    }
    if (typeof rec.name !== 'string' || !rec.name.trim()) {
      return { ok: false, error: `Animal "${localId}" is missing a name.` };
    }
    if (typeof rec.species !== 'string' || !rec.species.trim()) {
      return { ok: false, error: `Animal "${rec.name.trim()}" is missing its species.` };
    }
    if (!isSameSpecies(rec.species, obj.species)) {
      return {
        ok: false,
        error: `Animal "${rec.name.trim()}" has species "${rec.species.trim()}", which does not match packet species "${obj.species.trim()}".`,
      };
    }

    let photoDataUrl: string | undefined;
    if (rec.photoDataUrl !== undefined) {
      if (localId !== obj.subjectLocalId.trim()) {
        return {
          ok: false,
          error: 'Only the main subject animal may include a photo in a transfer packet.',
        };
      }
      if (typeof rec.photoDataUrl !== 'string' || !isValidTransferPhotoDataUrl(rec.photoDataUrl)) {
        return {
          ok: false,
          error: 'Embedded photo has an unsupported or invalid format (allowed: JPEG, PNG, WebP).',
        };
      }
      photoDataUrl = rec.photoDataUrl;
    }

    const cleanNode: TransferAnimalNode = {
      packetLocalId: localId,
      name: rec.name.trim().slice(0, 160),
      species: rec.species.trim().slice(0, 64),
    };
    const breed = cleanOptionalText(rec.breed as string | undefined, 100);
    const variety = cleanOptionalText(rec.variety as string | undefined, 100);
    const sex = cleanOptionalText(rec.sex as string | undefined, 24);
    const dob = cleanOptionalText(rec.dob as string | undefined, 20);
    const tattoo = cleanOptionalText(rec.tattoo as string | undefined, 64);
    const weight = cleanOptionalText(rec.weight as string | undefined, 40);
    const sireLocalId = cleanOptionalText(rec.sireLocalId as string | undefined, 64);
    const damLocalId = cleanOptionalText(rec.damLocalId as string | undefined, 64);
    const sourceFarm = cleanOptionalText(rec.sourceFarm as string | undefined, 120);
    const regNumber = cleanOptionalText(rec.regNumber as string | undefined, 80);
    const genotypeText = cleanOptionalText(rec.genotypeText as string | undefined, 200);

    if (breed) cleanNode.breed = breed;
    if (variety) cleanNode.variety = variety;
    if (sex) cleanNode.sex = sex;
    if (dob) cleanNode.dob = dob;
    if (tattoo) cleanNode.tattoo = tattoo;
    if (weight) cleanNode.weight = weight;
    if (sireLocalId) cleanNode.sireLocalId = sireLocalId;
    if (damLocalId) cleanNode.damLocalId = damLocalId;
    if (sourceFarm) cleanNode.sourceFarm = sourceFarm;
    if (regNumber) cleanNode.regNumber = regNumber;
    if (genotypeText) cleanNode.genotypeText = genotypeText;
    if (Array.isArray(rec.carrierDisclosures)) {
      const cleanCarriers = rec.carrierDisclosures
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x) => x.trim().slice(0, 120))
        .slice(0, 20);
      if (cleanCarriers.length > 0) cleanNode.carrierDisclosures = cleanCarriers;
    }
    if (Array.isArray(rec.showHonors)) {
      const cleanHonors = rec.showHonors
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x) => x.trim().slice(0, 120))
        .slice(0, 20);
      if (cleanHonors.length > 0) cleanNode.showHonors = cleanHonors;
    }
    if (photoDataUrl) cleanNode.photoDataUrl = photoDataUrl;

    nodesById.set(localId, cleanNode);
    cleanNodes.push(cleanNode);
  }

  const subjectLocalId = obj.subjectLocalId.trim();
  if (!nodesById.has(subjectLocalId)) {
    return { ok: false, error: 'Transfer packet subject ID was not found in its animal list.' };
  }

  for (const node of cleanNodes) {
    if (node.sireLocalId && !nodesById.has(node.sireLocalId)) {
      return {
        ok: false,
        error: `Animal "${node.name}" references a missing sire (${node.sireLocalId}).`,
      };
    }
    if (node.damLocalId && !nodesById.has(node.damLocalId)) {
      return {
        ok: false,
        error: `Animal "${node.name}" references a missing dam (${node.damLocalId}).`,
      };
    }
    if (node.sireLocalId === node.packetLocalId || node.damLocalId === node.packetLocalId) {
      return {
        ok: false,
        error: `Animal "${node.name}" cannot list itself as a parent.`,
      };
    }
  }

  if (detectAncestorCycle(nodesById)) {
    return {
      ok: false,
      error: 'Transfer packet contains an ancestor loop and was rejected.',
    };
  }

  return {
    ok: true,
    packet: {
      format: TRANSFER_PACKET_FORMAT,
      version: TRANSFER_PACKET_VERSION,
      exportedAt: obj.exportedAt,
      species: obj.species.trim(),
      maxGenerations: obj.maxGenerations,
      subjectLocalId,
      nodes: cleanNodes,
    },
  };
}


export function normalizeSex(raw?: string): BiologicalSex {
  if (raw === 'Male' || raw === 'Female' || raw === 'Unknown') return raw;
  return 'Unknown';
}

export function parseWeightGramsFromPacket(raw?: string): number {
  if (!raw) return 0;
  const gMatch = /^(\d+(?:\.\d+)?)\s*g$/i.exec(raw.trim());
  if (!gMatch) return 0;
  const num = Number.parseFloat(gMatch[1]);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : 0;
}
