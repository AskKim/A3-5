SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Memory and judgement fresh-eyes read — 2026-12-16

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/MEMORY_AND_JUDGEMENT.md`](../rules/MEMORY_AND_JUDGEMENT.md) on fresh `origin/main` `298489ced`. All 45 lines (33 non-blank) were read word for word, and each path, rule and claim was checked against the tree, the memory jogger, and `AskKim/buffy` `agent/TOKEN_FREE_WORK.md`. The read made no rule page edit; the follow-up wording fixes landed in `701dbe67d`, with row 5 (line 25) skipped as rulings work and later fixed in `298ca5d7a` (2026-12-17). No code, copy, `TAG_READINESS` or verdict changed.

**Result: 8 breaks in the rule page.** Seven are wording fixes applied in `701dbe67d`; line 25 was skipped as rulings work in that fix and fixed in `298ca5d7a` (2026-12-17). The page has no Markdown links or backticked paths, so no link is broken; the only location reference is line 21's "team folder's state page", which was stale. The page was last edited 2026-12-13 before the 2026-12-16 memory rules, and 2026-12-17 after the row 5 fix.

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 12 | "anything that fails these questions should not be written at all" | Today's memory rules allow non-record working memory: `AskKim/Misc` `todo/<assistant>.md` scratch pads and `logs/<assistant>/` recovery logs, the shared chat-box artifact, and `AskKim/Misc` `staging/<job>/` notes (`MEMORY_JOGGER.md` lines 18, 36-39; `MISC_BRIDGE.md`; `TOKEN_FREE_WORK.md`). | Say "should not be written into the durable record; non-record working memory belongs in the scratch pad, recovery log, staging shelf or chat box." |
| 19 | "It goes in the repo, in a page a newcomer is told to read." | Today's memory rules require a pointer where every assistant reads on every poll: `TOKEN_FREE_WORK.md` says "Add one line for it where every assistant reads on every poll"; `MEMORY_JOGGER.md` is read on every poll and each line names the page that says it in full; `docs/agent/README.md` says a rules page needs its pointer in the always-loaded file. | Add "with one line in `docs/agent/MEMORY_JOGGER.md` so every poll points at it." |
| 21 | "Keep it in scratch or in the team folder's state page, dated, and expect it to be replaced rather than corrected." | State pages moved to `docs/agent/state/`: `docs/agent/README.md` says `state/` pages are rewritten as the work moves; `MEMORY_JOGGER.md` says running state lives in `docs/agent/state/`; the team folder holds only `STATE_OF_PLAY.md`, and scratch pads live in `AskKim/Misc` `todo/<assistant>.md` (working memory only, not the record). | Change "the team folder's state page" to "`docs/agent/state/`" and name the scratch pad as `AskKim/Misc` `todo/<assistant>.md`. |
| 22 | "Decisions keep the reason and the person." | `docs/decisions/decisions.json` rows have `why` (reason) but no person field; `scripts/verify-decisions.ts` allows only `id`, `decidedOn`, `decision`, `why`, `level`, `status`, `supersededBy`, `where`, `gate`, `invariants`; `docs/agent/team/DECISIONS.md` names a person in 12 of 43 bullets. | Add a `decidedBy` field to the decision ledger and its schema, or change the rule to keep the reason and the date and name the owner only when the owner made the call. |
| 25 | "A ruling, with the reason, in the owner's own terms, and where it is enforced (a test, a gate, a file)." | `docs/agent/team/RULINGS_2026-12-13.md` has 12 rulings; 8 have no enforcement pointer (Money goes with its module; A temporary holding field; Tasks, Shows, Legs; Hidden means not loaded; Test data sets; the second lighter app; Ceilings; Land one at a time), though the page header says each entry names where it must be enforced. | Add the enforcement pointer to those 8 rulings, or soften line 25 to "where one exists". |
| 28 | "The command that produces a number, rather than the number." | Current rules require a quoted number to carry its command and base: `START_AS_A_NEW_ASSISTANT.md:142` ("A number is quoted with the command and the base that produced it. Say both, and name the build.") and `MEASURING.md:15` ("Every number we quote has exactly one command, one base, one direction and one file it lands in."); findings and state pages store dated numbers with both. | Change it to "Keep the command and base with the number; never keep a number without them." |
| 39 | "Date the page and name the commit it was true at." | Rules pages (including this one) carry only `**Last-Edited Timestamp:**` and no commit; findings and state pages name a base commit (for example `START_PAGE_FRESH_EYES_2026-12-16.md` and `DOC_REACHABILITY_2026-12-16.md`). | Say "Date the page, and name the base commit on findings and state pages; rules pages carry `Last-Edited Timestamp`." |
| 40 | "Supersede, never silently rewrite. A wrong page that is marked superseded teaches more than a deleted page." | `docs/agent/README.md:26-28` says "`state/` pages are rewritten as the work moves. `reports/` pages are never rewritten; a newer report is a new page."; current rules pages are edited in place (for example `START_AS_A_NEW_ASSISTANT.md` and `MEMORY_JOGGER.md` were updated on 2026-12-16), and `STATE_OF_PLAY.md` says any line that can go stale carries its own date. | Limit it to wrong durable pages and decisions: "Supersede a wrong durable page or decision; rewrite dated state pages in place and add a new report rather than editing an old one." |

**Fix status (2026-12-16, commit `701dbe67d`).**

- **Line 12 — fixed in `701dbe67d`:** the test applies to the record; working memory (`AskKim/Misc` scratch pads, recovery logs, the chat box, staging notes) is allowed and is not the record.
- **Line 19 — fixed in `701dbe67d`:** added the one-line `docs/agent/MEMORY_JOGGER.md` pointer where every assistant reads on every poll.
- **Line 21 — fixed in `701dbe67d`:** state pages live under `docs/agent/state/`; scratch pads live at `AskKim/Misc` `todo/<assistant>.md`.
- **Line 22 — fixed in `701dbe67d`:** decisions keep the reason (`why`) and the date; the schema has no person field.
- **Line 25 (row 5) — skipped in `701dbe67d`, fixed in `298ca5d7a` (2026-12-17):** the 8 of 12 rulings without an enforcement pointer now have one; see the row 5 fix status below.
- **Line 28 — fixed in `701dbe67d`:** every quoted number has its command and base beside it, never the number alone.
- **Line 39 — fixed in `701dbe67d`:** rules pages carry `Last-Edited Timestamp`; findings and state pages name a base commit.
- **Line 40 — fixed in `701dbe67d`:** supersede does not mean never rewrite; state pages are rewritten as work moves, reports are never rewritten, and rules pages are edited in place (`docs/agent/README.md`).

**Row 5 fix status (2026-12-17, commit `298ca5d7a`).**

- **Line 25 (row 5) — fixed in `298ca5d7a`:** added enforcement pointers to the 8 rulings that had none in `docs/agent/team/RULINGS_2026-12-13.md`: Money goes with its module; A temporary holding field; Tasks, Shows, Legs; Hidden means not loaded; Test data sets; The second, much lighter app; Ceilings; and Land one at a time. The page has 12 entries. The staged file had 9 numbered sections; section 1 (field/button ownership) already named its audit record `docs/agent/rules/MODULE_FIELD_HOMES.md`, so it stayed unchanged and only the 8 open pointers were added. The page's `Last-Edited Timestamp` is 2026-12-17. All named paths and checks were re-checked on fresh `origin/main` `7407b7b88` before landing.
- **Gaps kept visible:** the holding-field ruling and the lighter-app ruling have no check, and their entries say so; the lighter-app ruling is a plan in `docs/agent/rules/PEDIGREE_EXPRESS_PLAN.md`. `scripts/verify-storage-stress.ts` and `npm run verify:storage-stress`, named in `docs/agent/rules/DOC_CLAIMS.md`, do not exist in `scripts/` or `package.json`.
- **Staged pointer corrected:** the staged Test data sets line called Storage Stress the route `?route=storage-stress`. It is a full-page view inside `src/components/AdminScreen.tsx`, opened from Admin → Storage Stress; `src/app/__tests__/storageStressHiding.test.ts` asserts it is not a route. The added line says that and names the importer test and `verify:hidden-omission`.

### What matched

- **No paths or links to break:** the page has no Markdown links, backticked paths or commands; the only location reference is line 21, counted above.
- **The jogger's two citations still hold:** `MEMORY_JOGGER.md` cites this page for "An artifact is scratch paper; it retires once its facts are in the repo" and "The repo is the record; a chat can be lost"; line 12 still says a chat's memory dies with the chat and what survives is what someone wrote into the repo.
- **Line 20 still matches:** "do not store the number; store the command" agrees with `MEASURING.md` rule 5 ("Never type a number into a plan or a wire entry. Quote the command and let the reader run it.") and `STATE_OF_PLAY.md` ("read it instead of trusting a hash"); line 28 is the over-broad version.
- **Line 22's fact half still matches:** findings and state pages name the base commit they were measured at, and `MEASURING.md` requires a command, base and direction beside a number.
- **Lines 26, 27 and 29 still match:** the lessons log has four parts including "how to notice next time"; `OWNERSHIP.md` and `AGENT_READING_MAP.md` hold who owns a surface and which page a newcomer reads; failure records keep what the log said, what it meant and what was wrong underneath.
- **Lines 32 and 35 still match:** `STATE_OF_PLAY.md` tells the reader to read the tip instead of trusting a hash; `verify:rule-duplication` is the gate behind "link instead".
- **Lines 38 and 41 still match:** pages keep one subject; the two lessons logs are marked "one of two" and are to be merged later (`START_AS_A_NEW_ASSISTANT.md:126`).
- **Line 45 still matches:** `START_AS_A_NEW_ASSISTANT.md` ends with "If you are stuck, the answer is usually in `docs/agent/` already."

### Notes (not counted as breaks)

- **Line 42** ("End with how to notice next time, or the page is an anecdote") matches the lessons log's four-part shape, but current findings and state pages end with checks rather than a notice-next-time section. Treat it as advice for lessons and trap notes, or add the line to findings pages.
- **Line 41** ("merge on evidence rather than on seniority") does not conflict with `team/README.md`'s ladder: the ladder says a senior's judgement decides what a number means, not how duplicate pages are merged.

## PART 2 — FOR AI / DEVELOPERS

**Base:** fresh `origin/main` `298489ced97c42e8cd9eeaf94871ef7de923b162` (`298489ced`), fetched 2026-12-16 from `AskKim/A3-5`. The rule page is unchanged from `baad0edbd` (2026-12-13) through `298489ced`; the memory jogger was updated on 2026-12-16 in `697a34fdd` and `298489ced`. **Follow-up (2026-12-16):** wording fixes applied in `701dbe67d`; line 25 skipped as rulings work. **Row 5 follow-up (2026-12-17):** enforcement pointers added in `298ca5d7a`; see the row 5 fix status above.

**Method:** read all 45 lines of `docs/agent/rules/MEMORY_AND_JUDGEMENT.md`; checked every path, link, command and rule against the tree, `docs/agent/MEMORY_JOGGER.md`, `AskKim/buffy` `agent/TOKEN_FREE_WORK.md`, `docs/agent/README.md`, `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`, `docs/agent/rules/MEASURING.md`, `docs/agent/team/DECISIONS.md`, `docs/agent/team/RULINGS_2026-12-13.md`, `docs/decisions/decisions.json`, `scripts/verify-decisions.ts`, `docs/agent/team/STATE_OF_PLAY.md`, `docs/agent/team/MISC_BRIDGE.md` and `docs/agent/rules/OFF_HOURS.md` (now `AskKim/buffy` `agent/TOKEN_FREE_WORK.md`). Read-only during the check; the follow-up wording edits landed in `701dbe67d`; docs only; no code, test, copy, gate, decision row or verdict changed.

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-8 | SPDX, title, `Last-Edited Timestamp` | match |
| 10-12 | intro, durability, scratch and repo | break at 12 |
| 16-22 | four questions | breaks at 19, 21, 22; 20 matches |
| 24-29 | what we keep | breaks at 25, 28; 26, 27, 29 match |
| 31-35 | what we drop | match |
| 37-42 | how to write one | breaks at 39, 40; 38, 41 match; 42 note |
| 44-45 | judgement question | match |

**Break details.**

1. **Line 12 — non-record working memory is allowed today.** `TOKEN_FREE_WORK.md` says to talk in the shared chat-box artifact and to pre-stage notes in `AskKim/Misc` `staging/<job>/`; `MEMORY_JOGGER.md` lines 36-39 allow scratch pads and recovery logs in `AskKim/Misc`; `MISC_BRIDGE.md` describes both as not the record. The page's "should not be written at all" is too absolute.
2. **Line 19 — durable knowledge needs a poll pointer.** `TOKEN_FREE_WORK.md` says "Add one line for it where every assistant reads on every poll"; `MEMORY_JOGGER.md` is that page; `docs/agent/README.md` says a rules page needs its pointer in the always-loaded file. "A page a newcomer is told to read" is not the current placement rule.
3. **Line 21 — state pages moved.** `docs/agent/README.md` says `state/` pages are rewritten as the work moves; `MEMORY_JOGGER.md` says running state lives in `docs/agent/state/`; `docs/agent/team/` holds only `STATE_OF_PLAY.md`. Scratch pads are in `AskKim/Misc` `todo/<assistant>.md`.
4. **Line 22 — the decision ledger has no person field.** `docs/decisions/decisions.json` rows have `why` but no `decidedBy`; `scripts/verify-decisions.ts` rejects unknown keys; `docs/agent/team/DECISIONS.md` names a person in 12 of 43 bullets.
5. **Line 25 — 8 of 12 rulings lack an enforcement pointer.** `docs/agent/team/RULINGS_2026-12-13.md` has 12 entries; 4 name where they are enforced (ARBA identity, field/button ownership, V3 tag, pedigree depth), and 8 do not, though the page header says each entry names where it must be enforced.
6. **Line 28 — numbers are kept with their command and base.** `START_AS_A_NEW_ASSISTANT.md:142` and `MEASURING.md:15` require the command and base beside a quoted number; findings and state pages store dated numbers with both. "Rather than the number" is too absolute.
7. **Line 39 — rules pages do not name a commit.** This page and other rules pages carry `**Last-Edited Timestamp:**` only; findings and state pages name a base commit. The instruction needs to say which page type does which.
8. **Line 40 — state pages are rewritten and reports are new pages.** `docs/agent/README.md:26-28` says `state/` pages are rewritten as the work moves and `reports/` pages are never rewritten; current rules pages are edited in place. "Supersede, never silently rewrite" is too broad.

**Checks.** `npm run audit:docs -- --check` PASS; `npm run verify:agent-doc-links` PASS; `git diff --check` clean. Follow-up after `701dbe67d` and this status update: the same three checks pass. Row 5 fix in `298ca5d7a` reran the same three checks on its branch. The read made no rule page edit; the follow-up wording fixes landed in `701dbe67d` and the row 5 rulings edit landed in `298ca5d7a`; no code, copy, `TAG_READINESS` or verdict change.
