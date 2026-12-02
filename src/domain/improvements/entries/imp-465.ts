/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Import/Export Hub is where a breeder's whole herd leaves the device and
 * comes back, and the store underneath it is where a save that got interrupted by a phone call is
 * reported. Neither side's failure path had ever run in a test: an encrypted backup, a photos-only
 * archive, a delta batch that is too big, a folder sync that pauses, a heap that fills up — all of
 * those could have been broken and every suite would still have been green. They are now driven
 * through the real controls, and the components floor moves up because of it.
 * PART 2 — FOR AI / DEVELOPERS: IMP-465, allocated from `claims/IMP-465.json` (claimToken below).
 *
 * `src/components/ImportExportHubScreen.tsx` sat at 49.05/40.51/37.16 over the suite that already
 * covered the plain backup and restore handlers: the passphrase branches, the photos-only archive,
 * the heavy-archive caution's own fallback and the whole sync section were dark. Eighteen cases join
 * `importExportHubBackupRestore.render.test.tsx` (12 before, 30 now), reaching 70.40/62.22/52.21 over that
 * suite alone (72.63/64.14/54.86/74.59 once the whole run imports it) and moving the components area
 * from 64.44/56.97/55.86/66.08 to 66.67/58.56/56.98/68.49 — measured with the suite taken out of the
 * same tree — so the components floors rise to 65/57/55/67. Functions keep
 * 55: that metric earned 0.98 of a point, and a floor is not raised on a partial point.
 *
 * What the hub cases pin:
 *
 * - An encrypted full backup is a `pedigree-encrypted-v1` envelope (`json_backup`, original filename
 *   kept, no `"animals":[` in the clear) written through the text-file downloader and recorded as a
 *   `json` export; the records-only backup encrypts the same way.
 * - An encrypted complete archive goes through `buildCompleteBackupZipOffThread`, is wrapped in the
 *   ZIP container and downloaded as `pedigree-archive-<stamp>-encrypted.zip`; the photos-only archive
 *   does the same as `pedigree-photos-<stamp>-encrypted.zip`, and unencrypted it goes to the temp-OPFS
 *   downloader with its `photoCount`.
 * - A hydrated snapshot that lost every animal is refused with the blocked-empty-backup sentence
 *   instead of writing a 0-animal backup.
 * - A verified pre-upgrade backup reports its filename and the first twelve characters of its SHA-256;
 *   a failed verification says so rather than claiming a backup.
 * - A delta batch of 51 files is refused by the count cap before any file is parsed, an oversized file
 *   is refused by the size limit, and an encrypted delta with no passphrase surfaces the port's
 *   `PASSPHRASE_REQUIRED` message.
 * - A plain and an encrypted delta merge into one `onImportDeltaOperations` call and the feedback
 *   counts the encrypted file; the Share control writes a `delta_log` envelope under the
 *   `-encrypted.json` name.
 * - Folder sync is blocked until the encryption passphrase reaches four characters, reports
 *   `Synced folder "…": read N peer delta file(s)` with the skipped-encrypted note, calls a clean
 *   background pause a clean pause, treats an `AbortError` as "the picker was closed", and surfaces any
 *   other failure as an error.
 *
 * The store half (five cases in `pauseReportingAndHeapCeiling.test.tsx`, over the real hook and the
 * in-memory adapter) drives `reportPersistenceFailure`'s pause branch — `info` and a "Paused" toast for
 * a clean pause, `warn` and a sticky "Needs Attention" toast when the pause carries a reason — plus a
 * memory-like allocation failure becoming the low-memory sentence, and the 5 s heap monitor clearing
 * the photo cache past 80% of the limit while leaving it alone below. The store file reads
 * 79.27/66.42/60.31/81.13 from 74.77/54.28/57.14/76.72 on the full run.
 *
 * Two failures were red on `main` at `f334fcb9` and blocked the landing, so they are fixed here:
 * `binderSections.ts` and `binder.ts` formed a type cycle after the page builders were split out
 * (`src/domain/binderTypes.ts` now holds the shared vocabulary and `binder.ts` re-exports it), and
 * IMP-028, IMP-041 and IMP-453 were missing rationale keys for the invariants that moved.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_465: ImprovementEntry = {
  id: 'IMP-465',
  claimToken: 'f8fa004b-0eba-4204-8449-bb2da67e2c30',
  title: 'The Hub`s Encrypted Exports, Delta Guards And Folder Sync Are Tested',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/__tests__/importExportHubBackupRestore.render.test.tsx',
    'src/components/ImportExportHubScreen.tsx',
    'src/hooks/__tests__/pauseReportingAndHeapCeiling.test.tsx',
    'src/hooks/useWorkspaceStore.ts',
    'src/domain/binderTypes.ts',
    'src/domain/binder.ts',
    'src/domain/binderSections.ts',
    'src/domain/improvements/rationales.ts',
    'EXTRACTION_INVENTORY.md',
    'vitest.config.ts',
    'src/domain/improvements/claims/IMP-465.json',
    'src/domain/improvements/entries/imp-465.ts',
    'src/domain/improvements/prose/imp-465.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/__tests__/importExportHubBackupRestore.render.test.tsx',
      requiredSubstrings: [
        'pedigree-encrypted-v1',
        'Sync Local Shared Folder',
        'Blocked empty backup export',
        'upload at most 50 per batch',
      ],
      rationale:
        'The envelope format, the folder-sync control, the empty-backup refusal and the delta batch cap are the four behaviours a breeder actually relies on when a backup leaves or returns; a rewrite that drops one of these cases leaves the passphrase and sync paths dark again.',
    },
    {
      filePath: 'src/hooks/__tests__/pauseReportingAndHeapCeiling.test.tsx',
      requiredSubstrings: [
        'emitAsyncErrorToast',
        'High memory usage detected, clearing photo cache',
        'Array buffer allocation failed',
      ],
      rationale:
        'The pause reporter and the heap monitor are the two guards that never surfaced in a test: asserting the toast and the log level keeps a paused write from being reported as a failed one, and the allocation-failure case keeps a memory error from being reported as a generic write error.',
    },
    {
      filePath: 'src/domain/binderTypes.ts',
      requiredSubstrings: [
        'export interface BinderOptions',
        'export interface AnimalKinshipSummary',
        'export interface ResolvedBinderPalette',
      ],
      rationale:
        'The whole point of this module is that both the assembler and the page builders import it instead of each other; folding these types back into binder.ts restores the type cycle the modularity test fails on.',
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ["'src/components/**': { statements: 65", 'branches: 57', 'lines: 67'],
      rationale:
        'The newest entry pins the measured components floor; older entries keep the shape token so the next ratchet edits one place. A floor is raised only in the commit that adds the tests earning it.',
    },
  ],
};
