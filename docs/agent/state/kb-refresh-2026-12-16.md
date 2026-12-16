SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — knowledge base refresh (2026-12-16)

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

- **Chat and plan:** this chat on branch `freebuff/4effa6a4f8f0f4203f608929`; direct docs job, no
  plan file and no claim.
- **What is done:** reconciled the knowledge base and the load-bearing docs with the tree as it
  stands on 2026-12-16: fixed stale counts and dead paths in the lessons log, archive index, README
  rows and knowledge chapters; regenerated `KNOWLEDGE_BASE.md` and the generated reading map; folded
  in the morning facts (`AskKim/buffy` living docs, `AskKim/Misc` `todo/` pads and weekly recovery
  logs, free-time pages, the rules:load fallback and Casey's two shared rules); one `bo` wire entry
  and this state page.
- **What is in flight:** branch `freebuff/4effa6a4f8f0f4203f608929` merged fresh `origin/main`
  `75aa2570c` after a first queue attempt (`queue-1797438636762-bfe9dd1`) was quarantined on conflicts
  in `docs/README.md` and `docs/agent/MEMORY_JOGGER.md`. Those conflicts are resolved, but the branch
  is pushed and held from re-queue because the newest `origin/main` tip `cf41fdc38` had checks still
  running (not all successful) when the work was ready.
- **What waits on whom:** landing waits on a newest `origin/main` tip whose checks are all successful.
  Nothing waits on Kim. The daily-limit findings page exists only on the unlanded branch
  `docs/daily-model-limit-2026-12-16` (`8940c4225`), and no quarantine findings page exists yet on
  `main` or on any remote branch; both were left alone rather than copied or invented.
- **Files touched:** `KNOWLEDGE_BASE.md`, `scripts/knowledge-base.ts`, six chapters under
  `docs/knowledge/`, `docs/README.md`, `docs/agent/MEMORY_JOGGER.md`, `docs/agent/README.md`,
  `docs/agent/rules/AGENT_READING_MAP.md`, `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`,
  `docs/agent/rules/START_FAST.md`, `docs/agent/rules/WORKING_TOGETHER.md`,
  `docs/agent/state/lessons-enforced-2026-12-16.md`, `docs/agent/team/CHANNEL.md`,
  `docs/agent/team/MISC_BRIDGE.md`, `docs/agent/team/README.md`, `docs/archive/README.md`,
  `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`, this page, `docs/agent/team/LANDED.md`,
  `docs/agent/team/wire/bo.md` and `docs/agent/team/wire/INDEX.md`.
- **Next exact step:** when the newest `origin/main` tip's checks are all successful, merge
  `origin/main`, run the checks, queue through the Merge Train and report the landed tip.

## PART 2 — FOR AI / DEVELOPERS

**Branch and base.** `freebuff/4effa6a4f8f0f4203f608929`, based on fresh `origin/main` fetched
2026-12-16 and merged fresh `origin/main` `75aa2570c`. The docs repo rename to `AskKim/buffy` is in
commit `a1df5e1c0`. The first queue attempt (`queue-1797438636762-bfe9dd1`) was quarantined on
conflicts in `docs/README.md` and `docs/agent/MEMORY_JOGGER.md`; those conflicts are resolved on
this merged tree, and the branch is pushed and held from re-queue because the newest `origin/main`
tip `cf41fdc38` had checks still running when the work was ready. No plan file and no claim; direct
docs job.

**Measured facts used for the edits (all on this tree).**

- Routes: the `ROUTES` map and `ROUTE_VIEWS` in `src/components/routes/index.tsx` each hold 25
  entries (`home`, `dashboard`, `herd`, `bench`, `breeding`, `growth`, `genetics`, `tasks`, `shows`,
  `calendar`, `pedigree`, `feed`, `economics`, `crm`, `reports`, `memo`, `journal`, `judge`,
  `importExport`, `settings`, `development`, `prompts`, `suggestions`, `admin`, `workflows`); the
  generated route table has 25 rows. Chapters 01, 02 and 09 no longer say twenty routes; chapter 02
  says 25 route views.
- Store contract: `src/hooks/__tests__/storeContract.keys.json` holds 207 keys; chapters 02, 07 and
  08 now say 207 frozen keys.
- Deep links: `src/domain/deepLinkRoutes.ts` lists 14 names (`dashboard`, `herd`, `bench`,
  `breeding`, `growth`, `tasks`, `shows`, `pedigree`, `economics`, `reports`, `memo`, `journal`,
  `importExport`, `settings`); chapter 06 now names all 14 and makes no stale emitted-page count.
- Lessons: `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md` has ten lesson sections numbered 1–9
  and 11; lesson 10 and Bea's half (`LESSONS_BEA_2026-12-13.md`) are still absent. The page now says
  ten lessons and no longer points at the deleted `docs/agent/LESSONS_BEA_2026-12-13.md` path. The
  state page `lessons-enforced-2026-12-16.md` has a dated update noting that lesson 11 landed later
  on 2026-12-16.
- Gates: `scripts/gates.json` holds 56 entries. `verify:gates` runs them and passes.
- Schema version: `public/version.json` says `schemaVersion: 6`, and
  `src/domain/models/helpers.ts` has `CURRENT_BACKUP_SCHEMA_VERSION = 6`; chapter 03 was already
  true and was not changed.
- Archive paths: the old `docs/agent/...` paths in `docs/archive/README.md` were changed to their
  current folders (`reports/`, `rules/`, and `state/` where unchanged).
- Rename: every written docs repo path in the touched pages and rows, the state page, the LANDED
  bullet and the existing `bo` wire entry now reads `AskKim/buffy`; no old name remains in tracked
  files.
- Docs hygiene: removed the duplicate `OFF_HOURS.md` row in `docs/README.md`; added the KB state
  page row; updated the `kim/` history note in the two `misc-bridge` rows; updated `MISC_BRIDGE.md`,
  `CHANNEL.md`, `START_AS_A_NEW_ASSISTANT.md`, `START_FAST.md`, `MEMORY_JOGGER.md`,
  `WORKING_TOGETHER.md` and `docs/agent/team/README.md` for `AskKim/buffy`, `AskKim/Misc`
  `todo/` and `logs/`, the free-time pages, the `rules:load` fallback and Casey's shared rules 8–9.
- Generator: `scripts/knowledge-base.ts` changed only in the `vitest` dependency purpose, replacing
  the stale "336 suites" count with "the suite under `src/**/__tests__`". `npm run knowledge:write`
  wrote 1791 lines, 10 chapters and 105 decisions. `npm run regen:agent-config` wrote the one stale
  generated file (`docs/agent/rules/AGENT_READING_MAP.md`) after the KB size changed.

**Checks on the branch tree.** `npm run knowledge:write` and
`npm run verify:knowledge-base` PASS (10 chapters, 27 dependencies, 25 routes and 105 decisions
rendered and synced); `npm run verify:agent-doc-links` PASS; `npm run verify:agent-config` PASS;
`npm run audit:docs -- --check` PASS (0 findings); `npm run verify:gates` PASS; `npm run verify:wire-index`
PASS after `npm run wire:index`. `npm run check:doc-claims` was not required by this brief and was
not run.

**Left alone.** The daily-limit findings page on unlanded branch `docs/daily-model-limit-2026-12-16`
and its row were not copied; no quarantine findings page exists yet; the dated evidence numbers in
chapter 09 (gate counts, coverage, old pass figures) were kept as the pass record except for removing
the stale "twenty routes" phrasing; no doc was moved or restructured; `docs/agent/team/STATE_OF_PLAY.md`
already links the existing `docs/plans/workorder-mvp-transfer-importers-and-photos.yaml`; no app
code, test, prompt, scorecard, deploy file, budget, ceiling, keep-off list, `AskKim/Pedigree` path
or `export/`, `import/`, `upload/`, `old/` file was touched. One `bo` wire entry and one rebuilt wire
index are included.
