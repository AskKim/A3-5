/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-122, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_122: ImprovementProse = {
  summary: 'Both ledgers open with a contract header emitted by `src/domain/ledgerContract.ts` (`formatLedgerHeader`), and their registries carry optional `decidedOn`/`status`/`rejected` ledger fields that render the documented `## YYYY-MM-DD — title` shape. `npm run regen:ledgers` writes each ledger from its registry, and `npm run verify:improvements` / `npm run verify:prompts` fail on a missing header, a malformed new entry, or any line that differs from a fresh registry render — so appending means a registry entry plus regeneration, never a hand edit. The formatter\'s shared module also joins the `improvement-registry` manual chunk, because leaving it outside split the facade from its parts and rebuilt the `not iterable` chunk cycle; `npm run verify:site-identity` likewise defaults to the base the build resolves (flag, then `GITHUB_REPOSITORY`, then `homepage`) instead of assuming the domain root.',
  userIntent: 'IMPROVEMENTS.md and PROMPT_CHANGES.md were hand-maintained and generated at the same time, so the append-only header vanished on regeneration and their prose silently drifted from the registries.',
  restorePlaybook: [
    'Keep `formatLedgerHeader` as the only source of the ledger header and run `npm run regen:ledgers` after every registry change.',
    'Add the ledger fields (`decidedOn`, `status`, `rejected`) to new registry entries; never hand-edit the generated ledgers.',
  ],
};
