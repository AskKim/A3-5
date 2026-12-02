/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-581, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_581: ImprovementProse = {
  summary:
    '`scripts/pre-merge-check.ts` already read the newer of `origin/main` and `FETCH_HEAD` after the first merge-friction pass, but the two claim readers still trusted the tracking ref. `verify:entries` resolved `origin/main` first and treated a claim as published when either ref carried it, so a clone with no `remote.origin.fetch` refspec — this one, where `git fetch` writes only `FETCH_HEAD` — reported claims unpublished that `main` already carried; that false red is what the sweep recorded as IMP-576/IMP-578 existing only in a working tree. It now resolves one published tip: the newer of the refs that resolve, compared by ancestry, then asks that commit for the claim file, and prints one NOTE naming both refs when they disagree. `scripts/improvement-id.ts` had the mirror-image defect in `resolveBaseRef`: it returned `origin/main` whenever it resolved, so a claim recorded a `baseSha` from a tree `main` had already moved past and every comparison started from the wrong commit; it now picks the newer ref the same way. The last reader, `scripts/plan-claim.ts`, kept a fallback to `origin/main` whenever its fetch resolved nothing, so a `--no-fetch` run could compare claims against the frozen ref and read a claim from the wrong tree; `claimRef()` now returns only a freshly fetched base, `--no-fetch` and a failed fetch are named as local-copy runs, and a claim on main is read only when a base exists. A normal clone, where both refs sit on one commit, behaves exactly as before.',
  userIntent:
    'A tool that measures sync state against a ref it never fetched into reports the opposite of the truth on the one checkout that needs it most, and the false answer looks exactly like a real gate failure. Fix the fact at the reader, the same way the pre-merge checker was fixed, rather than teaching every caller to distrust its output.',
  restorePlaybook: [
    'Reproduce the false red before changing anything: in a clone with no fetch refspec, `git fetch origin main` then `git rev-parse origin/main FETCH_HEAD` — the two differ, and the older one lacks a claim the newer one carries.',
    'Keep the comparison by ancestry (`git merge-base --is-ancestor`), not by commit date: rebased and cherry-picked commits make committer dates disagree with history, and the ancestry check is what a fast-forward push actually requires.',
    'When only one ref resolves, use it; when neither does, return `null`/no ref so the gate reports it could not check rather than reading silence as a pass.',
    'A disagreement is not an error: it means the clone has not updated its tracking ref. Say which commit was read in one NOTE and leave the tracking ref alone — it is shared git state, not this tool’s to rewrite.',
  ],
};
