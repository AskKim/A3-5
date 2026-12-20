SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Remaining work — plans, handoffs and work orders

**Last-Edited Timestamp:** 2026-12-20

## PART 1 — FOR HUMANS

Work orders and plans live in `AskKim/staging` `plans/`. That folder is read-only from A3-5. Handoffs
and work orders are taken from there, not from this page. This page no longer indexes plan files.

Claims and plan files live with the plans in `AskKim/staging` `plans/`. A finished plan is deleted
there in the run that finishes it, with its claim. If anything here disagrees with a plan file, the
plan file wins for the work and this page is the bug — fix the page.

This page is a standing reference, not a plan: it is never claimed, and it holds no `[TODO]` row of
its own.

**What only the owner can do** is not a plan item at all: it lives in
`src/domain/humanAttentionRegister.ts`, the single owner queue with an explicit `hard`/`soft` tier.
§5 is now a pointer to that file. Do not decide an owner row inside a coding run.

**Post-tag handoff recorded 2026-12-17 — `NETWORK-GAIN-LOSS-1-E`:** Bea ruled at 17:02 to keep the offline banner as it is through the tag (boot-locked `src/App.tsx`, no boot-lock exception while the tag is close). The `workorder-after-tag-tidy` plan in `AskKim/staging` (`plans/workorder-after-tag-tidy.yaml`) now carries a `[TODO]` row, now the first work row after its START GATE row, to add the missing plain "No connection" sentence and Retry only if a measured boot check fits the current ceiling (29 boot chunks / 1,213 KiB = 1,242,112 B) without raising it; red-first test and a 390 x 844 offline/online walk. Source: the old `docs/agent/findings/NETWORK_GAIN_LOSS_2026-12-17.md` page was retired on 2026-12-18; the row and ruling live in `AskKim/staging` `plans/workorder-after-tag-tidy.yaml`.

## PART 2 — FOR AI / DEVELOPERS

Work orders and plans live in `AskKim/staging` `plans/` and are read-only from A3-5. Plan state is
kept with the plans there; this page no longer indexes plan files. How to pick one up, in plain
English: **Admin → Agent expectations** (`src/app/adminDocs/AGENT_EXPECTATIONS.md`).

**Landing rules.** The plan's `constraints:` block still binds: the no-gate-weakening rules, the
boot-lock files (`src/main.tsx`, `src/App.tsx`, `index.html` in `src/domain/bootEntryLocks.ts`), and
the live-hosting surfaces (`release`, `release.yml`, `deploy-pages.yml`, the Pages source) are
unchanged by anything here. Every landing passes `npm run verify:gates`, `npm run verify:coverage`,
`npm run build`, `npm run verify:chunks`, and `npm run verify:hidden-omission`, and lands via
`npm run land` (GitHub App Merge Train `queue-* -> main`; direct pushes to `main` are blocked). Log a
`soft`/`rule`/`gated` row in `docs/decisions/decisions.json` (checked by `npm run verify:decisions`)
only when a landing settles a cross-cutting gate or rule — never for routine refactors or feature
slices; prompt text is hand-authored under `prompts/**`, and the launcher's step lists render from
`preflight.manifest.json` via `npm run preflight:gen`.

---

## 1. Holds

Plan holds are tracked with the plans in `AskKim/staging` `plans/`. This page no longer indexes plan files.

## 2. Open plans

Open plans and their rows live in `AskKim/staging` `plans/`. Row-level detail is in the plan file,
never here. Owner-only work is never a `[TODO]`: it is
`[OWNER] <file_path> | owner: <register-row-id> | <what only the owner can do>` in the plan, and the
work itself lives in `src/domain/humanAttentionRegister.ts`.

## 3. Quiet claims

Claim state lives with the plans in `AskKim/staging` `plans/`. This page does not render claims.

---

## 4. Ledger corrections and 2026-12-04 cleanup

1. **`handoff-coverage-close` and its `20b18cc` claim deleted (2026-12-04):** all four rows
   (`pwaUpdateFinalSeams.test.ts`, `pwaInstallDialog.render.test.tsx`, `AskKim/buffy` `archive/agent/COVERAGE_DARK_LINES.md`, and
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
   floor. Every child's table lives in `docs/agent/rules/COVERAGE.md`, and each area's
   remaining targets moved to its successor child (`handoff-coverage-components-2` and the five
   others named in the baseline page). The plan file and the ratchet child were deleted, both claims
   released. Its first successor, `handoff-coverage-components-2`, was then framed, closed and
   deleted on 2026-12-10 (eight more rows; `src/components` 85.31/76.84/78.48 →
   86.05/77.58/80.05), and its own successor `workorder-coverage-components-3` closed eight more
   rows and was deleted on 2026-12-10 (`src/components` 86.77/78.04/80.70 → 88.35/79.50/82.43).
   The store-hooks, storage, domain and app-shell successors also closed on 2026-12-10 (a third
   store-hooks child closed on 2026-12-11), and every child's table lives in
   `docs/agent/rules/COVERAGE.md`.
3. **`handoff-antigravity-structural-debt` completed and deleted (2026-12-05):** all 8 rows landed (`verify-zero-coverage.ts`, silent-catch burn-down from 280 to 3 in boot-locked `src/App.tsx`, `coverage:scripts` shard, widened `verify-a11y-targets.ts` + Android sweep row, TS-7-safe `oxlint` linter, TZ-free `modelsDateParsing.test.ts` + pool benchmark, re-profiled `chunk-budget.json`, and `geneticsEngine.ts`/`models.ts` splits + `count-long-functions.ts` + `pdfExporter.ts`/`universalPedigreeImporter.ts` helper extractions). Previously refreshed on 2026-12-04: dropped the four
   closed/dead rows (Node-26 `verify-sweep-hygiene`, `strictNullChecks` which already has 0 errors under
   TS 7.0.2 defaults, `[DONE] ShellModals.tsx`, and dead `regen:rationales` / `rationales.ts`), updated
   module/catch/budget counts, and replaced direct-landing wording with `npm run land`.
4. **`handoff-calendar-import`, `handoff-v4-engine-extraction`, `handoff-hosted-servers`, and
   `handoff-oauth` updated (2026-12-04):** replaced retired `IMP-*` / `improvementRegistry.ts` /
   `IMPROVEMENTS.md` references with `docs/decisions/decisions.json` (`verify:decisions`),
   `src/domain/bootEntryLocks.ts`, and `npm run land`.
5. **Earlier closed plans (`2026-12-03`):** `handoff-coverage-gaps-9` (`9dbb5a16`),
   `handoff-sweep-red-tip-and-rescan`, `handoff-coverage-gaps-10` (`4b7574df`) and
   `handoff-component-decomposition` (`22d079d6`) are closed and deleted.
   `handoff-antigravity-verify-coverage` (475 files, 4,600 tests) closed and was deleted on 2026-12-04
   in `6ed616b2f`.
6. **`handoff-oauth` was retired into the owner register (2026-12-09):** its two real-account rows
   are now `account-oauth-two-device-proofs` (tier `hard`) in
   `src/domain/humanAttentionRegister.ts`, and the plan file is deleted because every row it carried
   was owner-only. `handoff-v4-engine-extraction` still waits on the alpha.3 release and a licence
   decision, which are register rows `decision-v4-start` and `decision-licence`.
7. **A merge can re-add a deleted plan file.** `4b7574df` was the second deletion of
   `handoff-coverage-gaps-10.yaml` after a sibling merge kept its older side; after a merge, check
   the plans in `AskKim/staging` `plans/`.

---

## 5. Owner-only decisions

There is no owner table here any more. Every human-only item — decisions, accounts, repository
settings, device proofs and the release press — lives in `src/domain/humanAttentionRegister.ts`, the
single owner queue, and each row states `tier: 'hard' | 'soft'`. Read the open rows with
`npm run owner:queue`, or open the Admin **Human attention** page.

---

## 6. Re-verify this page's own claims

```bash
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
- A finished plan is deleted with its claim in `AskKim/staging` in the run that finishes it, landed
  via `npm run land`.

## 8. Queue survey carried here (2026-12-12, 20:57Z)

`QUEUE_SURVEY.md` (`AskKim/buffy` `archive/agent/QUEUE_SURVEY.md`) was a dated snapshot, not a plan: it answered one question — which rows a chat can
take right now — and it quoted a tree (`59e871cb`) that has moved since. Its rows are carried here so
the snapshot can be archived, and the plan files in `AskKim/staging` `plans/` remain the ledger: if a
row below disagrees with its plan file, the plan file wins for the work and this section is the older
reading.

**Its three gate states, as read then:** *post-release* — the plan's `target_release` is
`v0.1.0-alpha.4 or later`, or the owner shut it until alpha.3 is tagged, so it is not free work
whatever the claim state says; *pre-release-gate* — an alpha.3 row that must land before the tag but
cannot start now, because its blocker is an unfinished row in another plan or a decision only the
owner can make; *normal* — an alpha.3 row that could start today.

| Plan | Open rows | Gate | Claim | Owner |
| --- | --- | --- | --- | --- |
| `workorder-header-menu-and-hidden-docs` | 2 (4 done) | normal | live `c963fb8`, 18:36Z | other chat |
| `workorder-onboarding-persistence` | 1 | normal | live `c80cd5d`, 18:09Z | other chat |
| `workorder-prompt11-part-a` | 2 (5 done) | normal | live `c80cd5d`, 17:03Z | other chat |
| `workorder-browser-libs-audit-size-and-c4` | 1 (2 done) | pre-release-gate | free | nobody — J3 needs C1–C3, and C2 is an `[OWNER]` row |
| `workorder-unreachable-screens` | 1 (2 done) | pre-release-gate | free | nobody — U3 is parked until the hidden modules return |
| `handoff-opfs-sahpool-hardening` | 3 (3 done) | post-release | free | nobody — shut by the owner until alpha.3 is tagged |
| `handoff-v4-boot-lock-shims-and-cutover` | 1 (3 done, 2 owner) | post-release | live `cb1bd82`, 17:55Z | other chat |
| `handoff-v4-package-shell-and-gate-split` | 5 (1 done) | post-release | live `cb1bd82`, 18:49Z | other chat |
| `handoff-v4-barrel-and-import-cleanup` | 7 | post-release | free | nobody |
| `handoff-v4-engine-extraction` | 8 (1 done) | post-release | free | nobody — waits on the alpha.3 tag and the licence decision |
| `handoff-v4-post-extraction-launch-readiness` | 7 (1 owner) | post-release | free | nobody |

The survey counted eleven plan files, 38 open rows (21 done, 3 owner), 5 claimed, 0 quiet; no claim
was inside the last two hours of its window, and none had lapsed. Its conclusion, in its own words:
"no row is free, normal gate and worth a breeder's time today" — the five normal rows sat on live
claims, the two free normal plans held one blocked row each, and the rest were post-release.
