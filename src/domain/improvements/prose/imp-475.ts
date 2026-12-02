/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-475, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_475: ImprovementProse = {
  summary:
    '`parseWorkspaceBackupJson` parsed every collection of a backup in one 995-line function: one local flag per field, one object literal per record type, all in a single scope. It is now a 58-line entry point over the new `src/domain/workspaceBackupParsing.ts` (1,121 lines) with one reader per entity family — `parseWorkspaceBackupHeader` (BOM, size, JSON, format tag, schema version, known root collection), `parseWorkspaceBackupSettings`, `parseWorkspaceBackupSpeciesProfiles`, `parseWorkspaceBackupAnimals`, `parseWorkspaceBackupHerdRecords` (cages, breedings, tasks, care and show logs, photos), `parseWorkspaceBackupOperations` (feed, ledger, processing, youth projects, wool, mileage, journal, judge notebook) and `parseWorkspaceBackupClientRegisters` (contacts, waitlist, reservations) — plus the four shared defensive readers (`isObj`, `finiteNum`, `finiteNonNeg`, `safeId`). `syncAndExports.ts` fell from 2,655 to 1,624 lines. The split was proved byte-identical, not asserted: the parsed snapshot from a worktree at the merge base and from this tree hashes and measures the same for a current v5 file, a legacy v3 file (earTag, epoch millis, Buck/Doe), a BOM-prefixed copy and a profile-only file, and the same five malformed inputs throw the same messages (bad JSON, array root, unknown root, future schema, vault envelope).',
  userIntent:
    'Restoring a backup is the one path where the app is trusted with everything a breeder has ever recorded, and it lived in a single function nobody could review one collection at a time. Adding a field to the show records meant editing the same 995 lines that also decide what a future-schema file does and whether a sold animal keeps its purchase price — the risk was never in any one reader, it was that no reviewer could see one. Per-family readers make each default visible on its own, and the byte-for-byte comparison against the pre-split tree is the proof that the split itself changed nothing.',
  restorePlaybook: [
    'Keep `parseWorkspaceBackupJson` and `parseWorkspaceBackupJsonWithStamp` exported from `src/domain/syncAndExports.ts`: the exporter registry, the archive reader, the inspector and the suite import them from there.',
    'Keep every reader idempotent and total: a missing or malformed field becomes a default, never a throw, and `parseWorkspaceBackupHeader` stays the only place that refuses a document (bad JSON, array root, unknown root, future schema, vault envelope).',
    'Keep the browser/backup-format contract in the readers, not in the entry point: a new field belongs to its family reader, and the entry point only composes what the readers return.',
    'Byte identity was proved with a worktree at the merge base: `JSON.stringify(snapshot)` normalized for generated ids and timestamps matches for v5, v3, BOM and profile-only files, and the throw messages match for the five refused documents. Re-run that comparison after moving a reader.',
    'Generated files stay generated: `npm run regen:entries`, `npm run regen:ledgers`, `npx tsx scripts/list-modules.ts --write` and `npx tsx scripts/verify-inventory.ts --write` own `index.ts`, the ledgers, `MODULES.md` and the inventory bullet.',
  ],
};
