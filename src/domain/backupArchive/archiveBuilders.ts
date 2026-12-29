/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the photos-only and complete workspace ZIP backups in memory.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Archive builders, moved verbatim out of `src/domain/backupArchive.ts` (R10(a)); the barrel re-exports them.
 */

import { strToU8, zipSync, Zippable } from 'fflate';
import { generateSpeciesBinderHtml } from '../binder';
import { exportAnimalsCsv } from '../csvExport';
import { isSameSpecies, nowIsoUtc, WorkspaceSnapshot } from '../models';
import { exportWorkspaceBackupJson, SpeciesBackupReason } from '../syncAndExports';
import {
  appendTargetSpecies,
  backupZipOversizeWarning,
  sanitizePathSegment,
  scopeSnapshotToSpecies,
} from './archiveShared';
import { buildArchivePhotoEntries } from './photoEntries';
import type { BackupArchiveBuildResult } from './types';

/**
 * Builds a browsable, self-contained **Photos-Only `.ZIP`** archive containing organized
 * real image files (`photos/<Species>/<Tattoo_Name>/01-cover.webp`) + `photos/manifest.json`.
 */
export function buildPhotosOnlyZipArchive(
  snapshot: WorkspaceSnapshot,
  filterSpecies?: string
): BackupArchiveBuildResult {
  const { zipFiles, manifest, animalCount, totalImageBinaryBytes, skippedPhotoCount } =
    buildArchivePhotoEntries(snapshot, filterSpecies);

  const manifestPayload = {
    format: 'pedigree-photos-archive-v1',
    package: 'Pedigree',
    exportedAtIsoUtc: nowIsoUtc(),
    filterSpecies: filterSpecies || null,
    photoCount: manifest.length,
    photos: manifest,
  };

  zipFiles['photos/manifest.json'] = [
    strToU8(JSON.stringify(manifestPayload, null, 2)),
    { level: 6 },
  ];
  zipFiles['README.txt'] = [
    strToU8(
      [
        'The Free Pedigree Project — Portable Animal Photos Archive',
        `Exported: ${nowIsoUtc()}`,
        `Photos Included: ${manifest.length} across ${animalCount} animal(s)`,
        ...(skippedPhotoCount > 0
          ? [
              `Skipped: ${skippedPhotoCount} unreadable photo(s). Add them again.`,
            ]
          : []),
        '',
        'Folders inside photos/ hold standard viewable image files (.webp / .jpg / .png).',
        'Use "Merge (.JSON / .ZIP)" in Settings -> Backup, Install & Shortcuts -> Open Import/Export',
        'to merge these photos back onto matching animals on any device.',
      ].join('\n')
    ),
    { level: 6 },
  ];

  const bytes = zipSync(zipFiles);
  return {
    bytes,
    photoCount: manifest.length,
    animalCount,
    binderCount: 0,
    totalImageBinaryBytes,
    skippedPhotoCount,
    oversizeWarning: backupZipOversizeWarning(bytes.byteLength),
  };
}

/**
 * Builds a **Complete Workspace Archive + Photos (`.ZIP`)** containing:
 * - `pedigree-backup.json`: Full tabular database (settings, species, animals, cages, breedings, tasks, care logs, shows)
 * - `photos/manifest.json`: Full photo metadata + lightweight thumbnails
 * - `photos/<Species>/<Tattoo_Name>/...`: Every stored image as a real viewable binary file
 *
 * Avoids base64 bloat inside the ZIP while allowing 1-click full restore or merge.
 */
export function buildCompleteBackupZipFiles(
  snapshot: WorkspaceSnapshot,
  filterSpecies?: string,
  extraMeta?: {
    backupScope?: 'workspace' | 'species';
    backupReason?: SpeciesBackupReason;
    targetSpecies?: string;
    /** False when the binder module is switched off, so the archive does not promise one. */
    includeBinders?: boolean;
  }
): {
  zipFiles: Zippable;
  photoCount: number;
  animalCount: number;
  binderCount: number;
  totalImageBinaryBytes: number;
  skippedPhotoCount: number;
  oversizeWarning: string | null;
} {
  const { zipFiles, manifest, totalImageBinaryBytes, skippedPhotoCount } =
    buildArchivePhotoEntries(snapshot, filterSpecies);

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

  const mainJsonText = exportWorkspaceBackupJson(scopedSnapshot, resolvedMeta);
  zipFiles['pedigree-backup.json'] = [strToU8(mainJsonText), { level: 6 }];

  // The same records in a spreadsheet anyone can open without this app or a restore step.
  zipFiles['records/animals.csv'] = [
    strToU8(
      exportAnimalsCsv(
        scopedSnapshot.animals,
        scopedSnapshot.speciesProfiles,
        scopedSnapshot.settings,
        filterSpecies,
        snapshot.animalPhotos ?? [],
        snapshot.shows ?? [],
        snapshot.careLogs ?? []
      )
    ),
    { level: 6 },
  ];

  // Always auto-include human-readable Printable Binder (.HTM) per species
  // with ALL records (including archived/sold/deceased), photos, and all dossier sections.
  const targetSpeciesNames: string[] = [];
  const seenSpecies = new Set<string>();
      const registerTargetSpecies = (rawName: string | undefined) =>
      appendTargetSpecies(rawName, targetSpeciesNames, seenSpecies);

  if (filterSpecies) {
    const matched = snapshot.speciesProfiles.find((sp) => isSameSpecies(sp.name, filterSpecies));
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
      // The archive carries every photo as a real file; the binder inside it
      // embeds thumbnails only (batch 11).
      preferThumbnails: true,
    });
    zipFiles[binderPath] = [strToU8(binderHtml), { level: 6 }];
    binderCount++;
  }

  const manifestPayload = {
    format: 'pedigree-photos-archive-v1',
    package: 'Pedigree',
    exportedAtIsoUtc: nowIsoUtc(),
    filterSpecies: filterSpecies || null,
    photoCount: manifest.length,
    photos: manifest,
  };
  zipFiles['photos/manifest.json'] = [
    strToU8(JSON.stringify(manifestPayload, null, 2)),
    { level: 6 },
  ];

  zipFiles['README.txt'] = [
    strToU8(
      [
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
      ].join('\n')
    ),
    { level: 6 },
  ];

  const totalContentBytes = Object.values(zipFiles).reduce<number>(
    (sum, entry) => sum + (Array.isArray(entry) ? (entry[0] as Uint8Array).byteLength : 0),
    0
  );
  return {
    zipFiles,
    photoCount: manifest.length,
    animalCount: scopedSnapshot.animals.length,
    binderCount,
    totalImageBinaryBytes,
    skippedPhotoCount,
    oversizeWarning: backupZipOversizeWarning(totalContentBytes),
  };
}

/** Builds the complete backup ZIP archive. */
export function buildCompleteBackupZipArchive(
  snapshot: WorkspaceSnapshot,
  filterSpecies?: string,
  extraMeta?: {
    backupScope?: 'workspace' | 'species';
    backupReason?: SpeciesBackupReason;
    targetSpecies?: string;
    includeBinders?: boolean;
  }
): BackupArchiveBuildResult {
  const { zipFiles, photoCount, animalCount, binderCount, totalImageBinaryBytes, skippedPhotoCount, oversizeWarning } =
    buildCompleteBackupZipFiles(snapshot, filterSpecies, extraMeta);

  return {
    bytes: zipSync(zipFiles),
    photoCount,
    animalCount,
    binderCount,
    totalImageBinaryBytes,
    skippedPhotoCount,
    oversizeWarning,
  };
}
