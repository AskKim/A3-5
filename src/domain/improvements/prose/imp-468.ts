/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-468, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_468: ImprovementProse = {
  summary:
    'Widens the advisory fold-in audit in three places. It audits the newest ledger day when no entry is dated today, instead of reporting an empty day forever; the overlap set is each entry\'s `files` plus every invariant `filePath`, so two slices that pin the same paths but list slightly different files still look like one series; and the topic rules now map `src/components/*Storage` to storage-safety, `src/components/*Sync` and `*Diagnostics` to sync-diagnostics, and `prompts/` and `docs/agent/` to plan-protocol, instead of falling back to app-shell-ux.',
  userIntent:
    'The advice only fired on the day it was written: every later run compared against a date no entry carried, so the fold-in check reported nothing while entries kept arriving in the same thread. It also counted only `files` while the gate checks invariant paths, and 186 entries sat in app-shell-ux because component-level storage and sync work had no rule of its own — the advice could not see the thread it was meant to name.',
  restorePlaybook: [
    'Keep the audit advisory. Nothing here fails the build; `verify:improvements` prints it and a person decides whether to extend an entry or take a new id.',
    'A new path rule goes above the broad `app-shell-ux` rule and must name the files that only belong to that thread; `app-shell-ux` stays last as the fallback, never as the home for a specialised component.',
    'If the overlap set changes again, change `entryPaths` rather than each caller: `sharedWorkingFiles` and `fileOverlapRatio` are also used by the topic check.',
  ],
};
