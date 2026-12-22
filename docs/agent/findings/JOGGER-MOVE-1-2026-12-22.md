SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# JOGGER-MOVE-1 — memory jogger moved out of A3-5

**Last-Edited Timestamp:** 2026-12-22
**Job:** `JOGGER-MOVE-1` on branch `agent/jogger-move-1`, cut from fresh `origin/main` `c264fe02a`. The memory jogger belongs to Kim's Buffy teammates only. This change removes it from `AskKim/A3-5` and from every work-chat read list. `AskKim/buffy` was not edited. `prompts/`, `scripts/chunk-budget.json` and `AskKim/Pedigree` were not touched.
**Base:** fresh `origin/main` `c264fe02a`.

## PART 1 — FOR HUMANS

The jogger page `docs/agent/MEMORY_JOGGER.md` is deleted from A3-5. It lives in `AskKim/buffy` at `agent/MEMORY_JOGGER.md`. Work chats read no jogger, because the jogger is the Buffy team's page.

**Before and after counts (tracked tree, case-insensitive word `jogger`):**

| Measure | Before | After |
| --- | --- | --- |
| Files that name the jogger | 44 | 35 |
| Lines that name the jogger | 228 | 182 |
| Files that name `docs/agent/MEMORY_JOGGER.md` (moved to `AskKim/buffy`) | 34 | 21 |
| Lines that name `docs/agent/MEMORY_JOGGER.md` (moved to `AskKim/buffy`) | 123 | 99 |

The after counts include this findings page, its README rows, its `LIVE_DOCS.txt` line and the new `chats` wire entry. The remaining files that name the jogger are history: dated findings pages, dated state pages, the wire, the ask files, the archived lessons page, the dated docs-move inventory, the historical decision ledger and team rulings, the pinned `LANDED.md` copy, and the old staging folder name `jogger-lines-2026-12-15` in the owner register. They are not work-chat read lists and were not rewritten.

**What changed:**

- Deleted `docs/agent/MEMORY_JOGGER.md`.
- `docs/agent/rules/POLL_LIST.md`: the list starts at the wire and the ask pages; the jogger item was removed; every remaining read stays. Both prose parts were fixed.
- `scripts/verify-poll-list.ts`: dropped `JOGGER_PATH`, the jogger pointer check, the `--jogger` flag and the jogger prose. It still checks that every required read is listed and that every backticked A3-5 path exists. New tests in `src/domain/__tests__/verifyPollList.test.ts` show a green run and a failure on a missing required read.
- `scripts/verify-wake-cards.ts` and `scripts/lib/teamWake.ts`: dropped the jogger pointer check, `JOGGER_PATH` and `--jogger`. A comment says the jogger now lives in `AskKim/buffy`. New tests in `src/domain/__tests__/verifyWakeCards.test.ts` show a green run without a jogger and a failure on a card field outside the three.
- `docs/agent/rules/AGENT_READING_MAP.md` line 43: no jogger read and no wake-card jogger sentence; one plain sentence says work chats read no jogger, because the jogger is the Buffy team's page.
- Removed the jogger lines from `docs/agent/rules/READING_CYCLE.md`, `docs/agent/README.md`, `docs/README.md` and `docs/agent/LIVE_DOCS.txt`.
- Removed every other live pointer: `docs/agent/team/wake/README.md`, `docs/agent/team/README.md`, `docs/repo/README.md`, `scripts/README.md`, `docs/agent/rules/MEASURING.md`, `docs/agent/rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md`, `.github/workflows/ci.yml` step name, `scripts/orphan-docs-retired-cards.ts` (index list and test), `scripts/verify-live-docs.ts` and `scripts/move-no-reader-docs.ts`.

**Full list of files that named the jogger before this change (44):**

- `.github/workflows/ci.yml`
- `docs/README.md`
- `docs/agent/LIVE_DOCS.txt`
- `docs/agent/MEMORY_JOGGER.md`
- `docs/agent/README.md`
- `docs/agent/findings/AGENT_READING_MAP_FRESH_EYES_2026-12-21.md`
- `docs/agent/findings/DECISIONS_FRESH_EYES_2026-12-22.md`
- `docs/agent/findings/MEMORY_JOGGER_FRESH_EYES_2026-12-21.md`
- `docs/agent/findings/MEMORY_MAP_FRESH_EYES_2026-12-21.md`
- `docs/agent/findings/POLL_LIST_FRESH_EYES_2026-12-21.md`
- `docs/agent/rules/AGENT_READING_MAP.md`
- `docs/agent/rules/MEASURING.md`
- `docs/agent/rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md`
- `docs/agent/rules/POLL_LIST.md`
- `docs/agent/rules/READING_CYCLE.md`
- `docs/agent/state/AFTER-TAG-TIDY-ARCHIVE-2026-12-21.md`
- `docs/agent/state/D1-TEST-DATA-SHELF-2026-12-21.md`
- `docs/agent/state/DOC-REACHABILITY-2026-12-20.md`
- `docs/agent/state/POLL-LIST-GATE-GAP-2026-12-20.md`
- `docs/agent/state/repeat-questions-2026-12-16.md`
- `docs/agent/team/DECISIONS.md`
- `docs/agent/team/README.md`
- `docs/agent/team/ask/INDEX.md`
- `docs/agent/team/ask/bea.md`
- `docs/agent/team/ask/bo.md`
- `docs/agent/team/ask/casey.md`
- `docs/agent/team/wake/README.md`
- `docs/agent/team/wire/bo.md`
- `docs/agent/team/wire/chats.md`
- `docs/agent/team/wire/dana.md`
- `docs/app/admin/DOCS_MOVE_INVENTORY_2026-12-17.md`
- `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`
- `docs/decisions/decisions.json`
- `docs/repo/README.md`
- `scripts/README.md`
- `scripts/lib/teamWake.ts`
- `scripts/move-no-reader-docs.ts`
- `scripts/orphan-docs-retired-cards.ts`
- `scripts/verify-live-docs.ts`
- `scripts/verify-poll-list.ts`
- `scripts/verify-wake-cards.ts`
- `src/app/adminDocs/team/LANDED.md`
- `src/domain/__tests__/orphanDocsRetiredCards.test.ts`
- `src/domain/humanAttentionRegister.ts`

**Full list of files that still name the jogger after this change:**

- `docs/README.md`
- `docs/agent/LIVE_DOCS.txt`
- `docs/agent/README.md`
- `docs/agent/findings/AGENT_READING_MAP_FRESH_EYES_2026-12-21.md`
- `docs/agent/findings/DECISIONS_FRESH_EYES_2026-12-22.md` (removed from A3-5 on 2026-12-22)
- `docs/agent/findings/JOGGER-MOVE-1-2026-12-22.md`
- `docs/agent/findings/MEMORY_JOGGER_FRESH_EYES_2026-12-21.md`
- `docs/agent/findings/MEMORY_MAP_FRESH_EYES_2026-12-21.md`
- `docs/agent/findings/POLL_LIST_FRESH_EYES_2026-12-21.md`
- `docs/agent/rules/AGENT_READING_MAP.md`
- `docs/agent/state/AFTER-TAG-TIDY-ARCHIVE-2026-12-21.md`
- `docs/agent/state/D1-TEST-DATA-SHELF-2026-12-21.md`
- `docs/agent/state/DOC-REACHABILITY-2026-12-20.md`
- `docs/agent/state/POLL-LIST-GATE-GAP-2026-12-20.md`
- `docs/agent/state/repeat-questions-2026-12-16.md`
- `docs/agent/team/DECISIONS.md` (removed from A3-5 on 2026-12-22)
- `docs/agent/team/ask/INDEX.md`
- `docs/agent/team/ask/bea.md`
- `docs/agent/team/ask/bo.md`
- `docs/agent/team/ask/casey.md`
- `docs/agent/team/wake/README.md`
- `docs/agent/team/wire/INDEX.md`
- `docs/agent/team/wire/bo.md`
- `docs/agent/team/wire/chats.md`
- `docs/agent/team/wire/dana.md`
- `docs/app/admin/DOCS_MOVE_INVENTORY_2026-12-17.md`
- `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`
- `docs/decisions/decisions.json`
- `scripts/README.md`
- `scripts/lib/teamWake.ts`
- `scripts/verify-wake-cards.ts`
- `src/app/adminDocs/team/LANDED.md`
- `src/domain/__tests__/verifyPollList.test.ts`
- `src/domain/__tests__/verifyWakeCards.test.ts`
- `src/domain/humanAttentionRegister.ts`

## PART 2 — FOR AI / DEVELOPERS

**Gate behaviour now:**

- `npm run verify:poll-list` (`scripts/verify-poll-list.ts`): checks that `docs/agent/rules/POLL_LIST.md` names all 12 remaining poll reads and that every backticked A3-5 path on the page exists. It does not read or check a jogger. `--rule <path>` reads a scratch copy.
- `npm run verify:wake-cards` (`scripts/verify-wake-cards.ts`, `scripts/lib/teamWake.ts`): checks the retired card shape, `README.md`, `TEMPLATE.md` and any card in `docs/agent/team/wake/`, with no jogger input or pointer check. `--dir <path>` reads a scratch card folder.

**Checks run:** `npx tsc --noEmit`, `npm run build`, `npm run verify:gates`, `npm run preflight:lint`, `node prompts/preflight/uni/scripts/gen-preflight.mjs --check`, `npm run verify:landing-tree`, `npm run verify:poll-list`, `npm run verify:wake-cards`, and focused tests `verifyPollList.test.ts`, `verifyWakeCards.test.ts`, `orphanDocsRetiredCards.test.ts`, `verifyLiveDocs.test.ts`.

**Wire entry (signed `chats`):** appended to `docs/agent/team/wire/chats.md` with `npm run wire:append -- --author chats --chat "freebuff/8dfbb9be870bfc3944c4eda0"`; the generated `INDEX.md` was rebuilt in the same run.

**Landing:** branch `agent/jogger-move-1` lands through the Merge Train. Merge sha is reported at close.
