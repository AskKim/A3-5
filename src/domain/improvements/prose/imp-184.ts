/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-184, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_184: ImprovementProse = {
  summary: 'Owner decision: `/engine` stays in-tree and unbuilt until a project actually consumes it. What survives the deferral is the proof, not the intent — `verify:extraction` still compiles the three framework layers with the domain, app, storage, hooks and component directories absent, and `verify:layers` still keeps the import direction one-way with an empty allowlist and 0/0 component-to-storage coupling. Extraction later is therefore a packaging task against a tree that already refuses reach-backs, not another modularity pass. The modularity handoff is closed with this entry as its record.',
  userIntent: 'The next project does not need the framework gutted out of this repo, so packaging it now would buy ceremony without a consumer — while the readiness work that makes extraction cheap later is already done and gated.',
  restorePlaybook: [
    'Un-defer by creating the package against the gated tree, not by relaxing a layer rule to make the move fit.',
    'If the gate is ever deleted, expect extraction to surface reach-backs that were previously impossible to introduce.',
  ],
};
