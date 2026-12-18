SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Pedigree Express plan fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/rules/PEDIGREE_EXPRESS_PLAN.md`](../rules/PEDIGREE_EXPRESS_PLAN.md) on fresh
`origin/main` `cac2e592ff4e84f5a05f785c30f9fd47b7fbaba3` (`cac2e592f`), fetched on 2026-12-17. All 56
lines (42 non-blank, 3,068 B) were read word for word; no part was skipped. Every path, file name,
command, gate, state, quoted word and pointer was checked against the current tree. The reusable
fresh-eyes read shape in `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` was read (HTTP 200, 11,422 B).
The page names no bridge repository: neither `AskKim/Misc` nor `AskKim/staging` appears, and it has
no Markdown links. The source page was not edited; docs only. No code or copy changed.

**Result: 0 breaks in the source page. 1 current tree page conflicts with it.**

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 8-11, 39, 54-56 | It is a second, much lighter product; working name was "core pedigree"; "Core copy" / "Pedigree Express" / "mini" / "light" name the second product; "lean" is the AI Studio workaround and is never a name for this product. | The page matches canonical `AGENTS.md:114-118` and `docs/agent/team/RULINGS_2026-12-13.md:54-57`: second, much lighter app; working names core pedigree, Pedigree Express, Mini or Light; "lean" is not this product. But [`docs/specs/LONG_WAY_OFF.md`](../../specs/LONG_WAY_OFF.md) lines 67-74, created by AskKim in `53e9b2193` on 2026-12-14 and linking to this plan, says under "A lean build for old barn devices": "A whittling down of the main app, not a second product. Working name Mini, or Express — never \"core\"." It also calls a second repo part of the trial cost. | Update `docs/specs/LONG_WAY_OFF.md:67-74` to match this page, `AGENTS.md` §5.5 and the 2026-12-13 ruling: a second, much lighter product with working names core copy, Pedigree Express, Mini or Light, and "lean" reserved for the AI Studio workaround. |

### Notes (not counted as breaks)

- **`core` naming rule scope.** Line 9 says the word "core" is largely avoided in code naming. That
  matches `AGENTS.md:66` ("avoided in code and layer names"). `npm run verify:naming` passes, and
  its `verify:engine-name` step passes across 4,776 tracked files, but that gate only checks tracked
  path names (`src/domain/engineNamePolicy.ts:15-18`; `scripts/verify-engine-name.ts:14-16` says it
  reads names, never contents). Code identifiers still carry `core` (`corePhenotypeLoci` at
  `src/domain/genetics/speciesSpecs.ts:76`, `corePath` at `src/storage/ocrEngineAssets.ts:37`,
  `__coreEs2018Shim` at `src/utils/es2018Shims.ts:19`). The gate header also calls `core` "a
  different, lean build", which conflicts with this page's line 35-38 definition of "lean"; the page
  matches `AGENTS.md` and the ruling, so this is a tree-comment/staleness note, not a page break.
- **Owner backstory not verifiable in the tree.** Lines 10-11 ("A name chosen recently fell apart on
  2026-12-12; expect more names") and lines 25, 49 (the quoted phrase "take apart with a fork") have
  no other occurrence in the current tree, team wire, ask pages or commit messages searched. They are
  backstory kept in Kim's own terms, so they could not be checked and are not counted as breaks.
- **"Fully out" wording.** Lines 19 and 45 say the engine is "fully out and settled"; `AGENTS.md:115`
  and the ruling say "engine out and settled". The added "fully" is a stricter restatement, not a
  contradiction.
- **AI Studio cap and workflows.** Lines 35-38 and 54-56 describe the AI Studio workaround. Two AI
  Studio workflows exist: `ai-studio-1-launch-dev-repo.yml` (lean snapshot out) and
  `ai-studio-2-sync-back-pr.yml` (changed runtime files back as a PR on `main`). Workflow 1 sets
  `MAX_FILES: "1000"` and fails at `>= 1000`, so it accepts at most 999 files; the guide and the
  canonical rule call it a 1,000-file cap/limit (`WORKFLOWS_GUIDE.md:98-106`). A third dev-repo
  workflow, `push-to-dev-repo.yml`, refreshes a dev repo with the full `main`, not the lean AI Studio
  round trip. Workflow 1 creates an orphan commit on local branch `lean-tmp` and pushes it to the dev
  repo branch; workflow 2 opens a PR on `main`, with snapshot anchoring for a 3-way merge and a
  warning when the snapshot SHA is missing. The dev repo is an owner-created GitHub repo named by
  `AI_STUDIO_DEV_REPO`; workflow 1 never creates it (`WORKFLOWS_GUIDE.md:96,100`). These details
  match the page's "two workflows" and its "tricky and its own risk" statement; the third workflow
  is not part of the AI Studio lean path.
- **QR module is future work.** Line 23 requires the QR module at MVP because the copy will need it.
  The qr-codes module is hidden and not in the V3 tag; the current share-card QR carries no pedigree
  and opens only a local app address, and owner row `decision-qr-module-scope`
  (`src/domain/humanAttentionRegister.ts:790`) leaves three scope questions open until that module
  is next worked on. The page states a future MVP precondition, not current behavior.
- **Page shape.** The page has no SPDX header and no Last-Edited timestamp. Seven of the rule pages
  also lack an SPDX header, and `npm run audit:docs -- --check` passes; this is a note, not a break.
- **Other current pages.** `docs/PRODUCT_CHARTER.md:20` names Pedigree Mini / Express as a
  lightweight show-side QR/PDF/email companion; this is consistent with the plan. The buffy idea
  page `ideas/the-big-picture-2026-12-16.md:12` calls a leaner version "possible one day; Kim says
  this is up for debate, not decided", which is a horizon note outside this tree, not a contradiction
  of the plan's go/no-go.

### What matched

- **Shape and history.** The page is 56 lines (42 non-blank), blob
  `ccd30edf6c7ccb0c28f9d32ea9ed13241f51a1ab`. It was created as `docs/agent/CORE_COPY_PLAN.md` in
  `ee585ee2b` on 2026-12-13 16:12 UTC, renamed to `docs/agent/PEDIGREE_EXPRESS_PLAN.md` in
  `44a00b6c6` at 16:18 UTC (title changed; body unchanged), and moved to
  `docs/agent/rules/PEDIGREE_EXPRESS_PLAN.md` in `ad82a13d3` on 2026-12-14. `git log --follow` shows
  no later content edit.
- **Preconditions and plan.** Lines 17-31 and 45-53 match `AGENTS.md:114-118` and
  `docs/agent/team/RULINGS_2026-12-13.md:54-57`: five preconditions (engine out and settled, plugins
  settled, modules settled, database settled, main app at MVP including import/export and the QR
  module), then fork and strip, the V5–V6 window, the go/no-go that bins the copy as an accepted
  outcome, and no fixed size, memory or browser floor. The line 47 pointer to `AGENTS.md` §5.5
  resolves at `AGENTS.md:114`.
- **Names and terminology.** Lines 5-11, 35-39 and 54-56 match the ruling and `AGENTS.md:118`:
  working names core pedigree, Pedigree Express, Pedigree Mini, Pedigree Light; the core copy is the
  second product; "lean" is the AI Studio workaround and not a name for it. The title and file name
  use Pedigree Express, and the file name avoids `core` as required by `verify:engine-name`.
- **AI Studio workaround.** `.github/workflows/ai-studio-1-launch-dev-repo.yml` and
  `.github/workflows/ai-studio-2-sync-back-pr.yml` exist and match the out-and-back description;
  `.github/WORKFLOWS_GUIDE.md:98-106` names both as AI Studio (1/2) and (2/2), the 1,000-file cap
  and the dev repo setup. The 3-way snapshot anchor and fallback warning support line 37's risk
  sentence.
- **Handoff plan.** `docs/plans/handoff-v4-engine-extraction.yaml` exists and records
  `DEFER MINI/EXPRESS SPLIT — measure real bundle/runtime memory after QR ships; keep Mini/Express
  out of V4 scope`, which agrees with the page's V5–V6 window and engine precondition.
- **Index rows.** `docs/README.md:434,627` and `docs/agent/README.md:354` already list
  `PEDIGREE_EXPRESS_PLAN.md`, and each row describes the same plan. This read adds one findings row
  to each README and does not change those existing rows.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Read on branch `queue-1797538370051-pedigree-express-plan-fresh-eyes` from fresh
`origin/main` `cac2e592ff4e84f5a05f785c30f9fd47b7fbaba3` (`cac2e592f`), fetched on 2026-12-17. The
source blob stayed `ccd30edf6c7ccb0c28f9d32ea9ed13241f51a1ab`; no later commits touched the page.
The source page was not edited. Only this findings page and one new row in each README changed; no
code, copy, gate, script or other rules page changed.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; binding rule files loaded and receipt refreshed |
| `npm run plans:sync` | PASS at read base `cac2e592f`; 1 live claim, 1 stale (`workorder-android-sign-in-return`) |
| `git fetch origin main` | `origin/main` `cac2e592ff4e84f5a05f785c30f9fd47b7fbaba3`; target blob and README anchors unchanged |
| Work shape fetch | `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md` HTTP 200, 11,422 B |
| Target read | 56 lines / 42 non-blank / 3,068 B; blob `ccd30edf6c7ccb0c28f9d32ea9ed13241f51a1ab`; no Markdown links; no bridge-repo name |
| Source history | Created `ee585ee2b` 2026-12-13 16:12 UTC; rename `44a00b6c6` 16:18 UTC; move `ad82a13d3` 2026-12-14 16:24 UTC |
| Rule and plan probes | `AGENTS.md:66,114-118`; `docs/agent/team/RULINGS_2026-12-13.md:54-57`; `docs/agent/team/wire/bea.md:283-300`; `docs/specs/LONG_WAY_OFF.md:67-74`; `docs/PRODUCT_CHARTER.md:20`; `docs/plans/handoff-v4-engine-extraction.yaml` |
| AI Studio probes | `.github/workflows/ai-studio-1-launch-dev-repo.yml` (`MAX_FILES: "1000"`, `< 1000`, orphan `lean-tmp` push); `.github/workflows/ai-studio-2-sync-back-pr.yml` (PR on `main`, snapshot anchor 3-way merge fallback warning); `.github/workflows/push-to-dev-repo.yml` (full dev-repo refresh); `.github/WORKFLOWS_GUIDE.md:91-106` |
| Naming probes | `npm run verify:naming` PASS (retired-brand gate, cold-store glossary, `verify:engine-name` across 4,776 tracked files); `scripts/verify-engine-name.ts:14-29`; `src/domain/engineNamePolicy.ts:1-68`; `core` identifiers `speciesSpecs.ts:76`, `ocrEngineAssets.ts:37`, `es2018Shims.ts:19` |
| QR probes | `docs/agent/findings/QR_HANDOFF_2026-12-16.md`; `src/domain/humanAttentionRegister.ts:790-796` |
| Standing checks | `npm run audit:docs -- --check` PASS (4,763 files scanned, 71 READMEs, 0 findings); `npm run verify:agent-doc-links` PASS (3,741 links across 583 files, 142 fragments); `git diff --cached --check` clean; results after edits |
| Existing index rows | `docs/README.md:434,627`; `docs/agent/README.md:354`; new findings page plus one row in each README |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1 | Title, Pedigree Express name | match with ruling names and file rename |
| 5-6 | Second, much lighter product; backstory dated 2026-12-13 | match canonical rule and creation date; owner backstory note |
| 8-11 | Working name core pedigree; core avoided in code naming; names floated; name fell apart 2026-12-12 | page matches AGENTS/RULINGS; tree has conflicting `LONG_WAY_OFF.md:67-74`; code-naming scope and backstory noted |
| 13-15 | Reach older devices/browsers with less memory | match ruling and `PRODUCT_CHARTER.md` framing; no contradiction |
| 19-23 | Five preconditions; import/export and QR module for the copy | match AGENTS §5.5 and ruling; QR module future/scope note; "fully" note |
| 25-26 | Copy/fork repo, strip, drive down memory and device/browser requirement | match AGENTS §5.5 and ruling; quote unverified note |
| 28-29 | Go/no-go bins copy as accepted outcome | match AGENTS §5.5 and ruling |
| 31 | V5–V6 window, boundaries vague | match AGENTS §5.5, ruling and V4 handoff deferral |
| 35-39 | Lean is AI Studio workaround; 1,000-file cap; branch/dev repo; two workflows; return risk; Core copy names | matches two AI Studio workflows, guide, workflow 2 anchor/risk; cap threshold, third workflow and dev-repo ownership notes |
| 43-53 | Part 2 checklist; AGENTS §5.5 pointer; no measurement floor; fork/strip; stop rule; window | matches AGENTS §5.5 and ruling; pointer exists at `AGENTS.md:114`; no floor recorded |
| 54-56 | Names and lean exclusion | match ruling and AGENTS §5.5; lean path matches guide/workflows |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No source-page edit, code or copy change.
