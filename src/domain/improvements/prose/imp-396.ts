/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-396, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_396: ImprovementProse = {
  summary:
    'Four labels that could not be told apart now name their target. Export buttons render `Export ${exp.name} (${exp.formatExtension})` from the registry instead of the extension alone, so the herd roster and the breed registry no longer both read "Export Rabbit .CSV" and the four pedigree documents no longer read four identical ".HTM" labels. The staged-file tray says "Staged Files" and "File #1" for the generic importer, which is the only one that takes a bare .csv; the HerdBoss importer keeps the ZIP wording because it genuinely reads the 2-ZIP export. The merge confirmation now states that a matched record is replaced only when the file copy is newer, which is what `mergeByIdAndTimestamp` does with `inc.updatedAt > existing.updatedAt` — the counts alone read like an overwrite. The cloud checkbox flips to "Disable Cloud App-Folder" once opted in, and the backup comment stops claiming `version: 5` when the schema stamp is v6.',
  userIntent:
    'A click-through found five export buttons labelled only by file extension, an uploaded spreadsheet titled "ZIP #1" under a HerdBoss heading, a merge dialog that showed counts without saying whether the existing animal survives, and a checkbox that asked to enable something already on. Each one made a breeder open a control to find out what it did.',
  restorePlaybook: [
    "Restore `Export ${exp.name} (${exp.formatExtension})` in ImportExportHubScreen so the registry name reaches the button; the extension alone is what merged five exporters into one label.",
    "Keep the `importer.id === 'universal-pedigree'` branch in ExternalImporterPanel. The HerdBoss importer really does accept both a 2-ZIP export and a CSV, so only its ZIP wording was wrong — do not rename its Source Platform.",
    'Keep the newer-copy sentence beside the merge impact counts: the counts describe what is added and matched, not what is overwritten, and the merge only replaces a matched record when the incoming `updatedAt` is later.',
  ],
};