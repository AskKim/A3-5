/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-608, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_608: ImprovementProse = {
  summary:
    'The breeding screen is a 359-line composition shell: its pairing logger, its live genetics ' +
    'column, its sandbox panels, its history ledger and its litter outcome dialog sit in named ' +
    'modules, and its state, handlers and locks stay in one bindings hook. ' +
    'Every render region moved verbatim into `src/components/breeding/` ' +
    '(PairingLoggerSection, GeneticsBreakdownSection, BreedingLabsPanels, BreedingLedgerSection, ' +
    'LitterOutcomeModal) and the state, handlers, probes, locks and reset-phrase gates moved into ' +
    '`useBreedingBindings`, whose typed bindings the panels take as `Pick<BreedingBindings, …>` slices. ' +
    'A seeded-state dump over 9 states is byte-identical between a worktree pinned at the pre-split tip ' +
    'and the landed tree: 1,006,221 B of JSON, SHA-256 ' +
    '`f0bf539f181127d4fd5ac69b08576dc807d6623ad8bc697437036e1f0b396138`. ' +
    'The 2,391-line screen is 359 lines; the modules carry 397, 400, 118, 304, 814 and 820 lines.',
  userIntent:
    'BreedingScreen was the second-largest remaining component in the decomposition row at 2,391 lines, and its markup was already split into five comment-delimited regions — the pairing logger, the genetics column, the sandbox panels, the ledger and the outcome dialog. Cutting on those seams gives breeding the same shell-and-panels shape as the console, hub, judge and settings screens while every handler stays in one place.',
  restorePlaybook: [
    'The panels take a `Pick<BreedingBindings, ...>` slice of the hook; adding a field to a panel means adding it to that slice, and the screen passes each field explicitly so the call site stays readable.',
    '`useBreedingBindings` owns the props interface and every hook, handler, lock and gate; a panel never declares state, so a new behaviour is one binding in that hook and one slice entry on the panel that shows it.',
    'The screen re-exports nothing but mounts the panels; keep the certificate preview modal composition in the screen, since it only reads the preview state.',
    'The equivalence harness is a temporary test built from `breedingScreen.deep.render.test.tsx` fixtures (`makeAnimal`, `activeDataFrom`), driving the archived toggle, quick-add, ledger search and status filter, the empty ledger and the outcome dialog; seed `crypto.randomUUID` from a counter, freeze the clock and `cmp` the dump between a worktree at the pre-change tip and the new tree.',
  ],
};
