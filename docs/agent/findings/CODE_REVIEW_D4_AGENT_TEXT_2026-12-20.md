SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Code review: agent text (D4), 2026-12-20

**Last-Edited Timestamp:** 2026-12-21
**Now:** 2026-12-20 15:14 CST
**Base:** fresh `origin/main` `4708255af`, fetched 2026-12-20.

**State today (2026-12-21):** The three highest-value cuts landed in `31c798705`: the five dated scheduled-job state pages were archived, `PLAN_LIFECYCLE.md`, `REFACTOR_PLAN_WORKSPACE_STORE.md` and `START_HERE.md` were retired or archived, the `docs/plans/` lines in `HANDS_OFF.md` and `platforms/freebuff.md` were fixed, and the `docs/agent/README.md` rows were shortened. The 29 dead path claims were cleared by `4a1348227` (`check:doc-claims` reported 29 before and 0 after). Docs-only; no test pins the edits. Line numbers below stay on the base `4708255af`.

## PART 1 — FOR HUMANS

Read-only fresh-eyes review of chunk D4, the agent text an assistant must read to work in this repo. No page, source, test, workflow, deploy file or other review page was changed; no file was deleted. This page, its two README rows, its `LIVE_DOCS.txt` line and its wire entry are the only additions.

**Scope note.** The brief says about 101 pages and 2.21 MB. At `4708255af` the named trees hold **118 Markdown pages, 2,978,603 bytes (≈744,651 estimated tokens at 4 bytes per token)**:

| Folder | Pages | Bytes |
| --- | ---: | ---: |
| `docs/agent/rules/` | 41 | 624,283 |
| `docs/agent/team/` | 24 | 1,044,554 |
| `docs/agent/state/` text pages | 15 | 196,636 |
| `docs/agent/findings/` text pages | 25 | 946,411 |
| `docs/agent/platforms/` | 8 | 15,006 |
| `docs/agent/` root Markdown | 3 | 58,157 |
| `docs/agent/reports/` (matched by the root glob) | 2 | 93,556 |

The difference from the brief is the two large wire logs (`docs/agent/team/wire/chats.md` 498,032 B and `bo.md` 379,104 B), the 2026-12-20 review pages and the two report pages. `CODE_REVIEW_T2_SCRIPTS_LIB_2026-12-20.md` was **not** on the fetched tip `4708255af`; it landed while the review was open, and the findings stay against `4708255af`, so no T2 item is re-reported and T2 is not counted in the scope totals.

### Counts at the top

| Section | Count |
| --- | --- |
| 1. Boot cost | **73,538 B (≈18,384 tokens)** for the A3-5 path; **133,187 B (≈33,297 tokens)** with the required `AskKim/buffy` pages |
| 2. Repetition | **8 groups** |
| 3. Stale pages | **11 pages or patterns** |
| 4. Pages nothing reads | **0** meet all three tests; **21** are index-only; **1** retired wake card is flagged by the weekly orphan job |
| 5. Broken links inside these pages | **0** broken Markdown links or anchors; **29** dead path claims from `check:doc-claims` (26 in R3/R4 review pages, untouched; 3 in `COVERAGE.md`) — cleared by `4a1348227` (`check:doc-claims` 0 after) |
| 6. Leftovers | **7 items** |

### 1. Boot cost — what a brand-new agent must read, in order

| Step | Page | Bytes | Tokens (B/4) |
| ---: | --- | ---: | ---: |
| 1 | `docs/agent/rules/START_HERE.md` (the page `npm run start:here` points to) | 3,272 | 818 |
| 2 | `AGENTS.md` (auto-loaded; read first) | 22,186 | 5,547 |
| 3 | `prompts/master_system_prompt.md` | 12,672 | 3,168 |
| 4 | `GEMINI.md` | 3,893 | 973 |
| 5 | `FREEBUFF.md` (Freebuff only) | 8,115 | 2,029 |
| 6 | `docs/agent/rules/AGENT_READING_MAP.md` | 9,424 | 2,356 |
| 7 | `docs/agent/MEMORY_JOGGER.md` | 8,496 | 2,124 |
| 8 | `docs/agent/rules/POLL_LIST.md` | 1,928 | 482 |
| 9 | `docs/agent/team/wire/INDEX.md` | 1,947 | 487 |
| 10 | `docs/agent/team/ask/INDEX.md` | 1,605 | 401 |
| | **A3-5 total** | **73,538** | **18,384** |

The pointers also require these `AskKim/buffy` pages: `agent/work-chat-guidance.md` 9,023 B, `agent/chat-with-buffy-guidance.md` 3,166 B, `agent/START_AS_A_NEW_ASSISTANT.md` 30,376 B (read once), `agent/START_FAST.md` 5,500 B (first five minutes) and the four own per-assistant files 11,584 B (casey sample) = **59,649 B (≈14,912 tokens)**. The full path is **133,187 B (≈33,297 tokens)**. Buffy sizes come from the local `AskKim/buffy` clone at `/tmp/buffy-check`; current buffy `main` may differ slightly.

**The single most expensive page in the chunk is `docs/agent/team/wire/chats.md` (498,032 B, ≈124,508 tokens)**, followed by `docs/agent/team/wire/bo.md` (379,104 B, ≈94,776 tokens); neither is on the boot path. On the A3-5 boot path the largest page is `AGENTS.md` (22,186 B, ≈5,547 tokens); with the buffy pages it is `START_AS_A_NEW_ASSISTANT.md` (30,376 B, ≈7,594 tokens). `POLL_LIST.md` item 3 says to read your own wake card, but no live card exists: the only card is the retired example `c4912ab.md`.

### 2. Repetition

Eight groups are in the table: the 14 wire/ask author headers (6,304 B of exact shared lines), the reading map's reply-shape block (861 B, copied from `ASSISTANT_ROUND.md`), `MEMORY_JOGGER.md` restating the poll list and rules, the two scheduled-job rule pages sharing 219 B of exact lines, the verbose `docs/agent/README.md` index rows, the three dated state pages sharing 1,190 B of landing-tail lines, `PLATFORM_RULES_FINDINGS.md` repeating primer facts, and the duplicated `docs/plans/` wording in `HANDS_OFF.md` and `freebuff.md`.

### 3. Stale pages

Pages that teach a path, command or chat name that no longer exists: `PLAN_LIFECYCLE.md` (retired claim commands), `SWEEP_RULED_OUT_AND_PHASES.md` (retired commands and dead paths, held by checks), `COVERAGE.md` (deleted `PWAInstallButton.tsx` and its test), `HANDS_OFF.md` and `platforms/freebuff.md` (`docs/plans/` plan files), `PLATFORM_RULES_FINDINGS.md` (stale character count), `team/wake/c4912ab.md` (retired chat label), and dated state pages with stale counts or moved paths. `docs/plans/` now holds only `suggestions-backlog.md`; `package.json` has no `plans:*`, `verify:plans`, `verify:plan-freshness` or `verify:remaining-work` script. `npm run verify:api-floor` in `OLD_DEVICE_AND_BROWSER_FLOOR.md:211` is a not-yet-built proposal, not a stale command.

### 4. Pages nothing reads

**None meet all three tests.** Every one of the 118 pages has an inbound reference (an index row, a rule page or a check), and `verify:live-docs` requires a `LIVE_DOCS.txt` line for every docs page. **21 pages are index-only** (only README/INDEX/LIVE_DOCS links): 13 are still read by a check (3 platform pages by `regen:agent-config`, 4 ask files by `ask:index`/`verify:ask-index`, 5 wire files by `wire:index`/`verify:wire`, the wake card by `verify:wake-cards`) and are held; 8 are dated evidence with no check reader (7 findings pages and `state/w7-duplicate-helpers-2026-12-19.md`). The weekly orphan job reports one orphan outside this chunk (`docs/archive/agent/PR_REVIEW_27_AND_31.md`) and one retired wake card inside it (`c4912ab.md`).

### 5. Broken links inside these pages

`npm run verify:agent-doc-links` passes: 672 Markdown links across 150 files and 138 `#fragment`s resolve. An independent scan of the 118 pages found 0 dead Markdown link targets; the two odd hits in `PLATFORM_RULES_FINDINGS.md:213,274` are the literal `@[label](...)` example, not links. Dead **backticked repo paths** did exist and are listed in the table: `npm run check:doc-claims` reported 29 claims — 26 in the R3/R4 review pages and 3 in `COVERAGE.md` lines 44 and 92. Commit `4a1348227` cleared them (`check:doc-claims` 29 before, 0 after). Other dead path strings are in `SWEEP_RULED_OUT_AND_PHASES.md`, dated state pages and append-only ask entries.

### 6. Leftovers

Old or superseded pages: `SWEEP_RULED_OUT_AND_PHASES.md` (two 2026-12-03/05 archive pages kept whole, 94,386 B, held by `scripts/merge-integrity.json:14` and `src/domain/humanAttentionRegister.ts:329-332`), `PLATFORM_RULES_FINDINGS.md` (2026-12-04 survey, held by `regen:agent-config`), `PLAN_LIFECYCLE.md` (superseded by the plans queue drop, path held by `docs/decisions/decisions.json` `where` rows), `REFACTOR_PLAN_WORKSPACE_STORE.md` (old plan/status page whose own section says the list is stale), `START_HERE.md` (duplicate start page beside `AGENT_READING_MAP.md`), the five dated 2026-12-16/17 scheduled-job state pages, and the retired example wake card `c4912ab.md`.

## PART 2 — FOR AI / DEVELOPERS

**Method.** Read-only scan of all 118 Markdown pages on `4708255af`. Bytes are `os.path.getsize`; token estimates are bytes divided by 4, stated as estimates. Commands were checked against `package.json`; paths against `os.path.exists`; links with `npm run verify:agent-doc-links` plus a Markdown-link resolver; inbound references over every tracked `.md`, `.ts`, `.tsx`, `.js`, `.mjs`, `.json`, `.yml`, `.yaml` and `.txt` file; duplicates by exact line and sentence matching across the chunk; dead claims with `npm run check:doc-claims`; retired wake cards with `npx tsx scripts/orphan-docs-retired-cards.ts --dry-run`. Savings are the measured byte size of the file or section proposed for removal or trimming; estimates are marked "estimate". Line numbers are at the baseline tip. No fix is applied in this round.

### Optimization table

| Path or pattern | Issue type | Evidence | Size or token saved | Risk | Proposed action |
| --- | --- | --- | --- | --- | --- |
| `docs/agent/state/{nightly-upkeep-2026-12-16,doc-index-check-2026-12-17,weekly-doc-sweep-2026-12-17,orphan-docs-retired-cards-2026-12-17,owner-register-digest-2026-12-17}.md` | Leftover dated state pages; stale paths; repeated landing lines | 5 pages, 27,345 B; their rule pages hold the current specs; `doc-index-check-2026-12-17.md:46-47` names 3 absent pages; 17 shared lines (1,190 B) across 3 pages; no script or test reads them (only README rows, `LIVE_DOCS.txt` and rule links) | 27,345 B ≈6,836 tokens if archived | Medium: 5 rule pages link them as "State page"; README rows and `LIVE_DOCS.txt` lines must move too | Archive to `AskKim/buffy` `agent/archive/state/` after repointing the rule links; keep the records. |
| `docs/agent/rules/{PLAN_LIFECYCLE.md,REFACTOR_PLAN_WORKSPACE_STORE.md,START_HERE.md}` | Stale/superseded pages; duplicate start page | `PLAN_LIFECYCLE.md` 6,576 B teaches retired claim commands (`verify:plans` :44, `plans:claim` :54, `--parent`/`touch`/`release`/`reconcile` :40-48, :93-107); `REFACTOR_PLAN_WORKSPACE_STORE.md` 9,593 B is an old plan/status page and :132 says "the list is stale"; `START_HERE.md` 3,272 B repeats the reading order in `AGENT_READING_MAP.md` §1 and the `start:here` output. Paths held: `PLAN_LIFECYCLE` by `docs/decisions/decisions.json` `where` rows (:229, :240, :1167); `START_HERE` by `scripts/lib/start-here.ts:191` | 19,441 B ≈4,860 tokens (PLAN trim ≈5,800 B; REFACTOR archive 9,593 B; START trim ≈2,500 B) | Medium: keep the two held paths; update `READING_CYCLE.md`, `AGENT_READING_MAP.md`, `WORK_ORDER_PROTOCOL.md` and `ALPHA_3_RELEASE_READINESS.md` links | Keep `PLAN_LIFECYCLE` and `START_HERE` paths as short retired/pointer pages; archive `REFACTOR_PLAN_WORKSPACE_STORE.md` to buffy; fix the `docs/plans/` lines in `HANDS_OFF.md` and `freebuff.md`. |
| `docs/agent/README.md` state and findings tables | Verbose index rows repeat page contents | 93 rows = 32,203 B of the 35,716 B page; state table 8,083 B, findings table 13,905 B; rows repeat full metrics; `audit:docs` and `verify:agent-index` require a row, not its length | Up to ≈17,000 B ≈4,250 tokens if rows become one line (estimate from the 21,988 B of the two tables) | Low–Medium: keep each link and a one-line "what it holds" | Shorten the state and findings rows to one line each; keep the links. |
| `docs/agent/team/{wire,ask}/<author>.md` (14 files) | Repeated boilerplate headers | Exact shared lines total 6,304 B across the 14 files; 36 copies of `- Do not repeat: Nothing.`; each header is 600–900 B; checks need the marker and valid entries only | ≈5,000 B ≈1,250 tokens across the files; ≈700 B ≈175 tokens per poll for the own wire+ask pair | Low | Keep one how-to in `ASK.md` and the wire README; leave one pointer line and the marker in each author file. |
| `docs/agent/rules/PLATFORM_RULES_FINDINGS.md` | Held: repeated primer facts; stale character count | 29,464 B; repeats cap/primer facts in `AGENT_READING_MAP.md` §2/§5; :32 says `AGENTS.md` exceeds the cap at 22,867 characters, actual `wc -m` is 22,066 and :198 says 22,066; held by `scripts/regen-agent-config.ts` (re-measures its tables) and `scripts/check-generated-files.ts` | 0 B by move (held); ≈1,500 B ≈375 tokens by trimming narrative in place | Medium: `regen:agent-config` measures its tables and quoted sizes | Held: do not move; fix the :32 count; trim narrative in place only after `npm run regen:agent-config -- --check`. |
| `docs/agent/MEMORY_JOGGER.md` | Repetition of the poll list and rules | 8,496 B; :18-56 restate `POLL_LIST.md` items and rules already on the named pages; `verify:poll-list` requires only the pointer line | ≈1,400 B ≈350 tokens per poll if the repeated poll-list detail becomes one pointer line (estimate from the repeated pointer bullets) | Medium: standing memory; `verify:poll-list` | Keep one sentence per rule; replace repeated poll-list detail with one pointer line; run `npm run verify:poll-list`. |
| `docs/agent/rules/AGENT_READING_MAP.md:20-29` | Repetition of `ASSISTANT_ROUND.md` | Reply-shape block is 861 B and repeats the `ASSISTANT_ROUND.md` bullets and self-check; the page itself says `ASSISTANT_ROUND.md` wins | 861 B ≈215 tokens per boot | Low | Replace the block with one pointer to `ASSISTANT_ROUND.md`. |
| `docs/agent/team/wake/c4912ab.md` | Leftover retired chat card | Label `c4912ab` is not in `docs/agent/team/wire/chats.md`; `orphan-docs-retired-cards --dry-run` reports 1 retired wake card; `wake/README.md` keeps it as an example; it is the only card in the folder | 341 B ≈85 tokens | Low | Archive to buffy or add an explicit example exemption to the script and README; keep `TEMPLATE.md`. |
| `docs/agent/rules/COVERAGE.md:44,92` | Stale deleted paths | Names deleted `src/components/PWAInstallButton.tsx` and `src/components/__tests__/pwaInstallDialog.render.test.tsx`; `check:doc-claims` reports 3 claims; also old plan paths :1021, :1938 and old source paths :477-478 | ≈300 B ≈75 tokens; clears 3 doc-claims | Low | Mark the rows as deleted or remove the links; keep the history note; run `npm run check:doc-claims`. |
| `docs/agent/state/{ARCHIVE.md,google-oauth-redirect-setup-2026-12-19.md,spaghetti-w2-unused-exports-2026-12-20.md,w7-duplicate-helpers-2026-12-19.md}` | Stale counts and paths in state pages | `ARCHIVE.md:12,22` says 14 state and 9 findings pages remain; actual 15 state and 25 findings `.md`; `google-oauth-redirect-setup-2026-12-19.md:52` names absent `docs/agent/state/android-sign-in-return-2026-12-15.md`; `spaghetti-w2-unused-exports-2026-12-20.md:15,227` and `w7-duplicate-helpers-2026-12-19.md:129` name absent `docs/plans/workorder-spaghetti-shape-residuals.yaml` | ≈300 B ≈75 tokens | Low | Update the counts and mark moved paths as buffy/staging; leave the dated records otherwise. |
| `docs/agent/team/HANDS_OFF.md:3-5,21` | Stale path | Teaches a plan file in `docs/plans/` and holds a row for `docs/plans/` by "plan-files chat, 2026-12-13"; `docs/plans/` holds only `suggestions-backlog.md`; no `plan-files` label in `chats.md` | ≈260 B ≈65 tokens | Low | Remove the stale row and header plan mention; point plan files at `AskKim/staging` `plans/`. |
| `docs/agent/rules/{ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md,WEEKLY_DOC_SWEEP.md}` | Repetition | 5 shared exact lines (219 B); both repeat rolling-issue and opens-PR wording | 219 B ≈55 tokens | Low | Leave the rule pages separate; dedupe one shared sentence only if touched. |
| `docs/agent/platforms/freebuff.md:74` and generated `FREEBUFF.md:69` | Stale path | "do not delete plan files under `docs/plans/`" is stale; only `suggestions-backlog.md` lives there | ≈155 B ≈39 tokens | Low–Medium: `FREEBUFF.md` is generated | Reword to `AskKim/staging` `plans/`; run `npm run regen:agent-config`. |
| `docs/agent/team/ask/{bea.md:45,bo.md:43,47}` | Stale moved paths in append-only ask records | Name `docs/agent/team/RULINGS_2026-12-13.md` and `docs/agent/team/RECAP_TEMPLATE.md`, moved to buffy in Batch 4 | 0 B (append-only history) | Low | Leave the history; do not edit old ask entries. |
| `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md` | Held: stale historical ledger; leftover | 94,386 B; retired commands: `verify:plans` PASS with 18 plans :113, `plans:claim` :268-269, `regen:ledgers` :610, `verify:improvements`/`verify:entries` :622-623, `regen:entries` :788; dead paths :268, :304, :742-745; held by `scripts/merge-integrity.json:14` and `src/domain/humanAttentionRegister.ts:329-332` (`Still open`) | 0 B while held (94,386 B ≈23,596 tokens if the pins ever move) | High if moved | Held: do not move; mark retired commands in place; archive only with the pins and register row. |
| `docs/agent/rules/PLATFORM_RULES_FINDINGS.md:213,274` | Broken-link false positive (info) | Literal `@[label](...)` examples, not links; `verify:agent-doc-links` passes 672 links and 138 fragments across 150 files | 0 B | None | No action; keep the example. |
| Boot path (info) | Boot cost | A3-5 path 73,538 B ≈18,384 tokens; with buffy pages 133,187 B ≈33,297 tokens; largest chunk page `wire/chats.md` 498,032 B ≈124,508 tokens; largest A3-5 boot page `AGENTS.md` 22,186 B ≈5,547 tokens; largest buffy boot page `START_AS_A_NEW_ASSISTANT.md` 30,376 B ≈7,594 tokens | 0 B saved by this review; the `START_HERE` and reply-shape rows save ≈3,361 B ≈840 tokens per boot | Info | Keep the required path; do not add pages to it. |

### Three highest-value cuts

**State today (2026-12-21): all three cuts are fixed by `31c798705`.** The five state pages are archived, the three stale pages are retired or archived, the `docs/plans/` lines are fixed and the README state/findings rows are shortened. Docs-only; no test pins the edits.

1. **Archive the five dated scheduled-job state pages.** `nightly-upkeep-2026-12-16.md`, `doc-index-check-2026-12-17.md`, `weekly-doc-sweep-2026-12-17.md`, `orphan-docs-retired-cards-2026-12-17.md` and `owner-register-digest-2026-12-17.md`: **27,345 B ≈6,836 tokens**. Their rule pages hold the current specs; the state pages repeat them, carry stale counts and paths, and no check or test reads them. Repoint the five rule-page links to the buffy archive paths and update the README rows and `LIVE_DOCS.txt` lines. Risk Medium.
2. **Retire the three stale pages in place or to the archive.** `PLAN_LIFECYCLE.md` (keep the path for the decisions ledger `where` rows; replace the retired claim mechanics with a short retired notice, ≈5,800 B saved), `REFACTOR_PLAN_WORKSPACE_STORE.md` (archive to buffy, 9,593 B) and `START_HERE.md` (keep the path for `start:here`; reduce to a pointer, ≈2,500 B saved): **19,441 B ≈4,860 tokens**. Also fix the `docs/plans/` lines in `HANDS_OFF.md` and `platforms/freebuff.md`. Risk Medium.
3. **Shorten the `docs/agent/README.md` state and findings rows.** The two tables are 21,988 B of the 35,716 B page and repeat each page's full metrics; one-line rows keep the links and the "what it holds" answer, saving **up to ≈17,000 B ≈4,250 tokens (estimate)**. Risk Low–Medium; `audit:docs` and `verify:agent-index` need the row and link only.
