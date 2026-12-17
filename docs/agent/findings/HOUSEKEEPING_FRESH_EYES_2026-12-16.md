SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Housekeeping fresh-eyes read — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/HOUSEKEEPING.md`](../rules/HOUSEKEEPING.md) on fresh `origin/main` `10cf01af5`. All 68 lines (56 non-blank) were read word for word, and each path, command, rule and claim was checked against the tree, the pages it cites, `scripts/verify-landing-tree.ts`, `scripts/cleanup-failed-branches.ts`, and `.github/workflows/cleanup-failed-branches.yml`. The rule page was not edited; no code, copy, gate, decision row or verdict changed.

**Result: 3 breaks in the rule page.** Every named path exists and the landing-tree and failed-branch cleanup checks work as described. The breaks are one missing owner row, one claim-release command that fails as written, and one gate rule whose condition is backwards.

**Follow-up (2026-12-17):** all three breaks are fixed in `351898bbc`; the read above is kept as written.

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 29-30, 63-64 | "and that owner row first" / "and its owner row comes first" | No owner row for DB-TIDY-1 exists in `src/domain/humanAttentionRegister.ts`. The only Tidy row there is `settings-about-and-branches` ("Tidy the home repository’s public face"), which is about the home repo's About box and stale staging branches, not the keeper's cleanup step. The plan row exists at `docs/plans/workorder-after-tag-tidy.yaml:20` and says "Tidy button beside the Backup button on the same screen". | Drop "and that owner row first" / "and its owner row comes first", or add the DB-TIDY-1 owner row to `src/domain/humanAttentionRegister.ts`. |
| 51-52 | "release a claim with `npm run plans:claim -- release` per `PLAN_LIFECYCLE.md`" | The bare command fails: `[plans:claim] release needs --plan <plan-name>, e.g. workorder-<topic>` (exit 1). `docs/agent/rules/PLAN_LIFECYCLE.md:20-21` gives the full form `npm run plans:claim -- claim\|touch\|release\|reconcile --plan workorder-<topic> --mine <label>`. | Show the full form with `--plan` and `--mine`, or point to `PLAN_LIFECYCLE.md`'s command line. |
| 68 | "add a new gate only when an existing check already covers it" | Backwards: if an existing check already covers it, a new gate is redundant. A new gate is needed when no existing check covers it. | Change to "add a new gate only when no existing check covers it" (or "when an existing check does not cover it"). |

**Fix status (2026-12-17).** All three breaks are fixed in `351898bbc`:

- Lines 29-30, 63-64 — fixed in `351898bbc`: the Tidy word-use rule now points at the plan row and Tidy button wording in `docs/plans/workorder-after-tag-tidy.yaml` and the real home-repo register row `settings-about-and-branches` in `src/domain/humanAttentionRegister.ts`; no register row was added.
- Lines 51-52 — fixed in `351898bbc`: the claim-release command now shows `npm run plans:claim -- release --plan workorder-<topic> --mine <label>`.
- Line 68 — fixed in `351898bbc`: the new-gate rule now says a new gate is added only when no existing check covers the case.

### What matched

- **All named paths exist:** `docs/plans/workorder-after-tag-tidy.yaml`, `scripts/verify-landing-tree.ts`, `scripts/cleanup-failed-branches.ts`, `docs/agent/rules/PLAN_LIFECYCLE.md`, `docs/agent/team/OWNERSHIP.md`, `docs/agent/rules/AGENT_READING_MAP.md`, `docs/README.md` and `docs/agent/README.md`. The `verify:landing-tree` and `plans:claim` package scripts exist.
- **`verify:landing-tree` matches:** `npm run verify:landing-tree` PASS — "no test-made file in the tree or in this branch's commits; 2 path(s) read, 7 named exemption(s) with a reason." The script refuses `.zip`, `.7z`, `.tar`, `.tgz`, `.gz`, `.rar`, `.har`, `.webm`, download paths, harness screenshots, `.sqlite`/`.db` and backup/archive JSON, and names the path. Exemptions include `docs/screenshots/`, `import/`, `export/`, `upload/`, `old/`, `public/assets/aistudio/` and `docs/agent/state/google-calendar-download.md`. "Refuses some of these" is accurate.
- **Failed-branch cleanup matches:** `scripts/cleanup-failed-branches.ts` exists and `npx tsx scripts/cleanup-failed-branches.ts --dry-run` exits 0, keeps unmerged branches, names the protected branch and reports "Dry run complete; nothing was deleted and the rolling issue was not changed." The script accepts `--dry-run` or `DRY_RUN`, `MIN_AGE_HOURS` and `BASE_BRANCH`; the workflow `.github/workflows/cleanup-failed-branches.yml` runs on schedule `17 */6 * * *` with `DRY_RUN=false`, `MIN_AGE_HOURS=24` and `BASE_BRANCH` set to the default branch, and manual dispatch defaults to a dry run. The page names no flags, so no flag mismatch.
- **Failed-branch rule matches `LANDING.md`:** `docs/agent/rules/LANDING.md:12-14` says the cleanup deletes a `failed-*` branch only when all its changes are on current `origin/main` (no `+` line in `git cherry`), and keeps any branch with a `+` line, a fetch or ref error, the two named branches, or younger than the grace period; a quarantined branch is not dead, the chat resubmits any part still needed on a fresh `queue-*` branch, lands it, then deletes its own `failed-*` branch; the cleanup workflow still handles chats that vanish mid-failure. The page's "covers" matches `LANDING.md`'s "handles".
- **DB-TIDY-1 and the Tidy button exist in the plan:** `docs/plans/workorder-after-tag-tidy.yaml:20` has the `[TODO] PHASE B — keeper tidy step (DB-TIDY-1)` row and says "Tidy button beside the Backup button on the same screen"; it waits for the tag and a read from Bo. Only the owner row is missing.
- **Word-use rule holds:** a search for "tidy up" found no agent-cleanup use. The only other use is `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md:62` ("Never delete, disable, rename, retarget, 'tidy up' or edit them"), which is about wiring, not agent cleanup.
- **Ownership and index pointers match:** `docs/agent/team/OWNERSHIP.md:21` points to `HOUSEKEEPING.md` for the during-work and after-work rules, Kim's "Good Housekeeping" trigger and the removed/kept/why report; line 25 matches "housekept, closed, and treated as done." `docs/agent/rules/AGENT_READING_MAP.md:96` points to `HOUSEKEEPING.md`; `docs/README.md` and `docs/agent/README.md` index it.
- **No new checklist, owner-only row or gate came with the rule:** the page adds no gate, checklist or owner row; it is indexed in both READMEs. The only owner-row reference is the missing DB-TIDY-1 row counted above.
- **Timestamp is not a break:** the page carries `Last-Edited Timestamp: 2026-12-17`; the job was sent 2026-12-16 23:42 CST, which is 2026-12-17 05:42 UTC.

### Wording note

- Line 57 says "The automatic failed-branch cleanup still stays for chats that vanish mid-failure" where PART 1 line 36 says "still covers chats that vanish mid-failure." "Stays for" is awkward, but it is not a factual break.

### Commands run

- `npm run rules:load` — PASS; receipt `/tmp/pf-rules-receipt.bb26a9e0ec59.json`.
- `npm run plans:claim -- release` — exit 1; `[plans:claim] release needs --plan <plan-name>, e.g. workorder-<topic>`.
- `npm run verify:landing-tree` — PASS; 2 paths read, 7 named exemptions with a reason.
- `npx tsx scripts/cleanup-failed-branches.ts --dry-run` — exit 0; dry run complete, nothing deleted, rolling issue unchanged.
- `npm run audit:docs -- --check` — PASS; 4579 files scanned, 70 README(s), 0 finding(s).
- `npm run verify:agent-doc-links` — PASS; 3169 links across 459 files, 216 fragments.
- `git diff --check` — clean.

## PART 2 — FOR AI / DEVELOPERS

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-8 | SPDX, title, `Last-Edited Timestamp` | match |
| 10-18 | during work: tree, scratch/temp, stray files, `verify:landing-tree`, one branch/claim, clean tree, worktrees/servers/test data, keep file/live repo | match |
| 20-22 | after work: branches, worktrees, scratch/temp/claim files, test data, report | match |
| 24-27 | pass runs, optional leftovers, project finished, Good Housekeeping | match |
| 29-31 | Tidy word use, DB-TIDY-1, Tidy button, owner row, Housekeeping | break at 29-30 (owner row); rest matches |
| 33-37 | failed-`*` branch rule, cleanup | match |
| 39-40 | no new checklist, owner-only row or gate | match |
| 42-49 | PART 2 during work | match |
| 50-53 | PART 2 after work | break at 51-52 (bare release command); rest matches |
| 54-57 | PART 2 failed-`*` branch | match; wording note at 57 |
| 58-60 | when pass runs | match |
| 61-62 | trigger phrase | match |
| 63-65 | word use | break at 63-64 (owner row); rest matches |
| 66-68 | no new gate/checklist/owner-only row, reuse checks/records, new-gate condition | break at 68 (condition backwards); rest matches |

**Break details.**

1. **Lines 29-30 and 63-64 — the DB-TIDY-1 owner row does not exist.** `rg -n "DB-TIDY-1" docs src scripts` finds only `HOUSEKEEPING.md` and `docs/plans/workorder-after-tag-tidy.yaml:20`. `src/domain/humanAttentionRegister.ts` has no DB-TIDY-1 row and no "keeper tidy" row; its only Tidy row is `settings-about-and-branches` at line 905, "Tidy the home repository’s public face", whose action is to set the About box and delete stale `staging/*` or `experiment/*` branches on AskKim/Pedigree. The plan row is a plan row, not an owner row. Drop "and that owner row first" / "and its owner row comes first", or add the DB-TIDY-1 owner row to the register.
2. **Lines 51-52 — the bare claim-release command fails.** `npm run plans:claim -- release` exits 1 with `[plans:claim] release needs --plan <plan-name>, e.g. workorder-<topic>`. `docs/agent/rules/PLAN_LIFECYCLE.md:20-21` gives the full form `npm run plans:claim -- claim|touch|release|reconcile --plan workorder-<topic> --mine <label>`. Show the full form with `--plan` and `--mine`, or point to `PLAN_LIFECYCLE.md`'s command line.
3. **Line 68 — the new-gate condition is backwards.** "Add a new gate only when an existing check already covers it" would add a redundant gate when a check already exists. The rule should say "add a new gate only when no existing check covers it" (or "when an existing check does not cover it").

**Checks.** `npm run audit:docs -- --check` PASS (4579 files, 70 READMEs, 0 findings); `npm run verify:agent-doc-links` PASS (3169 links, 459 files, 216 fragments); `git diff --check` clean. Follow-up checks on `351898bbc`: `npm run audit:docs -- --check` PASS (4579 files, 70 READMEs, 0 findings); `npm run verify:agent-doc-links` PASS (3168 links, 459 files, 216 fragments); `git diff --check` clean. Rule page edited only for the three named fixes; docs only; no code, copy, gate, decision row or verdict changed.
