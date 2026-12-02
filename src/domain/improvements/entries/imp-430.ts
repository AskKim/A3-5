/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Import / Export Hub now gets what it needs from one named builder instead
 * of twenty-five attributes hand-wired in its route module — the last screen the facade plan listed.
 * PART 2 — FOR AI / DEVELOPERS: IMP-430, allocated from `claims/IMP-430.json` (claimToken below).
 *
 * Closes the last builder row of `handoff-structural-debt` (and with it the builder list from
 * `handoff-store-facade-adoption`, whose screen payoff landed as IMP-429). `routes/importExport.tsx`
 * used to answer 25 hub props itself: store calls passed straight through, the settings patch wrapped
 * in a `void`, and four shell values the hub cannot read on its own (snapshot, engine name, active
 * species, device-capability controller). All of that is `buildImportExportHubStoreProps` now, and the
 * route passes one spread plus its two navigation callbacks.
 *
 * `ImportExportHubStore` is an 18-key `Pick` of the store, the same door shape IMP-429 gave the
 * species hub: the screen cannot reach a key it has no business with, and a key that fits no facade
 * sends the decision back to the facade groups rather than to the screen.
 *
 * Zero behaviour change: the same calls, the same `void` on the settings patch, the same snapshot and
 * capability objects. `storeContract.keys.json` is untouched — the builders select, they do not add.
 * The three slice providers stay in the route; they are JSX wrappers around store state, not props.
 *
 * Measured on this build: 118 chunks / 645 static edges / 0 cycles, largest code chunk 537 KiB,
 * precache 148 entries, boot 31 chunks / 1,262 KiB — every budget in `scripts/chunk-budget.json` held
 * with no re-record. `MODULES.md` regenerated for the new module.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_430: ImprovementEntry = {
  id: 'IMP-430',
  claimToken: 'd336544b-1853-424f-9a79-fb868cb7944a',
  title: 'The Import/Export Hub Gets Its Store Builder Too',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/importExportHubStoreProps.ts',
    'src/components/routes/importExport.tsx',
    'src/components/README.md',
    'MODULES.md',
    'src/domain/humanAttentionRegister.ts',
    'docs/plans/handoff-structural-debt.yaml',
    'src/domain/improvements/claims/IMP-430.json',
    'src/domain/improvements/entries/imp-430.ts',
    'src/domain/improvements/prose/imp-430.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/routes/importExport.tsx',
      requiredSubstrings: ['buildImportExportHubStoreProps({'],
      forbiddenSubstrings: ['onUpdateSettings={(patch, options) => {'],
      rationale:
        'The route hands the builder its sources, not the 25 hub attributes; the hand-wired settings patch coming back is the state this entry replaces.',
    },
    {
      filePath: 'src/components/importExportHubStoreProps.ts',
      requiredSubstrings: [
        'export function buildImportExportHubStoreProps',
        'export type ImportExportHubStore = Pick<',
        "from '../hooks/workspaceStore/storeFacades'",
      ],
      rationale:
        'The door must stay a narrow Pick mapped through the facades; accepting the whole store would put every key back in reach of the hub, which is what the facade gate exists to stop.',
    },
  ],
};
