SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Recap rule fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/RECAP.md`](../rules/RECAP.md) on fresh `origin/main`
`3c91f9423` (`3c91f94232c587632bd37ab67b224172d9ad2932`). All 43 lines (30 non-blank) were read word
for word. Every claim, link, quote, line range, count and named commit was checked against the tree,
the A3-5 rule and team pages it points to or overlaps, and the shared template in `AskKim/buffy`
`agent/RECAP_TEMPLATE.md` at `ee2c035e4` and current `main`. The source page was not edited; no code or
copy changed.

**Result: 3 breaks.**

**Fix status:** fixed on 2026-12-17 in `42e0eef34` — all 3 breaks applied in the proposed wording
(template link on lines 9 and 25, the `humanAttentionRegister.ts` owner-queue row at §6, and the
`Tests You Can Ask For`, `Timer and watcher check` and `Where I was cold` sections named), and the
duplicate stale `docs/README.md` RECAP row removed.

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 9, 25-26 | "in the shape of `agent/RECAP_TEMPLATE.md` in `AskKim/buffy`" and "Link to it rather than copying the sections here." | `docs/agent/rules/RECAP.md` has no Markdown links (`rg` returns none). Commit `5e6f58dbe` replaced the previous relative link `[RECAP_TEMPLATE.md](../team/RECAP_TEMPLATE.md)` with plain code-formatted paths `agent/RECAP_TEMPLATE.md` in `AskKim/buffy`. The template exists at `AskKim/buffy` `agent/RECAP_TEMPLATE.md` (buffy commit `ee2c035e4` and raw `main`), but this page does not link to it; `verify:agent-doc-links` has no link to check. | Turn the template path into a Markdown link to `https://github.com/AskKim/buffy/blob/main/agent/RECAP_TEMPLATE.md` on lines 9 and 25, or drop the "Link to it" instruction. |
| 33-36 | "the template's §6, `Waiting on You`, has three groups and never one long list: items settled since the last Recap, so no action; the queue already waiting on her, so it is not repeated here; and what needs her hands, with the path into the app so she can go straight to it." | The buffy `agent/RECAP_TEMPLATE.md` §6 has those three groups plus: "Each item is also a row in `src/domain/humanAttentionRegister.ts`, the single owner queue, with its id, path or state." `src/domain/humanAttentionRegister.ts:13` calls itself "The single source of the owner's queue". `RECAP_TEMPLATE_FRESH_EYES_2026-12-17.md` break 3 fixed in `c7fa81ed4` records the same requirement. | Add that every "needs your hands" item is also a row in `src/domain/humanAttentionRegister.ts`, the single owner queue, with its id, path or state. |
| 36-37 | "The other sections point the reader at what landed, the reusable systems, the docs, what was learned about the site, and where the run stopped." | The buffy template has nine sections. This list names §1, §2, §3, §4 and §7 only; it omits §5 `Tests You Can Ask For`, §8 `Timer and watcher check` and §9 `Where I was cold` (template headings; see `RECAP_TEMPLATE_FRESH_EYES_2026-12-17.md` line coverage). | Name the tests, timer and watcher check, and where-I-was-cold sections in the "other sections" sentence. |

**What matched.**

- Path: `AskKim/buffy` `agent/RECAP_TEMPLATE.md` exists at buffy commit `ee2c035e4` and current `main`.
  `docs/agent/state/docs-move-batch-1-2026-12-17.md:19,48` records the move from
  `docs/agent/team/RECAP_TEMPLATE.md` to `agent/RECAP_TEMPLATE.md` in buffy commits `eab1e709b` and
  `ee2c035e4`; the A3-5 copy is gone.
- Shape: the buffy template has the title line `Dev — Recap (YYYY-MM-DD)`, says the word Queue never
  goes in that title, has nine sections in order and says "Do not add a tenth"; this matches lines
  11-12, 25-28 and 39-41. `RECAP.md` has the SPDX header and no Last-Edited timestamp (note).
- Rule pointers agree: `START_AS_A_NEW_ASSISTANT.md:114`, `START_FAST.md:78`,
  `AGENT_READING_MAP.md:99`, `docs/agent/team/README.md:28` and `docs/agent/README.md:160` name the
  same `AskKim/buffy` path and the same rule. `WORKING_TOGETHER.md` rule 8 and
  `docs/decisions/decisions.json:1605` say the shared template belongs in `AskKim/buffy`.
- Source: `docs/agent/team/wire/` and `docs/agent/team/ask/` exist, with `wire/INDEX.md` and
  `ask/INDEX.md`; repo files and git history exist. `RECAP.md` names no commit to check.
- Saving and rotation: the template says "Keep this template, the newest Recap and the one before it.
  When a third is written, the oldest goes. First in, first out." This matches lines 14-16 and 39-41.
  `OFF_HOURS.md:10` (now `AskKim/buffy` `agent/TOKEN_FREE_WORK.md`) places the shared chat-box artifact in the account's shared document store, not in
  the repo, which is consistent with "doc artifact".
- The template findings page `RECAP_TEMPLATE_FRESH_EYES_2026-12-17.md` records the earlier 12-section
  buffy copy; after docs-move batch 1 (`ee2c035e4`), the buffy copy is aligned to the nine-section
  A3-5 copy and includes the `c7fa81ed4` fix.
- `docs/README.md:352` has the current "no tenth section" row; line 350 had a duplicate stale
  row saying "no eighth section" and naming `RECAP_TEMPLATE.md` (outside this page; noted). The
  duplicate row was removed in `42e0eef34`.
- `npm run audit:docs -- --check`, `npm run verify:agent-doc-links` and `git diff --check` pass; see
  PART 2 for the numbers.

**Notes and what could not be verified.**

- Lines 30-31 name "the artifacts in the archive" without defining the archive. `docs/archive/README.md`
  describes superseded pages, `AskKim/buffy/archive/` holds archived reports and proof, and
  `OFF_HOURS.md:10` places chat artifacts in the shared document store, outside the repo. Not counted as
  a break because the archive may be external; the rule should name it.
- No Recap pages exist in A3-5 (`find . -iname '*recap*'` returns only `docs/agent/rules/RECAP.md` and
  the template findings page) or in the `AskKim/buffy` tree (only `agent/RECAP_TEMPLATE.md` and archive
  pages). The newest-two rotation and the actual doc-artifact saving could not be verified in either
  tree.
- `RECAP.md` has no Last-Edited timestamp; `audit:docs` passes. Not counted as a break.
- `docs/README.md:350` is the duplicate stale row noted above; outside this page; removed in
  `42e0eef34`.
- The template's §6 owner-queue sentence comes from the template fix `c7fa81ed4`; `RECAP.md` was not
  updated with it in the read and was updated in `42e0eef34`.
- `RECAP.md` names no command, line range, URL or commit; there are no named commit hashes to check.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `3c91f94232c587632bd37ab67b224172d9ad2932` (`3c91f9423`), fetched at the
start of the read. `docs/agent/rules/RECAP.md` is 43 lines (30 non-blank), last changed in
`5e6f58dbe` on 2026-12-17 09:16:08 UTC. Source page not edited; only this findings page and the two
README rows were added. `AskKim/buffy` `agent/RECAP_TEMPLATE.md` was read at
`ee2c035e4af9d70fcb912be7ad61f10e153a0720` and current `main`; both match the template findings page
commit `c7fa81ed4` shape.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; loaded `AGENTS.md`, `GEMINI.md`, `prompts/master_system_prompt.md` |
| `git fetch origin main`, `git rev-parse FETCH_HEAD` | `3c91f94232c587632bd37ab67b224172d9ad2932` at read start |
| `wc -l`, non-blank count and last commit on target | 43 lines, 30 non-blank; `5e6f58dbe` (2026-12-17 09:16:08 UTC) |
| `git log -p -- docs/agent/rules/RECAP.md` | Created `a2c28f9a9`; nine-section fix `96656ccb7`; docs-move pointer `5e6f58dbe` replaced the relative link with a code path |
| `rg` Markdown link pattern on `RECAP.md` | none |
| Read `AskKim/buffy` `agent/RECAP_TEMPLATE.md` at `ee2c035e4` and `main` | Title, nine sections, no tenth; §6 three groups plus owner-queue row; §5, §8 and §9 headings present |
| `AskKim/buffy` tree API | No Recap files; only `agent/RECAP_TEMPLATE.md`, `archive/` reports and other pages |
| `find . -iname '*recap*'` | Only `docs/agent/rules/RECAP.md` and `docs/agent/findings/RECAP_TEMPLATE_FRESH_EYES_2026-12-17.md` |
| `docs/agent/state/docs-move-batch-1-2026-12-17.md` | Records the move of `RECAP_TEMPLATE.md` to buffy `agent/RECAP_TEMPLATE.md` in `eab1e709b` and `ee2c035e4` |
| `rg -n -i "recap"` across rules, team, state, decisions and start pages | Start/map/README rows match the buffy path; `docs/README.md:350` stale duplicate row; `humanAttentionRegister.ts:13` names the owner queue |
| `npm run audit:docs -- --check` | PASS: 4,630 files scanned, 70 READMEs, 0 findings |
| `npm run verify:agent-doc-links` | PASS: 3,405 Markdown links across 499 files and 216 fragments |
| `git diff --check` | PASS |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-4 | SPDX header, title | match |
| 5-6 | PART 1 heading | match |
| 8-9 | Recap answer shape and `AskKim/buffy` path | path exists; link instruction break at 9, 25-26 |
| 11-12 | Title line, no Queue, nine sections, no tenth, write from repo and chats | matches template; no check on the "never from memory" policy |
| 14-16 | Saved as doc artifact before sending; newest two kept, oldest goes | matches template wording; rotation not verifiable in tree |
| 18 | Not a chat summary; say so when nothing landed | rule statement; no conflicting page found |
| 20-23 | PART 2 heading, when the rule fires, reply shape and never unsaved | matches rule statement; no conflicting page found |
| 25-28 | The shape, "Link to it", title line, nine sections | link break at 25-26; rest matches |
| 30-31 | Source: repo, chats, files, git history, wire, ask, archive artifacts, never memory | wire/ask/files/history exist; "archive" not defined (note) |
| 33-36 | Template §6 Waiting on You | break: owner-queue row requirement omitted |
| 36-37 | The other sections point at landed, systems, docs, learned, where stopped | break: omits §5 tests, §8 timer/watcher check and §9 where cold |
| 39-41 | Saving and rotation repeated | matches template wording; rotation not verifiable in tree |
| 43 | Not a chat summary repeated | matches line 18 |

**Checks for this findings page.** `npm run audit:docs -- --check` PASS: 4,630 files scanned, 70
READMEs, 0 findings; `npm run verify:agent-doc-links` PASS: 3,405 Markdown links across 499 files and
216 fragments; `git diff --check` PASS. `RECAP.md`, code and tests remain untouched.
