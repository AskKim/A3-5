/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-315, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_315: ImprovementProse = {
  summary: 'Adds a hub case that hides all ten format modules (`herdboss`, `csv-importer`, `evans-importer`, `csv-exporter`, `evans-export`, `pedigree-cards`, `binder-export`, `report-dto`, `ics-calendar`, `ocr-parser`) and asserts the native doors are still there: Merge and Restore/Replace for JSON and ZIP plus the raw SQLITE loader in Imports, and the Complete ZIP, Timestamped JSON, records-only JSON and raw SQLITE exports in System Backup, with no external importer, OCR scanner or exporters tab left to click. `document-export` then retires: it left `FRAMEWORK_MODULE_IDS` and the legacy feature switch list, its Admin chart row is gone, and the old registry invariant that pinned the id in `ModuleHider.ts` now pins `evans-export` instead. Print preview and the `@features/document-export` engine are untouched — the app-level id was a grouping that stopped owning any card once the formats split. The entry file records the merge arithmetic: 309 through 314 were each claimed by a concurrent chat before this branch could push, so the entry took the next free id rather than renumber anyone else.',
  userIntent: 'The owner ships builds with every import and export format switched off, so the one thing that must never disappear with them is the app’s own JSON, ZIP and SQLite backup and restore. The accepted plan needed proof, and the split left document-export registered with nothing left to hide.',
  restorePlaybook: [
    'Hide every format module in the test when adding one: the native backup doors must stay, and the assertion names each button rather than counting panels.',
    'A retired module id leaves the registry, the legacy feature list and the Admin chart together, and its old invariants are repointed at a live id instead of deleted.',
    'The @features/document-export engine is the print pack, not an app module; do not delete it to retire the id.',
  ],
};
