/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The device-capability engine finally has a test, so the tier maths is pinned
 * instead of assumed.
 * PART 2 — FOR AI / DEVELOPERS: IMP-330. Registered through the generated `./index.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_330: ImprovementEntry = {
  id: 'IMP-330',
  claimToken: '24208d7a-f582-4d6f-9fc1-fecd3527cf1c',
  title: 'Device Capability Engine Pinned by Tests',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/engine/__tests__/deviceCapabilityProfile.test.ts',
    'src/domain/improvements/entries/imp-329.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/engine/__tests__/deviceCapabilityProfile.test.ts',
      requiredSubstrings: [
        'classifyGenericDeviceCapability',
        'evaluateGenericWorkloadForTier',
        "utilizationPercent).toBe(999)",
      ],
      rationale:
        'The three-tier table and the workload ceiling are the parts a refactor would quietly change; naming them keeps the test from shrinking to a smoke check.',
    },
  ],
};
