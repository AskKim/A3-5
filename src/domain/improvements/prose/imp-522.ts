/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-517.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose, see `loadImprovementsProse()`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_522: ImprovementProse = {
  summary:
    'The silent-catch gate scanned `src/` only, which left the repository\'s own tooling outside the rule it enforces: every script that decides whether a gate fails, a render is stale or a claim is held could swallow an error with no reason written down, and an agent reading that output would take silence for success. The scan now covers `scripts/` as well, and the measured baseline rose from 231 uncommented silent catches across 75 files to 281 across 95 — a recorded scope change, not a relaxation, since the new figure counts files that were never measured before. The doc states the wider scope and both measurements so the next shrink has a starting number.',
  userIntent:
    'A gate that exempts the tooling is a gate with a hole where the enforcement lives. `verify-versions`, `verify-site-identity` and the other scripts fail closed by design, and a silent catch there is exactly the failure the rule exists to prevent.',
  restorePlaybook: [
    'Scanning more files raises the recorded count; that is a scope change and must be recorded with `--write-baseline` and named in the commit, never described as a shrink.',
    'Keep `scripts/` in `SOURCE_PREFIXES`: a future refactor that narrows it back silently reopens the hole.',
    'The tooling catches that are now recorded include `verify-versions` and `verify-site-identity`; adding a one-line reason there is a valid shrink of the baseline.',
  ],
};
