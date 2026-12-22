SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Memory jogger fresh-eyes read — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** Fresh-eyes read of `docs/agent/MEMORY_JOGGER.md` (since moved to `AskKim/buffy`), the page every poll reads first. Read only: no edit to the jogger, source, test, plan row, `vite.config.ts` or ceiling.
**Base:** fresh `origin/main` from `AskKim/A3-5`, `791bcc618679bfea48682cf2587ae4b5f0cebd93` (`791bcc618`), read 2026-12-21.

## PART 1 — FOR HUMANS

**Short answer (corrected after review): the jogger had 42 checkable claims. 25 HOLD, 2 FIXED breaks, 1 STRUCK break and 14 unproven.**

The three breaks, after review:

1. **Break 1 — FIXED.** The page said each line names the page that says it in full, but line 28 named no page. The sentence is real in `AskKim/buffy` `agent/TIMINGS.md`, its claim-expiry/free-model row and step 11. Line 28 now adds that pointer. Fix commit `0bea7547628def5bfc1951fdd5cbd0d5210198f8`, merge `5ea482d0b370e0a510413345929df62d824a546d`.
2. **Break 2 — STRUCK.** The seat wake file home `AskKim/buffy` `agent/team/wake/<your seat>.md` is right. `AskKim/buffy` `agent/team/wake/` holds `bea.md`, `bo.md`, `casey.md`, `dana.md`, `nora.md` and `README.md`; `docs/agent/rules/POLL_LIST.md` item 3 names the same path; the owner's watcher on `agent/team/wake/casey.md` fired four times. The A3-5 `docs/agent/team/wake/<chat-label>.md` folder is a different per-chat card artifact; it holds only `README.md` and `TEMPLATE.md` today. I compared the jogger against the wrong artifact.
3. **Break 3 — FIXED.** Line 31 said “read it when a line tells you to.” `POLL_LIST.md` item 3 says every poll reads the newest lines in the seat wake file. Line 31 now says “read the newest lines in it on every poll.” Fix commit `0bea7547628def5bfc1951fdd5cbd0d5210198f8`, merge `5ea482d0b370e0a510413345929df62d824a546d`.

No edit was made to the jogger during the read. Both fixes landed later in commit `0bea7547628def5bfc1951fdd5cbd0d5210198f8` and merge `5ea482d0b370e0a510413345929df62d824a546d`, changing only lines 28 and 31.

### Note for a later row

- `verify:wake-cards` passes on the jogger because the external `AskKim/buffy` path contains `team/wake/`, so that check cannot catch a lost pointer to the A3-5 per-chat card folder, and the folder holds only `README.md` and `TEMPLATE.md` today. That is a finding for a later row, not this one.

## PART 2 — FOR AI / DEVELOPERS

### Claims and verdicts

| ID | Page line | Claim | Verdict | Evidence |
| --- | --- | --- | --- | --- |
| `C01` | 8 | Each line names the page that says it in full. | **FIXED** | Line 28 originally had no page pointer; fixed in commit `0bea7547628def5bfc1951fdd5cbd0d5210198f8`, merge `5ea482d0b370e0a510413345929df62d824a546d`, by adding `AskKim/buffy` `agent/TIMINGS.md` at `MEMORY_JOGGER.md:28`. |
| `C02` | 12 | Read this first on every poll. | HOLD | `docs/agent/rules/POLL_LIST.md:27` lists `docs/agent/MEMORY_JOGGER.md` first; `docs/agent/LIVE_DOCS.txt:27` says every poll reads it first. |
| `C03` | 12 | `AskKim/buffy` `agent/START_AS_A_NEW_ASSISTANT.md` is the long version, read once. | unproven | Not in the files; `docs/agent/README.md:166` records Batch 4 moved it to `AskKim/buffy`; its content was not read. |
| `C04` | 14, 34 | The binding rules are `AGENTS.md`, `GEMINI.md` and `prompts/master_system_prompt.md`. | HOLD | All three paths exist; `scripts/agent-rules.ts:48-52` lists exactly those three. |
| `C05` | 14, 34 | `npm run rules:load` loads them. | HOLD | `package.json:71` maps to `tsx scripts/agent-rules.ts --load`; ran exit 0; `scripts/agent-rules.ts:100-130` loads all three and writes the receipt. |
| `C06` | 14, 34 | The fresh-sandbox fallback is `npx tsx scripts/agent-rules.ts --load` and writes the same receipt. | HOLD | `scripts/agent-rules.ts:14-20,116` uses the same `load()` and `RECEIPT_PATH`; ran both commands exit 0, each wrote `/tmp/pf-rules-receipt.54a333c108e9.json`. |
| `C07` | 34 | On a fresh sandbox the load can fail for want of a rules receipt. | unproven | A missing receipt is explicitly non-failure in `scripts/agent-rules.ts:136-144`; `docs/agent/team/wire/bo.md:670` records the fresh-tree failure as exit 127 without `node_modules`, not a receipt check; fresh-sandbox cause not reproduced here. |
| `C08` | 15 | The landing path is `npm run land`. | HOLD | `package.json:74` maps to `tsx scripts/land.ts`; `scripts/land.ts` header describes queue branch, polling `origin/main` and quarantine; `docs/agent/rules/LANDING.md:76,89` agrees. |
| `C09` | 15 | The Merge button does not work. | HOLD | `docs/agent/team/README.md:38` says “The GitHub Merge button does not work here”; `docs/agent/rules/LANDING.md:8,76` names the Merge Train as the only writer. |
| `C10` | 15 | Judge a landing by ancestry. | HOLD | `docs/agent/rules/LANDING.md:89` says check `git merge-base --is-ancestor`; `docs/agent/team/README.md:40` says judge by ancestry. |
| `C11` | 16 | Never claim a step was verified unless a deterministic check did it. | HOLD | `docs/agent/team/DECISIONS.md:95` says “Never write ‘independently verified’ unless a deterministic check did it.” |
| `C12` | 17 | A guess is allowed if declared; a fix names its defect and its failing check. | HOLD | `docs/agent/team/DECISIONS.md:95,97` has both rules. |
| `C13` | 18 | The repo is the record; a chat can be lost; make the work durable the same turn. | HOLD | `AGENTS.md:45` says “Make the work durable in the same turn, because a chat's memory dies with the chat.” |
| `C14` | 18 | `AskKim/buffy` `agent/MEMORY_AND_JUDGEMENT.md` holds that rule in full. | unproven | Not in the files; `docs/agent/README.md:166` records it moved to `AskKim/buffy`; target content not read. |
| `C15` | 19 | Running state lives in `docs/agent/state/`. | HOLD | `docs/agent/state/` exists with 118 Markdown pages (`find docs/agent/state -name '*.md' | wc -l` = 118). |
| `C16` | 19 | `docs/agent/state/REMAINING_WORK.md` is the queue index. | HOLD | Path exists; `REMAINING_WORK.md:12` sends open rows to the staging plan files and calls itself a hand-written pointer map at `:10`. |
| `C17` | 20 | `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` supplies job shapes. | unproven | Not in the files; `docs/agent/rules/POLL_LIST.md:34-35` and `READING_CYCLE.md:41` also point to it; target content not read. |
| `C18` | 20 | A matching open row comes from `docs/agent/state/REMAINING_WORK.md` and the chat starts. | HOLD | The page exists and points to the open `[TODO]` rows in `AskKim/staging` `plans/` (`REMAINING_WORK.md:12,23`); the plan files themselves are not in A3-5. |
| `C19` | 21 | Nightly upkeep and weekly doc sweep report by GitHub issues. | HOLD | `docs/agent/rules/NIGHTLY_UPKEEP.md:16-18` and `WEEKLY_DOC_SWEEP.md:13-16` say so; `.github/workflows/nightly-upkeep.yml:7,44` and `.github/workflows/weekly-doc-sweep.yml:7,38` use `issues: write` and issue labels. |
| `C20` | 21 | What to do is in `docs/agent/rules/NIGHTLY_UPKEEP.md` and `docs/agent/rules/WEEKLY_DOC_SWEEP.md`. | HOLD | Both files exist; `NIGHTLY_UPKEEP.md:20-26` and `WEEKLY_DOC_SWEEP.md:22-24` say what to do when an issue arrives. |
| `C21` | 22 | Before changing code, read `docs/agent/rules/AGENT_READING_MAP.md`. | HOLD | Path exists; `AGENT_READING_MAP.md:9-12` says “Read this first if you are about to change code in this repository.” |
| `C22` | 23 | `docs/agent/rules/BROWSER_EVIDENCE.md` covers reading the running front end with your own browser. | HOLD | Path exists; `BROWSER_EVIDENCE.md:16-23,156-173` covers the two browser checks, rootless setup and the chat browser. |
| `C23` | 24 | `AskKim/buffy` `agent/team/MISC_BRIDGE.md` is the bridge page. | unproven | Not in the files; `docs/agent/README.md:166` records it moved to `AskKim/buffy`; `docs/agent/team/README.md:20,32,45` points to it; target content not read. |
| `C24` | 24 | You can write anywhere not protected; GitHub tools write `AskKim/staging` and `AskKim/buffy`. | HOLD | `docs/agent/team/DECISIONS.md:39` says assistants write `AskKim/buffy` with their own GitHub tools; `docs/agent/team/README.md:45` describes the `AskKim/staging` bridge; `AGENTS.md:27,39,171` names protected and off-limits areas. |
| `C25` | 25 | The wire index is `docs/agent/team/wire/INDEX.md`. | HOLD | Path exists; `wire/INDEX.md:12-14` says it is generated from `docs/agent/team/wire/<author>.md`; all eight author files plus `chats.md` exist. |
| `C26` | 25 | Your own wire file is `docs/agent/team/wire/<author>.md`. | HOLD | The folder holds `bea.md`, `bo.md`, `casey.md`, `dana.md`, `frank.md`, `jamie.md`, `nora.md`, `terry.md` and `chats.md`; `wire/INDEX.md:14` names the pattern. |
| `C27` | 25 | Read your wire file from your marker down, never whole. | unproven | Not in the files; `git grep -n -i "from your marker\|marker down\|never whole"` matches only `MEMORY_JOGGER.md:25` (plus an unrelated `docs/knowledge` line); wire files only say entries go under the `<!-- wire:entries -->` marker. |
| `C28` | 25 | The ask index is `docs/agent/team/ask/INDEX.md`. | HOLD | Path exists; `ask/INDEX.md:12-14` says it is generated from `docs/agent/team/ask/<author>.md` by `npm run ask:index`. |
| `C29` | 25 | The newest rulings page is `AskKim/buffy` `agent/team/RULINGS_*.md`. | unproven | Not in the files; `docs/agent/team/README.md:30` and `docs/agent/README.md:166` place rulings pages in `AskKim/buffy`; target files not read. |
| `C30` | 26 | Work-chat rules are in `AskKim/buffy` `agent/work-chat-guidance.md` (slots, the three-prompt cap). | unproven | The guidance page is not in the files; `AGENT_READING_MAP.md:36` points to it; `AGENTS.md:45` supports the three-prompt cap, but slots are not in the tree. |
| `C31` | 26 | Personal-task rules are in `AskKim/buffy` `agent/task-list-guidance.md`. | unproven | Not in the files; no A3-5 copy exists and the target content was not read. |
| `C32` | 26 | The three-prompt cap rule is real. | HOLD | `AGENTS.md:45` says “one project gets at most three prompts, and a project that needs more than three is a work order.” |
| `C33` | 27 | The priority order is Kim's 2026-12-18 order: red servers and whole-team blockers; rescuing a teammate; own task-list work; ordinary work orders. | HOLD | `docs/agent/team/wire/bo.md:307` records that exact priority order being added on 2026-12-18; the external guidance page is not in the files (see `C30`). |
| `C34` | 28 | There is no true reset; hours drip through the day; a refused send means try again at the next poll. | unproven | Not in A3-5 files; the owner reports the wording in `AskKim/buffy` `agent/TIMINGS.md` claim-expiry/free-model row and step 11; line 28 now carries that pointer. |
| `C35` | 29 | If you feel confident you are likely wrong; double check, then triple check; `AskKim/buffy` `agent/team/CHECK_BEFORE_YOU_SPEAK.md`. | unproven | The wording is not in the files and the pointer is external; `rg` matches only `MEMORY_JOGGER.md:29`; target page not read. |
| `C36` | 30 | The poll read list is lesson 11 at `docs/agent/rules/POLL_LIST.md`. | HOLD | `POLL_LIST.md:8-10` names lesson 11 and links `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`; that archive file exists and has heading 11 at line 120. |
| `C37` | 30 | `npm run verify:poll-list` checks the list. | HOLD | `package.json:103` maps to `tsx scripts/verify-poll-list.ts`; `scripts/verify-poll-list.ts:76-144` checks 13 required reads, A3-5 paths and the jogger pointer; ran exit 0. |
| `C38` | 31 | Your wake file is `AskKim/buffy` `agent/team/wake/<your seat>.md`. | **STRUCK** | Seat wake home is right: `AskKim/buffy` `agent/team/wake/` holds `bea.md`, `bo.md`, `casey.md`, `dana.md`, `nora.md` and `README.md`; `POLL_LIST.md:29` item 3 names the same path; the owner's watcher on `agent/team/wake/casey.md` fired four times. A3-5 `docs/agent/team/wake/<chat-label>.md` is the separate per-chat card artifact with only `README.md` and `TEMPLATE.md`. |
| `C39` | 31 | Read the wake file only when a line tells you to. | **FIXED** | `docs/agent/rules/POLL_LIST.md:29` item 3 says every poll reads the newest lines in the seat wake file; line 31 now says read the newest lines in it on every poll in commit `0bea7547628def5bfc1951fdd5cbd0d5210198f8`, merge `5ea482d0b370e0a510413345929df62d824a546d`. |
| `C40` | 32 | `AskKim/buffy` `agent/START_FAST.md` is one of the seats' team pages. | unproven | Not in the files; `docs/agent/README.md:166` records `START_FAST.md` moved to `AskKim/buffy`; target content not read. |
| `C41` | 32 | `AskKim/buffy` `agent/TIMINGS.md` holds timings. | unproven | Not in the files; `docs/agent/team/ask/bo.md:35,39` records a staging draft at `AskKim/staging` `staging/agent-timings/TIMINGS.md`; no A3-5 copy. |
| `C42` | 32 | `AskKim/buffy` `agent/team/WARM_POINTERS.md` holds the reading-cycle pointers. | unproven | Not in the files; `docs/agent/rules/READING_CYCLE.md:13-14,26` points to it; the reading-cycle page itself is in A3-5 at `docs/agent/rules/READING_CYCLE.md` and is not named by this jogger line. |
### Counts

- Total claims: **42**
- HOLD: **25**
- FIXED: **2** (`C01`, `C39`)
- STRUCK: **1** (`C38`)
- unproven: **14** (`C03`, `C07`, `C14`, `C17`, `C23`, `C27`, `C29`, `C30`, `C31`, `C34`, `C35`, `C40`, `C41`, `C42`)

### Commands run on `791bcc618`

| Command | Exit code | Result |
| --- | --- | --- |
| `npm run rules:load` | 0 | Loaded `AGENTS.md`, `GEMINI.md`, `prompts/master_system_prompt.md`; wrote receipt. |
| `npx tsx scripts/agent-rules.ts --load` | 0 | Same three files and same receipt path. |
| `npm run verify:poll-list` | 0 | PASS — 13 poll reads, 7 A3-5 paths exist, jogger points to `POLL_LIST.md`. |
| `npm run verify:wake-cards` | 0 | PASS — 0 cards; gate tests only for `team/wake/`, so it cannot catch a lost pointer to A3-5's per-chat card folder. |
| `npm run verify:agent-config` | 0 | PASS — loaded rules match the tree; receipt current. |
| `npm run verify:live-docs` | 0 | PASS — 245 docs pages named in `docs/agent/LIVE_DOCS.txt`. |

`npm run land` was not run: it lands a commit and is not a read-only check. `package.json:74` and `scripts/land.ts` were inspected instead.

During the read, no edit was made to the jogger, source, test, plan row, `vite.config.ts` or ceiling. The jogger fixes landed later in commit `0bea7547628def5bfc1951fdd5cbd0d5210198f8`, merge `5ea482d0b370e0a510413345929df62d824a546d`; this page records the correction.
