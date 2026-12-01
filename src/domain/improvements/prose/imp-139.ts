/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-139, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_139: ImprovementProse = {
  summary: 'Adds a ratchet test per registry — `ratchets the pinned legacy prompt IDs so the exemption list can never grow` and its improvement counterpart — that compares the exported pin list against a frozen expected snapshot, so any added, removed or reordered ID fails the suite. Extending an exemption now takes a deliberate, reviewable edit to the expectation and the pin list together instead of a one-line append.',
  userIntent: 'The pinned legacy lists made the opt-in gates sound, but nothing stopped the lists themselves from growing: appending a new entry ID to `LEGACY_*_ENTRY_IDS` exempts that entry from the contract without touching a verifier, so the gate could be bypassed by pinning.',
  restorePlaybook: [
    'Keep both ratchet tests comparing `[...LEGACY_*_ENTRY_IDS]` to a frozen snapshot with `toEqual`, not a length-only assertion.',
    'To pin a genuinely old entry, change the snapshot and the list in one reviewable commit and state why that entry cannot opt in.',
    'Prefer opting an entry into the contract and pruning its pin over widening an exemption.',
  ],
};
