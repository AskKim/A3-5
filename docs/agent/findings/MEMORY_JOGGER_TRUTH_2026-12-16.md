SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Memory jogger truth check, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

**Read this on its own, in one line.** Every line of `docs/agent/MEMORY_JOGGER.md` was checked against
fresh `origin/main` `dffb6a12c`: most of it is right, three lines cite a page that does not carry the
rule, one line holds two bullets joined together, and seven read-first pages named by the jogger's own
cited pages are missing from it. The jogger was not edited in this truth-check job; the fixes landed
later, in commit `697a34fd` (see **Fixes applied** at the end).

**What changed before this check.** Commit `ad7dfd8bb` (merged `418985246`) added Kim's 2026-12-16
22:18 recall lines to the jogger: the off-hours detail, the browser line, the "check first" line, the
writing-anywhere line and the buffy "missing doc" line; it also extended the wire line. The earlier
missing `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`) pointer is already back in the jogger at line 33 on this base.

**Counts.** The jogger has 41 lines: 26 non-blank content lines holding 27 rules, because line 39
joins two bullets on one line. All 27 rules were checked; the rows below also cover 7 gaps.

- **Right:** 21 rules.
- **Right, dated:** 1 rule — the free-model daily limit (line 21) says "on 2026-12-16", so it is
  written as a dated fact, not a current one.
- **Mismatch (cited page does not carry it):** 3 rules — lines 23, 26 and 27.
- **Formatting defect:** 1 line — line 39 has no newline between "The logs are not the record of truth;
  the repos are." and "- The hour marker", so the two bullets print joined together.
- **Wording notes (not mismatches):** lines 19, 20, 22, 25, 30 and 36 summarise their cited pages in
  words that are not verbatim on them; the substance holds, the note in the table says where the exact
  words or nearer page are.
- **Missing from the jogger:** 7 read-first pointers that the jogger's own cited pages say to read —
  the wire index and own wire file, the ask index, `STATE_OF_PLAY.md`, the newest rulings page,
  `FRIEND_READY_FLOOR.md` when closing a row, `START_FAST.md` and `AGENT_READING_MAP.md`.

## PART 2 — FOR AI / DEVELOPERS

**Base and method.** Fresh `origin/main` `dffb6a12c` (`chore(registry): auto-claim, renumber, and
rebuild renders`), fetched 2026-12-17 UTC. Jogger history checked with `git show ad7dfd8bb --
docs/agent/MEMORY_JOGGER.md`. Every path the jogger names was checked for existence at that exact
path, and every cited page was opened and read at the cited part. Searches: `grep -rn` over `docs/`,
`prompts/`, `AGENTS.md` and `README.md` for the quoted rules. Read-only on the jogger; docs only; no
code, test, copy, gate, decision row or verdict changed.

**Every jogger line.**

| Jogger line | What the tree says (fresh `origin/main` `dffb6a12c`) | Verdict |
| --- | --- | --- |
| L12 — read this first on every poll, then `START_AS_A_NEW_ASSISTANT.md` once, the long version | `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` exists (151 lines) and is the long guide; line 12 matches its role. | Right |
| L14 — shared working rules every assistant reads on every poll: `WORKING_TOGETHER.md` | `docs/agent/rules/WORKING_TOGETHER.md` exists; line 11: "Read this page on every poll." | Right |
| L16 — a file stays in `AskKim/A3-5` only if the build, a check or a poll reads it there; other team material belongs in `AskKim/buffy` | `WORKING_TOGETHER.md:40-46` rule 8 says the same, with the reason; `docs/agent/team/DECISIONS.md` 2026-12-16 records it as decision `2026-12-16-dev-repo-keeps-only-what-the-build-check-or-poll-reads`. | Right |
| L18 — the chat-box artifact is a channel, not a document; chat costs hours, an artifact does not; when hours are gone, reads and local checks cost nothing, and a commit to an unprotected repo through connected GitHub tools needs no chat | `docs/agent/rules/OFF_HOURS.md:10` (now `AskKim/buffy` `agent/TOKEN_FREE_WORK.md`) says chat costs hours, artifact does not, and it is a channel, not a document; `:16` read the repo, `:18` measure locally, `:20` write to an unprotected repo through the connected GitHub tools with a commit and no chat. | Right |
| L19 — you can read everything everywhere, including the running front end, with your own browser; the screen-walk recipe is `docs/agent/rules/BROWSER_EVIDENCE.md` | The path exists. `BROWSER_EVIDENCE.md` Part 2 (`:147-164`) holds the screen-walk recipe and the chat browser harness; the exact "everything everywhere" wording is not on it. Nearest fuller page on what an assistant can read: `docs/agent/rules/WHAT_AN_ASSISTANT_CAN_DO.md:11-21` (read the whole repo; open the preview in a cloud browser and read or click it). | Right (wording note) |
| L20 — do not send a chat without checking first whether the repo, the tools or your own notes already answer it; `WORKING_TOGETHER.md` | `WORKING_TOGETHER.md:13-15` rule 1 ("A read is your own job... Never send a read to a work chat") and rules 2-3 cover it; the exact sentence is not verbatim on the page. | Right (wording note) |
| L21 — the free-model daily limit can stop several chats at once; the error names the reset time, and on 2026-12-16 it reset about 08:45 Central | Written with an explicit date ("on 2026-12-16"), so it is dated, not a current fact; no cited page on this line. Source recorded in `docs/agent/team/LANDED.md:26` and `docs/agent/state/shared-page-gaps-2026-12-16.md`. | Dated — fine |
| L22 — an artifact is scratch paper; it retires once its facts are in the repo; `MEMORY_AND_JUDGEMENT.md` | `docs/agent/rules/MEMORY_AND_JUDGEMENT.md:12` says a chat's memory dies with the chat, scratch files die with the session, and what survives is what someone wrote into the repo; `:34` drops anything that only mattered in one conversation. The word "retires" is not on the page, the substance holds. | Right (wording note) |
| L23 — the wire and the Dev chat box artifact are read on a timer, a couple of times a day; the wire is a mailbox, not a doorbell; `CHANNEL.md` | `docs/agent/team/CHANNEL.md:51` has "The wire is a mailbox, not a doorbell." and `:60-62` states a 20-minute scheduled wake per assistant. The page does not say the wire or the Dev chat box is read "on a timer, a couple of times a day", and names no twice-daily cadence. `OFF_HOURS.md` describes the box but no cadence either. | Mismatch — first clause not on cited page; fixed `697a34fd` (`CHANNEL.md` line added) |
| L24 — the repo is the record; a chat can be lost; `MEMORY_AND_JUDGEMENT.md` | `MEMORY_AND_JUDGEMENT.md:12` says a chat's memory dies with the chat and what survives is what was written into the repo. | Right |
| L25 — the landing path is `npm run land`; the Merge button does not work; `LANDING.md` | `docs/agent/rules/LANDING.md:9-11,77` says `npm run land`, no direct push to `main`, no pull request or review. The exact sentence "The GitHub Merge button does not work here" is at `docs/agent/team/README.md:36`, not in `LANDING.md`. | Right (wording note) |
| L26 — Kim does not do landings; she gets the tip; `LANDED.md` | `docs/agent/team/LANDED.md` exists and records landings, but neither it nor any other file under `docs/`, `prompts/`, `AGENTS.md` or `README.md` states this sentence (repo-wide `grep` returned only the jogger itself). The cited page does not carry it. | Mismatch — not on cited page or in tree; skipped `697a34fd` (line left, recorded here) |
| L27 — a guess is allowed if it is declared; `prompts/master_system_prompt.md` | `prompts/master_system_prompt.md` has no such sentence; its uncertainty rule is `:36` "Flag Uncertainty" (`// UNVERIFIED: [reason]`). The rule is at `docs/agent/team/DECISIONS.md:91`: "Guessing is allowed if it is declared, and any guess can be walked back with no blame." | Mismatch — wrong cited page; fixed `697a34fd` (citation now `DECISIONS.md`) |
| L28 — a fix names its defect and its failing check; `DECISIONS.md` | `docs/agent/team/DECISIONS.md:89`: "A fix names its defect and the failing check." | Right |
| L29 — briefs vary the shape of work they ask for; never every brief a findings page; `ASSISTANT_ROUND.md` | `docs/agent/rules/ASSISTANT_ROUND.md:16-18` ("Briefs must not all ask for the same shape of work. For example, do not send every brief as a request for a findings page."). | Right |
| L30 — never claim a step was verified unless a deterministic check did it; `DECISIONS.md` | `DECISIONS.md:89`: "Never write \"independently verified\" unless a deterministic check did it." The jogger restates it a little more broadly; substance matches. Also quoted in `WORKING_TOGETHER.md:53-54`. | Right (wording note) |
| L31 — where the running state lives: `docs/agent/state/`, and `REMAINING_WORK.md` is the queue index | `docs/agent/state/` exists; `docs/agent/state/REMAINING_WORK.md` exists and its PART 1 says "This page is the queue." `docs/agent/README.md` describes `state/` as what is true at the start of a run. | Right |
| L32 — nightly upkeep runs at 09:17 UTC and reports by a GitHub issue labelled `nightly-upkeep`; `NIGHTLY_UPKEEP.md` | `docs/agent/rules/NIGHTLY_UPKEEP.md:10` "every night at 09:17 UTC (03:17 CST / 04:17 CDT)"; `:17-18` GitHub issue labelled `nightly-upkeep`; `:26` cron `17 9 * * *` UTC. | Right |
| L33 — the two free-time pages are `REMAINING_WORK.md` and `IDLE_WORK.md`; every poll checks both when there is no assigned work | Both files exist at `docs/agent/state/REMAINING_WORK.md` and `docs/agent/state/IDLE_WORK.md`; `WORKING_TOGETHER.md:67-68` and `START_AS_A_NEW_ASSISTANT.md:97` name both and the no-assigned-work condition. The earlier missing `IDLE_WORK.md` line is present here. | Right |
| L34 — per-chat wake card (`docs/agent/team/wake/`), one file per chat, read after this page; `team/wake/README.md` | Path and README exist; `docs/agent/team/wake/c4912ab.md` is the one card, plus `TEMPLATE.md`; `README.md:7-9` says every poll reads the jogger first, then the chat's card; `npm run verify:wake-cards` PASS (one card, jogger keeps one pointer line). | Right |
| L35 — lessons from the seat before you: `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md` | The file exists (one of two logs; Bea's log is not in the tree, as `START_AS_A_NEW_ASSISTANT.md:126` notes). | Right |
| L36 — you can write anywhere that is not protected, even when your first instinct says you cannot: connected GitHub tools write to `AskKim/Misc` and `AskKim/buffy` with a commit; living docs in buffy, staging in Misc; neither belongs in A3-5's load-bearing docs; `MISC_BRIDGE.md` | `docs/agent/team/MISC_BRIDGE.md:18-20,71,89,135` says `AskKim/buffy` is the public home for living docs and ideas and every assistant may add and edit pages there directly with its own GitHub tools; `OFF_HOURS.md:20` says a commit to an unprotected repo through the connected GitHub tools needs no chat. The boundary of "protected" is in `CHANNEL.md` and `LANDING.md`, not verbatim in `MISC_BRIDGE.md`. | Right (wording note) |
| L37 — a doc that seems missing may be in `AskKim/buffy`, the repo for living docs and ideas; `MISC_BRIDGE.md` | `MISC_BRIDGE.md:18-19,71,89,135` names `AskKim/buffy` as the public home for living, non-load-bearing docs and ideas. The "seems missing" phrasing is Kim's summary, not a sentence on the page. | Right (wording note) |
| L38 — scratch to-do pads live in `AskKim/Misc` `todo/<assistant>.md` (`bea`, `bo`, `casey`); working memory only, not the record | `MISC_BRIDGE.md:30,93` (`todo/<assistant>.md`, one per assistant `bea`, `bo`, `casey`, working memory only) and `START_AS_A_NEW_ASSISTANT.md:68-70`. No cited path on the line; the rule is on both pages. | Right |
| L39a — recovery logs: one set per assistant in `AskKim/Misc` at `logs/<your name>/` (`bo`, `bea`, `casey`), up to four weekly files, append-only; recovery-only, never read on a poll; open the newest only when a fact seems missing or stayed in chat; logs are not the record of truth, the repos are | `MISC_BRIDGE.md:32-36,95-98` (`logs/<assistant>/<YYYY-Www>.md`, `bea/`, `bo/`, `casey/`, up to four kept, append-only, recovery-only, never read on a poll); `CHANNEL.md:142-147` says the same and links `logs/README.md`; `START_AS_A_NEW_ASSISTANT.md:64-67`. The jogger writes `logs/<your name>/` where the pages write `logs/<assistant>/<YYYY-Www>.md`; substance is right. | Right |
| L39b — the hour marker (Bea, 2026-12-16 08:10): start a first-in-a-new-Central-hour reply with a short marker such as `8am`; skip it when the chat is not moving; `START_AS_A_NEW_ASSISTANT.md` | `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md:95` holds the quote word for word. **Line defect:** this bullet and the recovery-logs bullet are on the same line 39 with no newline or space ("repos are.- The hour marker"), so the jogger prints two rules joined. | Right rule; Mismatch line shape; fixed `697a34fd` (split into two bullets) |
| L41 — the binding rules are `AGENTS.md`, `GEMINI.md` and `prompts/master_system_prompt.md`; load them with `npm run rules:load`; on a fresh sandbox that can fail for want of a receipt, and the fallback `npx tsx scripts/agent-rules.ts --load` writes the same receipt | All three files exist. `package.json:76` maps `rules:load` to `tsx scripts/agent-rules.ts --load`; `scripts/agent-rules.ts:15-18` defines `--load`; `START_AS_A_NEW_ASSISTANT.md:93` and `START_FAST.md:23` carry the same fallback sentence. | Right |

**Gaps — read-first pages named by the jogger's own cited pages, missing from the jogger.**

| Gap | What the cited pages say | Verdict |
| --- | --- | --- |
| G1. Wire index and own wire file: `docs/agent/team/wire/INDEX.md` and `docs/agent/team/wire/<author>.md` | `WORKING_TOGETHER.md:58-65` ("Exact pages to read at the start of every poll") and `START_AS_A_NEW_ASSISTANT.md:97` both name the wire index and the reader's own wire file; `LESSONS_BUFFY_B_2026-12-13.md` lesson 11 repeats it. The jogger talks about the wire (L23) but gives no read path or index. | Missing; fixed `697a34fd` (joined the one poll-pages line) |
| G2. Ask line index: `docs/agent/team/ask/INDEX.md` | `WORKING_TOGETHER.md:58-65` and `START_AS_A_NEW_ASSISTANT.md:97` name the ask index as a poll read; `START_AS_A_NEW_ASSISTANT.md:103` says "Read the open questions when you start a turn." The jogger has no ask line. | Missing; fixed `697a34fd` (joined the one poll-pages line) |
| G3. State of play: `docs/agent/team/STATE_OF_PLAY.md` | `WORKING_TOGETHER.md:58-65` and `START_AS_A_NEW_ASSISTANT.md:97` name it on every poll; the file exists. The jogger does not name it. | Missing; fixed `697a34fd` (joined the one poll-pages line) |
| G4. Newest rulings page: `docs/agent/team/RULINGS_*.md` (newest `RULINGS_2026-12-13.md`) | `WORKING_TOGETHER.md:58-65` and `START_AS_A_NEW_ASSISTANT.md:97,109-110` name the newest rulings page ("owner's rulings by date, newest wins"); the file exists. The jogger does not name it. | Missing; fixed `697a34fd` (joined the one poll-pages line) |
| G5. Friend-ready floor: `docs/agent/state/FRIEND_READY_FLOOR.md` when closing a row | `WORKING_TOGETHER.md:69`, `START_AS_A_NEW_ASSISTANT.md:97` and `LESSONS_BUFFY_B_2026-12-13.md` lesson 11 say read it when closing a row; the file exists. | Missing; fixed `697a34fd` (one brief line added) |
| G6. First five minutes: `docs/agent/rules/START_FAST.md` | `START_AS_A_NEW_ASSISTANT.md:8` says "**Required first read:** Read `START_FAST.md` first (about five minutes), then this page when a rule is needed in detail." The jogger points to the long guide but not to `START_FAST.md`. The file exists (82 lines). | Missing; fixed `697a34fd` (one brief line added) |
| G7. Reading map: `docs/agent/rules/AGENT_READING_MAP.md` | `START_AS_A_NEW_ASSISTANT.md:99-101` puts `AGENT_READING_MAP.md` first in the reading order; `docs/agent/README.md:25-26` says "Read the map first"; the file exists. The jogger does not name it. | Missing; fixed `697a34fd` (one brief line added) |

**Mismatches found on `dffb6a12c` (fixes listed below, landed in `697a34fd`).**

1. **L23 cadence clause not on `CHANNEL.md`.** The mailbox sentence is there (`CHANNEL.md:51`), but
   "read on a timer, a couple of times a day" and the Dev chat box reading cadence are not. The page
   describes a 20-minute scheduled wake (`CHANNEL.md:60-62`). A home for the twice-daily cadence needs
   a page or a ruling before the citation can stand.
2. **L26 "Kim does not do landings; she gets the tip" is not on `LANDED.md`.** `LANDED.md` records
   landings and says a landing is proven by ancestry; the sentence appears nowhere in the tree except
   the jogger itself. The cited page does not carry it.
3. **L27 guess rule cites `prompts/master_system_prompt.md`; the rule is in `DECISIONS.md:91`.**
   The master prompt has no guess sentence; its nearest rule is `:36` "Flag Uncertainty"
   (`// UNVERIFIED: [reason]`). The correct home is `docs/agent/team/DECISIONS.md:91`.
4. **L39 line shape.** Recovery logs and the hour marker are two bullets joined on one line
   (`...the repos are.- The hour marker...`), with no newline between them. Both rules match their
   pages; the line needs a split.

**Wording notes (substance right, wording not verbatim on the cited page).** L19 (`everything
everywhere`; nearest fuller page `WHAT_AN_ASSISTANT_CAN_DO.md:11-21`), L20 (rule 1 of
`WORKING_TOGETHER.md:13-15`), L22 (`retires`; `MEMORY_AND_JUDGEMENT.md:12,34`), L25 (`Merge button does
not work` is at `docs/agent/team/README.md:36`, not `LANDING.md`), L30 (broader restatement of
`DECISIONS.md:89`), L36 (`not protected` boundary is in `CHANNEL.md` and `LANDING.md`; write access to
Misc and buffy is at `OFF_HOURS.md:20` and `MISC_BRIDGE.md:18-20,71`).

**Fixes applied — 2026-12-16 23:18 CST (commit `697a34fd`).** Applied on fresh `origin/main`,
docs only; every jogger line that was right is unchanged.

1. **L23 — fixed.** Added one dated line to `docs/agent/team/CHANNEL.md` under "What the wire is
   not": the wire and the Dev chat box artifact are read on a timer, a couple of times a day (Kim,
   2026-12-16 22:18). The jogger's `CHANNEL.md` citation now sits on the cited page.
2. **L26 — skipped.** `LANDED.md` is still the only cited page and no page in the tree records "Kim
   does not do landings; she gets the tip" as a rule. The line is left as written; this page records
   that it is unsourced.
3. **L27 — fixed.** Citation changed from `prompts/master_system_prompt.md` to
   `docs/agent/team/DECISIONS.md`, where the rule is at line 91.
4. **L39 — fixed.** Split the recovery-logs bullet and the hour-marker bullet into two separate
   bullets with a newline; wording unchanged.
5. **Gaps — fixed.** Added three short jogger lines: one for the poll reads (wire index and own wire
   file, ask index, `STATE_OF_PLAY.md`, newest `RULINGS_*.md` page), one for `START_FAST.md` and
   `AGENT_READING_MAP.md`, and one for `FRIEND_READY_FLOOR.md` when closing a row.

**Checks.** Truth check: `npm run audit:docs -- --check` PASS; `npm run verify:agent-doc-links`
PASS; `npm run verify:wake-cards` PASS; `npm run check:doc-claims` PASS; `git diff --check` clean.
Fixes (`697a34fd`): `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run check:doc-claims`, `npm run verify:wake-cards` and `git diff --check` PASS. The truth check
made no `MEMORY_JOGGER.md` edit; the fixes job edited the jogger, `CHANNEL.md`, this page and the
README rows only. No code, test, copy, gate, decision row or verdict change.
