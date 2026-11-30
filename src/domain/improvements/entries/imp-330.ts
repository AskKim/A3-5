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
  userIntent:
    'The audit backlog named modules no test refers to. This one decides which device tier the app believes it is running on, and therefore how much data it keeps and which images it compresses, so a quiet mistake here shows up as a slow device, never as a failing test.',
  summary:
    'Added `src/engine/__tests__/deviceCapabilityProfile.test.ts`: 14 assertions over 7 pure functions of `@engine/primitives/deviceCapabilityProfile` — form-factor inference from user agents, screen size and pointer signals; iOS and Android major-version parsing; the hardware summary string; tier classification for desktop, phone and tablet including the heap caps that override a RAM-derived tier; the storage policy lookup for a tier; and workload evaluation at none, under, approaching and over the record ceiling. Two behaviours the tests now record were not obvious from the code: a wide screen outranks a coarse pointer when the user agent is unknown, and a heap under 130 MB forces tier 1 regardless of memory reported by the browser. No production file changed.',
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
  restorePlaybook: [
    'A behavioural rule worth keeping belongs in this file as an assertion on the exported function, not in a comment on the implementation.',
    'When a tier boundary moves, change the boundary and the assertion in one commit so the test documents the new rule rather than the old one.',
    'Keep the module pure: these tests call the functions directly, with no DOM or storage doubles.',
  ],
};
