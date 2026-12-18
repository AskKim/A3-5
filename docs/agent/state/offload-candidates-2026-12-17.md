SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — offload candidates for repo schedules (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** One findings job on branch `offload-candidates-2026-12-17`, cut from fresh
  `origin/main` `800b3ad0d` (2026-12-17). No plan file or claim owns this job.
- **What is done.** Read every scheduled workflow and its cron, the nightly-upkeep rule and script,
  the cleanup-failed-branches and land-queue workflows, housekeeping and landing rules, the bridge
  rules, the upkeep and poll state pages, the owner attention register, and the plans and findings
  on recurring chores. Wrote
  `OFFLOAD_CANDIDATES_2026-12-17.md` — retired 2026-12-18; see docs/agent/state/offload-candidates-2026-12-17.md
  with eight candidates, best first: wire and ask index rebuild; full doc-claims and dead-link
  sweep; generated catalogs and queue page refresh; state-page and findings index check; owner
  register liveness digest; failed-branch unmerged report refresh; orphan docs and retired wake
  cards; and an `AskKim/Pedigree` old backup and staging branch listing that needs Kim's call.
- **What is in flight.** Nothing. No job was built.
- **What waits on whom.** The first seven candidates are safe to build now if Kim or Bo picks one.
  Candidate 8 (the home-repo branch listing) is read-only safe but any deletion on `AskKim/Pedigree`
  needs Kim's call.
- **Files touched.** Findings page `docs/agent/findings/OFFLOAD_CANDIDATES_2026-12-17.md`, this
  state page, `docs/README.md`, `docs/agent/README.md`, `docs/agent/team/wire/bo.md` and the rebuilt
  `docs/agent/team/wire/INDEX.md`.
- **Next exact step.** Land through the Merge Train; then pick a candidate and give it its own job.

## PART 2 — FOR AI / DEVELOPERS

**Branch.** `offload-candidates-2026-12-17` from fresh `origin/main` `800b3ad0d`.

**Done.** Findings page with eight candidates, each naming the chore, who does it now, how often,
the trigger or cron, what it reads and writes, what it must never touch, the risk, and whether it is
safe to build now or needs Kim's call. Common guardrail: never the live deploy path of
`AskKim/Pedigree`, prompts, scorecard, `export/`, `import/`, `upload/`, `old/`, or `main`.

**Not done.** No workflow, script, test, rule page, prompt, scorecard, deploy file, budget, ceiling,
keep-off list or `AskKim/Pedigree` path changed; no job built.

**Checks.** Docs checks on the branch tree are reported in the `bo` wire entry and the landing line.
