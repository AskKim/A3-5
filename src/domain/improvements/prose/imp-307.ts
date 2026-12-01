/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-307, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_307: ImprovementProse = {
  summary: 'Import and export now carry one framework module per logical format family instead of three coarse groups. HerdBoss is one module on purpose (`herdboss`), because its importer and its transfer-table bundle are the same round trip; Evans charts are their own importer (`evans-importer`) and their own export (`evans-export`); pedigree cards (`pedigree-cards`), the printable binder (`binder-export`) and the normalized report DTO (`report-dto`) each leave alone. `csv-exporter` keeps the two spreadsheet formats and `ics-calendar` the calendar feed. `EXPORTER_MODULE_IDS` maps every card to its module, and `IMPORTER_MODULE_FLAGS` filters the Source Platform selector, so hiding HerdBoss leaves the Evans and spreadsheet entries selectable and vice versa. The universal importer became two registered descriptors over one shared parser: `UniversalPedigreeImporter` reads spreadsheets and JSON only and `EvansPedigreeImporter` reads Evans `.HTM` charts only, each warning when handed the other family, so a hidden format cannot be imported through its sibling. The hub renders the external importer while any of the three importer modules is active, and the OCR scanner with the queue it stages into. The Admin module chart gains a row per new id and its csv-importer, csv-exporter, backup-vault, ics-calendar, ocr-parser, p2p-sync and cloud-sync rows now read `Hides its launchers` instead of `Is this even a thing?`, because the earlier gating pass made those switches real. The hub test flips every id and asserts only that family leaves, and the importer suite proves the two descriptors do not import each other’s files.',
  userIntent: 'The owner hides half-finished formats one at a time. A single document-export or csv-exporter switch took five unrelated formats with it, so a broken Evans import could only be shelved by hiding every spreadsheet and JSON import too.',
  restorePlaybook: [
    'Keep HerdBoss one module: its importer and transfer bundle are a single round trip.',
    'Give each new format its own module id, map it in `EXPORTER_MODULE_IDS` or `IMPORTER_MODULE_FLAGS`, and add its row to `ADMIN_MODULE_REFERENCE` with the real hide effect.',
    'The shared pedigree parser takes a scope argument. Add a format branch behind that scope, not a runtime module lookup in `src/domain/`.',
    'Render the external importer while any importer module is active, and keep the OCR scanner tied to the queue it stages into.',
  ],
};
