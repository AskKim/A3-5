/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-339, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_339: ImprovementProse = {
  summary: 'Removes the shipped-QR claim from `CHANGELOG.md` (now a "Not in this release" note), `public/version.json` `releaseNotes`, `fastlane/metadata/android/en-US/changelogs/2.txt`, `docs/ARCHITECTURE_GUIDE.md` Part 1 §2.4, `README.md` and `ROADMAP.md`, each pointing at `v0.1.0-alpha.4`. `src/domain/milestones.ts` moves Alpha 3 to `in_progress`, marks modularity and the dependency sweep `completed`, retargets `qr-device-to-device-sync` to `0.1.0-alpha.4`, adds an `automated-tested-modules` item naming the 18 framework and 15 content modules `src/app/adminModuleReference.ts` marks `tested` with the caveat that none has passed human-level testing, and adds `alpha-4` (QR exchange, structural chunk debt, standalone engine extraction) plus `alpha-5` possibilities (splash polish, optional biometric lock). The same pass moves those two Android rows to `deferred:` in `handoff-platform-device-verification.yaml` and tags structural debt and engine extraction with their target release. A follow-up relabels the Admin module chart row `p2p-sync` from "Device-to-device sync" to "LAN device-to-device sync" and says in its summary that the printed QR code path only opens a record and never transfers a herd, plus corrects the two `qrCodec`/`qrCode` header comments that implied the code itself moves a record between phones. Only comments and registry copy changed in the QR modules; no behaviour did.',
  userIntent: 'The Alpha 3 changelog, store notes, in-app release notes, architecture guide and roadmap all said device-to-device QR exchange had shipped. Nothing in `src/` can scan or receive a QR code — only generate one — so a release built on those notes would have promised a second phone a herd it could never receive. The owner asked for the claim to move to V4 everywhere and for the module list to say plainly which modules are test-covered but still unproven by a person.',
  restorePlaybook: [
    'A release note names only what a user can do in that build. If the receive path is missing, the feature is planned, whatever the roadmap says.',
    'When a module moves onto a release list because a suite drives it, say "automated-tested, human testing pending" in the same breath — otherwise the list reads as verified.',
    'Shelve work in the milestone registry instead of deleting it, so the intent survives the triage and V4 has somewhere to pick it up.',
  ],
};
