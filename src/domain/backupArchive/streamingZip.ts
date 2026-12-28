/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Streams a photos-only or complete backup ZIP chunk by chunk, so a large archive never sits whole in memory.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Streaming ZIP writer, moved verbatim out of `src/domain/backupArchive.ts` (R10(a)); the barrel re-exports the two public functions.
 */

import { Deflate, strToU8 } from 'fflate';
import { sliceUtf16Safe } from '@engine/storage/opfsStream';
import { generateSpeciesBinderHtml } from '../binder';
import { exportAnimalsCsv } from '../csvExport';
import { isSameSpecies, nowIsoUtc, WorkspaceSnapshot } from '../models';
import { generateWorkspaceBackupJsonChunks, SpeciesBackupReason } from '../syncAndExports';
import {
  appendTargetSpecies,
  backupZipOversizeWarning,
  sanitizePathSegment,
  scopeSnapshotToSpecies,
} from './archiveShared';
import {
  archivePhotoPlacement,
  decodeArchivePhotoPayload,
  selectArchivePhotos,
} from './photoEntries';
import type { BackupPhotoManifestEntry, StreamingZipArchiveSummary } from './types';

const ZIP_TEXT_SLICE_CHARS = 64 * 1024;

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32Update(crc: number, bytes: Uint8Array): number {
  let c = crc ^ 0xffffffff;
  for (let i = 0; i < bytes.byteLength; i += 1) {
    c = (CRC32_TABLE[(c ^ bytes[i]) & 0xff] as number) ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

interface ZipEntryRecord {
  nb: Uint8Array;
  flags: number;
  compression: 0 | 8;
  crc: number;
  cs: number;
  uncs: number;
  lo: number;
}

function writeZipU16(view: DataView, offset: number, value: number): void {
  view.setUint16(offset, value & 0xffff, true);
}

function writeZipU32(view: DataView, offset: number, value: number): void {
  view.setUint32(offset, value >>> 0, true);
}

/**
 * Streaming ZIP writer whose local headers carry the real sizes and CRC.
 *
 * The engine's `safeUnzipArchive` checks each entry's declared size while it streams, so
 * archives written with ZIP data descriptors (fflate's `Zip` writer) are refused as damaged.
 * Each entry is compressed before its local header is emitted; the archive still streams one
 * entry at a time and never holds the whole workspace in memory.
 */
class StreamingZipWriter {
  private readonly entries: ZipEntryRecord[] = [];
  private readonly tm: number;
  private readonly dd: number;
  private offset = 0;

  constructor(private readonly emit: (chunk: Uint8Array) => Promise<void> | void) {
    const now = new Date();
    this.tm = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    this.dd =
      ((Math.max(1980, now.getFullYear()) - 1980) << 9) |
      ((now.getMonth() + 1) << 5) |
      now.getDate();
  }

  private async write(chunk: Uint8Array): Promise<void> {
    if (chunk.byteLength === 0) return;
    this.offset += chunk.byteLength;
    await this.emit(chunk);
  }

  private async fe(
    entryPath: string,
    compression: 0 | 8,
    crc: number,
    uncs: number,
    dataChunks: Uint8Array[],
    cs: number
  ): Promise<void> {
    const nb = strToU8(entryPath);
    if (nb.byteLength > 0xffff) {
      throw new Error('ZIP entry name too long.');
    }
    const flags = nb.byteLength !== entryPath.length ? 0x0800 : 0;
    const lo = this.offset;
    const local = new Uint8Array(30 + nb.byteLength);
    const view = new DataView(local.buffer);
    writeZipU32(view, 0, 0x04034b50);
    writeZipU16(view, 4, 20);
    writeZipU16(view, 6, flags);
    writeZipU16(view, 8, compression);
    writeZipU16(view, 10, this.tm);
    writeZipU16(view, 12, this.dd);
    writeZipU32(view, 14, crc);
    writeZipU32(view, 18, cs);
    writeZipU32(view, 22, uncs);
    writeZipU16(view, 26, nb.byteLength);
    writeZipU16(view, 28, 0);
    local.set(nb, 30);
    await this.write(local);
    for (const chunk of dataChunks) await this.write(chunk);
    this.entries.push({
      nb,
      flags,
      compression,
      crc,
      cs,
      uncs,
      lo,
    });
  }

  async as(entryPath: string, bytes: Uint8Array): Promise<void> {
    const crc = crc32Update(0, bytes);
    await this.fe(entryPath, 0, crc, bytes.byteLength, [bytes], bytes.byteLength);
  }

  async ad(
    entryPath: string,
    feed: (push: (chunk: Uint8Array, final?: boolean) => void) => Promise<void> | void
  ): Promise<void> {
    // Stream through Deflate: only compressed output is retained, never the
    // whole uncompressed entry (local header needs sizes/CRC before emitting).
    const compressedChunks: Uint8Array[] = [];
    let cs = 0;
    const deflater = new Deflate({ level: 6 }, (chunk) => {
      if (chunk.byteLength) { compressedChunks.push(chunk); cs += chunk.byteLength; }
    });
    let crc = 0;
    let uncs = 0;
    let finished = false;
    await feed((chunk, final) => {
      if (chunk.byteLength) {
        crc = crc32Update(crc, chunk);
        uncs += chunk.byteLength;
      }
      if (final) finished = true;
      deflater.push(chunk, Boolean(final));
    });
    if (!finished) deflater.push(new Uint8Array(0), true);
    await this.fe(entryPath, 8, crc, uncs, compressedChunks, cs);
  }

  async finish(): Promise<void> {
    const centralOffset = this.offset;
    let centralSize = 0;
    for (const entry of this.entries) {
      const header = new Uint8Array(46 + entry.nb.byteLength);
      const view = new DataView(header.buffer);
      writeZipU32(view, 0, 0x02014b50);
      writeZipU16(view, 4, 20);
      writeZipU16(view, 6, 20);
      writeZipU16(view, 8, entry.flags);
      writeZipU16(view, 10, entry.compression);
      writeZipU16(view, 12, this.tm);
      writeZipU16(view, 14, this.dd);
      writeZipU32(view, 16, entry.crc);
      writeZipU32(view, 20, entry.cs);
      writeZipU32(view, 24, entry.uncs);
      writeZipU16(view, 28, entry.nb.byteLength);
      writeZipU16(view, 30, 0);
      writeZipU16(view, 32, 0);
      writeZipU16(view, 34, 0);
      writeZipU16(view, 36, 0);
      writeZipU32(view, 38, 0);
      writeZipU32(view, 42, entry.lo);
      header.set(entry.nb, 46);
      centralSize += header.byteLength;
      await this.write(header);
    }
    const eocd = new Uint8Array(22);
    const view = new DataView(eocd.buffer);
    writeZipU32(view, 0, 0x06054b50);
    writeZipU16(view, 4, 0);
    writeZipU16(view, 6, 0);
    writeZipU16(view, 8, this.entries.length);
    writeZipU16(view, 10, this.entries.length);
    writeZipU32(view, 12, centralSize);
    writeZipU32(view, 16, centralOffset);
    writeZipU16(view, 20, 0);
    await this.write(eocd);
  }

  terminate(): void {
    // Nothing listens for output after a caller aborts; the stream is simply dropped.
  }
}

async function pushTextToZipDeflate(
  zip: StreamingZipWriter,
  entryPath: string,
  text: string
): Promise<void> {
  await zip.ad(entryPath, (push) => {
    if (text.length <= ZIP_TEXT_SLICE_CHARS) {
      push(strToU8(text), true);
      return;
    }
    let offset = 0;
    while (offset < text.length) {
      const { slice, nextOffset } = sliceUtf16Safe(text, offset, ZIP_TEXT_SLICE_CHARS);
      push(strToU8(slice), nextOffset >= text.length);
      offset = nextOffset;
    }
  });
}

async function pushJsonGeneratorToZipDeflate(
  zip: StreamingZipWriter,
  entryPath: string,
  chunks: Generator<string, void, unknown>
): Promise<void> {
  await zip.ad(entryPath, (push) => {
    let curr = chunks.next();
    if (curr.done) {
      push(new Uint8Array(0), true);
      return;
    }
    while (!curr.done) {
      const next = chunks.next();
      push(strToU8(curr.value), Boolean(next.done));
      curr = next;
    }
  });
}

async function pushPhotoManifestToZipDeflate(
  zip: StreamingZipWriter,
  manifest: BackupPhotoManifestEntry[],
  filterSpecies: string | undefined
): Promise<void> {
  const headerObj = {
    format: 'pedigree-photos-archive-v1',
    package: 'Pedigree',
    exportedAtIsoUtc: nowIsoUtc(),
    filterSpecies: filterSpecies || null,
    photoCount: manifest.length,
  };
  const headerJson = JSON.stringify(headerObj, null, 2);
  const prefix = headerJson.slice(0, -1).trimEnd() + ',\n';

  await zip.ad('photos/manifest.json', (push) => {
    if (manifest.length === 0) {
      push(strToU8(prefix + '  "photos": []\n}'), true);
      return;
    }
    let buffer = prefix + '  "photos": [\n';
    for (let i = 0; i < manifest.length; i++) {
      const itemJson = JSON.stringify(manifest[i], null, 2);
      buffer += `    ${itemJson.replace(/\n/g, '\n    ')}`;
      buffer += i < manifest.length - 1 ? ',\n' : '\n';
      if (buffer.length >= ZIP_TEXT_SLICE_CHARS) {
        push(strToU8(buffer), false);
        buffer = '';
      }
    }
    buffer += '  ]\n}';
    push(strToU8(buffer), true);
  });
}

async function streamArchivePhotoEntries(
  zip: StreamingZipWriter,
  snapshot: WorkspaceSnapshot,
  filterSpecies: string | undefined
): Promise<{
  manifest: BackupPhotoManifestEntry[];
  animalCount: number;
  totalImageBinaryBytes: number;
  skippedPhotoCount: number;
}> {
  const { photos, animalById } = selectArchivePhotos(snapshot, filterSpecies);

  const manifest: BackupPhotoManifestEntry[] = [];
  const usedPaths = new Set<string>();
  const countPerAnimal = new Map<string, number>();
  const uniqueAnimalsWithPhotos = new Set<string>();
  let totalImageBinaryBytes = 0;
  let skippedPhotoCount = 0;

  for (const photo of photos) {
    const payload = decodeArchivePhotoPayload(photo);
    if (!payload) {
      skippedPhotoCount += 1;
      continue;
    }
    const { decoded } = payload;

    const animal = animalById.get(photo.animalId);
    const { archivePath, manifestEntry } = archivePhotoPlacement(
      photo,
      animal,
      decoded,
      countPerAnimal,
      usedPaths
    );

    const storedBytesLen = decoded.bytes.byteLength;
    await zip.as(archivePath, decoded.bytes);

    totalImageBinaryBytes += storedBytesLen;
    uniqueAnimalsWithPhotos.add(photo.animalId);

    manifest.push(manifestEntry);
  }

  return {
    manifest,
    animalCount: uniqueAnimalsWithPhotos.size,
    totalImageBinaryBytes,
    skippedPhotoCount,
  };
}

function createStreamingZipDriver(onChunk: (chunk: Uint8Array) => Promise<void> | void) {
  let totalZipBytes = 0;
  const pendingChunks: Uint8Array[] = [];
  let flushing = false;

  const drain = async (): Promise<void> => {
    if (flushing) return;
    flushing = true;
    try {
      while (pendingChunks.length > 0) {
        const batch = pendingChunks.splice(0, pendingChunks.length);
        for (const chunk of batch) {
          totalZipBytes += chunk.byteLength;
          await onChunk(chunk);
        }
      }
    } finally {
      flushing = false;
    }
  };

  const zip = new StreamingZipWriter((chunk) => {
    pendingChunks.push(chunk);
    return drain();
  });

  const flushChunks = async (): Promise<void> => {
    await drain();
  };

  return {
    zip,
    flushChunks,
    getTotalZipBytes: () => totalZipBytes,
  };
}

/**
 * Streams a **Photos-Only `.ZIP`** archive incrementally chunk-by-chunk (one decoded photo at a time)
 * so large photo libraries never materialize the full archive in JS heap beforehand.
 */
export async function streamPhotosOnlyZipArchive(
  snapshot: WorkspaceSnapshot,
  onChunk: (chunk: Uint8Array) => Promise<void> | void,
  filterSpecies?: string
): Promise<StreamingZipArchiveSummary> {
  const { zip, getTotalZipBytes } = createStreamingZipDriver(onChunk);

  try {
    const { manifest, animalCount, totalImageBinaryBytes, skippedPhotoCount } =
      await streamArchivePhotoEntries(zip, snapshot, filterSpecies);

    await pushPhotoManifestToZipDeflate(zip, manifest, filterSpecies);

    const readme = [
      'The Free Pedigree Project — Portable Animal Photos Archive',
      `Exported: ${nowIsoUtc()}`,
      `Photos Included: ${manifest.length} across ${animalCount} animal(s)`,
      ...(skippedPhotoCount > 0
        ? [`Skipped: ${skippedPhotoCount} unreadable photo(s). Add them again.`]
        : []),
      '',
      'Folders inside photos/ hold standard viewable image files (.webp / .jpg / .png).',
      'Use "Merge (.JSON / .ZIP)" in Settings -> Backup, Install & Shortcuts -> Open Import/Export',
      'to merge these photos back onto matching animals on any device.',
    ].join('\n');
    await pushTextToZipDeflate(zip, 'README.txt', readme);

    await zip.finish();

    return {
      totalZipBytes: getTotalZipBytes(),
      photoCount: manifest.length,
      animalCount,
      binderCount: 0,
      totalImageBinaryBytes,
      skippedPhotoCount,
      oversizeWarning: backupZipOversizeWarning(getTotalZipBytes()),
    };
  } catch (err) {
    try {
      zip.terminate();
    } catch {
      // Ignore terminate cleanup errors
    }
    throw err;
  }
}

/**
 * Streams a **Complete Workspace Archive + Photos (`.ZIP`)** incrementally chunk-by-chunk
 * (`pedigree-backup.json` JSON chunks, one species `binder/*.htm` at a time, and one
 * decoded photo binary at a time) so large ZIP backups write directly to OPFS `/tmp` in low RAM.
 */
export async function streamCompleteBackupZipArchive(
  snapshot: WorkspaceSnapshot,
  onChunk: (chunk: Uint8Array) => Promise<void> | void,
  filterSpecies?: string,
  extraMeta?: {
    backupScope?: 'workspace' | 'species';
    backupReason?: SpeciesBackupReason;
    targetSpecies?: string;
    /** False when the binder module is switched off, so the archive does not promise one. */
    includeBinders?: boolean;
  }
): Promise<StreamingZipArchiveSummary> {
  const { zip, getTotalZipBytes } = createStreamingZipDriver(onChunk);

  try {
    const { manifest, totalImageBinaryBytes, skippedPhotoCount } =
      await streamArchivePhotoEntries(zip, snapshot, filterSpecies);

    const scopedSnapshot = scopeSnapshotToSpecies(snapshot, filterSpecies);

    // `includeBinders` is a choice for this archive, not part of the backup's own metadata.
    const { includeBinders = true, ...backupMeta } = extraMeta ?? {};
    const resolvedMeta = extraMeta
      ? backupMeta
      : filterSpecies
      ? {
          backupScope: 'species' as const,
          backupReason: 'manual' as SpeciesBackupReason,
          targetSpecies: filterSpecies,
        }
      : undefined;

    await pushJsonGeneratorToZipDeflate(
      zip,
      'pedigree-backup.json',
      generateWorkspaceBackupJsonChunks(scopedSnapshot, resolvedMeta)
    );

    // The same records in a spreadsheet anyone can open without this app or a restore step.
    await pushTextToZipDeflate(
      zip,
      'records/animals.csv',
      exportAnimalsCsv(
        scopedSnapshot.animals,
        scopedSnapshot.speciesProfiles,
        scopedSnapshot.settings,
        filterSpecies,
        snapshot.animalPhotos ?? [],
        snapshot.shows ?? [],
        snapshot.careLogs ?? []
      )
    );

    const targetSpeciesNames: string[] = [];
    const seenSpecies = new Set<string>();
    const registerTargetSpecies = (rawName: string | undefined) =>
      appendTargetSpecies(rawName, targetSpeciesNames, seenSpecies);

    if (filterSpecies) {
      const matched = snapshot.speciesProfiles.find((sp) =>
        isSameSpecies(sp.name, filterSpecies)
      );
      registerTargetSpecies(matched?.name || filterSpecies);
    } else {
      for (const sp of snapshot.speciesProfiles) {
        registerTargetSpecies(sp.name);
      }
      for (const a of snapshot.animals) {
        registerTargetSpecies(a.species);
      }
    }

    let binderCount = 0;
    const usedBinderPaths = new Set<string>();
    for (const spName of includeBinders ? targetSpeciesNames : []) {
      const spSlug = sanitizePathSegment(spName.toLowerCase(), 'species');
      let binderPath = `binder/${spSlug}-binder.htm`;
      let suffix = 2;
      while (usedBinderPaths.has(binderPath)) {
        binderPath = `binder/${spSlug}-${suffix}-binder.htm`;
        suffix++;
      }
      usedBinderPaths.add(binderPath);

      const binderHtml = generateSpeciesBinderHtml(snapshot, spName, {
        colorMode: 'color',
        includeArchived: true,
        includePhotos: true,
        includeCoverAndSignature: true,
        includeSpeciesOverview: true,
        includeHealthAndLitters: true,
        includeShowsAndKinship: true,
        preferThumbnails: true,
      });
      await pushTextToZipDeflate(zip, binderPath, binderHtml);
      binderCount++;
    }

    await pushPhotoManifestToZipDeflate(zip, manifest, filterSpecies);

    const readme = [
      'The Free Pedigree Project — Complete Portable Backup Archive (.ZIP)',
      `Workspace: ${snapshot.settings.workspaceName}`,
      `Exported: ${nowIsoUtc()}`,
      `Animals: ${scopedSnapshot.animals.length}`,
      `Photos: ${manifest.length}`,
      `Printable Binders: ${binderCount}`,
      ...(skippedPhotoCount > 0
        ? [`Skipped: ${skippedPhotoCount} unreadable photo(s). Add them again.`]
        : []),
      '',
      'Contents:',
      '- pedigree-backup.json: Complete herd, lineage, breeding, task, care log, show, and species memo pad database, including cold-store animals with their photos, care logs and cold-store flag.',
      '- records/animals.csv: The herd roster as a spreadsheet (UTF-8 CSV), readable without this app.',
      ...(binderCount > 0
        ? [
            '- binder/*.htm: Complete human-readable Printable Binder per species (pedigrees, health, litters, shows, kinship, photos, and signature page).',
          ]
        : []),
      '- photos/: Standard viewable image files organized by species and animal, including cold-store photos.',
      '- photos/manifest.json: Index linking every image file to its animal UUID, tattoo, cover flag, and caption.',
      '',
      'To restore or merge everything back into The Free Pedigree Project on any phone or PC (a cold-store animal lands in the herd when its cold-store bundle is not on that phone):',
      'Open Settings -> Backup, Install & Shortcuts -> Open Import/Export -> Restore / Replace (.JSON / .ZIP).',
    ].join('\n');
    await pushTextToZipDeflate(zip, 'README.txt', readme);

    await zip.finish();

    return {
      totalZipBytes: getTotalZipBytes(),
      photoCount: manifest.length,
      animalCount: scopedSnapshot.animals.length,
      binderCount,
      totalImageBinaryBytes,
      skippedPhotoCount,
      oversizeWarning: backupZipOversizeWarning(getTotalZipBytes()),
    };
  } catch (err) {
    try {
      zip.terminate();
    } catch {
      // Ignore terminate cleanup errors
    }
    throw err;
  }
}
