/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-450, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_450: ImprovementProse = {
  summary:
    'Gives the 430-entry improvement log a topic layer and a decision-sized render. Ten topics (`gate-chain`, `ledger-registry`, `plan-protocol`, `release-android`, `build-bundle`, `storage-safety`, `sync-diagnostics`, `data-import-export`, `species-domain`, `app-shell-ux`) each carry a scope line, so a new slice can look up the thread it belongs to instead of assuming an id per step. `resolveImprovementTopic` classifies an entry by its explicit `topic`, then by where its working files live, then by its category default — bookkeeping paths are excluded, so regenerating a ledger never decides a topic. Fold-in advice now crosses categories: an entry that shares a working file with an older active entry of the same topic is told to extend that entry even when the earlier author filed it under a different category. The ledger itself renders contract-shaped entries as heading plus Why/Changed/Status and drops the per-entry invariant bullets and restoration playbooks, which stay whole in the registry and in `buildImprovementsRecoveryJson`; legacy entries keep their full blocks untouched. On this tree the log drops from 7,454 to 4,196 lines without losing a heading, a date, a decision or an id.',
  userIntent:
    'The owner asked whether the improvement log could be merged and collapsed, and whether the topics could be widened so agents have more chance to contribute into existing entries. History cannot be deleted or renumbered — pinned legacy ids, the id-gap gate and `docs/handoff-state.json` headings all depend on it — so the collapse is in how the log is read and in where a new slice is allowed to go: one thread per topic with an open entry to extend, and one decision-sized block per entry with the checklist kept where the verifier can still run it.',
  restorePlaybook: [
    'Keep the topic catalogue and the classification in step: a new topic needs its id in `ImprovementTopicId` (`improvements/types.ts`), an entry in `IMPROVEMENT_TOPICS` (`improvements/topics.ts`), a default in `DEFAULT_IMPROVEMENT_TOPIC`, and a path rule in `TOPIC_PATH_RULES` (`improvements/granularity.ts`) when working files should find it without an explicit `topic`.',
    'Do not restore the contract entries’ invariant and playbook blocks to `IMPROVEMENTS.md` to make it look complete: the verifier prints them for any entry whose check fails, and `Settings → Diagnostics & Support` exports them all. `npm run regen:ledgers` is the only way the ledger should ever change.',
    'Keep the fold-in advice advisory. `verify:improvements` must keep printing it without failing: an entry that landed is never rewritten, so the only place to fix granularity is the entry about to be written.',
  ],
};
