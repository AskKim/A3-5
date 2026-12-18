SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Start-as-a-new-assistant fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`](../rules/START_AS_A_NEW_ASSISTANT.md)
on fresh `origin/main` `b259edcda` (`b259edcdaa59e148e3293b78596bdb36b07247e2`). All 155 lines (115
non-blank) were read word for word. Each path, file name, command, rule, quote and pointer was
checked against the tree and the pages it names, including the current `AskKim/staging` name; the
`AskKim/buffy` pages it points to were read through GitHub raw. The source page was not edited; docs
only. No code or copy changed.

**Result: 9 breaks. Fix status (2026-12-17): all 9 fixed in `cb940a8bb`; none was moot and none is open.**

| Lines | What the page says | What the tree shows | Proposed wording |
| --- | --- | --- | --- |
| 43-44 | Staged files sit under `staging/<job>/` "with a `MANIFEST.md` naming each file's exact destination in A3-5". | `docs/agent/team/MISC_BRIDGE.md:26-28` says each job is meant to have one `MANIFEST.md`, but `staging/resume-briefs-2026-12-16/` holds only `RESUME.md`, so not every job folder has a manifest. The linked rule names that exception; this page does not. | "under `staging/<job>/`, with a `MANIFEST.md` naming each file's exact destination in A3-5 (one live job folder, `staging/resume-briefs-2026-12-16/`, holds only `RESUME.md` today)" |
| 97 | "On a fresh sandbox that can fail for want of a rules receipt; the fallback sits beside it, `npx tsx scripts/agent-rules.ts --load`, and it writes the same receipt." | `package.json:76` runs `tsx scripts/agent-rules.ts --load`, which needs `tsx` installed. `scripts/agent-rules.ts:21-22,136-144` says a missing receipt is not a failure: `--check` prints `NO RECEIPT` and returns 0, and `--load` writes the receipt (`:100-117`). The failure a fresh sandbox can hit is a missing dependency, not a missing receipt. `scripts/verify-agent-config.ts:837-852` fails a dirty tree with no receipt. The fallback command is right. | "Load the binding rules once per session: `npm run rules:load`. On a fresh sandbox that can fail when `tsx` is not installed; the fallback sits beside it, `npx tsx scripts/agent-rules.ts --load`, and it writes the same receipt." |
| 101 | The "On every poll" list reads `MEMORY_JOGGER.md` first, "then your own wake card under `team/wake/`", then the wire, ask line, state and rulings. | Lines 66-70 of this page say to read both `AskKim/buffy` per-assistant files on the poll after the memory jogger; `docs/agent/MEMORY_JOGGER.md:35` lists them right after the jogger and before the wake card; `docs/agent/team/MISC_BRIDGE.md:36-38` and `docs/agent/rules/WORKING_TOGETHER.md:76-80` say the same. The PART 2 poll list omits them. | "On every poll, read `MEMORY_JOGGER.md` first, then your `AskKim/buffy` per-assistant `memory.md` and `tasks.md`, then your own wake card under `team/wake/`, the wire ..." |
| 125 | "`node docs/agent/memory-map/measure-pedigree-cap.mjs 390 before` reads the pedigree draw cap." | `docs/agent/memory-map/measure-pedigree-cap.mjs:2-9` opens the keeper build, presses 8 Gen then 7 Gen with every Gen 4+ branch expanded, and reads DOM nodes and heap after forced collection. `docs/agent/memory-map/README.md:22` says the same. The seven-generation cap was reverted; eight is the target and five the floor (`docs/agent/findings/MEMORY_MAP.md:161-179`; `docs/agent/team/RULINGS_2026-12-13.md` § *Pedigree drawing depth*). The script measures the two draw depths; it does not read a cap. | "`node docs/agent/memory-map/measure-pedigree-cap.mjs 390 before` measures the 8 Gen and 7 Gen pedigree draw (DOM nodes and heap)." |
| 134 | "Only a decision that is truly Kim's — her taste, her money, a name, a product call — becomes a row in `src/domain/humanAttentionRegister.ts` ..." | `docs/agent/team/OWNERSHIP.md:13` gives Bea final authority on taste-call disagreements after the three-step order; `docs/agent/team/README.md:64-72` says small taste calls stop at Bea and big ones still reach Kim. Taste is not Kim's alone. The `hard`/`soft` tier and `npm run verify:human-register` match `src/domain/humanAttentionRegister.ts:18-26,56-57` and `scripts/gates.json:35`. | "Only a decision that is truly the owner's — her money, a name, a product call, or a taste call that reaches her after the three-step order — becomes a row in `src/domain/humanAttentionRegister.ts`, with a `hard` or `soft` tier, proved by `npm run verify:human-register`." |
| 136 | "A decision row has a `level`, not a `status`." | All 109 rows in `docs/decisions/decisions.json` have both fields: 109 with `level` (`rule`, `gated`, `soft`) and 109 with `status` (`active`, `superseded`); a superseded row carries `supersededBy`. `docs/AGENT_RULES_GENERATED_FILES.md:67-73` says "The field that says how binding a row is is `level`, not `status`" and defines both fields in its table. The page's next sentence also defines `status`. | "**The field that says how binding a decision row is is `level`, not `status`.** `level` is `soft`, `rule` or `gated`; `status` is `active` or `superseded`, and a replaced row names a live row in `supersededBy`." |
| 142 | "`LANDED.md` and the generated index pages are the files everyone writes." | Line 145 of this page says never hand-edit `docs/agent/team/wire/INDEX.md` or `docs/agent/team/ask/INDEX.md`. Both are generated: `docs/agent/team/WIRE_HOWTO.md:43-47` and `docs/agent/team/ASK.md:14-27` say the append commands rebuild the index and it is never hand-edited; `docs/agent/team/CHANNEL.md:24-30,146-150` says the same. | "`LANDED.md` is the file everyone writes; the wire and ask index pages are regenerated by their append commands, never hand-edited." |
| 147 | "Never touch the live repo, the master system prompt, the deploy file pair or the scorecard." | `AGENTS.md:27` says the master prompt must not be deleted, moved or edited without explicit confirmation from the user; `prompts/master_system_prompt.md:19` says the same for explicit instruction in the current prompt; `docs/agent/team/OWNERSHIP.md:19` carries the exception; `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md:100` says live hosting changes need a current request that names them. The absolute "Never" omits both exceptions. | "Never touch the live repo, the deploy file pair or the scorecard unless the current request names it; never edit the master system prompt without explicit confirmation from the user." |
| 153 | "`scripts/chunk-budget.json` (sizes, both directions)" | `docs/agent/rules/MEASURING.md:28-30` says the three directions have separate ceilings in `scripts/chunk-budget.json`: top-level keeper keys, `devPreview.*` and `auditBuild.*`. The file holds `boot`, `devPreview` and `auditBuild` blocks (checked with Node); "both directions" names only keeper and dev preview. `scripts/gates.json` holds 57 gates, all named in the CI workflow files, and `ci.yml:6` states the parity rule. | "`scripts/chunk-budget.json` (sizes for the three directions: keeper, dev preview and all-modules audit build)" |

### Fix status (2026-12-17)

All 9 breaks were re-checked on fresh `origin/main` `fa6d51ea` before editing: all 9 still held, and
none was moot. The source page was changed only in the nine places below, using the proposed wording
in the breaks table. The noted-only RECAP item was left alone; no app code, copy or other rules
pages changed.

| Break at read | Status |
| --- | --- |
| 43-44 staging MANIFEST exception | Fixed in `cb940a8bb12ab605dd891cc037ccc375447f9e14` |
| 97 `rules:load` missing-`tsx` failure | Fixed in `cb940a8bb12ab605dd891cc037ccc375447f9e14` |
| 101 poll list per-assistant files | Fixed in `cb940a8bb12ab605dd891cc037ccc375447f9e14` |
| 125 pedigree draw measurement | Fixed in `cb940a8bb12ab605dd891cc037ccc375447f9e14` |
| 134 taste-call ownership | Fixed in `cb940a8bb12ab605dd891cc037ccc375447f9e14` |
| 136 decision row `level`/`status` | Fixed in `cb940a8bb12ab605dd891cc037ccc375447f9e14` |
| 142 generated index pages | Fixed in `cb940a8bb12ab605dd891cc037ccc375447f9e14` |
| 147 never-touch exceptions | Fixed in `cb940a8bb12ab605dd891cc037ccc375447f9e14` |
| 153 three chunk-budget directions | Fixed in `cb940a8bb12ab605dd891cc037ccc375447f9e14` |

Checks on the fix branch before landing: `npm run audit:docs -- --check` exit 0 (`4703 files scanned,
70 README(s), 0 finding(s)`); `npm run verify:agent-doc-links` exit 0 (`PASS — 3590 Markdown link(s)
across 541 file(s)` and `140 #fragment(s)`); `git diff --check` exit 0, no output.

### What matched

- Header and shape: SPDX header, title `A3-5 — Start here if you are a new assistant`, Last-Edited
  timestamp `2026-12-17`, Part 1 and Part 2 headings and the intro match the docs contract; the file
  was last changed in `e112d5751` on 2026-12-17 14:42:45 UTC (the `AskKim/staging` rename).
- Repo names are current: `AskKim/staging` (renamed 2026-12-17), `AskKim/buffy`, `AskKim/A3-5`,
  `AskKim/Pedigree` and `AskKim/pedigree-private`. The live repo topology matches
  `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md:22-33`: `release` serves the public site and `main`
  is the working branch AI Studio writes. The public cleaning rule and the private-repo rule ("in is
  free, out is her word") match `docs/agent/team/MISC_BRIDGE.md:57-68,138-145`.
- Per-assistant memory and tasks (lines 66-72): `AskKim/buffy` `agent/per-assistant/README.md` exists
  and names `memory.md`, `tasks.md`, the `bo/`, `bea/`, `casey/` folders, read-after-jogger, own-folder
  writes and the word "tasks" as standing files; `docs/agent/state/per-assistant-memory-tasks-2026-12-17.md`
  and `docs/agent/team/MISC_BRIDGE.md:34-38` agree, and the staging `todo/` files are pointers only.
- Recovery logs and to-do pointers (lines 59-72): `docs/agent/team/CHANNEL.md:196-200`,
  `docs/agent/team/MISC_BRIDGE.md:34-42` and `docs/agent/MEMORY_JOGGER.md:43-44` agree on
  `logs/<name>/<YYYY-Www>.md`, one folder each for `bo`, `bea` and `casey`, up to four weekly files,
  append-only, recovery-only, never read on a poll, and `AskKim/staging` `todo/<name>.md` as pointers.
- Team facts (lines 74-89): Kim owns the undoable calls (licence, money, tag, live deploy, large plan
  change); Bea and Bo are the assistants; Casey, Terry, Jamie and Frank work the queue; Bea is senior,
  Bo has less time in the code base, Casey is junior (`docs/agent/team/README.md:62`); the coffee-shop
  and two-round pushback rules match `docs/agent/team/README.md:74-92` and the three-step taste-call
  order at `:64-72`; a coding agent owns one branch, one order, one landing (`OWNERSHIP.md:7-9`).
- Rules load and its fallback (line 97): `npm run rules:load` ran and wrote its receipt at
  `/tmp/pf-rules-receipt.bb26a9e0ec59.json`; `npx tsx scripts/agent-rules.ts --load` is the same
  `--load` mode in `scripts/agent-rules.ts:179-180`, which writes the same receipt.
- Hour marker (line 99) is Bea's quoted rule of 2026-12-16 08:10, word for word in
  `docs/agent/MEMORY_JOGGER.md:45`.
- Wake card, jogger and state pages (lines 101 and 121-122):
  `docs/agent/team/wake/README.md` and `TEMPLATE.md` hold the three single-line fields
  (`Wire mark:`, `Next step:`, `Proof line:`), the label rule and the jogger's one-pointer rule;
  `npm run verify:wake-cards` is in `scripts/gates.json:47`; `REMAINING_WORK.md`, `IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`) and
  `FRIEND_READY_FLOOR.md` exist.
- Reading order items 1-12 (lines 105-116): every named path exists: `AGENT_READING_MAP.md`,
  `ASSISTANT_ROUND.md`, `team/README.md`, `HANDS_OFF.md`, `STATE_OF_PLAY.md`, `OWNERSHIP.md`,
  `DECISIONS.md`, `wire/INDEX.md`, `WIRE_HOWTO.md`, `WIRE.md`, `ASK.md`, `ask/INDEX.md`,
  `CHANNEL.md`, `RULINGS_2026-12-13.md` (the only `RULINGS_*.md` in the tree), `LANDED.md`, plus
  `AskKim/buffy` `agent/CROSS_TALK_FINDINGS.md`. Their descriptions match their contents;
  `RULINGS_2026-12-13.md` is the newest and says newest wins by date; `ASSISTANT_ROUND.md` carries
  both reply shapes and the brief-variety rule; `AGENT_READING_MAP.md` lists the required reading with
  costs and the reply-shape rule; `WIRE.md` is a signpost to `wire/`; `HANDS_OFF.md:3-5` names the
  gate list, chunk budget, merge train and plan files; `CHANNEL.md` covers the three wake ways, the
  `WAKE` subject token, the unbuilt cursor rule and the permission limit.
- Recap rule (line 118): matches `docs/agent/rules/RECAP.md`; `AskKim/buffy`
  `agent/RECAP_TEMPLATE.md` exists (now ten sections with Platform Quick Actions added 2026-12-17;
  `RECAP.md` still says nine - noted below).
- Memory block (lines 120-126): `MEMORY_MAP.md` has the eight steps, data set, top three consumers,
  safe reductions and "where the number stops being a device reading" (`:19-39,113-128,197-207`);
  `memory-map/README.md` describes the generator, seed, measuring script, result files and that
  nothing in the folder is imported, bundled or shipped (`:7-45`); `RESTORE_RETAINERS.md` has the two
  readings, retainers, code paths and the closed restore-payload question (`:7-13,35-44,185-218`);
  `generate.mjs`, `seed.mjs`, `seed-backup.ts`, `measure.mjs` exist and their commands and arguments
  match; `measure.mjs` runs the eight steps on the keeper build at base `/` and writes
  `measure-<width>.json` (`measure.mjs:2-6,210`).
- Lessons log (line 130): `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md` is one of two logs,
  names Bea's log `LESSONS_BEA_2026-12-13.md` as absent from the tree (confirmed by `git ls-files`),
  says the two are merged into one log later, and its history shows lesson 8 replaced (`b0f9071c7`,
  2026-12-16) and lesson 11 added (`eb91dcb0a`, 2026-12-16); it was changed again on 2026-12-17 to
  restore lesson 10 (`772f177f9`).
- Five things (lines 132-138, except breaks 4-6 above): `decisions.json` is the place to look for a
  rule; the claim command form matches `docs/agent/rules/PLAN_LIFECYCLE.md:18-19` and
  `scripts/plan-claim.ts`; the floor-row proof matches `docs/agent/state/FRIEND_READY_FLOOR.md:58-70`
  ("both widths written down" is a shortened form of "with both widths written in the cell and what
  was seen named"); the finding homes exist: `docs/agent/reports/WALK_FINDINGS.md`,
  `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md`, `docs/agent/rules/ARCHITECTURE_PASS.md`,
  `src/domain/humanAttentionRegister.ts`, `docs/plans/workorder-<topic>.yaml` (17 plan files exist,
  12 with the `workorder-` prefix).
- Hard rules (lines 140-151, except breaks 7-8 above): `main` has one writer and the cloud-chat push
  path matches `LANDING.md` Part 2; `RULINGS_2026-12-13.md:62` says merge `main` immediately before
  queueing and add the wire entry in that same merge; the `failed-*` cleanup rule matches
  `scripts/cleanup-failed-branches.ts:9-37,97-98,408-430` and `.github/workflows/cleanup-failed-branches.yml:4-10`
  (24-hour grace period, the two protected names, `git cherry` zero `+` lines); the wire has seven
  author files and the ask line six person files (`docs/agent/team/wire/`, `docs/agent/team/ask/`);
  `wire:append` and `ask:append` accept the stated arguments (`scripts/wire-append.ts`,
  `scripts/ask-append.ts`); `verify:wire`, `verify:wire-index`, `verify:ask` and `verify:ask-index`
  are in `scripts/gates.json:43-46`; the number rule matches `MEASURING.md`; the ceiling, gate,
  hidden-module, field-home and ARBA/GC identity rules match `AGENTS.md`, `HIDE_MODULE.md:46-56`,
  `MODULE_FIELD_HOMES.md:1-33` and `DECISIONS.md:75`; `audit:docs` checks both halves and the
  `docs/README.md` row (`scripts/audit-docs.ts:170-192,241-258`).
- Where the numbers live (line 153): the hidden-boot exemption sentence matches `HIDE_MODULE.md:54-56`
  word for word, `scripts/hidden-boot-allowlist.json` is absent, and
  `scripts/verify-hidden-boot.ts:148-151` reads an absent allowlist as `[]` (no exemptions).

### Notes and what could not be verified

- The page changed while this read was under way. The read started at `f6421636d`; fresh main moved to
  `cff50d4ea` (the `AskKim/staging` rename, including line 41 and `START_FAST.md`) and then to
  `b259edcda` (per-assistant memory and tasks, lines 66-72). The read and all line numbers above are
  against `b259edcda`.
- `AskKim/staging` was not opened directly. Its current name and folder facts were checked against
  the updated pages `MISC_BRIDGE.md`, `CHANNEL.md`, `MEMORY_JOGGER.md` and
  `docs/agent/state/staging-repo-rename-2026-12-17.md`; the `AskKim/buffy` pages were read directly
  through GitHub raw.
- `AskKim/buffy` `agent/RECAP_TEMPLATE.md` now has ten sections and a Platform Quick Actions section
  added 2026-12-17, while `docs/agent/rules/RECAP.md` still says nine sections with no tenth. This
  page only points at the template, so it is noted, not counted as a break here.
- The lesson log was changed again on 2026-12-17 (`772f177f9`, lesson 10 restored between lessons 9
  and 11). The page's sentence about the 2026-12-16 updates is true as written.
- "The deploy file pair" and "the scorecard" are not named by path anywhere in the rules. Live hosting
  names `.github/workflows/deploy-pages.yml`, the deploy steps in `release.yml`, the Pages source,
  custom domain and 404 wiring (`LIVE_HOSTING_AND_TOPOLOGY.md:60-90`); `docs/agent/rules/COVERAGE.md:1140`
  mentions "the scorecard's own tooling" only. The words come from the same never-touch sentence in
  `START_FAST.md:18` and are not counted separately.
- Line 142's "the generated index pages are the files everyone writes" was counted because line 145
  and the tree say the wire and ask index pages are generated and never hand-edited; the merge of a
  wire or ask entry does commit the regenerated index.
- "A page in this folder is the only record that survives" (line 151) was not counted; "this folder"
  is loose (records live under `docs/agent/` and `AskKim/buffy`), and the sentence's meaning matches
  the surrounding rules.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `b259edcdaa59e148e3293b78596bdb36b07247e2` (`b259edcda`), fetched at
the start of the read on 2026-12-17. `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` is 155 lines (115
non-blank), last changed in `e112d5751184a4e2f1f06b48718c32059e090c29` on 2026-12-17 14:42:45 UTC
(the `AskKim/staging` rename); the per-assistant paragraph (lines 66-72) arrived in `b259edcda`'s
merge. Read-only on the source page; docs only; no code, copy, gate or test changed.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt `/tmp/pf-rules-receipt.bb26a9e0ec59.json` |
| `git fetch origin main` | read start `f6421636d`; fresh fetch to `cff50d4ea` (staging rename) and `b259edcda` (per-assistant files); read at `b259edcdaa59e148e3293b78596bdb36b07247e2` |
| `wc -l`, non-blank count, last commit on target | 155 lines, 115 non-blank; `e112d5751` (2026-12-17 14:42:45 UTC); paragraph 66-72 from `b259edcda` |
| `npm run start:here -- --no-gates` | exit 0; printed branch, tree, plans, owner rows, gates, coverage and install numbers |
| Decision schema probe (`node -e` over `docs/decisions/decisions.json`) | 109 rows; 109 with `level`, 109 with `status`; levels `rule`, `gated`, `soft`; statuses `active`, `superseded`; `supersededBy` present on superseded rows |
| Chunk budget probe (`node -e` over `scripts/chunk-budget.json`) | top-level keeper keys plus `devPreview` and `auditBuild` blocks; `MEASURING.md:28` names three directions |
| Gate parity probe (`node -e` over `scripts/gates.json` and CI files) | 57 gates, all 57 named in `.github/workflows/ci.yml` / `ci-reusable.yml`; `ci.yml:6` states parity |
| Hidden-boot allowlist probe | `scripts/hidden-boot-allowlist.json` absent; `scripts/verify-hidden-boot.ts:148-151` falls back to `[]` |
| `AskKim/buffy` raw reads | `agent/per-assistant/README.md` (memory/tasks, folders, poll order, own-folder rule), `agent/RECAP_TEMPLATE.md` (ten sections incl. Platform Quick Actions, 2026-12-17), `agent/CROSS_TALK_FINDINGS.md` present |
| Staging / rename probe | `MISC_BRIDGE.md:26-42`, `CHANNEL.md:196-200`, `MEMORY_JOGGER.md:35-45`, `docs/agent/state/staging-repo-rename-2026-12-17.md`, `docs/agent/state/per-assistant-memory-tasks-2026-12-17.md` |
| Lessons history probe | `b0f9071c7` (replace lesson 8, 2026-12-16), `eb91dcb0a` (add lesson 11, 2026-12-16), `772f177f9` (restore lesson 10, 2026-12-17); `git ls-files` has no `LESSONS_BEA` file |
| `npm run audit:docs -- --check` | run on this branch before landing; results are in the landing report |
| `npm run verify:agent-doc-links` | run on this branch before landing; results are in the landing report |
| `git diff --check` | run on this branch before landing; results are in the landing report |
| Doc and code reads | `START_AS_A_NEW_ASSISTANT.md`, `START_FAST.md`, `START_HERE.md`, `AGENT_READING_MAP.md`, `ASSISTANT_ROUND.md`, `AGENTS.md`, `GEMINI.md`, `prompts/master_system_prompt.md`, `MEMORY_JOGGER.md`, `WORKING_TOGETHER.md`, `MISC_BRIDGE.md`, `MISC_BRIDGE_FRESH_EYES_2026-12-17.md`, `CHANNEL.md`, `WIRE.md`, `WIRE_HOWTO.md`, `ASK.md`, `ask/INDEX.md`, `wire/INDEX.md`, `team/README.md`, `OWNERSHIP.md`, `DECISIONS.md`, `HANDS_OFF.md`, `STATE_OF_PLAY.md`, `RULINGS_2026-12-13.md`, `wake/README.md`, `wake/TEMPLATE.md`, `RECAP.md`, `LESSONS_BUFFY_B_2026-12-13.md`, `FRIEND_READY_FLOOR.md`, `LANDING.md`, `LIVE_HOSTING_AND_TOPOLOGY.md`, `HIDE_MODULE.md`, `MODULE_FIELD_HOMES.md`, `MEASURING.md`, `COVERAGE.md`, `PLAN_LIFECYCLE.md`, `docs/AGENT_RULES_GENERATED_FILES.md`, `docs/decisions/decisions.json`, `docs/agent/findings/MEMORY_MAP.md`, `docs/agent/memory-map/{README.md,RESTORE_RETAINERS.md,measure.mjs,measure-pedigree-cap.mjs,generate.mjs,seed.mjs,seed-backup.ts}`, `scripts/{agent-rules.ts,verify-agent-config.ts,cleanup-failed-branches.ts,verify-hidden-boot.ts,wire-append.ts,ask-append.ts,plan-claim.ts,audit-docs.ts}`, `scripts/{gates.json,chunk-budget.json}`, `package.json`, `.github/workflows/{ci.yml,cleanup-failed-branches.yml}`, `src/domain/humanAttentionRegister.ts` |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-10 | SPDX header, title, intro, `START_HERE.md` and `START_FAST.md` pointers, Last-Edited date | match; `npm run start:here` exits 0; both pages exist |
| 12-39 | two duties, public cleaning rule, private repo `AskKim/pedigree-private` and "in is free, out is her word" | match `MISC_BRIDGE.md`, `CHANNEL.md`, `MEMORY_JOGGER.md`; no tree conflict |
| 41-46 | public staging shelf `AskKim/staging`, `staging/<job>/`, `MANIFEST.md`, merge train, `MISC_BRIDGE.md` | break 1: manifest exception omitted |
| 48-57 | living docs in `AskKim/buffy`, assistant edit right, bridge pointer link | match `MISC_BRIDGE.md:12-21,71-72`; link resolves to `docs/agent/team/MISC_BRIDGE.md` |
| 59-72 | recovery logs, per-assistant `memory.md`/`tasks.md`, staging `todo/` pointers | match `CHANNEL.md:196-200`, `MISC_BRIDGE.md:34-42`, `MEMORY_JOGGER.md:35-44`, `AskKim/buffy` `agent/per-assistant/README.md`, state pages |
| 74-89 | app description, live-adjacent repo, people and roles, ladder, pushback, taste-call, coffee-shop | match `LIVE_HOSTING_AND_TOPOLOGY.md:22-33`, `team/README.md:62-92`, `OWNERSHIP.md:7-13` |
| 91-97 | rules load command and fallback | break 2: missing-dependency failure misdescribed as a missing receipt; both commands exist and `rules:load` passes |
| 99 | hour marker quote | match `MEMORY_JOGGER.md:45` |
| 101 | poll list, wake card shape, jogger pointer rule, `verify:wake-cards`, `WORKING_TOGETHER.md` | break 3: poll list omits per-assistant `memory.md`/`tasks.md`; rest matches `wake/README.md`, `TEMPLATE.md`, `gates.json:47` |
| 103-118 | reading order 1-12, `RULINGS_2026-12-13.md`, recap rule and template | all paths exist and descriptions match; buffy recap template exists (now ten sections; note) |
| 120-126 | memory map, folder README, restore retainers, five commands, figure rule | break 4: `measure-pedigree-cap.mjs` measures 8/7 Gen draw; all other descriptions and commands match |
| 128-130 | app docs list, lessons log history and Bea log absence | all five app docs exist; lessons log facts match (2026-12-17 lesson 10 restore noted) |
| 132-138 | five things: owner rows, claim commands, decision row fields, floor row proof, finding homes | breaks 5 (taste call) and 6 (level/status); the other three match |
| 140-151 | main writer, landing, `failed-*` cleanup, wire/ask roster and commands, number rule, never-touch list, ceilings, modules, identity, docs halves | breaks 7 (generated index pages) and 8 (never-touch exceptions); rest matches `LANDING.md`, `cleanup-failed-branches.ts`, `gates.json`, `HIDE_MODULE.md`, `MODULE_FIELD_HOMES.md`, `DECISIONS.md:75`, `audit-docs.ts` |
| 153 | chunk budget directions, gate list parity, hidden-boot allowlist | break 9: three directions, not two; gates match CI; allowlist absent and treated as no exemptions |
| 155 | closing line | match; general guidance |

**Checks for this findings page.** On this branch before landing: `npm run audit:docs -- --check`
exit 0, `4701 files scanned, 70 README(s), 0 finding(s)`; `npm run verify:agent-doc-links` exit 0,
`PASS — 3584 Markdown link(s) across 539 file(s)` and `140 #fragment(s)`; `git diff --check` exit 0,
no output. No source-page edit, code or copy change.
