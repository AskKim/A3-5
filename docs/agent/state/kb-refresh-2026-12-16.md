SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — knowledge base refresh (2026-12-16)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan:** this chat on branch `freebuff/4effa6a4f8f0f4203f608929`; direct docs job, no
  plan file and no claim.
- **What is done:** reconciled the knowledge base and the load-bearing docs with the tree as it
  stands on 2026-12-16: fixed stale counts and dead paths in the lessons log, archive index, README
  rows and knowledge chapters; regenerated `KNOWLEDGE_BASE.md` and the generated reading map; folded
  in the morning facts (`AskKim/buffy` living docs, `AskKim/Misc` `todo/` pads and weekly recovery
  logs, free-time pages, the rules:load fallback and Casey's two shared rules); one `bo` wire entry
  and this state page.
- **What is landed:** branch `freebuff/4effa6a4f8f0f4203f608929` merged fresh `origin/main`
  `8adb18b61` (auto-merged cleanly after the `docs/README.md` row conflict was resolved keeping both
  sides, and earlier `docs/agent/rules/WORKING_TOGETHER.md` rule conflicts were resolved keeping both
  sides, with main's rule 8 and our rules 9–10, and `MEMORY_JOGGER.md` and `bo.md`/`wire/INDEX.md`
  conflicts resolved the same way) and landed on `main` in merge `f354143f1` (2026-12-16T18:08:02Z)
  through queue `queue-1797444425615-1ed8428`, tip `1ed8428c6`.
- **What waits on whom:** nothing. The branch landed; nothing waits on Kim. The daily-limit findings
  page exists on `main` at `docs/agent/findings/DAILY_MODEL_LIMIT_2026-12-16.md` (added in
  `e5c89457c`), and the quarantine findings page exists on `main` at
  `docs/agent/findings/QUARANTINE_BRANCH_PILE_2026-12-16.md` (added in `299fd49db`); both were left
  alone rather than copied or invented by this job.
- **Files touched:** `KNOWLEDGE_BASE.md`, `scripts/knowledge-base.ts`, six chapters under
  `docs/knowledge/`, `docs/README.md`, `docs/agent/MEMORY_JOGGER.md`, `docs/agent/README.md`,
  `docs/agent/rules/AGENT_READING_MAP.md`, `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`,
  `docs/agent/rules/START_FAST.md`, `docs/agent/rules/WORKING_TOGETHER.md`,
  `docs/agent/state/lessons-enforced-2026-12-16.md`, `docs/agent/team/CHANNEL.md`,
  `docs/agent/team/MISC_BRIDGE.md`, `docs/agent/team/README.md`, `docs/archive/README.md` (since
  moved to `AskKim/buffy` `archive/README.md` in `a2fe26cb8`),
  `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`, this page, `docs/agent/team/LANDED.md` and
  `docs/agent/team/wire/bo.md`. The branch's rebuilt `docs/agent/team/wire/INDEX.md` did not land;
  main's newer index replaced it at the merge.
- **Next exact step:** none. The branch landed in `f354143f1` and is an ancestor of `origin/main`.

## PART 2 — FOR AI / DEVELOPERS

**Branch and base.** `freebuff/4effa6a4f8f0f4203f608929`, based on fresh `origin/main` fetched
2026-12-16 and merged fresh `origin/main` `8adb18b61`. The docs repo rename to `AskKim/buffy` is in
commit `a1df5e1c0`. The first queue attempt (`queue-1797438636762-bfe9dd1`) was quarantined on
conflicts in `docs/README.md` and `docs/agent/MEMORY_JOGGER.md`; those conflicts are resolved on
this merged tree. The branch landed on `main` in merge `f354143f1` (2026-12-16T18:08:02Z; parents
`92bd74f37` and `1ed8428c6`; queue `queue-1797444425615-1ed8428`). No plan file and no claim; direct
docs job.

**Measured facts used for the edits (all on this tree).**

- Routes: the `ROUTES` map and `ROUTE_VIEWS` in `src/components/routes/index.tsx` each hold 27
  entries: the 25 names (`home`, `dashboard`, `herd`, `bench`, `breeding`, `growth`, `genetics`,
  `tasks`, `shows`, `calendar`, `pedigree`, `feed`, `economics`, `crm`, `reports`, `memo`, `journal`,
  `judge`, `importExport`, `settings`, `development`, `prompts`, `suggestions`, `admin`, `workflows`)
  plus `'e-legs'` and `'hider-helper'`. The generated route table still has 25 rows because
  `scripts/knowledge-base.ts` matches unquoted keys (`^\s{2}(\w+):`) and skips quoted keys such as
  `'e-legs'` and `'hider-helper'`. Chapters 01, 02 and 09 no longer say twenty routes; chapter 02
  still says 25 route views.
- Store contract: `src/hooks/__tests__/storeContract.keys.json` holds 207 keys; chapters 02, 07 and
  08 now say 207 frozen keys.
- Deep links: `src/domain/deepLinkRoutes.ts` lists 15 names (`dashboard`, `herd`, `bench`,
  `breeding`, `growth`, `tasks`, `shows`, `e-legs`, `pedigree`, `economics`, `reports`, `memo`,
  `journal`, `importExport`, `settings`); chapter 06 still says 14 deep-linkable names and omits
  `e-legs`.
- Lessons: `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md` has eleven lesson sections numbered
  1–11; lesson 10 is present (restored in `772f177f9` on 2026-12-17) and Bea's half
  (`LESSONS_BEA_2026-12-13.md`) is still absent. The page says eleven lessons (numbered 1–11) and
  no longer points at the deleted `docs/agent/LESSONS_BEA_2026-12-13.md` path. The state page
  `lessons-enforced-2026-12-16.md` has a dated update noting that lesson 11 landed later on
  2026-12-16.
- Gates: `scripts/gates.json` holds 57 entries now; it held 56 entries at the branch and landing
  merge `f354143f1` (the extra entry is `verify:hands-off`). `verify:gates` runs them and passes.
- Schema version: `public/version.json` says `schemaVersion: 6`, and
  `src/domain/models/helpers.ts` has `CURRENT_BACKUP_SCHEMA_VERSION = 6`; chapter 03 was already
  true and was not changed.
- Archive paths: the old `docs/agent/...` paths in `docs/archive/README.md` were changed by the
  2026-12-16 job to their then-current folders (`reports/`, `rules/`, and `state/` where unchanged).
  That file moved on 2026-12-17 to `AskKim/buffy` `archive/README.md` (`a2fe26cb8`; buffy commit
  `d88d2cd38`), which is the current archive map.
- Rename: every written docs repo path in the touched pages and rows, the state page, the LANDED
  bullet and the existing `bo` wire entry now reads `AskKim/buffy`; no old name remains in the
  files this job touched.
- Docs hygiene: removed the duplicate `OFF_HOURS.md` (now `AskKim/buffy` `agent/TOKEN_FREE_WORK.md`) row in `docs/README.md`; added the KB state
  page row; updated the `kim/` history note in the two `misc-bridge` rows; updated `MISC_BRIDGE.md`,
  `CHANNEL.md`, `START_AS_A_NEW_ASSISTANT.md`, `START_FAST.md`, `MEMORY_JOGGER.md`,
  `WORKING_TOGETHER.md` and `docs/agent/team/README.md` for `AskKim/buffy`, `AskKim/Misc`
  `todo/` and `logs/`, the free-time pages, the `rules:load` fallback and Casey's shared rules 9–10.
- Generator: `scripts/knowledge-base.ts` changed only in the `vitest` dependency purpose, replacing
  the stale "336 suites" count with "the suite under `src/**/__tests__`". `npm run knowledge:write`
  wrote 1,791 lines, 10 chapters and 105 decisions on the branch (a branch measurement); current
  `main` holds 1,800 lines and 109 decisions, and landing merge `f354143f1` held 1,790 lines and 108
  decisions. `npm run regen:agent-config` wrote the one stale generated file
  (`docs/agent/rules/AGENT_READING_MAP.md`) after the KB size changed.

**Checks on the branch tree (current `main` now reports 1,800 KB lines and 109 decisions).**
`npm run knowledge:write` and `npm run verify:knowledge-base` PASS (10 chapters, 27 dependencies,
25 routes and 109 decisions rendered and synced); `npm run verify:agent-doc-links` PASS;
`npm run verify:agent-config` PASS;
`npm run audit:docs -- --check` PASS (0 findings); `npm run verify:gates` PASS; `npm run verify:wire-index`
PASS after `npm run wire:index`. `npm run check:doc-claims` was not required by this brief and was
not run.

**Left alone.** The daily-limit findings page (`docs/agent/findings/DAILY_MODEL_LIMIT_2026-12-16.md`,
added in `e5c89457c`) and its row, and the quarantine findings page
(`docs/agent/findings/QUARANTINE_BRANCH_PILE_2026-12-16.md`, added in `299fd49db`), both exist on
`main` and were not copied by this job; the dated evidence numbers in
chapter 09 (gate counts, coverage, old pass figures) were kept as the pass record except for removing
the stale "twenty routes" phrasing; no doc was moved or restructured; `docs/agent/team/STATE_OF_PLAY.md`
already links the existing `docs/plans/workorder-mvp-transfer-importers-and-photos.yaml`; no app
code, test, prompt, scorecard, deploy file, budget, ceiling, keep-off list, `AskKim/Pedigree` path
or `export/`, `import/`, `upload/`, `old/` file was touched. Only the `bo` wire entry landed; the
branch's rebuilt `wire/INDEX.md` was replaced by main's newer index at the merge.
