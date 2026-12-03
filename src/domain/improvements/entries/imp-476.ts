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
 * PART 2 — FOR AI / DEVELOPERS: IMP-476, allocated from `claims/IMP-476.json` (claimToken below).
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
 *
 * A third suite (`idleMaintenanceEffect.test.tsx`, nine cases) runs `useIdleMaintenance`'s effect over
 * mocked `opfsStorage` and a captured freeze listener: the monthly backup saving and refreshing the
 * archive list, a paused backup leaving the canary alone, a non-pause failure swallowed, an unreadable
 * canary surfacing its reason or the fallback sentence, a hidden tab and an in-flight run doing nothing,
 * a null snapshot and a browser without OPFS returning early, the 3.5 s `setTimeout` fallback when
 * `requestIdleCallback` is missing, the visible re-schedule and cancel on unmount, and a workspace that
 * still holds only sample data skipping the backup. `useIdleMaintenance.ts` reads 91.43/81.16/100/96.77
 * after it.
 *
 * The floors then moved a second time on the merged tip: components measured 67.80/60.29/58.02/69.70
 * over the whole suite, so the recorded floors are 66/59/57/68 rather than the 65/57/55/67 this entry
 * first earned.
 *
 * One gate was red while this landed and is repaired here: IMP-028 and IMP-041 had no rationale
 * resolution for the invariant that moved to `binderSections.ts`, so `improvementRegistry.test.ts`
 * named both entries. The keys are added in the ordinal the resolver actually reads.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_476: ImprovementEntry = {
  id: 'IMP-476',
  claimToken: '1409fd6c-05a0-4c40-a07d-71173cc7ce67',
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
    'src/hooks/__tests__/idleMaintenanceEffect.test.tsx',
    'src/hooks/workspaceStore/useIdleMaintenance.ts',
    'src/domain/improvements/rationales.ts',
    'EXTRACTION_INVENTORY.md',
    'vitest.config.ts',
    'src/domain/improvements/claims/IMP-476.json',
    'src/domain/improvements/entries/imp-476.ts',
    'src/domain/improvements/prose/imp-476.ts',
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
    },
    {
      filePath: 'src/hooks/__tests__/pauseReportingAndHeapCeiling.test.tsx',
      requiredSubstrings: [
        'emitAsyncErrorToast',
        'High memory usage detected, clearing photo cache',
        'Array buffer allocation failed',
      ],
    },
    {
      filePath: 'src/hooks/__tests__/idleMaintenanceEffect.test.tsx',
      requiredSubstrings: [
        'Scheduled 30-day automatic backup',
        'Background export canary verification could not read back probe.',
        'falls back to a 3.5 s timer when the browser has no requestIdleCallback',
      ],
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ["'src/components/**': { statements:", "'src/components/**': { statements: 83"],
    },
  ],
};
