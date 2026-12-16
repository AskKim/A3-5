SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — `failed-*` branch rescue (2026-12-16)

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

- **Chat and plan.** One rescue job on branch `docs/failed-branch-rescue-2026-12-16`, cut from fresh
  `origin/main` `a89c85ef7a`. No plan file and no claim.
- **What is done.** Fresh explicit fetch listed 74 `failed-*` branches: 3 fully merged into main,
  7 patch-equivalent only, 64 with a unique patch. Every unique-work branch has a verdict in
  [`../findings/FAILED_BRANCH_RESCUE_2026-12-16.md`](../findings/FAILED_BRANCH_RESCUE_2026-12-16.md):
  **52 on main, 2 newly landed, 7 obsolete, 3 needs a call**.
- **Rescued.** The two named branches: `failed-1797174786868-2df7169` (hands-off list gate) and
  `failed-1797425408934-022acf1` (lesson 8 recovery-keys decision row), both in commit `7eb517ed3c`.
- **Pile movement.** The pile had 364 `failed-*` branches at 17:43 UTC; the cleanup chat's option 2
  workflow deleted merged branches while this job ran, leaving 74 at the final snapshot. Main also
  landed MESSY-5 (`8d7e279a4`, docs `363b4db3f`), the KB refresh (`bfe9dd1`, `b80b6e7`), the MESSY-5
  live-preview proof (`029b00adab`) and the delete-restore whole-record finding (`eec61ea01`, via
  `a89c85ef7`) while this job ran; duplicate local rescues were dropped. This job deleted, renamed
  or pruned no branch and did not run the cleanup workflow.
- **What is in flight.** The rescue branch was committed, checked and reported in the `bo` wire entry;
  landing through the Merge Train is reported in the wire entry and the final reply.
- **What waits on whom.** Keep the three `Needs a call` branches until someone decides whether the
  shared breeding due-date check belongs in the current kindling dialog:
  `failed-1797117143000-baf844964`, `failed-1797117374000-a75228519` and
  `failed-1797117766000-a75228519`. The cleanup chat may delete branches marked `On main`, `Newly
  landed` or `Obsolete` after a fresh `git cherry` check.
- **Files touched.** Findings page and this state page, `docs/README.md`, `docs/agent/README.md`,
  new `docs/agent/team/HANDS_OFF.md`, `scripts/verify-hands-off.ts`, `package.json`,
  `scripts/gates.json`, `scripts/README.md`, `.github/workflows/ci.yml`,
  `docs/decisions/decisions.json`, `docs/agent/team/LANDED.md`, `docs/agent/team/wire/bo.md`, the
  rebuilt wire index and regenerated renders.
- **Next exact step.** A person decides the three `Needs a call` branches; otherwise cleanup may
  delete the rest after a fresh check. No branch was deleted, renamed or pruned by this job and the
  cleanup workflow was not run by this job.

## PART 2 — FOR AI / DEVELOPERS

**Branch.** `docs/failed-branch-rescue-2026-12-16` from fresh `origin/main` `a89c85ef7a`
(fetched 2026-12-16 with `git fetch origin 'refs/heads/*:refs/remotes/origin/*' --prune`).

**Verdicts.** 74 `failed-*`: 3 ancestors of `origin/main`, 7 merge-only patch-equivalent, 64
unique-patch. Of the 64: 52 on main by named main commits, 2 newly landed (`7eb517ed3c`), 7
obsolete, 3 needs a call. Full one-line-per-branch table:
[`../findings/FAILED_BRANCH_RESCUE_2026-12-16.md`](../findings/FAILED_BRANCH_RESCUE_2026-12-16.md).

**No app code changed on this branch.** MESSY-5 (`8d7e279a4`) and its live-preview proof
(`029b00adab`) landed on main while this job ran, and the delete-restore finding (`eec61ea01`) landed
in `a89c85ef7`, so the duplicate local commits were dropped. The branch changes docs, one gate
script (`scripts/verify-hands-off.ts`), the gate list, CI, the decision row and the wire only.

**Checks.** Required docs and code checks on this branch tree: see the `bo` wire entry for each
result. No prompt, scorecard, deploy file, budget, ceiling, keep-off list, `AskKim/Pedigree` path or
working folder changed; no branch deleted, renamed or pruned by this job.
