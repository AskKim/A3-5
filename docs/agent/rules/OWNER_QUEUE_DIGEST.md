SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Human queue digest: the daily report of rows waiting on Kim

**Last-Edited Timestamp:** 2026-12-25

## PART 1 — FOR HUMANS

`.github/workflows/owner-register-digest.yml` runs every day at 09:27 UTC and by manual dispatch.
It works on the newest `main` and never changes a file.

It does two things:

- runs `npm run verify:human-register` and `npm run owner:queue`;
- writes one rolling GitHub issue labeled `owner-register-digest` with:

  - every open row waiting on Kim, split into hard and soft, with its id and a one-line ask;
  - any row whose evidence file or anchor text no longer matches the tree;
  - any tracked plan that has closed, so its row is stale;
  - a short clean result when both checks pass.

The job is report-only. It never edits the human queue, never pushes to `main` and never opens a pull
request. Closing or rewriting a row is Kim's or Bo's call.

When the issue shows a moved anchor or a closed plan, read the row, update or remove it on a
branch, and land the change through the Merge Train. The health of the human queue is checked against
[`HUMAN_QUEUE.md`](../../../HUMAN_QUEUE.md) at the repo root, the one source of truth for the queue;
`src/domain/humanAttentionRegister.ts` mirrors it for the Admin page and these checks.

**How to run it by hand:** GitHub → Actions → **Owner Register Digest** → **Run workflow** on
`main`. Locally, `npx tsx scripts/owner-register-digest.ts --dry-run` prints the issue body and
changes nothing.

**Rule detail:** [`scripts/owner-register-digest.ts`](../../../scripts/owner-register-digest.ts) and
[`.github/workflows/owner-register-digest.yml`](../../../.github/workflows/owner-register-digest.yml).
State page: `AskKim/buffy` `agent/archive/state/owner-register-digest-2026-12-17.md`.

## PART 2 — FOR AI / DEVELOPERS

- **Workflow:** `.github/workflows/owner-register-digest.yml` (`Owner Register Digest`), cron
  `27 9 * * *` UTC and `workflow_dispatch`. The slot is clear of Nightly Upkeep (`17 9 * * *`),
  Doc Index Check (`53 9 * * *`), Weekly Doc Sweep (`23 2 * * 0`), Repo Operations (`0 2 * * 0`)
  and the failed-branch cleanup (`17 */6 * * *`).
- **Script:** `scripts/owner-register-digest.ts`; `--dry-run` runs both checks and prints the issue
  text without calling `gh`.
- **Reuse:** `verify:human-register` already owns the evidence-path, anchor-text and tracked-plan
  checks, and `owner:queue` already owns the open-row list and tier split. The digest parses their
  output, joins each open row to its one-line `action` ask from `HUMAN_REGISTER_ITEMS`, and
  classifies each verify problem as `drifted-anchor`, `closed-plan` or `other`.
- **Permissions:** the workflow sets `contents: read` at the top and adds `issues: write` on its
  job only. It uses the default `GITHUB_TOKEN` for the rolling issue and needs no secrets. It writes
  no branch and changes no repository file.
- **Issue:** label `owner-register-digest`, title `Owner register liveness digest`, body marker
  `<!-- owner-register-digest -->`. The script searches open issues for
  `owner-register-digest in:body` (not the exact marker), edits the first match's body in place, and
  when none exists creates the label and opens a new issue titled `Owner register liveness digest`
  with the `owner-register-digest` label. Every run updates the issue, clean or not; exit code is 0
  after a normal run.
- **Tests:** `src/domain/__tests__/ownerRegisterDigest.test.ts` covers the clean report, a simulated
  moved evidence anchor, a simulated closed tracked plan, both output parsers, the one-line ask,
  the dry run and a tool error. Tests never touch GitHub or edit the human queue.
- **Never touches:** `HUMAN_QUEUE.md`, the register mirror, prompts, the scorecard, `AskKim/Pedigree`, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, other workflows, or `export/`, `import/`,
  `upload/`, `old/`.
