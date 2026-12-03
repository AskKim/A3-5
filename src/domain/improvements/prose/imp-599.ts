/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-599, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_599: ImprovementProse = {
  summary:
    'A pass over the surfaces the earlier security runs had not read found six places that trusted a value they had not bounded. The Android share read (`IncomingFileBridge.kt`) called `stream.readBytes()` — read to EOF — and consulted its 4 MB cap only afterwards, so an exported-activity `content://` stream of a few GB killed the process with an `OutOfMemoryError` that `catch (_: Exception)` cannot catch, and an endless stream hung the main thread; the read now stops at `MAX_PAYLOAD_BYTES + 1` through a fixed 64 KiB buffer, an over-cap share is forwarded as metadata only (no `base64Data`, no invented `sizeBytes`), and the provider’s declared size is used only to skip opening an obviously oversized stream. `MainActivity.kt` stated that the developer panel is strictly `BuildConfig.DEBUG` while `openDeveloperPanel` had no guard, so the 5-corner tap, the origin-locked bridge’s `OPEN_DEV_PANEL` and the exported activity’s diagnostics shortcut could open it in a release build; the gate now lives in `openDeveloperPanel` (`DEV_PANEL_REFUSED`) and the shortcut must be addressed to this shell’s own package. The service worker accepted any POST whose path was the scope root, so a `no-cors` cross-site `FormData` POST — safelisted, no preflight — could park files in the share inbox, which an open tab immediately fed into the restore/Replace dialog labelled as launched; `isForeignShareRequest` now refuses an explicit `cross-site`/`same-site` or a foreign or `null` `Origin` with the new `foreign-origin` reason before any body is read, while a header-less POST (what the OS share sheet sends) still works, and a refused share is never parked so the auto-delivery path cannot fire. A body with no `content-length` was buffered in full before the caps ran; `readBoundedShareBody` now counts bytes through the stream and cancels one chunk past the total cap plus the existing 64 KiB multipart-header allowance. `parseAndVerifyPortableVault` called fflate’s `unzipSync` with no options, inflating every entry before verification; it now goes through `safeUnzipArchive` with an entry filter admitting only `vault-backup.json`, an eight-entry cap and `MAX_JSON_BACKUP_BYTES` on both JSON branches. LAN pairing codes are still unsigned SDP, but they are no longer silently substitutable: `deriveP2pPairingSas` hashes the two DTLS fingerprints the handshake really used and `SchedulerGantt` shows the 8-character result on both screens, so a relayed answer makes the two devices disagree before anything is reconciled. Fourteen TypeScript tests cover the new guards (six on the share intake and worker, six on the vault caps, six on the pairing code, two on the rendered drawer); each fails on the pre-fix source. The Kotlin changes are statically verified only — `verify:android` passes and no APK compile is possible without JDK 17 and the Android SDK.',
  userIntent:
    'The previous security runs had read the native bridge, the Markdown renderer and the P2P codec, and left one finding open because it needed a product decision. Resuming the mission meant finding what those runs had not looked at: the Android shell around the bridge, the service worker in front of the share target, and the archive reader behind the backup vault. Each of the six was the same shape — a value trusted before it was checked — and each could be closed without a new user flow, which is why only the pairing code needed an added screen element (a verification code both devices display) rather than a new step.',
  restorePlaybook: [
    'The Android read must stay bounded: `readBytesBounded` is the guarantee and the provider’s declared size is only a pre-check, because a `content://` provider can lie about its size or stream forever.',
    'A refused share must be refused before `caches.open` — the intake result carries `foreign-origin` and the worker never parks anything, which is what keeps `applyShareIntakeNotice` from auto-delivering it into the restore dialog.',
    'The pairing verification code is derived from the SDPs, not from a session object: `deriveP2pPairingSas(offerSdp, answerSdp)` is pure and role-ordered, so both peers compute the same string and a substituted SDP breaks the match.',
    'Every archive reader belongs on `safeUnzipArchive` with an entry filter; the caps are checked against declared sizes before inflate, so a zip bomb is refused rather than measured.',
    'When a share-sheet header is in question, widen the rule only toward the OS path (header-less / `none`), never toward `cross-site`; the refusal is what stops a drive-by POST.',
  ],
};
