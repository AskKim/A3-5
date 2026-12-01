/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-330, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_330: ImprovementProse = {
  summary: 'Added `src/engine/__tests__/deviceCapabilityProfile.test.ts`: 14 assertions over 7 pure functions of `@engine/primitives/deviceCapabilityProfile` — form-factor inference from user agents, screen size and pointer signals; iOS and Android major-version parsing; the hardware summary string; tier classification for desktop, phone and tablet including the heap caps that override a RAM-derived tier; the storage policy lookup for a tier; and workload evaluation at none, under, approaching and over the record ceiling. Two behaviours the tests now record were not obvious from the code: a wide screen outranks a coarse pointer when the user agent is unknown, and a heap under 130 MB forces tier 1 regardless of memory reported by the browser. No production file changed.',
  userIntent: 'The audit backlog named modules no test refers to. This one decides which device tier the app believes it is running on, and therefore how much data it keeps and which images it compresses, so a quiet mistake here shows up as a slow device, never as a failing test.',
  restorePlaybook: [
    'A behavioural rule worth keeping belongs in this file as an assertion on the exported function, not in a comment on the implementation.',
    'When a tier boundary moves, change the boundary and the assertion in one commit so the test documents the new rule rather than the old one.',
    'Keep the module pure: these tests call the functions directly, with no DOM or storage doubles.',
  ],
};
