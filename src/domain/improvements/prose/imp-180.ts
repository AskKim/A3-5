/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-180, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_180: ImprovementProse = {
  summary: 'Adds `importExportHubBackupRestore.render.test.tsx` with the worker ports mocked: the timestamped full JSON backup writes a `pedigree-full-backup-*.json` chunk stream and records the export, the records-only backup strips photos and writes `pedigree-records-only-*.json`, the complete archive builds off-thread and is handed to the temp-OPFS downloader (walking the heavy-archive caution gate jsdom trips), the encrypted export refuses to run without a four-character passphrase, the raw SQLite export reports the fallback-mode error when the engine returns no bytes and downloads them with the right MIME when it does, and a dropped JSON backup opens the pre-restore inspector with merge impact before committing `onImportJson(text, "merge")`, a ZIP archive commits `onImportBackupArchive(bytes, name, mode)`, and Cancel drops the pending preview without importing. Hub coverage goes 23.3% → 44.4%; components rise to 39.6/31.5/26.5/41.0, so component floors move to 38/30/25/40. Totals 64.54/54.09/50.64/66.18 stay inside the global floors.',
  userIntent: 'The hub is where a breeder gets their barn out of the app and back in again, yet only the CSV exporter had ever executed: the JSON and ZIP downloads, the raw SQLite export, the encryption guard and the restore preview/confirm path were all untested, and a wrong filename or a wrong merge mode there loses or overwrites real records.',
  restorePlaybook: [
    'The hub renders one hidden file input per import route; the merge input is the first, the replace input the second. Fire `change` with a `File` built from real bytes so the handler reaches `readBlobAsText`.',
    'Mock `offThreadWorkerClient` through `importOriginal` and override only the ZIP builders and `inspectBackupArchiveOffThread`: the nested importer and vault panels import the rest of that module and break on a partial mock.',
    'jsdom reports a low-memory device, so a complete-archive click first shows the caution alert — click `Try .ZIP Export Anyway` before asserting the temp-OPFS download.',
    'This repo has no jest-dom matchers: assert `(await screen.findByRole("status")).textContent` rather than `toHaveTextContent`.',
  ],
};
