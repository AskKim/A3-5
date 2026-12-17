SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Team README fresh-eyes read — 2026-12-16

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/team/README.md`](../team/README.md) on fresh `origin/main` `33d4b5b29` (the page was unchanged from `fba6b77a3` through `33d4b5b29`). All 108 lines (68 non-blank) were read word for word, and each path, rule, name and role was checked against the tree, the wire roster, `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`, `START_FAST.md`, `LANDING.md`, `WORKING_TOGETHER.md`, `AGENT_READING_MAP.md`, `docs/agent/team/OWNERSHIP.md`, `CHANNEL.md`, `ASK.md`, `WIRE_HOWTO.md`, `WIRE.md`, `RECAP_TEMPLATE.md`, `docs/agent/rules/RECAP.md`, `docs/decisions/decisions.json` and `scripts/lib/teamWire.ts`. The team page was not edited; no code, copy, gate, decision row or verdict changed.

**Result: 6 breaks in the page.** Every named path exists. The breaks are a stale file count, a recap-template location disagreement, a stale "Today's" rulings line, a landing instruction missing the cloud-chat path, stale `Buffy A`/`Buffy B`/`Buffy C` labels, and a roster that omits Terry, Jamie and Frank.

**Fix status (2026-12-17):** all six breaks are fixed in [`docs/agent/team/README.md`](../team/README.md) in `129d263d3`. Only the team page and this findings page changed; no script or other page changed. The ladder and second-round rule now match the starter page and the rule pages as they stand.

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 5 | "This folder holds six short files" | `docs/agent/team/` has 13 files: `ASK.md`, `CHANNEL.md`, `CROSS_TALK_FINDINGS.md`, `DECISIONS.md`, `LANDED.md`, `MISC_BRIDGE.md`, `OWNERSHIP.md`, `README.md`, `RECAP_TEMPLATE.md`, `RULINGS_2026-12-13.md`, `STATE_OF_PLAY.md`, `WIRE.md`, `WIRE_HOWTO.md`. The page lists 11 bullets (not counting itself or `WIRE_HOWTO.md` as its own bullet). | Drop the count ("This folder holds the team files") or update it to the current folder. |
| 28 | `RECAP_TEMPLATE.md` is listed as a file in this folder | `docs/agent/rules/WORKING_TOGETHER.md` rule 8 and `docs/agent/team/DECISIONS.md` (2026-12-16) say the shared recap template belongs in `AskKim/buffy` at `agent/RECAP_TEMPLATE.md`. The local `docs/agent/team/RECAP_TEMPLATE.md` still exists and `docs/agent/rules/RECAP.md` and `AGENT_READING_MAP.md` still link to it. | Reconcile the location and pointers: move the shared template to `AskKim/buffy` and update this line, `RECAP.md` and `AGENT_READING_MAP.md`, or keep the local copy and note why in rule 8. |
| 30 | "Today's is `RULINGS_2026-12-13.md`." | It is the only and newest rulings page, not today's page: the read is on 2026-12-17. `START_AS_A_NEW_ASSISTANT.md` line 110 says "the newest is `docs/agent/team/RULINGS_2026-12-13.md`"; `WORKING_TOGETHER.md` line 64 says "newest rulings page"; `AGENT_READING_MAP.md` says "the newest rulings page". | Say "The newest is `RULINGS_2026-12-13.md`." |
| 36 | "Land with `npm run land`, one branch at a time." | `docs/agent/rules/LANDING.md` Part 2 (line 87) says a cloud chat shell has no GitHub credentials, so `npm run land` cannot push its branch; the chat pushes the `queue-*` branch through the connected GitHub push and checks `origin/main` by hand. `START_AS_A_NEW_ASSISTANT.md` line 137 now carries that path. (`START_FAST.md` line 51 has the same gap.) | Add the cloud-chat push path or point to `LANDING.md` Part 2. |
| 59 | "Buffy A (Bea) is senior, Buffy B (Bo) has less time in this code base, and Buffy C (Casey) is junior with the least." | Today's wire roster in `scripts/lib/teamWire.ts` is `bea`, `bo`, `terry`, `jamie`, `frank`, `casey`, plus `chats`. `LEGACY_AUTHOR_NAMES` resolves only `buffy a` to `bea` and `buffy b` to `bo`; `Buffy C` is not a wire author. The starter page and other pages use Bea, Bo and Casey. | Use today's names (Bea, Bo, Casey); mention `Buffy A` and `Buffy B` only as old wire aliases if needed. |
| 59, 63-65 | The page names only Bea, Bo and Casey, and says "the three assistants discuss it" | Today's team has six people: the wire roster is `bea`, `bo`, `terry`, `jamie`, `frank`, `casey`. `START_AS_A_NEW_ASSISTANT.md` line 72 and `OWNERSHIP.md` line 7 say Casey, Terry, Jamie and Frank work the queue with Kim; the starter page line 84 keeps the ladder for Bea, Bo and Casey as Kim's coding team. | Name all six and their roles: keep the ladder for the three coding assistants (Bea, Bo, Casey) and name Terry, Jamie and Frank as the queue teammates; say "the three coding assistants" in the taste-call block. |

**Fix status by row (2026-12-17).** Each break is fixed in `129d263d3`:

- Line 5 — fixed: the count is gone; the page says "This folder holds the team files".
- Line 28 — fixed: the page points at the shared template in `AskKim/buffy` at `agent/RECAP_TEMPLATE.md` and says this folder keeps the copy the rule pages link to.
- Line 30 — fixed: "The newest is `RULINGS_2026-12-13.md`."
- Line 36 — fixed: the cloud-chat path is added, with the `LANDING.md` Part 2 link.
- Line 59 — fixed: the old `Buffy A`/`Buffy B`/`Buffy C` labels are gone; the page names Bea, Bo and Casey and adds all six people and their roles.
- Lines 59, 63-65 — fixed: the page names Terry, Jamie and Frank as the queue teammates and says "the three coding assistants" in the taste-call block.
- Lines 73-84 (second-round rule) — no change needed: the wording already matches `START_AS_A_NEW_ASSISTANT.md` and `START_FAST.md` as they now stand.

### Wording notes (not counted as breaks)

- **Line 23 — "one file per author."** The ask line is people only: six files (`bea`, `bo`, `terry`, `jamie`, `frank`, `casey`), no `chats.md`; the wire has seven authors including `chats`. `ASK.md` uses "author" too, so this is not a new error, but "one file per person" matches `START_AS_A_NEW_ASSISTANT.md` line 143 and avoids confusing the ask line with the seven-author wire.
- **Line 39 — "the two named ones."** The two protected branches are not named on this page; `START_AS_A_NEW_ASSISTANT.md` line 139 and `LANDING.md` line 13 list them as `failed-1797174786868-2df7169` and `failed-1797425408934-022acf1`. "A recent one" is the 24-hour grace period. The rule itself matches.
- **Line 47 — `todo/<assistant>.md` and `logs/<assistant>/`.** `START_AS_A_NEW_ASSISTANT.md` lines 61-66 name only `bea`, `bo` and `casey` for the scratch pads and recovery logs. Saying "the three coding assistants" would match.
- **Line 55 — "in the same change where it makes sense."** `START_AS_A_NEW_ASSISTANT.md` line 138 and `START_FAST.md` line 53 say to put your wire entry and your `LANDED.md` line in that same merge commit. The team line is looser and does not name the wire entry.
- **Line 36 — "The GitHub Merge button does not work here."** This matches `LANDING.md` ("you do not wait for a pull request or a review"); only the cloud-chat path is missing.
- **Line 59 — "Kim says that may not always be true, but Bea has been in it longest."** The starter page now calls the ladder "a position, not an analogy"; the three ranks themselves match, so this is wording, not a contradiction.

### What matched

- **All named paths exist:** `STATE_OF_PLAY.md`, `OWNERSHIP.md`, `DECISIONS.md`, `LANDED.md`, `WIRE.md`, `wire/INDEX.md`, `WIRE_HOWTO.md`, `CHANNEL.md`, `MISC_BRIDGE.md`, `ASK.md`, `ask/INDEX.md`, `CROSS_TALK_FINDINGS.md`, `RECAP_TEMPLATE.md`, `RULINGS_2026-12-13.md`, `../rules/RECAP.md`, `../rules/START_AS_A_NEW_ASSISTANT.md`. The external paths are `AskKim/Pedigree`, `AskKim/Misc`, `AskKim/Misc` `staging/<job>/`, `todo/<assistant>.md`, `logs/<assistant>/`, `AskKim/buffy` and `AskKim/pedigree-private`.
- **The ladder's ranks and roles match the starter page:** Bea is senior, Bo has less time in this code base, Casey is junior with the least; big sticky things go to Bea; after the three-step order, the final authority for taste-call disagreements is Bea. `START_FAST.md` lines 35-38 matches the taste-call rule and Bea's final authority.
- **The second-round rule matches:** `START_AS_A_NEW_ASSISTANT.md` lines 87-88 and `START_FAST.md` lines 39-41 match the page's lines 73-84: push back once with evidence, a second round is wanted when the thing could break something or a central tenet, the second round names what is at stake, and the call stands if no tenet or break can be named. The silence-is-not-an-answer line matches the starter page's "say so plainly" rule.
- **The Recap shape matches:** `RECAP_TEMPLATE.md` has nine sections and says no tenth; `RECAP.md` defines the same title line (`Dev — Recap (YYYY-MM-DD)`, no Queue), nine sections in order, saving and two-recap rotation.
- **The landing, failed-branch and live-repo rules match** `LANDING.md`, `HOUSEKEEPING.md`, `.github/workflows/cleanup-failed-branches.yml` and `scripts/cleanup-failed-branches.ts`: one writer (the merge-train bot), judge by ancestry and absence of `failed-*`, keep branches with a `+` line, a fetch/ref error, the two protected branches or a recent branch, and write one rolling issue; `AskKim/Pedigree` is read-only and live deploy is manual.
- **The staging bridge, docs and writing rules match:** `MISC_BRIDGE.md` has its folders, three job classes, public-only limits and lift-and-check rule; docs pages need both halves and a `docs/README.md` row; `LANDED.md` and `DECISIONS.md` are the right logs; the drifting-chat and chat-hygiene blocks match `LANDED.md` and the decisions text.
- **The chat and ask facts match:** the wire has seven authors (six people plus `chats`), the ask line has six people files and no `chats.md`, the ask index exists, and the team folder `README.md` itself is one of the 13 files.

### Commands run

- `npm run rules:load` — PASS.
- Folder inventory: `docs/agent/team/` has 13 files; `docs/agent/team/ask/` has `INDEX.md` plus the six person files.
- `rg` checks of `scripts/lib/teamWire.ts` (`PERSON_AUTHORS`, `WIRE_AUTHORS`, `LEGACY_AUTHOR_NAMES`), `docs/agent/rules/*.md`, `docs/agent/team/*.md`, `docs/decisions/decisions.json` and the workflow/script cleanup rules.
- `npm run audit:docs -- --check`, `npm run verify:agent-doc-links` and `git diff --check` — run on this branch before landing; results are in the landing report.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `33d4b5b29` (`33d4b5b29a42a423226d2c0c5c902be33d74ebae`). `docs/agent/team/README.md` is 108 lines (68 non-blank) and was unchanged from `fba6b77a3` through `33d4b5b29`. The page was not edited. Docs only; no code, copy, gate, decision row or verdict changed.

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-3 | title, first heading | match |
| 5 | "six short files" | break: folder has 13 files |
| 7-17 | state of play, ownership, decisions, landed, wire signpost and `WIRE_HOWTO.md` | match; all paths exist |
| 19-20 | `CHANNEL.md` signpost | match |
| 22-24 | `MISC_BRIDGE.md` signpost | match |
| 26-28 | `ASK.md` signpost and `RECAP_TEMPLATE.md` | line 28 location break; ask wording note |
| 30 | `RULINGS_<date>.md` and "Today's" | break: newest, not today's |
| 32 | these files live in the repo | match for the folder; see line 28 location note |
| 34-36 | one writer, merge button, `npm run land` | break at 36: cloud-chat path missing |
| 38 | judge a landing by ancestry and `failed-*` | match |
| 39 | failed-branch cleanup rule | match; wording note on unnamed protected branches |
| 41 | live repo read-only, manual deploy | match |
| 43-51 | public staging bridge, living docs, staging, pads, logs, private repo | match; wording note on pads/logs names |
| 53 | docs halves and `docs/README.md` row | match |
| 55 | `LANDED.md` and `DECISIONS.md` lines | match; wording note on "same change" |
| 57-60 | the ladder | breaks at 59: old Buffy A/B/C labels and missing Terry, Jamie, Frank |
| 61-71 | how a taste call ends | break at 63-65: "the three assistants" and missing queue teammates; three-step order and Bea's authority match |
| 73-84 | the two-round rule on pushback | match `START_AS_A_NEW_ASSISTANT.md` and `START_FAST.md` |
| 86-95 | drifting chat archived, not nursed | match |
| 97-102 | chat hygiene | match |
| 104-108 | settling a question | match; references "junior" and "senior" as in the ladder |

**Break details.**

1. **Line 5 — the folder count is stale.** The folder holds 13 files; the page has 11 bullets and says "six short files". The extra files are `README.md` itself and `WIRE_HOWTO.md` (mentioned inside the `WIRE.md` bullet, not as its own bullet), plus the team and findings pages added since the count was written.
2. **Line 28 — `RECAP_TEMPLATE.md` location disagreement.** `WORKING_TOGETHER.md` rule 8 says the shared recap template lives in `AskKim/buffy` at `agent/RECAP_TEMPLATE.md`; `DECISIONS.md` 2026-12-16 says team material including the recap template belongs in `AskKim/buffy`. The local file exists and `RECAP.md` plus `AGENT_READING_MAP.md` link to it. This is the same disagreement flagged on the rule side in `WORKING_TOGETHER_FRESH_EYES_2026-12-16.md`; a read-only check cannot move files.
3. **Line 30 — "Today's" is wrong.** The only rulings page is dated 2026-12-13; the read is on 2026-12-17. Other pages call it the newest rulings page. Say "The newest is".
4. **Line 36 — the landing instruction misses cloud chats.** `LANDING.md` Part 2 line 87 and `START_AS_A_NEW_ASSISTANT.md` line 137 say a cloud chat has no GitHub credentials and must push the `queue-*` branch through the connected GitHub push; `START_FAST.md` line 51 has the same gap. Add the cloud-chat path or cite `LANDING.md` Part 2.
5. **Line 59 — old `Buffy A`/`Buffy B`/`Buffy C` labels.** The wire roster is `bea`, `bo`, `terry`, `jamie`, `frank`, `casey`, plus `chats`; `LEGACY_AUTHOR_NAMES` in `scripts/lib/teamWire.ts` maps only `buffy a` to `bea` and `buffy b` to `bo`. `Buffy C` is not a wire author. Related stale text outside this page: `docs/agent/team/WIRE_HOWTO.md` line 17 and `docs/agent/team/WIRE.md` line 13 still say "Casey (Buffy C)". Use today's names and keep legacy aliases only as a note if needed.
6. **Lines 59, 63-65 — the page names only three people and omits Terry, Jamie and Frank.** The wire roster has six people; `START_AS_A_NEW_ASSISTANT.md` line 72 and `OWNERSHIP.md` line 7 say Casey, Terry, Jamie and Frank work the queue with Kim. The starter page line 84 keeps Bea, Bo and Casey as Kim's coding team, so the ladder can stay for those three; add the three queue teammates and change "the three assistants" to "the three coding assistants" (or name Bea, Bo and Casey).

**Related stale text outside the team page.** `docs/agent/team/WIRE_HOWTO.md` line 17 and `docs/agent/team/WIRE.md` line 13 still use `Casey (Buffy C)`, which is not a wire author name. `docs/agent/rules/START_FAST.md` line 51 also says only "Land with `npm run land`, one branch at a time" without the cloud-chat path. `docs/agent/team/RECAP_TEMPLATE.md` is still in `AskKim/A3-5` while rule 8 and the 2026-12-16 decision say the shared recap template belongs in `AskKim/buffy`. None of these pages was edited in this look job.

**Checks for this findings page.** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results are in the landing report. No code, copy, gate, decision row or verdict changed.
