/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Contract-Change Gate Requires a Recorded Reason.
 * PART 2 — FOR AI / DEVELOPERS: IMP-114, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-114.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_114: ImprovementEntry = {
  id: 'IMP-114',
  title: 'Contract-Change Gate Requires a Recorded Reason',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: [
    'scripts/verify-contract-changelog.ts',
    'docs/contracts/store-contract.md',
    'package.json',
  ],
  invariants: [
    {
      filePath: 'docs/contracts/store-contract.md',
      requiredSubstrings: ['## Changelog', '- Keys: 205', '- SHA-256:'],
      rationale:
        'The doc is the gate’s only input; without the declared count, hash and a changelog section the gate has nothing to compare.',
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['verify:contract'],
      rationale:
        'A gate that is not in `npm run verify` is a gate nobody runs.',
    },
  ],
};
