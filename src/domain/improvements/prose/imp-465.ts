/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-465, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_465: ImprovementProse = {
  summary:
    'Eighteen cases join `importExportHubBackupRestore.render.test.tsx` (12 before, 30 now), taking `src/components/ImportExportHubScreen.tsx` from 49.05/40.51/37.16 to 70.40/62.22/52.21 and the components area from 64.44/56.97/55.86/66.08 to 66.67/58.56/56.98/68.49 measured with the suite taken out of the same tree. A protected full backup is written as a `pedigree-encrypted-v1` envelope with its original filename and no plaintext herd, and the records-only backup encrypts the same way; an encrypted complete archive goes through the off-thread builder, is wrapped in the ZIP container and downloaded as `-encrypted.zip`, while the photos-only archive reaches the temp-OPFS downloader unencrypted or the same wrapper when a passphrase is set. A hydrated snapshot that lost every animal is refused instead of writing a 0-animal backup, and a verified pre-upgrade snapshot reports its filename and checksum prefix while a failed verification says so. The sync section is driven too: a 51-file delta batch is refused before parsing, an oversized file by the size limit, an encrypted file without a passphrase by the port error, a plain plus an encrypted file merge into one import call with the encrypted count in the feedback, and the Share control writes a `delta_log` envelope. Folder sync is blocked under four characters of passphrase, reports the folder and peer counts it read, calls a background pause a clean pause, treats a closed picker as nothing read or written, and surfaces any other failure as an error. Five further cases in `pauseReportingAndHeapCeiling.test.tsx` run the real store over the in-memory adapter: a clean pause logs at `info` with a "Paused" toast, a pause carrying a reason logs at `warn` with a sticky "Needs Attention" toast, a memory-like allocation failure becomes the low-memory sentence, and the 5 s heap monitor clears the photo cache past 80% of the limit while leaving it alone below, taking `src/hooks/useWorkspaceStore.ts` from 74.77/54.28/57.14/76.72 to 79.27/66.42/60.31/81.13. Two failures that were red on `main` at `f334fcb9` are fixed on the way: the shared binder types move to `src/domain/binderTypes.ts` so the assembler and its page builders stop forming a type cycle, and the rationale keys for IMP-028, IMP-041 and IMP-453 are restored for the invariants that moved.',
  userIntent:
    'The hub is the one screen where the whole herd leaves the device, and its plain download and restore handlers were the only paths with a test: every passphrase branch, the photos archive, the caution panel`s own fallback and the entire sync section could have been broken without a red suite. The store side is worse in kind if not in size — a save paused by a phone call, or a heap that fills until the OS kills the tab, is exactly the moment a user cannot afford the app to lie about what happened, and neither branch had ever run.',
  restorePlaybook: [
    'Mock the ports, not the handlers: `webFileActions` records the text, chunked, binary and temp-OPFS downloads, `offThreadWorkerClient` returns fixed archive shapes, and `localSyncChannels` stubs `parseDeltaFileTextAsync`, `syncWithPickedDirectory` and `shareOrDownloadFile` while keeping the real `EncryptedSyncPassphraseError` — its constructor takes `(code, message)`, so a one-argument throw is a `TypeError`, not the error the screen catches.',
    'The Vault context, not the prop, supplies `onCreateVerifiedPreUpgradeBackup`: the screen destructures the same name from `useVaultSlice()`, so an override passed as a prop is inert and the verified case reads as a failure. `renderHub` takes the vault override as its second argument for that reason.',
    'Folder sync needs `window.showDirectoryPicker` installed as a function before render, because `supportsDirectoryPicker()` gates the button; a closed picker is an `AbortError` by `name`, which the screen checks rather than the class.',
    'For the heap monitor, define `performance.memory` before the hook mounts (the effect installs its interval only when the API exists) and call the captured 5000 ms callback rather than waiting five real seconds.',
  ],
};
