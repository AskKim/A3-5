/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-381, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_381: ImprovementProse = {
  summary:
    '`verify:entries` now asks git whether each entry claim is on a fetched remote tip — `origin/main` first, then the `FETCH_HEAD` that `cloud_git fetch` writes — and fails with the claim path to push when it is missing: "`<entry>` uses IMP-NNN, whose claim is only in this working tree — push claims/IMP-NNN.json to main on its own commit before writing the entry, or the next merge takes the id". With no readable remote ref at all (a shallow CI checkout) the check downgrades to one warning instead of a guess. `npm run improvements:id -- claim` prints "NOT RESERVED YET — this file is local-only until it is on main" and names the consequence, replacing the quiet "push before writing" line.',
  userIntent:
    'Two entries in one session were renumbered because main claimed IMP-373 and IMP-376 first: the claim files existed only in this worktree, so no concurrent chat could see the reservation and the protocol silently protected nothing. The failure belongs at verify time, before the entry is written, not at merge time when the only fix is a renumber.',
  restorePlaybook: [
    'Reserve, push the claim on its own commit, fetch, then write the entry — that order is what the gate enforces, and skipping the push costs the id, not just a warning.',
    'If the gate reports a claim missing from main, push `src/domain/improvements/claims/IMP-NNN.json` alone and re-run; do not renumber to dodge it, because the id is still unpushed.',
    'Keep the no-remote-ref case a warning: a shallow CI checkout has no `origin/main`, and failing there would redden every pull request.',
  ],
};
