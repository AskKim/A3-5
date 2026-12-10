SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Remaining work — every open plan item, its next action and its acceptance

## PART 1 — FOR HUMANS

This page is the queue. `docs/plans/*.yaml` is the ledger — one file per plan, claimed by whichever
chat is working it — and until now no single page answered "what is actually left, who claims it, and
what does done mean". This is that page: every open plan item on `main`, grouped by claim state, each
with the work it names, why it is still open, the next concrete action, the files and commands it
touches, the acceptance criteria that make it done, and any blocker.

It is a standing index, not a plan: it is never claimed, it holds no `[TODO]` row of its own, and
the work it describes lives in the plan files. A plan is the unit of work; this page is the index of
units, so a reader can choose one without opening seven YAML files.

**How to take work.** Read the group you are allowed to take (a *claimed* plan belongs to the chat named
on it), open the plan file, claim it with the command in its `constraints:` block, then work one row
per landing. A finished plan is deleted in the run that finishes it, with its claim, and its line is
removed from this page in the same landing. If a row here disagrees with its plan file, the plan file
wins for the work and this page is the bug — fix the page.

**The three states** (they are the repo's own vocabulary, from [`PLAN_LIFECYCLE.md`](./PLAN_LIFECYCLE.md)):

- **claimed** — a claim file exists and its heartbeat is inside the 8-hour window. Another chat is on it;
  do not take it, do not edit its rows, do not "just fix" a stale number in it.
- **open** (free) — no claim, or a claim whose heartbeat has lapsed. `verify:plans` scores it free and
  `plans:claim -- claim` will adopt it; `WORKED-UNCLAIMED` means it was edited inside the window with
  no claim, so read that plan's recent commits before you re-solve its rows.
- **quiet** — a claim whose heartbeat is older than 8 hours. It appears on its own `QUIET` line, is
  scored free, and is adopted by the next `claim`. (No plan is quiet on the 2026-12-04 tip after
  `handoff-coverage-close` was retired.)

**What only the owner can do** is not a plan item at all: it lives in
`src/domain/humanAttentionRegister.ts`, the single owner queue with an explicit `hard`/`soft` tier.
§5 is now a pointer to that file. Do not decide an owner row inside a coding run.

## PART 2 — FOR AI / DEVELOPERS

**Provenance.** The ledger was refreshed on 2026-12-04 after deleting finished `handoff-coverage-close`
and superseded `handoff-landing-ruleset-verify`, and its counts were re-derived on 2026-12-09 against
the live tree, on 2026-12-10 when `handoff-coverage-post-split` was added, and again on 2026-12-10
when that campaign finished and its plan was deleted together with its ratchet child. `npm run
verify:plans` and `npm run plans:claim -- list` report: **6 open plan files, 40 rows
(34 `[TODO]`/`[WIP]`, 4 `[DONE]`, 2 `[OWNER]`), 0 claimed, 1 quiet**. Re-run the three commands
below before trusting a count; a later tip invalidates the counts, not the commands.

**Re-derive this page's own ledger** (one command each, all cheap):

```bash
npm run verify:plans                      # claimed/open/quiet counts, WORKED-UNCLAIMED, legacy labels
npm run plans:claim -- list               # per-plan state plus heartbeat age
npm run verify:plan-freshness -- --verbose # which open rows quote numbers the tree no longer has
```

**Reading a row.** Each item below is `plan → row`. The plan's `constraints:` block still binds: the
no-gate-weakening rules, the boot-lock files (`src/main.tsx`, `src/App.tsx`, `index.html` in
`src/domain/bootEntryLocks.ts`), and the live-hosting surfaces (`release`, `release.yml`,
`deploy-pages.yml`, the Pages source) are unchanged by anything here. Every landing row in every plan
runs `npm run plans:sync` at block boundaries, passes `npm run verify:gates`, `npm run verify:coverage`,
`npm run build`, `npm run verify:chunks`, and `npm run verify:hidden-omission`, and lands via
`npm run land` (GitHub App Merge Train `queue-* -> main`; direct pushes to `main` are blocked). Log a
`soft`/`rule`/`gated` row in `docs/decisions/decisions.json` (checked by `npm run verify:decisions`)
only when a landing settles a cross-cutting gate or rule — never for routine refactors or feature
slices; prompt text is hand-authored under `prompts/**`, and the launcher's step lists render from
`preflight.manifest.json` via `npm run preflight:gen`.

---

## 1. Holds — none live, one quiet

No plan file carries a live `claimed_by:` on this tip. `plan-show-legs-calendar-split` carries a quiet
claim (`cc2631f`, last heartbeat 9 hours ago), so `verify:plans` scores it free and `claim` will adopt
it; a `touch` would keep that claim alive instead.

## 2. Open plans — free to claim

All **six** `handoff-*/plan-*.yaml` files are open and free to claim. None carries a live claim;
`plan-show-legs-calendar-split` carries a quiet one and is scored free. Counts re-derived on
2026-12-10 after the coverage campaign closed: **6 plans, 40 rows
(34 `[TODO]`/`[WIP]`, 4 `[DONE]`, 2 `[OWNER]`), 0 claimed, 1 quiet**.
Row-level detail lives in the plan file, never here: a plan file wins over a row on this page.

| Plan | Rows open | What it covers | State |
| --- | --- | --- | --- |
| `handoff-opfs-sahpool-hardening` | 6 | Incremental OPFS SQLite driver: writer lease, whole-image snapshot, init that cannot wipe the pool or block boot, syntax floor gate | free |
| `handoff-v4-barrel-and-import-cleanup` | 7 | V4 M2 import, barrel and protocol cleanup so `@engine/*`, `@features/*` and `@utils/*` have no relative leaks before the package shell | free |
| `handoff-v4-package-shell-and-gate-split` | 6 | V4 package shell, exports map, standalone Vitest config, split architecture tests and 13 repointed gate scripts | free |
| `handoff-v4-engine-extraction` | 7 (1 `[DONE]`) | V4 prep sets 1–5, extraction of the framework repo and starter template, post-extraction polish; post-`0.1.0-alpha.3` only | free, release- and owner-gated |
| `handoff-v4-boot-lock-shims-and-cutover` | 4 (2 `[OWNER]`) | Boot-lock shim parity, standalone `engine` repo, atomic submodule cutover and `starter` scaffold; C2 and C5 are `[OWNER]` rows owned by register row `settings-owner-created-repos` | free, owner gate on C2/C5 |
| `plan-show-legs-calendar-split` | 6 (3 `[DONE]`) | Split the show world into judge tools, exhibitor show and leg records, and a calendar that both land on | quiet claim `cc2631f`, scored free |

Two rules decide where a row belongs. Owner-only work is never a `[TODO]`: it is
`[OWNER] <file_path> | owner: <register-row-id> | <what only the owner can do>` in the plan, and the
work itself lives in `src/domain/humanAttentionRegister.ts` (`verify:plans` checks the id exists).
`docs/plans/*.md` files are outside that gate: `verify:plans` reads `handoff-*/plan-*.yaml` only, so
the five `v4-engine-prep-set-*-of-5-*.md` files and `ai-studio-secrets-setup-guide.md` are not
counted above.

## 3. Quiet claims — one on this tip

A quiet claim is a claim whose heartbeat is older than the 8-hour window: the plan is scored free by
`verify:plans` and `claim` will adopt it. On this tip that is `plan-show-legs-calendar-split`
(`cc2631f`, 9 hours).

## 4. Ledger corrections and 2026-12-04 cleanup

1. **`handoff-coverage-close` and its `20b18cc` claim deleted (2026-12-04):** all four rows
   (`pwaUpdateFinalSeams.test.ts`, `pwaInstallDialog.render.test.tsx`, `COVERAGE_DARK_LINES.md`, and
   refreshed `vitest.config.ts` floors) had already landed in `IMP-573` (`pwaUpdateManager.ts` and
   `PWAInstallButton.tsx` both at 100% statements). Deleting both files cleared the stale quiet claim.
2. **`handoff-landing-ruleset-verify` deleted (2026-12-04):** all five rows were superseded by the
   live GitHub App Merge Train (`.github/workflows/land-queue.yml`, `scripts/merge-train.ts`, ruleset
   `28299945` with `askkim-merge-train[bot]` as bypass actor, and `npm run land`).
4. **`handoff-coverage-post-split` completed and deleted (2026-12-10):** all eight rows landed. C1
   repaired the two stale storage assertions, then seven framed children (components, store-hooks,
   storage, domain, app-shell, scripts, ratchet) each recorded before/after numbers and were deleted
   in the run that closed them. The final measurement is statements 89.62 / branches 78.18 /
   functions 85.15 / lines 91.53 over 508 files, up from 88.49 / 77.01 / 83.55 / 90.40, and the
   ratchet raised the domain, components, storage and hooks per-area floors plus the scripts shard
   floor. Every child's table lives in `docs/agent/COVERAGE_POST_SPLIT_BASELINE.md`, and each area's
   remaining targets moved to its successor child (`handoff-coverage-components-2` and the five
   others named in the baseline page). The plan file and the ratchet child were deleted, both claims
   released. Its first successor, `handoff-coverage-components-2`, was then framed, closed and
   deleted on 2026-12-10 (eight more rows; `src/components` 85.31/76.84/78.48 →
   86.05/77.58/80.05), and its own successor `workorder-coverage-components-3` closed eight more
   rows and was deleted on 2026-12-10 (`src/components` 86.77/78.04/80.70 → 88.35/79.50/82.43), so
   the four remaining area successors stay named but unwritten.
3. **`handoff-antigravity-structural-debt` completed and deleted (2026-12-05):** all 8 rows landed (`verify-zero-coverage.ts`, silent-catch burn-down from 280 to 3 in boot-locked `src/App.tsx`, `coverage:scripts` shard, widened `verify-a11y-targets.ts` + Android sweep row, TS-7-safe `oxlint` linter, TZ-free `modelsDateParsing.test.ts` + pool benchmark, re-profiled `chunk-budget.json`, and `geneticsEngine.ts`/`models.ts` splits + `count-long-functions.ts` + `pdfExporter.ts`/`universalPedigreeImporter.ts` helper extractions). Previously refreshed on 2026-12-04: dropped the four
   closed/dead rows (Node-26 `verify-sweep-hygiene`, `strictNullChecks` which already has 0 errors under
   TS 7.0.2 defaults, `[DONE] ShellModals.tsx`, and dead `regen:rationales` / `rationales.ts`), updated
   module/catch/budget counts, and replaced direct-landing wording with `npm run land`.
4. **`handoff-calendar-import`, `handoff-v4-engine-extraction`, `handoff-hosted-servers`, and
   `handoff-oauth` updated (2026-12-04):** replaced retired `IMP-*` / `improvementRegistry.ts` /
   `IMPROVEMENTS.md` references with `docs/decisions/decisions.json` (`verify:decisions`),
   `src/domain/bootEntryLocks.ts`, `npm run plans:claim`, `npm run plans:sync`, and `npm run land`;
   `handoff-v4-engine-extraction` M3 now includes `create` so `verify:plan-freshness` emits zero `ADVICE`.
5. **Earlier closed plans (`2026-12-03`):** `handoff-coverage-gaps-9` (`9dbb5a16`),
   `handoff-sweep-red-tip-and-rescan`, `handoff-coverage-gaps-10` (`4b7574df`),
   `handoff-component-decomposition` (`22d079d6`), and `handoff-antigravity-verify-coverage` (475 files,
   4,600 tests) are closed and deleted.
6. **`handoff-oauth` was retired into the owner register (2026-12-09):** its two real-account rows
   are now `account-oauth-two-device-proofs` (tier `hard`) in
   `src/domain/humanAttentionRegister.ts`, and the plan file is deleted because every row it carried
   was owner-only. `handoff-v4-engine-extraction` still waits on the alpha.3 release and a licence
   decision, which are register rows `decision-v4-start` and `decision-licence`.
7. **A merge can re-add a deleted plan file.** `4b7574df` was the second deletion of
   `handoff-coverage-gaps-10.yaml` after a sibling merge kept its older side; after a merge, check
   `git ls-files docs/plans` before reading the ledger.

`npm run verify:plan-freshness` checks open `[TODO]`/`[WIP]` rows against `scripts/chunk-budget.json`
and verifies named paths.

---

## 5. Owner-only decisions

There is no owner table here any more. Every human-only item — decisions, accounts, repository
settings, device proofs and the release press — lives in `src/domain/humanAttentionRegister.ts`, the
single owner queue, and each row states `tier: 'hard' | 'soft'`. Read the open rows with
`npm run owner:queue`, or open the Admin **Human attention** page.

---

## 6. Re-verify this page's own claims

```bash
npm run verify:plans                       # 7 open / 0 claimed / 1 quiet
npm run plans:claim -- list                # the claims and their ages
npm run verify:plan-freshness              # open rows quoting numbers the tree contradicts
test -e src/domain/models.ts && wc -l src/domain/models.ts src/domain/geneticsEngine.ts
find src -name '*.tsx' | xargs wc -l | awk '$1>2000 && $2!="total"'
```

A path this page names that does not resolve is a stale row here, not a missing feature, unless the row
says it is a creation target (`src/engine/storage/sqliteOpfsVfsAdapter.ts` is one).

## 7. Boundaries that still apply to every item above

- No gate, floor, include list, threshold or allowlist may move to make a row pass; a ratchet may only
  tighten. No `as any`, `@ts-ignore` or `@ts-expect-error`.
- Boot-locked files (`src/main.tsx`, `src/App.tsx`, `index.html`) change only with
  `BOOT_ENTRY_LOCK_CHECKSUMS` regenerated in the same commit via `npm run relock:boot -- --write` — and
  `App.tsx` only when the request or the row names it.
- `release`, `release.yml`, `deploy-pages.yml`, the Pages source and tags stay untouched.
- Never hand-edit a generated file: `npm run regen:agent-config`,
  `npx tsx scripts/list-modules.ts --write`, `npx tsx scripts/verify-inventory.ts --write`,
  `npm run knowledge:write`.
- Settle cross-cutting choices in `docs/decisions/decisions.json` (`npm run verify:decisions`), never
  routine refactors; prompt text is hand-authored under `prompts/**`.
- A finished plan is deleted with its claim in the run that finishes it, and its line here goes with
  it, landed via `npm run land`.
