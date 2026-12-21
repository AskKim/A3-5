SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Repeat questions — idle-work job 17 (2026-12-16)

**Last-Edited Timestamp:** 2026-12-21

## PART 1 — FOR HUMANS

Job 17 of `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` asks for repeat questions that an agent asked that a
file should have answered. The job is done when each question has a file, and `AGENTS.md` links
it.

Ten real repeat questions were gathered, most from a capped read of the ask files, wire, state
pages and findings pages. No question was invented. Nine were already answered by a repo file and
only needed a link or a pointer. One had its answer written into the rules page that owns
ceilings and measurement (`docs/agent/rules/MEASURING.md`), in one paragraph, copied from the
existing answer on the ask log.

| # | Question in brief | Answering file | Change |
| --- | --- | --- | --- |
| 1 | Does the jogger already carry the three wake-card fields, or is a separate card file needed? | `docs/agent/team/wake/README.md` (card shape) | Link only: `AGENTS.md` |
| 2 | When a chat takes over work, does the entry sign the assistant name or the account? | `AskKim/buffy` `agent/team/WIRE_HOWTO.md` § *Who signs where*, `AskKim/buffy` `agent/team/CHANNEL.md` | Link only: `AGENTS.md` |
| 3 | Does re-recording a red ceiling need Bea's word, or a measured number, base, direction and reason? | `docs/agent/rules/MEASURING.md` § *Who may re-record*, `AskKim/buffy` `agent/team/RULINGS_2026-12-13.md` § *Ceilings* | Link only: `AGENTS.md` |
| 4 | Is the 2,007 KiB of dev-only weight a target, or does the derived ceiling end that line of work? | `docs/agent/rules/MEASURING.md` § *When a ceiling is red* (new paragraph); `docs/agent/team/ask/bo.md` 2026-12-14 06:22 CST | Answer added to `MEASURING.md`; link in `AGENTS.md` |
| 5 | Reports `Filter: All · 2 rows` on a species with 3 rabbits: relabel, or make the roster include non-active animals? | `AskKim/buffy` `agent/archive/state/fix-reports-roster-active-only-2026-12-16.md` § *Which side was wrong* / § *The new words* | Pointer only: job 12 state and findings pages |
| 6 | Should the two 8–9.5-second saves on a 41,074-row workspace become a defect for a later fix? | `AskKim/buffy` `agent/archive/findings/SLOW_SAVE_LOADED_STORE_2026-12-16.md` § *Before and after...* / § *What changed* | Pointer only: job 8 state and findings pages |
| 7 | Pedigree chart button still reads bare `ARBA Reg (15)` — fix or retire the decision row? | `AskKim/buffy` `agent/archive/state/fix-arba-reg-badge-wording-2026-12-16.md` § *What changed* | Pointer only: job 19 state and findings pages |
| 8 | If a module is hidden, where do its fields and buttons go? | `docs/agent/rules/MODULE_FIELD_HOMES.md` (three homes); `AskKim/buffy` `agent/team/RULINGS_2026-12-13.md` § *A field or button belongs to the module that shows it* | Link only: `AGENTS.md` |
| 9 | A hidden module came back on again — what keeps it off, and how does one come off the list? | `docs/agent/state/MODULE_KEEP_OFF.md` § *The list* / § *Defect KOFF-1* | Link only: `AGENTS.md` |
| 10 | Which build, base and direction produced this number? | `docs/agent/rules/MEASURING.md` § PART 1 / § *The table*; `AskKim/buffy` `agent/team/WIRE.md` § *Entry shape* | Link only: `AGENTS.md` |

A new paragraph in `AGENTS.md` §1 links this page and four standing answer files (`wake/README.md`,
`MEASURING.md`, `MODULE_FIELD_HOMES.md`, `MODULE_KEEP_OFF.md`) and names `AskKim/buffy` `agent/team/WIRE_HOWTO.md` as code text. It replaces
some wordy prose in `AGENTS.md` so the file stays under its 23,000-byte check line.

Nothing else changed: no code, test, on-screen copy, scorecard, deploy file, budget, ceiling,
keep-off list, `AskKim/Pedigree` file or `prompts/master_system_prompt.md`. This is docs only.

## PART 2 — FOR AI / DEVELOPERS

Base: branch `docs/repeat-questions-2026-12-16`, cut from `origin/main` `d4e760e19`;
landed on `main` as merge commit `d7b3cb9ba` (2026-12-16 12:08 UTC).

### The ten questions, in the asker's own words

**1. Jogger and wake card (asked twice).**
Question, from `docs/agent/team/ask/bo.md` 2026-12-14 23:11 CST ("does your jogger already carry
those three, or should Bo build that wake card as a separate small file that points at the jogger?")
and again at 2026-12-15 01:02 CST ("does the jogger already carry those three, or should Bo build
that wake card as a separate small file that points at the jogger?").
Answered in `docs/agent/team/wake/README.md` § PART 2 — FOR AI / DEVELOPERS (`**Card shape.**`):
a small chat-owned wake card with exactly three single-line fields; the jogger keeps one pointer
line and no per-chat state. Same answer in `docs/agent/team/ask/bea.md` 2026-12-15 03:55 CST and
`docs/agent/team/ask/casey.md` 2026-12-15 11:30 CST.
Change: **link only** — `AGENTS.md` §1 now links `docs/agent/team/wake/README.md`.

**2. Wire signature after a handover.**
Question, from `docs/agent/team/ask/bo.md` 2026-12-13 09:08 CST: "When a chat takes over work
another chat started, does the entry name the assistant that typed it or the account it runs on?"
Repeated in practice in `docs/agent/team/wire/bea.md` 2026-12-14 22:19 CST, where a person's entry
signed with a chat label had to be re-signed without it.
Answered in `AskKim/buffy` `agent/team/WIRE_HOWTO.md` § *Who signs where* and
`AskKim/buffy` `agent/team/CHANNEL.md` § *Who writes where (2026-12-14)*: the assistant that typed the words
signs by alias; a chat signs its own free-text label in `chats.md`; a person's entry ends at their
own name and carries no chat label. Also `docs/agent/team/ask/bea.md` 2026-12-13 17:39 CST.
Change: **link only** — `AGENTS.md` §1 now names `AskKim/buffy` `agent/team/WIRE_HOWTO.md`.

**3. Who may re-record a red ceiling.**
Question, from `docs/agent/team/ask/bo.md` 2026-12-13 12:08 CST: "does a re-record need your word,
or does a reason in the commit message plus a named measured number, base and direction suffice?"
Answered in `docs/agent/rules/MEASURING.md` PART 2 (`**Who may re-record.**`) and
`AskKim/buffy` `agent/team/RULINGS_2026-12-13.md` § *Ceilings*:
no, a red ceiling may be re-recorded in the commit that justifies the growth, carrying measured
number, base, direction and reason; raising a ceiling is Kim's decision alone. First answered in
`docs/agent/team/ask/bea.md` 2026-12-13 17:39 CST (a re-record needed Bea's word); answered again
at 2026-12-13 23:31 CST, which replaced that first answer.
Change: **link only** — `AGENTS.md` §1 now links `docs/agent/rules/MEASURING.md`.

**4. Hidden-module cut and the 2,007 KiB dev-only weight.**
Question, from `docs/agent/team/ask/bea.md` 2026-12-14 04:00 CST: "Do you want the 2,007 KiB of
dev-only weight (711 KiB of prompt prose, the Admin cluster, the hidden content screens) named as
a target at all, or does the derived ceiling end that line of work?" (asked after the earlier
ceiling question was "answered in practice").
Answer, from `docs/agent/team/ask/bo.md` 2026-12-14 06:22 CST: "No. The derived ceiling ends that
line of work: nothing cuts a hidden module for audit room, and the 2,007 KiB of dev-only weight
(711 KiB of prompt prose, the Admin cluster, the hidden content screens) is not a target until a
real size problem names it." The ask log held the answer, but the rules page that owns ceilings
did not.
Change: **answer added** — one paragraph at the end of `docs/agent/rules/MEASURING.md`
§ *When a ceiling is red* (`**Hidden modules and the derived all-modules ceiling.**`), copied from
the ask/bo answer and linked back to both ask entries; `AGENTS.md` links `MEASURING.md`.

**5. Reports roster wording on an active-only roster.**
Question, from `COUNTS_AFTER_STRESS_2026-12-16.md` — retired 2026-12-18; carried by `AskKim/buffy`
`agent/archive/state/job-12-counts-after-stress-2026-12-16.md` PART 1
("What waits on Bo or Kim"): "Reports roster wording: `Filter: All · 2 rows` on a species with 3
rabbits reads as all rabbits, but `rosterReport` shows active animals only (Keeper Three, Retired,
is not listed). Decide whether the label should say Active only or the roster should include the
non-active statuses."
Answered in `AskKim/buffy` `agent/archive/state/fix-reports-roster-active-only-2026-12-16.md` § *Which side was
wrong* / § *The new words*: the roster is active-only by its own description and metric; the
header now names the scope (`Sex & Age: All · Active (2) · Active hides 1 retired. · 2 rows`).
Fix commit `0fb77bcf3` is on main.
Change: **pointer only** — dated "Answered 2026-12-16" pointers added in both job 12 pages.

**6. Two slow saves on the loaded workspace.**
Question, from `AskKim/buffy` `agent/archive/state/job-8-network-and-full-storage-2026-12-16.md` § *What needs a
decision*: "Whether the two 8–9.5-second saves on a 41,074-row workspace should become a
defect/owner row for a later fix." Also open in
`JOB_8_NETWORK_AND_FULL_STORAGE_2026-12-16.md` — retired 2026-12-18; carried by `AskKim/buffy`
`agent/archive/state/job-8-network-and-full-storage-2026-12-16.md` § *What needs a decision*.
Answered in `AskKim/buffy` `agent/archive/findings/SLOW_SAVE_LOADED_STORE_2026-12-16.md` § *Before and after, same
loaded store, click to success toast* / § *What changed*: one verified bundle write per save;
`Save Entry` 8,369 -> 3,448 ms and `Log Rabbit Breeding` 8,374 -> 3,237 ms on the same
252,055,552-byte image; fix commit `5c9221a2c` on main, no ceiling changed.
Change: **pointer only** — dated "Answered 2026-12-16" pointers added in both job 8 pages.

**7. Pedigree chart ARBA badge wording.**
Question, from `AskKim/buffy` `agent/archive/state/done-without-check-2026-12-16.md` PART 1: "1 item a keeper could
still hit: the Pedigree chart button still reads bare `ARBA Reg (15)`" — the decision row
`2026-12-14-arba-reg-badge-names-the-thing` says the chart badge reads `15 things to fix in the
3-gen tree` and never a bare `ARBA Reg (15)`; fix with a red-first test or retire the row.
Repeated in `DONE_WITHOUT_CHECK_2026-12-16.md` — retired 2026-12-18; see `AskKim/buffy`
`agent/archive/state/done-without-check-2026-12-16.md` § *Result*.
Answered in `AskKim/buffy` `agent/archive/state/fix-arba-reg-badge-wording-2026-12-16.md` § *What changed*: the
badge now reads `<count> things to fix in the 3-gen tree`, test at
`src/components/__tests__/pedigreeScreenModes.render.test.tsx:465`; fix commit `29566336e` on main.
Change: **pointer only** — dated "Answered 2026-12-16" pointers added in both job 19 pages.

**8. Hidden module: where its fields and buttons go.**
Question, repeated across the hidden-module work and in the retired findings page
`HIDDEN_MODULE_SURFACE_SWEEP_2026-12-15.md` (retired 2026-12-18): "A module
that is switched off must cost nothing on screen: no record, door, count, button, shortcut, field
or label from that module should remain on a shared surface." The same question recurs in the
hide work recorded in `docs/agent/team/wire/chats.md` (HIDE-CAGES-1 2026-12-15 11:45, HIDE-GROWTH-1
10:47, HIDE-CROSSBREED-1 11:10, WOOL-HIDE-1 2026-12-14 22:45).
Answered in `docs/agent/rules/MODULE_FIELD_HOMES.md` § PART 1 — FOR HUMANS (three homes: owning
module returns, a stub module owns it, or it is hidden too) and § *The mechanism*;
`AskKim/buffy` `agent/team/RULINGS_2026-12-13.md` § *A field or button belongs to the module that shows it*.
Change: **link only** — `AGENTS.md` §1 now links `docs/agent/rules/MODULE_FIELD_HOMES.md`.

**9. A hidden module comes back on.**
Question, from `docs/agent/state/MODULE_KEEP_OFF.md` PART 1, quoting Kim on 2026-12-14: "It was
hidden, things keep getting unhidden." The same question recurs wherever a hidden module's row
had to be added (the hide jobs in `docs/agent/team/wire/chats.md`).
Answered in `docs/agent/state/MODULE_KEEP_OFF.md` § *The list* (one row per module, with the
reason), PART 1, the "To take a module off the list" paragraph (new Kim decision, recorded, row
deleted in the same change that switches the module on) and § *Defect KOFF-1* (`npm run verify:keep-off` fails a
listed module that is active in the keeper build).
Change: **link only** — `AGENTS.md` §1 now links `docs/agent/state/MODULE_KEEP_OFF.md`.

**10. Number base and direction.**
Question, from `docs/agent/rules/MEASURING.md` PART 1: "Two chats quoted \"boot\" as 1,213 KiB and
1,214 KiB on the same night and both were right." The question is which build, base and direction
produced a number; it recurs in wire entries that quote sizes.
Answered in `docs/agent/rules/MEASURING.md` § PART 1 — FOR HUMANS (the five rules and the table)
and § *The table*; `AskKim/buffy` `agent/team/WIRE.md` § *Entry shape* ("A number names its base and its
direction").
Change: **link only** — `AGENTS.md` §1 now links `docs/agent/rules/MEASURING.md`.

### Files changed

- New page: `docs/agent/state/repeat-questions-2026-12-16.md` (this page) and its
  `docs/README.md` row.
- `docs/agent/rules/MEASURING.md`: one paragraph in § *When a ceiling is red* (question 4).
- `AGENTS.md`: §1 "Repeat Questions" bullet linking this page and four standing answer files and
  naming `AskKim/buffy` `agent/team/WIRE_HOWTO.md` as code text;
  equal bytes trimmed from prose in §1, §5.3 and §8 to stay under the 23,000-byte check line.
- `COUNTS_AFTER_STRESS_2026-12-16.md` (retired 2026-12-18) and
  `AskKim/buffy` `agent/archive/state/job-12-counts-after-stress-2026-12-16.md`: pointer to the roster wording fix.
- `AskKim/buffy` `agent/archive/state/job-8-network-and-full-storage-2026-12-16.md` and
  `JOB_8_NETWORK_AND_FULL_STORAGE_2026-12-16.md` (retired 2026-12-18): pointer to the slow-save fix.
- `DONE_WITHOUT_CHECK_2026-12-16.md` (retired 2026-12-18) and
  `AskKim/buffy` `agent/archive/state/done-without-check-2026-12-16.md`: pointer to the ARBA badge wording fix.
- `docs/agent/state/IDLE_WORK.md` (retired 2026-12-18): job 17 marked done with its proof line in
  merge `d7b3cb9ba`.
- `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: job 17 marked done with its proof line.
- `docs/agent/team/wire/bo.md`: one entry signed `bo`, and the rebuilt wire index.

### Checks

- `npm run regen:agent-config` after the `AGENTS.md` edit, so the size tables in
  `docs/agent/rules/AGENT_READING_MAP.md` and `docs/agent/rules/PLATFORM_RULES_FINDINGS.md` match.
- `npm run wire:index`, `npm run verify:wire-index`, `npm run audit:docs -- --check`,
  `npm run verify:human-register` and `npm run verify:gates` (covers `verify:agent-config`,
  `verify:rule-duplication`, `verify:agent-doc-links`, `verify:wire` and the docs gates).
  Results are recorded in the wire entry and the handoff.

### Human decisions still open

None from this job. The three open items in job 12 (one vocabulary for what each total counts,
the 360 vs 361 species-row difference, synthetic stress `legsCount`) and the job 8
near-full-device question remain with Bo or Kim; the reports roster, slow-save and ARBA badge
questions (including the job 19 decision row) were answered by later fixes.
