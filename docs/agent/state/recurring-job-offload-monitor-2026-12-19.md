SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — recurring-job offload, monitor-only path (Option 2) (2026-12-19)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

- **Chat and plan.** One job on branch `freebuff/428ccc20a08209cd302fc9bc`. No plan file or claim
  owns this job.
- **Kim's call (2026-12-19).** If a smaller thing meets the goal, take it, watch it run, and build
  the bigger one only if it proves needed. The Merge Train already rebuilds both team indexes and
  most catalogs after every landing, so the real gap is a generated file going stale without a
  landing. This job builds Option 2 of
  [`recurring-job-offload-design-2026-12-19.md`](./recurring-job-offload-design-2026-12-19.md):
  the monitor-only path. It reports a stale generated file; it does not fix it.
- **Workflow.** `.github/workflows/generated-files-check.yml` (`Generated Files Check`), daily at
  `37 10 * * *` UTC and `workflow_dispatch`. The slot collides with no other scheduled job
  (02:00, 02:23 and 02:41 Sunday; minute 17 every six hours; 05:00 and 06:00 Monday; 08:47, 09:17,
  09:27 and 09:53 daily; Merge Train every five minutes). Same shape as Doc Index Check and Weekly
  Doc Sweep: default `GITHUB_TOKEN` only, `contents: read` and `issues: write`, no secrets, no
  branch, no pull request, no repository file written.
- **What it checks on fresh `main`.** The check modes for the generated files: `verify:wire-index`,
  `verify:ask-index`, `verify:knowledge-base`, `verify:modules`, `verify:inventory`,
  `verify:remaining-work`, `verify:agent-config`, `verify:changelog-modules`, and the drift tests
  `adminWorkflowsCatalog.test.ts` and `adminPlanRunSummary.test.ts`. None of them needs a build, so
  none is left out. The script is `scripts/check-generated-files.ts` (`npm run
  check:generated-files`); `--dry-run` runs every check and prints the issue text.
- **One rolling issue.** Labelled `generated-files-check`, title `Generated files check`, marker
  `<!-- generated-files-check -->`. Each stale file is listed with the check that found it, the
  command that fixes it and the tree SHA. A clean run updates the same issue with a short clean
  result. The job never edits a file, pushes `main` or opens a PR, and a stale file never makes
  the run red.
- **How to run by hand.** GitHub → Actions → **Generated Files Check** → **Run workflow** on
  `main`, or `npm run check:generated-files -- --dry-run`.
- **What waits on whom.** Nothing. The issue rolls on its own daily schedule.

## PART 2 — FOR AI / DEVELOPERS

**Added.** `.github/workflows/generated-files-check.yml`, `scripts/check-generated-files.ts`,
`src/domain/__tests__/generatedFilesCheck.test.ts`, this state page, `package.json` script
`check:generated-files`, `.github/structure.txt` workflow line, README rows in `docs/README.md`
and `docs/agent/README.md`, regenerated `src/app/adminWorkflows.ts` (`npm run workflows:write`) and
`KNOWLEDGE_BASE.md` (`npm run knowledge:write`), one `chats` wire entry and the rebuilt
`docs/agent/team/wire/INDEX.md`.

**Check table (file, check, fix command).**

| Stale file | Check | Fix command |
| --- | --- | --- |
| `docs/agent/team/wire/INDEX.md` | `verify:wire-index` | `npm run wire:index` |
| `docs/agent/team/ask/INDEX.md` | `verify:ask-index` | `npm run ask:index` |
| `KNOWLEDGE_BASE.md` | `verify:knowledge-base` | `npm run knowledge:write` |
| `MODULES.md` | `verify:modules` | `npm run list:modules -- --write` |
| `EXTRACTION_INVENTORY.md` | `verify:inventory` | `npm run verify:inventory -- --write` |
| `docs/agent/state/REMAINING_WORK.md` | `verify:remaining-work` | `npm run plans:index -- --write` |
| 9 primers, `AGENT_READING_MAP.md`, `PLATFORM_RULES_FINDINGS.md` | `verify:agent-config` | `npm run regen:agent-config` |
| `CHANGELOG.md`, newest fastlane changelog | `verify:changelog-modules` | `npm run changelog:modules` |
| `src/app/adminWorkflows.ts` | `npx vitest run src/app/__tests__/adminWorkflowsCatalog.test.ts` | `npm run workflows:write` |
| `src/app/adminPlanRunSummary.ts` | `npx vitest run src/app/__tests__/adminPlanRunSummary.test.ts` | `npm run plan-run-summary -- --write` |

**Runtime.** Each check is a `tsx` script or one vitest file; none runs `vite build`, so the whole
job needs only `npm ci` and the ten checks.

**Rolling issue.** `publishRollingIssueBody` mirrors `scripts/weekly-doc-sweep.ts`: one open issue
found by searching `generated-files-check in:body`, edited in place, or created with the label when
absent. Every run updates the issue, clean or not. Exit code is 0 after a normal run or check
failure; only an unhandled crash before the catch fails the step, and the catch reports to the
same issue.

**Tests.** `src/domain/__tests__/generatedFilesCheck.test.ts` covers the check list, failure-line
parsing, the stale-file table with SHA, the clean issue text, dry-run publishing and the log lines.

**Not done.** No existing workflow, master prompt, deploy file, budget, ceiling or
`AskKim/Pedigree` file changed. Option 1 (auto-fix queue branch) and Option 3 (build-time
generation) are not built; Kim's call is to watch this monitor first.
