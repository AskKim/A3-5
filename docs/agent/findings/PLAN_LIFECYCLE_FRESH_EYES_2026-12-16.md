SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Plan lifecycle fresh-eyes read — 2026-12-16

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/PLAN_LIFECYCLE.md`](../rules/PLAN_LIFECYCLE.md) on fresh `origin/main` `d6adc202a`. All 104 lines (78 non-blank) were read word for word, and each path, command, rule and claim was checked against the tree, `scripts/plan-claim.ts`, `scripts/plans-sync.ts`, `scripts/verify-plans.ts`, `src/domain/planClaims.ts`, `scripts/post-git-merge.sh`, `AGENTS.md` §8, `WORK_ORDER_PROTOCOL.md`, the claims README and the current plan and claim files. The rule page was not edited in the read job; the six fixes were applied on 2026-12-17 in `1f3c19ec6`. No code, copy, gate, decision row or verdict changed.

**Result: 6 breaks in the rule page.** Every named path exists and the links resolve. The breaks are two label-traceability errors, one stale 32-hex claim-id statement, one incomplete label grammar, one overstatement about where decisions live, and one omitted `list` command.

**Fix status (2026-12-17):** all 6 fixed in `1f3c19ec6`; the script was not changed.

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 54-55 | "`plans:claim` accepts the label, the six hex or the full 32-hex id and normalises them all to that form" | Current Freebuff chat ids are 24 hex, not 32: `src/domain/planClaims.ts:44-46` says every live `freebuff/` branch carries 24 hex and 32 is the older spelling. `normaliseMine` in `scripts/plan-claim.ts:302-306` accepts only 32-hex and 6-hex; a full 24-hex id is left as a slug and refused without `--project-holder` (tested: `claim --mine 24f845e9c2bb266b34a7ce70` exits 1). | Say "full 24- or 32-hex id" and make `normaliseMine` accept 24-hex, or say "full 32-hex id (older spelling)" and note that 24-hex is not accepted. |
| 53-56 | "so a claim always maps to exactly one branch" and "it refuses a `c<hex6>` that is not the branch it is running on" | `scripts/plan-claim.ts:346-351` only refuses when `chatLabelFromBranch(branch())` returns a label and it differs from `--mine`. On `main` or another non-chat branch it returns `undefined`, so a `c<hex6>` claim is accepted and written with `branch: "main"` (tested on `master`: `claim --mine c123456` exits 0); `release` then fails because `parsePlanClaim` rejects a chat-shaped label with a non-chat branch. | Make `claim` refuse a chat label when the current branch is not a `freebuff/<chat id>` branch, or say "refuses a `c<hex6>` that disagrees with a `freebuff/<chat id>` branch" and drop "always". |
| 53-54, 66-67 | "a claim always maps to exactly one branch" and "no new claim can be created that is not traceable to a branch" | `--project-holder` allows a plain kebab slug (`kind: project`) with no chat branch; lines 58-60 say so, and `scripts/plan-claim.ts` accepts it (tested: `claim --mine owner-laptop --project-holder` exits 0). On a detached HEAD it records no branch at all. | Say "a chat claim always maps to exactly one branch" and "no new chat claim can be created that is not traceable to a branch" (or "except a project-level holder"). |
| 62 | "The label is 2–24 chars of `a-z`, `0-9`, `-`." | `PLAN_CLAIM_LABEL` is `/^[a-z0-9][a-z0-9-]{1,23}$/`: the first character must be a letter or digit, so a leading dash is refused. | Add "and must start with a letter or digit." |
| 85-87 | "decisions live in the single file `docs/decisions/decisions.json`" | `docs/decisions/` also holds four ADR markdown files (`0001-destructive-restore.md` through `0004-defer-history-rewrite.md`); `docs/README.md:580-591` lists them under "Decisions (ADRs)" and says the ledger is seeded from them. | Say "the decision ledger lives in the single file `docs/decisions/decisions.json`; the four prose ADRs remain beside it." |
| 20 | "The commands themselves: `npm run plans:claim -- claim\|touch\|release\|reconcile --plan workorder-<topic> --mine <label>`" | The CLI also has `list` (and defaults to it); `scripts/plan-claim.ts` supports `list`, and `docs/plans/claims/README.md` documents `npm run plans:claim -- list`. | Add `list` to the command list or say "the claim-lifecycle commands". |

### Fix status

- **Lines 54-55 — fixed in `1f3c19ec6`:** the page now says `plans:claim` accepts the label, the six hex or the 32-hex id (the older spelling), and that a full 24-hex chat id is not accepted as `--mine` and fails; the stale "full 32-hex id" wording is gone.
- **Lines 53-56 — fixed in `1f3c19ec6`:** the page now states that the `c<hex6>` refusal applies on a `freebuff/<chat id>` branch, and that on any other branch the check is skipped and the current branch name is recorded, so `release` then rejects the claim. Marked as a script gap; the script was not changed.
- **Lines 53-54, 66-67 — fixed in `1f3c19ec6`:** the page now says a chat claim maps to exactly one branch and no new chat claim can be created that is not traceable to a branch, with a project-level holder as the exception.
- **Line 62 — fixed in `1f3c19ec6`:** the label rule now says the label must start with a letter or digit.
- **Lines 85-87 — fixed in `1f3c19ec6`:** the page now says the decision ledger lives in `docs/decisions/decisions.json`, with the four ADR markdown files beside it.
- **Line 20 — fixed in `1f3c19ec6`:** the command list now includes `npm run plans:claim -- list`.

### What matched

- **All named paths exist:** `docs/agent/rules/WORK_ORDER_PROTOCOL.md`, `AGENTS.md`, `docs/decisions/decisions.json`, `scripts/post-git-merge.sh`, `docs/plans/claims/README.md`, `scripts/plan-claim.ts`, `scripts/plans-sync.ts`, `scripts/verify-plans.ts` and `src/domain/planClaims.ts`. The links to `WORK_ORDER_PROTOCOL.md#startup-check-incomplete-plan--work-notice` and `AGENTS.md#8-turn-end-handoff-line-required` resolve.
- **Claim, touch, release and reconcile commands work on a chat branch:** in a temporary git repo on `freebuff/24f845e9c2bb266b34a7ce70`, `claim` with a 6-hex id, a 32-hex id and a `--project-holder` slug all exit 0; `touch` refreshes the child and its parent; `release` on a parent with a child fails without `--with-children` and releases the pair with it; `release` on a claim whose plan file is gone exits 0 and says the file was already gone; a legacy slug renewal records `kind: legacy`; `reconcile --plan ... --mine ...` exits 0; `list` exits 0.
- **Quiet, adoption and refusal rules match:** `PLAN_CLAIM_QUIET_HOURS = 8`; `resolveClaim` adopts a quiet claim and refuses a live one; `planClaimExpiryHours` warns inside the final 2 hours; `verify:plans` prints `EXPIRING` and `QUIET` lines. Current output is `PLANS mine=none claimed=0 quiet=1 open=17`, with `android-sign-in-return` quiet at 50h and `windows-installer` reported as `WORKED-UNCLAIMED` (edited 5h ago, no claim).
- **Parent and child rules match:** `--parent` claims or re-affirms the parent; `touch` on the child refreshes the parent; `release` on a parent with children needs `--with-children`; `verify:plans` fails a child whose parent is unclaimed, held by another label or finished, and reports a quiet parent on `QUIET-PARENT` instead of failing it. `reconcile` copies a live child's heartbeat onto a quiet parent.
- **Legacy labels match:** `verify:plans` prints `LEGACY-LABEL` for a pre-rule slug claim instead of failing it; `claim` renewal records `kind: legacy`; `release` and `touch` accept the slug as `--mine`.
- **`verify:plans` ownership matches:** it fails on a malformed label, a chat label that disagrees with its claim's branch, a `claimed_by:` with no claim file, a marker and claim naming different chats, a claim whose plan is finished or gone, a claim on a file with no open steps, and a child whose parent is unclaimed, held by another label or finished.
- **`post-git-merge.sh` runs reconcile:** the script runs `npx tsx scripts/plan-claim.ts reconcile` after every merge.
- **`verify:decisions` reads the ledger directly:** `npm run verify:decisions` PASS — 108 decision(s) valid; every active gated invariant holds on disk.
- **`plans:sync` works as written:** `npm run plans:sync` PASS on a current tree; it warns that the `android-sign-in-return` claim was taken on `39b63b5`, 1615 commits behind `origin/main`; `--allow-unlanded` is accepted. The page does not name the `plans:sync` command or its flags; the sync rule lives in `WORK_ORDER_PROTOCOL.md` and `AGENTS.md` §8.
- **Current plan files match the naming rules:** 17 open plans (6 legacy `handoff-*` files in `scripts/legacy-plan-files.json` and 11 `workorder-*` files), one claim file `docs/plans/claims/workorder-android-sign-in-return.json`, and its `claimed_by: c24f845` marker. No `plan-*` file exists now, but `PLAN_FILE` and `PLAN_NAME` still accept the legacy prefix.
- **AGENTS §8 and WORK_ORDER_PROTOCOL match the pointers:** `AGENTS.md` §8 gives the claim/touch/release command, the 8-hour window and `--force`; `WORK_ORDER_PROTOCOL.md` Startup Check gives the `PLANS:` line, claim/touch/release, sync at block boundaries and landing.

### Wording note

- `docs/plans/claims/README.md` says a child whose parent is quiet fails `verify:plans`; the code and `PLAN_LIFECYCLE.md` report a quiet parent on `QUIET-PARENT` instead. The rule page matches the code; the claims README is the stale page.

### Commands run

- `npm run rules:load` — PASS.
- `npm run verify:plans` — PASS; `PLANS mine=none claimed=0 quiet=1 open=17`.
- `npm run plans:claim -- list` — PASS; 17 open plan(s), 1 claim (quiet).
- `npm run plans:sync` — PASS on a current tree; warns the `android-sign-in-return` claim base is stale.
- `npm run verify:decisions` — PASS; 108 decision(s) valid.
- Temporary git-repo tests of `claim`, `touch`, `release`, `reconcile`, `list`, `--parent`, `--with-children`, `--project-holder`, orphan release and legacy renewal; 24-hex `--mine` fails; `claim` on `master` with `c123456` succeeds and writes a claim that `release` then rejects.
- `npm run audit:docs -- --check` — PASS; 4586 files scanned, 70 README(s), 0 finding(s).
- `npm run verify:agent-doc-links` — PASS; 3186 links across 464 files, 216 fragments.
- `git diff --check` — clean.

## PART 2 — FOR AI / DEVELOPERS

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-10 | SPDX, title, intro | match |
| 14-18 | move note, pointers to `WORK_ORDER_PROTOCOL.md` and `AGENTS.md` §8, links | match |
| 20-21 | command list, legacy file names | break at 20 (`list` omitted); rest matches |
| 25-28 | 8-hour quiet, adoption, live refusal, `EXPIRING` | match |
| 30-33 | `PLANS:` counts, quiet marker | match |
| 37-49 | parent/child claims, quiet parent | match |
| 53-56 | labels, 24/32-hex, branch refusal | breaks at 54-55 (24-hex), 55-56 (non-chat branch), 53-54 (project-holder traceability) |
| 58-60 | project holder | match |
| 62 | label grammar | break (leading dash) |
| 64-68 | legacy labels, orphan release | break at 66-67 (no new claim traceable) |
| 72-75 | `verify:plans` ownership | match |
| 77-81 | reconcile, `post-git-merge.sh`, heartbeat | match |
| 85-87 | decision ledger | break (four ADRs) |
| 91-104 | claim/touch/release lifecycle, `Cleared: <file>` | match |

**Break details.**

1. **Lines 54-55 — the full chat id is 24 hex, not 32.** `src/domain/planClaims.ts:44-46` says Freebuff chat ids are 24 hex and every live `freebuff/` branch carries 24; 32 is the older spelling. `normaliseMine` in `scripts/plan-claim.ts:302-306` handles only 32-hex and 6-hex. Tested: `claim --mine 24f845e9c2bb266b34a7ce70` exits 1 with `--mine must be c<first six hex of the chat id>...`; the 32-hex form and the 6-hex form both exit 0. Say "full 24- or 32-hex id" and make `normaliseMine` accept 24-hex, or say "full 32-hex id (older spelling)" and note that 24-hex is not accepted.
2. **Lines 53-56 — the branch refusal is skipped on non-chat branches.** `scripts/plan-claim.ts:346-351` guards with `if (expected && expected !== mine)`, and `chatLabelFromBranch` returns `undefined` for `main`, `master` or any non-`freebuff/<chat id>` branch. Tested on `master`: `claim --plan workorder-sample --mine c123456` exits 0 and writes `branch: "master"`; the next `release` fails because `parsePlanClaim` rejects a chat-shaped label with a non-chat branch. Make `claim` refuse a chat label when the current branch is not a `freebuff/<chat id>` branch, or say "refuses a `c<hex6>` that disagrees with a `freebuff/<chat id>` branch" and drop "always".
3. **Lines 53-54 and 66-67 — project-level holders are the exception to branch traceability.** `--project-holder` allows a plain kebab slug (`kind: project`) with no chat branch; lines 58-60 say so, and `scripts/plan-claim.ts` accepts it (tested: `claim --mine owner-laptop --project-holder` exits 0). On a detached HEAD the claim records no branch at all. Say "a chat claim always maps to exactly one branch" and "no new chat claim can be created that is not traceable to a branch" (or "except a project-level holder").
4. **Line 62 — the label must start with a letter or digit.** `PLAN_CLAIM_LABEL` is `/^[a-z0-9][a-z0-9-]{1,23}$/`; a leading dash is refused. Add "and must start with a letter or digit."
5. **Lines 85-87 — four ADRs remain beside the ledger.** `docs/decisions/` holds `0001-destructive-restore.md`, `0002-platform-depth-gates.md`, `0003-retire-pre-rename-storage-names.md` and `0004-defer-history-rewrite.md`; `docs/README.md:580-591` lists them under "Decisions (ADRs)" and says the ledger is seeded from them. Say "the decision ledger lives in the single file `docs/decisions/decisions.json`; the four prose ADRs remain beside it."
6. **Line 20 — `list` is missing from "the commands themselves".** `scripts/plan-claim.ts` supports `list` (and defaults to it), and `docs/plans/claims/README.md` documents `npm run plans:claim -- list`. Add `list` to the command list or say "the claim-lifecycle commands".

**Checks.** `npm run audit:docs -- --check` PASS (4586 files, 70 READMEs, 0 findings); `npm run verify:agent-doc-links` PASS (3186 links, 464 files, 216 fragments); `git diff --check` clean. The rule page fixes are in `1f3c19ec6`; docs only; no code, copy, gate, decision row or verdict changed.
