SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Remaining work fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/state/REMAINING_WORK.md`](../state/REMAINING_WORK.md)
on fresh `origin/main` `defa3c4ca` (`defa3c4cabe3752fc31a3b39983fede9dff7ac02`), fetched at the
start of the read on 2026-12-17 12:20 UTC (06:20 CST). All 236 lines (191 non-blank) were read
word for word. Every claim, path, command, link, quote, count and named commit was checked
against the tree, the 17 plan files, `scripts/remaining-work.ts`, `scripts/verify-plans.ts`,
`scripts/verify-plan-freshness.ts`, `src/domain/planClaims.ts`,
`src/domain/humanAttentionRegister.ts`, `docs/agent/rules/COVERAGE.md`, git history and
`AskKim/buffy`. The source page was not edited; no code or copy changed.

**Result: 9 breaks.**

| Lines | What the page says | What the tree shows | Proposed wording |
| --- | --- | --- | --- |
| 4, 10-12, 58 | Title: "Remaining work — every open plan item, its next action and its acceptance". PART 1 promises each open plan item with "the work it names, why it is still open, the next concrete action, the files and commands it touches, the acceptance criteria that make it done, and any blocker". "**Reading a row.** Each item below is `plan → row`." | The §2 table has one row per open plan: slug, open row count, a one-sentence goal and claim state. It holds no row-level items, next actions, files, commands, acceptance criteria or blocker column. Line 80 says "Row-level detail lives in the plan file, never here." The plan files hold the rows, a `next_action:` field each (17 of 17) and the acceptance text inside the rows. | Title: "Remaining work — every open plan, its open rows and its state". PART 1: "This is that page: every open plan on `main`, grouped by claim state, with its goal and open row count; open the plan file for the rows, their next actions, files, commands, acceptance criteria and blockers." Line 58: "**Reading a row.** Each row below is one plan: its slug, open row count, goal and claim state." |
| 16 | "A plan is the unit of work; this page is the index of units, so a reader can choose one without opening seven YAML files." | `docs/plans/` holds 17 YAML plan files, all 17 open (11 `workorder-*` and 6 `handoff-*`). | "units, so a reader can choose one without opening every YAML plan file." |
| 18-20 | "The counts and the table in §2 are generated from `docs/plans/*.yaml` and the claim files by `npm run plans:index -- --write`"; "Do not hand-edit the generated regions — change the plan file, then regenerate." | `scripts/remaining-work.ts` rewrites two generated regions: the provenance counts block and the queue block, and the queue block holds §1 Holds, §2 Open plans and §3 Quiet claims. The claim state in §1-§3 comes from `docs/plans/claims/*.json`, so a claim change also moves the page. | "The provenance counts and sections 1-3 are generated from `docs/plans/*.yaml` and the claim files by `npm run plans:index -- --write`; `npm run verify:remaining-work` fails when the page and the folder disagree. Do not hand-edit the generated regions — change the plan or claim, then regenerate." |
| 22-24 | "Open the plan file, claim it with the command in its `constraints:` block, then work one row per landing." | Only 2 of the 17 open plans carry `plans:claim -- claim` in their `constraints:` block (`handoff-v4-engine-extraction` and `workorder-coverage-repo-sweep-3`). Eight more carry it only in `next_action:`. Seven carry no claim command anywhere: `workorder-after-tag-tidy`, `workorder-agent-struggle-ledger`, `workorder-android-sign-in-return`, `workorder-browser-libs-audit-size-and-c4`, `workorder-spaghetti-shape-residuals`, `workorder-unreachable-screens` and `workorder-windows-installer`. | "Open the plan file, claim it with `npm run plans:claim -- claim --plan <plan> --mine <label>` (a few plans repeat the command in `constraints:` or `next_action:`), then work one row per landing." |
| 32-36 | "**The three states** (they are the repo's own vocabulary, from [`PLAN_LIFECYCLE.md`](../rules/PLAN_LIFECYCLE.md)): ... **open** (free) — no claim, or a claim whose heartbeat has lapsed. `verify:plans` scores it free and `plans:claim -- claim` will adopt it". | `PLAN_LIFECYCLE.md` says `claimed=` means somebody is on it now, `open=` counts every plan with a step left whether claimed or not, and `quiet=` counts expired claims scored free. `planClaims.ts` has the states free (no marker and no claim), claimed, quiet (expired, scored free), unclaimed, mismatch and orphan-claim. "open (free)" mixes free with quiet and gives open a different meaning. | Use "**free** — no live claim: no claim at all, or a quiet claim scored free (a plan with a step left is *open* whether claimed or not). `verify:plans` scores it free and a `claim` adopts it; `WORKED-UNCLAIMED` means it was edited inside the window with no claim, so read that plan's recent commits before you re-solve its rows." Keep the quiet bullet as "**quiet** — an expired claim whose heartbeat is older than 8 hours. It appears on its own `QUIET` line, is scored free, and is adopted by the next `claim`." |
| 33 | "`verify:plans` scores it free and `plans:claim -- claim` will adopt it" | `npm run plans:claim -- claim` with no arguments exits 1 with `[plans:claim] claim needs --plan <plan-name>, e.g. workorder-<topic>`. `PLAN_LIFECYCLE.md` gives the command as `npm run plans:claim -- claim --plan workorder-<topic> --mine <label>`; bare `plans:claim` is not a defined npm script. | "`verify:plans` scores it free and `npm run plans:claim -- claim --plan <plan> --mine <label>` will adopt it." |
| 105-107 | "`docs/plans/*.md` files are outside that gate: `verify:plans` reads `handoff-*/plan-*.yaml` only, so the five `v4-engine-prep-set-*-of-5-*.md` files and `ai-studio-secrets-setup-guide.md` are not counted above and are not listed in the table." | `scripts/verify-plans.ts` reads top-level files in `docs/plans/` whose names end `.yaml` and start `workorder-`, `handoff-` or `plan-`; it reads no `handoff-*/plan-*.yaml` subtree. `docs/plans/` has 7 top-level `.md` files, and the sentence omits `suggestions-backlog.md`, which is permanent documentation protected from deletion and is not counted or listed either. | "`docs/plans/*.md` files are outside that gate: `verify:plans` reads top-level `docs/plans/*.yaml` only (`workorder-*`, `handoff-*` and legacy `plan-*`), so the five `v4-engine-prep-set-*-of-5-*.md` files, `ai-studio-secrets-setup-guide.md` and `suggestions-backlog.md` are not counted above and are not listed in the table." |
| 135-139 | "Its first successor, `handoff-coverage-components-2`, was then framed, closed and deleted on 2026-12-10 ... and its own successor `workorder-coverage-components-3` closed eight more rows and was deleted on 2026-12-10 ..., so the four remaining area successors stay named but unwritten." | `docs/agent/rules/COVERAGE.md` records the second and third store-hooks children closed on 2026-12-10 and 2026-12-11, and the storage, domain and app-shell children closed on 2026-12-10; its own summary says "the store-hooks, storage, domain and app-shell successors closed later the same day, and each has its own section above." None of the four stays unwritten. | "The store-hooks, storage, domain and app-shell successors also closed on 2026-12-10 (a third store-hooks child closed on 2026-12-11), and every child's table lives in `docs/agent/rules/COVERAGE.md`." |
| 149-152 | "**Earlier closed plans (`2026-12-03`):** `handoff-coverage-gaps-9` (`9dbb5a16`), `handoff-sweep-red-tip-and-rescan`, `handoff-coverage-gaps-10` (`4b7574df`), `handoff-component-decomposition` (`22d079d6`), and `handoff-antigravity-verify-coverage` (475 files, 4,600 tests) are closed and deleted." | The first four closed and were deleted on 2026-12-03. `handoff-antigravity-verify-coverage` was closed and deleted on 2026-12-04 in commit `6ed616b2f`, whose body records "475 files / 4,600 tests" and says it deleted `docs/plans/handoff-antigravity-verify-coverage.yaml`. | "5. **Earlier closed plans (`2026-12-03`):** `handoff-coverage-gaps-9` (`9dbb5a16`), `handoff-sweep-red-tip-and-rescan`, `handoff-coverage-gaps-10` (`4b7574df`) and `handoff-component-decomposition` (`22d079d6`) are closed and deleted. `handoff-antigravity-verify-coverage` (475 files, 4,600 tests) closed and was deleted on 2026-12-04 in `6ed616b2f`." |

### Fix status (2026-12-17)

All 9 breaks are fixed in commit `91e98dc3c`; none is left open. The fix changed only
`docs/agent/state/REMAINING_WORK.md`, the fixed prose in `scripts/remaining-work.ts` and this status
section; no app code, plan YAML file or rules page changed. The generated provenance counts block and
sections 1-3 (including the §2 table and the `docs/plans/*.md` exclusion note) were refreshed with
`npm run plans:index -- --write`; `scripts/remaining-work.ts` owns the fixed prose inside those two
generated regions.

| Break | Lines | Status | Commit |
| --- | --- | --- | --- |
| 1 | 4, 10-12, 58 | fixed | `91e98dc3c` |
| 2 | 16 | fixed | `91e98dc3c` |
| 3 | 18-20 | fixed | `91e98dc3c` |
| 4 | 22-24 | fixed | `91e98dc3c` |
| 5 | 32-36 | fixed | `91e98dc3c` |
| 6 | 33 | fixed | `91e98dc3c` |
| 7 | 105-107 | fixed | `91e98dc3c` |
| 8 | 135-139 | fixed | `91e98dc3c` |
| 9 | 149-152 | fixed | `91e98dc3c` |

### What matched

- Page shape: SPDX header, both PART 1 and PART 2, 236 lines (191 non-blank), and one Markdown
  link, [`PLAN_LIFECYCLE.md`](../rules/PLAN_LIFECYCLE.md), which resolves to an existing page.
- Generated blocks: `npm run plans:index -- --check` and `npm run verify:remaining-work` both
  PASS with 17 open plan files of 17 and an 8h claim window. The provenance counts match the
  files: 17 open plan files, 124 open rows, 74 `[DONE]`, 4 `[OWNER]`, 0 claimed, 1 quiet. The
  §2 table has 17 rows (11 `workorder-*` and 6 `handoff-*`), 16 scored free to claim, and the
  row cells sum to 124 open rows, 74 DONE and 4 OWNER.
- Quiet claim: `docs/plans/claims/workorder-android-sign-in-return.json` names `c24f845`, branch
  `freebuff/24f845e9c2bb266b34a7ce70`, heartbeat `2026-12-15T04:22:43Z` (about 56h old);
  `verify:plans` prints `QUIET android-sign-in-return (c24f845, 56h)` and `plans:claim -- list`
  agrees. `verify:plans` also shows `WORKED-UNCLAIMED unreachable-screens (edited 2h ago)`.
- Commands: every command named in the page exists in `package.json` or `scripts/` and the
  named flags work: `plans:index -- --check`, `verify:remaining-work`, `verify:plans`,
  `plans:claim -- list`, `verify:plan-freshness -- --verbose`, `plans:sync`, `verify:gates`,
  `verify:coverage`, `build`, `verify:chunks`, `verify:hidden-omission`, `land`,
  `verify:decisions`, `preflight:gen`, `owner:queue`, `relock:boot -- --write`,
  `regen:agent-config`, `npx tsx scripts/list-modules.ts --write`,
  `npx tsx scripts/verify-inventory.ts --write` and `knowledge:write`. `verify:plan-freshness`
  PASS on 198 rows in 17 plans (112 chunks, 641 static edges, 0 allowed cycles, boot 29 / 1213
  KiB; test totals compared to 6,973).
- Paths: every named path resolves to a file in the tree, including `PLAN_LIFECYCLE.md`,
  `src/domain/humanAttentionRegister.ts`, `src/domain/bootEntryLocks.ts`, `src/main.tsx`,
  `src/App.tsx`, `index.html`, `.github/workflows/release.yml`, `.github/workflows/deploy-pages.yml`,
  `.github/workflows/land-queue.yml`, `scripts/merge-train.ts`, `scripts/list-modules.ts`,
  `scripts/verify-inventory.ts`, `prompts/preflight/uni/manifest/preflight.manifest.json`,
  `src/app/adminDocs/AGENT_EXPECTATIONS.md`, `docs/agent/rules/COVERAGE.md`,
  `docs/decisions/decisions.json`, `scripts/chunk-budget.json`, `src/domain/models.ts` (25 lines)
  and `src/domain/geneticsEngine.ts` (52 lines). The one missing path,
  `src/engine/storage/sqliteOpfsVfsAdapter.ts`, is the creation target the page names, and
  `docs/plans/handoff-v4-engine-extraction.yaml` row M3 says to create it.
- Plan file fields: all 17 open plans have `goal:`, `status:`, `constraints:` and `next_action:`; the rows state the commands and acceptance text the page says lives in the plans.
- Boot lock: `src/domain/bootEntryLocks.ts` carries `BOOT_ENTRY_LOCK_CHECKSUMS` for exactly
  `src/main.tsx`, `src/App.tsx` and `index.html`; `scripts/relock-boot.ts` accepts `--write`.
- Owner queue: §5 points at `src/domain/humanAttentionRegister.ts`, and `npm run owner:queue`
  works (61 open of 61 rows, 10 hard and 51 soft). The Admin **Human attention** page and the
  Admin **Agent expectations** page exist (`AdminScreen.tsx` and
  `HumanAttentionRegisterPage.tsx`). The named register rows `account-oauth-two-device-proofs`
  (tier `hard`, absorbing both `handoff-oauth` rows), `decision-v4-start` and `decision-licence`
  exist; `handoff-v4-engine-extraction` still waits on the alpha.3 release and the licence
  decision.
- History: `handoff-coverage-close` and `handoff-landing-ruleset-verify` were deleted on
  2026-12-04 in `8e9030b6e`; `handoff-coverage-post-split` was deleted on 2026-12-10 in
  `e9745a18e`; its final measurement 89.62 / 78.18 / 85.15 / 91.53 over 508 files, up from
  88.49 / 77.01 / 83.55 / 90.40, matches the ratchet table in `COVERAGE.md`, as do the
  components-2 pair (85.31 / 76.84 / 78.48 to 86.05 / 77.58 / 80.05) and components-3 pair
  (86.77 / 78.04 / 80.70 to 88.35 / 79.50 / 82.43). `handoff-antigravity-structural-debt` was
  deleted on 2026-12-05 in `bac8acbe2`. `handoff-coverage-gaps-9` closed with `9dbb5a16` (eight
  data-pipeline suites matching its goal) and was retired on 2026-12-03 in `d129260ba`;
  `handoff-sweep-red-tip-and-rescan` was deleted on 2026-12-03 in `7c4dc5c61`;
  `handoff-coverage-gaps-10` was deleted a second time in `4b7574df` on 2026-12-03;
  `handoff-component-decomposition` was deleted on 2026-12-03 in `22d079d6`. `pwaUpdateManager.ts`
  and `PWAInstallButton.tsx` are recorded at 100% statements in `COVERAGE.md`.
- Ruleset and landing: ruleset `28299945` (`Main`) is active with `deletion`, `non_fast_forward`
  and `update` rules; `.github/workflows/land-queue.yml` and `scripts/merge-train.ts` exist; the
  bot `askkim-merge-train[bot]` authors the merge commits on `main`.
- Queue survey: `AskKim/buffy` `archive/agent/QUEUE_SURVEY.md` exists and matches §8's table,
  its totals (11 plan files, 38 open rows, 21 done, 3 owner, 5 claimed, 0 quiet), its base
  `59e871cb` and its quoted conclusion. The claim labels `c963fb8`, `c80cd5d` and `cb1bd82` are
  labels in that archived snapshot, not commit ids.
- Boundaries: the no-gate-weakening rule, boot-lock rule, `release`/`release.yml`/`deploy-pages.yml`
  hold, generation list, decision-ledger rule, prompt path, `preflight.manifest.json` source and
  `npm run preflight:gen` match the tree and the rules pages. `verify:plan-freshness` checks open
  rows against `scripts/chunk-budget.json` and named paths as stated.

### Notes (not counted as breaks)

- §4 items are numbered 1, 2, 4, 3, 5, 6, 7 in the source: item 4
  (`handoff-coverage-post-split`, 2026-12-10) appears before item 3
  (`handoff-antigravity-structural-debt`, 2026-12-05). Markdown renders ordered lists in
  sequence, so the order is a source defect, not a rendered one.
- §4 item 4 says C1 repaired "the two stale storage assertions"; `COVERAGE.md` also records a
  third stale assertion in the same suite and one unrelated red backup-vault test fixed in C1.
- §4 item 3 says the silent-catch burn-down went "from 280 to 3" in `src/App.tsx`; the current
  file has 4 `catch` clauses (lines 147, 174, 316 and 330). The sentence records the
  2026-12-05 landing, so it is history rather than a current count.
- §4 item 2 says ruleset `28299945` has `askkim-merge-train[bot]` as bypass actor. The public
  ruleset response shows the three rules but not the bypass list; `docs/decisions/0004-defer-history-rewrite.md`
  (last changed 2026-12-02) says no bypass actors, while the ruleset was updated on 2026-12-04
  and `askkim-merge-train[bot]` authors the `main` merge commits. Described but not counted as a
  break because the bypass list is not readable from this workspace.
- Lines 162-163 describe `verify:plan-freshness` as checking open rows against the chunk budget
  and named paths; the script also checks DONE-row paths against the plan's first commit and
  compares recorded test totals. The description is partial, not false.
- §8 says the rows are carried here "so the snapshot can be archived"; `AskKim/buffy` already
  holds the copy at `archive/agent/QUEUE_SURVEY.md`, so the purpose is met and the wording is
  not false.
- `docs/plans/suggestions-backlog.md` is protected permanent documentation, not a plan; it is
  the seventh top-level `.md` file the sentence at lines 105-107 leaves out.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `defa3c4cabe3752fc31a3b39983fede9dff7ac02` (`defa3c4ca`),
fetched at the start of the read on 2026-12-17 12:20 UTC (06:20 CST). `docs/agent/state/REMAINING_WORK.md`
is 236 lines (191 non-blank). `docs/plans/` holds 17 `.yaml` plan files, 7 top-level `.md` files,
1 claim JSON file and a `claims/README.md`. Read-only: no source page, code or copy was edited.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `git fetch origin main`, `git rev-parse origin/main` | `defa3c4cabe3752fc31a3b39983fede9dff7ac02` at read start |
| `wc -l` and non-blank count on `REMAINING_WORK.md` | 236 lines, 191 non-blank |
| `npm run plans:index -- --check` | PASS — 17 open plan file(s) of 17, 8h claim window |
| `npm run verify:remaining-work` | PASS — same check |
| `npm run verify:plans` | `PLANS mine=none claimed=0 quiet=1 open=17`; `QUIET android-sign-in-return (c24f845, 56h)`; `WORKED-UNCLAIMED unreachable-screens (edited 2h ago)` |
| `npm run plans:claim -- list` | 17 open plan(s), 1 claim: `workorder-android-sign-in-return c24f845 quiet 56.0h` |
| `npm run verify:plan-freshness -- --verbose` | PASS — 198 rows in 17 plan(s); 112 chunks, 641 static edges, 0 allowed cycles, boot 29 / 1213 KiB; test totals compared to 6,973 in `workorder-coverage-repo-sweep-3.yaml`; no ADVICE lines |
| `npm run plans:claim -- claim` | exit 1 — `[plans:claim] claim needs --plan <plan-name>, e.g. workorder-<topic>` |
| `npm run owner:queue` | exit 0 — 61 open of 61 rows: 10 hard, 51 soft |
| `test -e src/domain/models.ts && wc -l ...` | 25 lines `src/domain/models.ts`, 52 lines `src/domain/geneticsEngine.ts` |
| `find src -name '*.tsx' ... >2000` | one test file, `src/components/__tests__/componentsBindingBacklogResiduals.test.tsx` (2113 lines) |
| Plan-file probes | 17 `.yaml`; 7 top-level `.md`; 2 of 17 have `plans:claim -- claim` in `constraints:`, 8 only in `next_action:`, 7 have no `plans:claim` string |
| `src/domain/bootEntryLocks.ts` | three checksums: `src/main.tsx`, `src/App.tsx`, `index.html` |
| `src/domain/humanAttentionRegister.ts` | `account-oauth-two-device-proofs`, `decision-licence`, `decision-v4-start` present with expected tiers; register rows carry `tier: 'hard'` or `'soft'` |
| Git history probes | deletion commits `8e9030b6e`, `e9745a18e`, `bac8acbe2`, `d129260ba`, `7c4dc5c61`, `4b7574df`, `22d079d6`; `handoff-antigravity-verify-coverage` deleted in `6ed616b2f` on 2026-12-04; `handoff-coverage-post-split` deleted on 2026-12-10 |
| GitHub probes | `AskKim/A3-5` ruleset `28299945` active with `deletion`, `non_fast_forward`, `update`; ruleset `28502785` (`Release`); `AskKim/Pedigree` has branch `release`; buffy `archive/agent/QUEUE_SURVEY.md` and `archive/agent/COVERAGE_POST_SPLIT_BASELINE.md` exist |
| Doc and code reads | `REMAINING_WORK.md`, all 17 `docs/plans/*.yaml`, `docs/plans/suggestions-backlog.md`, `scripts/remaining-work.ts`, `scripts/verify-plans.ts`, `scripts/verify-plan-freshness.ts`, `src/domain/planClaims.ts`, `src/domain/bootEntryLocks.ts`, `docs/agent/rules/PLAN_LIFECYCLE.md`, `docs/agent/rules/COVERAGE.md`, `docs/agent/rules/LANDING.md`, `AGENTS.md`, `docs/decisions/0004-defer-history-rewrite.md`, `docs/decisions/decisions.json` |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-3 | SPDX header and blank | match |
| 4 | Title "every open plan item, its next action and its acceptance" | break: the page lists plans, not plan items, next actions or acceptance |
| 6-12 | PART 1: queue, ledger, claim state, work/why/next action/files/commands/acceptance/blocker | break at 10-12: those row-level fields are in the plan files, not on this page |
| 14-16 | Standing index, never claimed, no `[TODO]`, "seven YAML files" | break at 16: 17 YAML plan files |
| 18-20 | Counts and table in §2 generated, hand-edit warning | break: sections 1-3 and the counts block are generated; claim files also move the page |
| 22-26 | How to take work; claim command in constraints; finished plan deleted; plan file wins | break at 22-23: only 2 of 17 plans carry the claim command in `constraints:`; 24-26 match |
| 28-36 | Three states, free/quiet definitions, `plans:claim -- claim` | breaks: "open (free)" misnames free and quiet; the `plans:claim -- claim` command lacks `--plan` and `--mine`; claimed and quiet rules match otherwise |
| 38-40 | Owner queue pointer and hard/soft tier | match: file, `owner:queue`, tiers exist |
| 42-48 | PART 2 heading, generated provenance counts | match: 17 plans, 124 open, 74 DONE, 4 OWNER, 0 claimed, 1 quiet; Admin **Agent expectations** file exists |
| 50-56 | Re-derive commands | match: all three commands run |
| 58-68 | Reading a row; constraints; boot lock; live hosting; landing commands; decisions; prompts; preflight | break at 58: "Each item below is `plan → row`"; 61-68 match the rules pages and tree (preflight manifest path has a `manifest/` folder) |
| 72-100 | Generated §1 Holds, §2 Open plans and table | match: counts, 17 rows, 11 workorder + 6 handoff, 16 free, quiet row, row sums |
| 102-107 | Owner row rule and `docs/plans/*.md` exclusion | match on owner format and register check; break at 105-107: wrong `handoff-*/plan-*.yaml` glob and missing `suggestions-backlog.md` |
| 109-113 | Quiet claim definition and tip claim | match: `c24f845`, scored free, adopted by claim |
| 117-143 | §4 items 1, 2, 4, 3 | items 1, 2 and 3 claims and files match; item 4 break at 135-139 (four successors already closed); notes on numbering and C1 |
| 144-148 | §4 item 4 (second): calendar/engine/hosted/oauth cleanup; M3 create; zero ADVICE | match: retired references gone from open plan, creation row present, `verify:plan-freshness` shows no ADVICE |
| 149-152 | §4 item 5 earlier closed plans | break: `handoff-antigravity-verify-coverage` closed 2026-12-04, not 2026-12-03 |
| 153-157 | §4 item 6 owner-register retirement and engine blockers | match: ids, tier, deleted plan, register rows |
| 158-160 | §4 item 7 merge re-add and second deletion | match: `4b7574df` message and files |
| 162-163 | `verify:plan-freshness` summary | match as far as it goes; also checks DONE paths and test totals (note) |
| 167-172 | §5 owner-only decisions and Admin page | match: `humanAttentionRegister.ts`, `owner:queue`, Admin **Human attention** |
| 176-188 | §6 re-verify commands and creation-target note | match: commands run; `sqliteOpfsVfsAdapter.ts` is named as a creation target in the engine plan |
| 190-203 | §7 boundaries | match: boot lock, live-hosting surfaces, generators, decision ledger, plan deletion |
| 206-236 | §8 queue survey snapshot | match: archived file, table, totals, labels, base `59e871cb` and quotation; "can be archived" note |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No page edit, code or copy change was made in this read.
