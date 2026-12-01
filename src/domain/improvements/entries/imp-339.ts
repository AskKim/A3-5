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
};
