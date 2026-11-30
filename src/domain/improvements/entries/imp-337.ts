/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The app-side OPFS door is proved to be a door to the engine leaf, not a
 * second copy that drifts.
 * PART 2 — FOR AI / DEVELOPERS: IMP-337. Registered through the generated `./index.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_337: ImprovementEntry = {
  id: 'IMP-337',
  claimToken: '26ebbbca-363d-4522-8e48-f184cdad5bdb',
  title: 'OPFS Facade Proved a Door, Not a Copy',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'IMP-298 left `src/storage/opfsTempStream.ts` as a compatibility facade over the engine leaf, and nothing checked that it stayed one. The next refactor could turn a re-export into a wrapper with its own behaviour and no test would notice.',
  summary:
    'Added `src/storage/__tests__/opfsTempStream.test.ts`: 6 cases over the app-side facade. The shared helpers are compared by identity against `@engine/storage/opfsStream` (17 names), so a re-export that becomes a wrapper fails immediately. The rest drives behaviour through a fake root: temp files come out UUID-named the way Pedigree names everything else, a generator smuggled in through the leaf is replaced by the facade reset, `keepActiveAfterWrite` reaches the leaf rather than being swallowed by the wrapper, a missing temp file reads as null, and `generateUuid` still produces the shape storage expects. No production file changed; row 3 of `docs/plans/handoff-opfs-storage.yaml` is DONE in the same change.',
  files: [
    'src/storage/__tests__/opfsTempStream.test.ts',
    'docs/plans/handoff-opfs-storage.yaml',
    'src/domain/improvements/entries/imp-337.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/__tests__/opfsTempStream.test.ts',
      requiredSubstrings: ['toBe(leaf[name])', 'resetOpfsProbesForTests', 'keepActiveAfterWrite: true'],
      rationale:
        'The identity comparison is the whole point of the file; without it the facade can drift into a copy while every behavioural case still passes.',
    },
  ],
  restorePlaybook: [
    'Compare exports by identity, not by behaviour, when the claim is "this is the same function".',
    'Reset both the root resolver and the probes after each case; the facade reset is also what restores the UUID generator.',
    'A facade case that needs a real OPFS handle belongs in the platform/device handoff, not here.',
  ],
};
