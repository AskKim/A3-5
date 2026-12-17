SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Ask line fresh-eyes read — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/team/ASK.md`](../team/ASK.md) on fresh `origin/main` `a59a55945` (`a59a55945bdc82aad0f122cda1f983f2c14ceacc`). All 37 lines (26 non-blank) were read and each path, command and rule was checked against the tree, the ask helper and both ask gates. The page was not edited; no code or copy changed.

**Result: 4 breaks.** Each row names the line and a one-sentence fix.

**Fix status (2026-12-17):** all four breaks are fixed in [`ASK.md`](../team/ASK.md) in `0a54f8b32`. Only `ASK.md` changed; no script, author template, ask entry or index changed, and the Rule 1 enforcement gap is recorded on the page.

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 9-10 | "It is for the two assistants and for Casey, Jamie and Frank." | `docs/agent/team/README.md` calls Bea, Bo and Casey the three assistants. The ask roster in `scripts/lib/teamAsk.ts` and `scripts/lib/teamWire.ts` is the six people `bea`, `bo`, `terry`, `jamie`, `frank`, `casey`, and `docs/agent/team/ask/terry.md` exists. `docs/agent/team/WIRE_HOWTO.md` lists Terry with the other five and `docs/agent/team/CHANNEL.md` names the six people. Line 13 of this page itself lists `terry.md`, so line 10 leaves Terry out and also calls only two people assistants. | Say the ask line is for all six people on the roster: Bea, Bo, Terry, Jamie, Frank and Casey (or the three assistants and the other teammates). |
| 3 | Rule 1: "Ask one question per entry." | `scripts/ask-append.ts` and `scripts/lib/teamAsk.ts` accept any `--question` text, and `askEntryProblems` in `scripts/lib/teamAsk.ts` does not reject several questions in one entry. `openQuestions` counts one open question per entry. The live `docs/agent/team/ask/bo.md` has `2026-12-16 07:24 CST` with "Three questions, one message" and `2026-12-14 05:14 CST` with "Two questions, one line each", and `npm run verify:ask` passes with 22 entries and 2 open questions. | Either split those entries and make the helper and gate enforce one question per entry, or change Rule 1 to say the ask line accepts related questions in one entry and the index counts one open question per entry. |
| 21 | The answer example uses `--answers "bo.md 2026-12-13 15:50 CST"`. | `docs/agent/team/ask/bo.md` has no question at `2026-12-13 15:50 CST`; its headings for that day are 12:08, 11:12 and 09:08 CST. `findQuestion` in `scripts/lib/teamAsk.ts` matches the file and clock exactly, and running the line 21 command printed `[ask:append] REFUSED — no question at "bo.md 2026-12-13 15:50 CST"` and exited 1 with nothing written. In a temporary copy of the ask folder, the question command worked and an answer command with the existing reference `bo.md 2026-12-14 23:11 CST` worked, wrote the `- Answers:`, `- Answer:` and `- Answered:` lines and rebuilt the index. | Replace the sample reference with a real question such as `bo.md 2026-12-14 23:11 CST`, and update the same stale example in the author templates and helper comments. |
| 29-30 | "The entries that lived in this file were moved verbatim into `docs/agent/team/ask/bo.md`, under their own headings (`Buffy B` resolves to `bo`)." | Before the split, `docs/agent/team/ASK.md` at `f9b505b97^` held three entries under `### ... — Buffy B`; commit `f9b505b97` copied them into `docs/agent/team/ask/bo.md`. The 11:12 and 09:08 entries still match exactly, but the 12:08 entry now reads `docs/agent/rules/MEASURING.md` where the old file read `docs/agent/MEASURING.md` after path rewire `ad82a13d3`, so the current copies are not all verbatim. | Say the entries moved into `bo.md` under their own headings with the later MEASURING path fix applied (or drop "verbatim"), and keep the note that `Buffy B` resolves to `bo`. |

**Fix status by row (2026-12-17).** Each break is fixed in `0a54f8b32`:

- Lines 9-10 — fixed in `0a54f8b32`: the page now names the three assistants Bea, Bo and Casey and includes Terry, Jamie and Frank.
- Line 3 (and the index shape at lines 23-24) — fixed in `0a54f8b32` as a recorded script gap: Rule 1 keeps one question per entry and states that the helper and `verify:ask` accept several questions today and the index counts one open question per entry; the index description now says entries still holding an open question and one open count per entry.
- Line 21 — fixed in `0a54f8b32`: the answer example now references the real question `bo.md 2026-12-14 23:11 CST`, and that exact command appended the answer in a temporary ask folder.
- Lines 29-30 — fixed in `0a54f8b32`: the entries are said to have moved into `bo.md` under their own headings, with the later MEASURING path rewire for the 12:08 entry named; "verbatim" is gone.

### What matched

- All 37 lines (26 non-blank) were read. Every named path exists: `docs/agent/team/ask/`, `bea.md`, `bo.md`, `terry.md`, `jamie.md`, `frank.md`, `casey.md` and `INDEX.md`.
- `npm run verify:ask` passes with 6 author files, 22 entries and 2 open questions; `npm run verify:ask-index` passes with 6 author files, 22 entries and 2 open questions; `npm run ask:index` exits 0, rebuilds `docs/agent/team/ask/INDEX.md` from 6 author files and leaves no diff.
- The ask entry shape matches the helper and `verify:ask`: heading `### YYYY-MM-DD HH:MM CST|CDT — <author>`, a question under `- Question:`, and an answer under `- Answers:`, `- Answer:` and `- Answered:`. The helper refuses another author's `--file`, an entry with both or neither part, an answer without `--answered` or `--answers`, an answer naming a missing question, and a legacy `Buffy A` or `Buffy B` as `--author`. `src/domain/__tests__/teamAskPerAuthor.test.ts` passed its 5 tests in a focused run.
- In a temporary copy of the ask folder, `npm run ask:append` as called by the script appended a question with `--author bea --question "Probe question?"` and an answer with `--author bea --answer ... --answers "bo.md 2026-12-14 23:11 CST"`, rebuilt `INDEX.md`, and produced the expected heading and fields. The question example on line 19 works as written; the generic answer form on line 34 works when the named question exists.
- The index and open-count rules match `scripts/lib/teamAsk.ts` and both gates. `renderAskIndex` writes six rows in roster order with the newest entry clock, `openQuestions` count and a 160-character one-line gist; `docs/agent/team/ask/INDEX.md` row `bo` shows 2 open and the total summary shows 2 open, matching the current files. `checkAskIndex` byte-compares the rendered page, fails on a stale or hand-edited index and names `npm run ask:index`; `verify:ask` and `verify:ask-index` both ride `scripts/gates.json` lines 44-45 and `.github/workflows/ci.yml` lines 148 and 160.
- Legacy names on line 37 match `resolveAuthor` in `scripts/lib/teamWire.ts`: `Buffy A` resolves to `bea`, `Buffy B` resolves to `bo`, and the append helper refuses legacy names for new entries with the short name in the refusal.
- `CHANNEL.md` lines 163-164 says the ask line is split into `docs/agent/team/ask/` with its own index, helper and gate; `WIRE_HOWTO.md` lists the same six people and the same legacy names. The ask folder has no `chats.md`; `scripts/lib/teamAsk.ts` says chats have no ask file, and `ASK.md` does not claim one. The only disagreement with those pages is the missing Terry on line 10.

### Notes (not counted as breaks)

- The same stale answer reference `bo.md 2026-12-13 15:50 CST` appears in the `PART 1` template of all six author files under `docs/agent/team/ask/`, in the `scripts/lib/teamAsk.ts` comment at line 25 and its `ANSWERS_LINE` comment, and in the `scripts/verify-ask.ts` failure text at line 318. The page line 21 is the page break; those copies should be aligned when the page is fixed.
- The two multi-question entries in `docs/agent/team/ask/bo.md` are the live evidence for the Rule 1 break. Changing the page wording does not change those entries; enforcing one question per entry in the helper would be a script and test change, not a docs-only job.
- The index "Open" column counts open entries as questions; with Rule 1 followed, one entry is one question. Today the two open `bo.md` entries at `2026-12-16 09:55 CST` each ask one thing, so the current 2 open count is right.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `a59a55945bdc82aad0f122cda1f983f2c14ceacc` (`a59a55945`), fetched at the start of the read; `docs/agent/team/ASK.md`, `scripts/lib/teamAsk.ts`, `scripts/ask-append.ts`, `scripts/ask-index.ts`, `scripts/verify-ask.ts` and `scripts/verify-ask-index.ts` unchanged on that tip. Read-only on `ASK.md`; docs only.

**Commands run.**

| Command | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt written to `/tmp/pf-rules-receipt.*.json` |
| `npm run plans:sync` | PASS; 1 live claim, 1 stale warning for `workorder-android-sign-in-return` |
| `npm run verify:ask` | exit 0; `6 author file(s), 22 entry(s), 2 open question(s); newest 2026-12-16 09:55 CST by bo` |
| `npm run verify:ask-index` | exit 0; `INDEX.md matches 6 author file(s) holding 22 entry(s), 2 open question(s)` |
| `npm run ask:index` | exit 0; rebuilt `INDEX.md` from 6 author files; no diff |
| `npm run ask:append -- --author bea --answer "the answer" --answered "what it rests on" --answers "bo.md 2026-12-13 15:50 CST"` | exit 1; `[ask:append] REFUSED — no question at "bo.md 2026-12-13 15:50 CST"`; nothing written |
| `tsx scripts/ask-append.ts` in a temporary copy of `docs/agent/team/ask/` | two PASS lines: `--question "Probe question?"` and `--answer ... --answers "bo.md 2026-12-14 23:11 CST"`; entry headings and fields written; index rebuilt; temp folder removed |
| `npx vitest run src/domain/__tests__/teamAskPerAuthor.test.ts` | 5 tests passed |
| old `ASK.md` at `f9b505b97^` compared with `docs/agent/team/ask/bo.md` | 3 entries; 11:12 and 09:08 exact; 12:08 differs by the `docs/agent/rules/MEASURING.md` path rewire in `ad82a13d3` |
| path existence check for all ask files and `INDEX.md` | all present |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-5 | three top rules | break at line 3 (one question per entry not enforced and current entries hold several); rules 2, 4 and 5 match |
| 7-10 | human intro and audience | break at lines 9-10 (Terry omitted; "two assistants" vs three assistants) |
| 12-15 | ask folder, six author files, one writer per file | match; all six files exist, helper refuses another author's file |
| 17-21 | one command and worked examples | break at line 21 (stale answer reference); line 19 question example and the command mechanism match |
| 23-25 | generated index, open count, gist, verify and fix commands | match helper, `verify:ask-index` and `ask:index` |
| 27-30 | Part 2 history and signpost | break at lines 29-30 (moved entries not all verbatim today); line 30 signpost matches |
| 32-37 | folder, question/answer commands, gates, legacy names | match; line 34 generic answer command works with an existing question; gates in `gates.json` and CI |

**Checks for this findings page.** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:ask`, `npm run verify:ask-index` and `git diff --check` run on this branch before landing; results are in the landing report. No rule-page edit, code or copy change.
