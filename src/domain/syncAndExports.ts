/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Merges changes from several devices without losing any, and produces the export formats.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Multi-Device Conflict-Free Merge Engine & Open Export Serializers
 * (.json, .csv, this app's own formal pedigree print (.HTM), Thermal Labels, and PDF-Ready
 * Snapshots). That print is this app's document; there is no Evans Software exporter.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript string/JSON/HTML builders with zero browser DOM (`window`, `document`)
 * calls so the exact same serializers run in React Native / Expo (`expo-file-system` / `expo-print`).
 *
 * Re-export barrel. The merge, import-count, file-name, backup-envelope, backup-parse and
 * single-animal-transfer bodies live under `./syncAndExports/` by concern (R10(a)); every
 * existing public export stays at this path so all importers are unchanged.
 */

export { mergeWorkspaceSnapshots } from './syncAndExports/merge';

export {
  countPlatformImportGained,
  countPlatformImportAddedRecords,
  describePlatformImportComplete,
} from './syncAndExports/platformImport';

export type { SpeciesBackupReason } from './syncAndExports/speciesBackup';

export {
  buildCleanBackupFileName,
  buildSpeciesSafetyBackupFileName,
  buildSpeciesZipBackupFileName,
} from './syncAndExports/backupFileNames';

export {
  stripSampleDataFromSnapshot,
  exportWorkspaceBackupJson,
  generateWorkspaceBackupJsonChunks,
} from './syncAndExports/backupEnvelope';

export {
  parseWorkspaceBackupJson,
  parseWorkspaceBackupJsonWithStamp,
} from './syncAndExports/parseBackup';

export { buildSingleAnimalTransferJson } from './syncAndExports/singleAnimalTransfer';

export {
  buildCleanCsvExportFileName,
  escapeCsvCell,
  exportAnimalsCsv,
  exportBreedingsCsv,
  BREEDING_CSV_HEADERS,
  formatParentReferenceForCsv,
  UTF8_BOM,
} from './csvExport';

export {
  buildBinderFileName,
  buildDefaultBinderOptions,
  computeAnimalKinshipSummary,
  generateSpeciesBinderHtml,
  resolveBinderPalette,
} from './binder';
export type {
  AnimalKinshipSummary,
  BinderColorMode,
  BinderOptions,
  BinderRelatedAnimalEntry,
  ResolvedBinderPalette,
} from './binder';

export {
  buildFormalPedigreeFileName,
  generateFormalPedigreeHtml,
  buildDefaultBreederContactLine,
  buildBlankPedigreeTemplateFileName,
  generateBlankPedigreeHtml,
  buildEffectivePedigreePrintOptions,
} from './syncExportBuilders';
export type {
  PedigreePrintOrientation,
  PedigreePrintOptions,
  BlankPedigreeTemplateOptions,
} from './syncExportBuilders';

export { formatTimestampedBackupSlug, padTwoDigits } from './backupTimestampSlug';

/** Options for a 4x2 inch thermal cage card. */
export {
  buildPdfReadyWorkspaceSnapshot,
  generateThermalCageCardHtml,
} from './syncAndExports/thermalCageCard';
export type { ThermalCageCardOptions } from './syncAndExports/thermalCageCard';

// Shares this lazy chunk's existing chunk edges for the breeding pairing-edit write.
export { default } from './breedingPairingEdit';
