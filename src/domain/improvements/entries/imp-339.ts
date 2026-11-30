/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Alpha 3 notes claimed a feature that was never built. This fixes the
 * notes, shelves the feature at V4, and writes down which modules are actually covered by tests.
 * PART 2 — FOR AI / DEVELOPERS: IMP-339, claimed after IMP-331, 333, 336 and 337 were taken on
 * `main` by concurrent chats. Registered through the generated `./index.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_339: ImprovementEntry = {
  id: 'IMP-339',
  claimToken: 'd58a49aa-8637-4f97-a3c7-d3b29a0938aa',
  title: 'Alpha 3 Notes Stop Claiming the Unbuilt QR Exchange',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'The Alpha 3 changelog, store notes, in-app release notes, architecture guide and roadmap all said device-to-device QR exchange had shipped. Nothing in `src/` can scan or receive a QR code — only generate one — so a release built on those notes would have promised a second phone a herd it could never receive. The owner asked for the claim to move to V4 everywhere and for the module list to say plainly which modules are test-covered but still unproven by a person.',
  summary:
    'Removes the shipped-QR claim from `CHANGELOG.md` (now a "Not in this release" note), `public/version.json` `releaseNotes`, `fastlane/metadata/android/en-US/changelogs/2.txt`, `docs/ARCHITECTURE_GUIDE.md` Part 1 §2.4, `README.md` and `ROADMAP.md`, each pointing at `v0.1.0-alpha.4`. `src/domain/milestones.ts` moves Alpha 3 to `in_progress`, marks modularity and the dependency sweep `completed`, retargets `qr-device-to-device-sync` to `0.1.0-alpha.4`, adds an `automated-tested-modules` item naming the 18 framework and 15 content modules `src/app/adminModuleReference.ts` marks `tested` with the caveat that none has passed human-level testing, and adds `alpha-4` (QR exchange, structural chunk debt, standalone engine extraction) plus `alpha-5` possibilities (splash polish, optional biometric lock). The same pass moves those two Android rows to `deferred:` in `handoff-platform-device-verification.yaml` and tags structural debt and engine extraction with their target release. A follow-up relabels the Admin module chart row `p2p-sync` from "Device-to-device sync" to "LAN device-to-device sync" and says in its summary that the printed QR code path only opens a record and never transfers a herd, plus corrects the two `qrCodec`/`qrCode` header comments that implied the code itself moves a record between phones. Only comments and registry copy changed in the QR modules; no behaviour did.',
  files: [
    'CHANGELOG.md',
    'public/version.json',
    'fastlane/metadata/android/en-US/changelogs/2.txt',
    'docs/ARCHITECTURE_GUIDE.md',
    'README.md',
    'ROADMAP.md',
    'src/app/adminModuleReference.ts',
    'src/engine/primitives/qrCodec.ts',
    'src/domain/qrCode.ts',
    'src/domain/milestones.ts',
    'src/domain/__tests__/milestones.test.ts',
    'docs/plans/handoff-platform-device-verification.yaml',
    'docs/plans/handoff-structural-debt.yaml',
    'docs/plans/handoff-engine-extraction.yaml',
    'docs/plans/handoff-v3-pin-readiness.yaml',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/milestones.ts',
      requiredSubstrings: [
        "targetRelease: '0.1.0-alpha.4'",
        'human-level testing',
        "'automated-tested-modules'",
      ],
      rationale:
        'The retargeted QR item, the human-testing caveat and the tested-module list are the three things a later roadmap tidy-up would drop; naming them keeps the release list honest.',
    },
    {
      filePath: 'src/app/adminModuleReference.ts',
      requiredSubstrings: ["'LAN device-to-device sync'", 'never transfers a herd'],
      rationale:
        'The chart is where a reader decides what hiding `p2p-sync` removes; without the LAN wording and the QR caveat the row reads as the unbuilt QR exchange and the label drifts back.',
    },
    {
      filePath: 'src/domain/__tests__/milestones.test.ts',
      requiredSubstrings: ['human-level testing', "'alpha-4'", "'alpha-5'"],
      rationale:
        'The shelved versions are only preserved if a test reads them; without this the V4/V5 records can vanish in a refactor and nobody notices.',
    },
  ],
  restorePlaybook: [
    'A release note names only what a user can do in that build. If the receive path is missing, the feature is planned, whatever the roadmap says.',
    'When a module moves onto a release list because a suite drives it, say "automated-tested, human testing pending" in the same breath — otherwise the list reads as verified.',
    'Shelve work in the milestone registry instead of deleting it, so the intent survives the triage and V4 has somewhere to pick it up.',
  ],
};
