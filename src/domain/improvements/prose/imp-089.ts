/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-089, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_089: ImprovementProse = {
  summary: 'The store returns 200 keys through a single context value consumed by every screen, and the repo has no jsdom/testing-library renderer, so no runtime test could catch a dropped action. `storeContract.test.ts` parses the hook\'s returned object literal straight from source and compares its keys against `storeContract.keys.json`. Adding a key is a normal snapshot update; removing or renaming one fails by name until the snapshot and consumers move in the same commit. The parser rejects spread and computed keys so the contract cannot be silently bypassed, and a `MIN_EXPECTED_KEYS` floor stops a parser regression from passing by finding nothing. Proven against a real edit: deleting `deviceId` from the literal fails the test naming `deviceId`. `export type WorkspaceStore = ReturnType<typeof useWorkspaceStore>` gives the same guarantee at the type level.',
  userIntent: 'Make it impossible to lose or rename a store action while `useBarnStore` is split up, without a DOM test harness the project does not have.',
  restorePlaybook: [
    'When splitting the store, carry the returned keys over unchanged and update `storeContract.keys.json` only in the same commit that changes a consumer.',
    'Never satisfy this contract by adding spread (`...slice`) or computed keys: the parser rejects both on purpose.',
    'Extend this file into the per-slice contract as slices land; the snapshot stays the single source of truth for the public surface.',
  ],
};
