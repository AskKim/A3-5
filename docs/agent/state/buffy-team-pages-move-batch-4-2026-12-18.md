SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Buffy team pages move, Batch 4 (2026-12-18)

**Last-Edited Timestamp:** 2026-12-19

**Job:** BUFFY-TEAM-PAGES-BATCH-4, the Batch 4 move of Buffy-only team pages out of `AskKim/A3-5` under `WORKING_TOGETHER.md` rule 8.
**Scope:** docs, plus `scripts/verify-decisions.ts` and one test case in `src/domain/__tests__/verifyDecisions.test.ts`. No app code, other test source, prompt, deploy file, budget, ceiling or `AskKim/Pedigree` file changed. The wire, ask and wake files and `MEMORY_JOGGER.md` stay in A3-5.

## PART 1 — FOR HUMANS

Fourteen Buffy-only pages moved from `AskKim/A3-5` to `AskKim/buffy` in buffy commit `4aa2e49` on `main`:

- `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` -> `AskKim/buffy` `agent/START_AS_A_NEW_ASSISTANT.md`.
- `docs/agent/rules/START_FAST.md` -> `AskKim/buffy` `agent/START_FAST.md`.
- `docs/agent/rules/WORKING_TOGETHER.md` -> `AskKim/buffy` `agent/WORKING_TOGETHER.md`.
- `docs/agent/rules/RECAP.md` -> `AskKim/buffy` `agent/RECAP.md`.
- `docs/agent/rules/MEMORY_AND_JUDGEMENT.md` -> `AskKim/buffy` `agent/MEMORY_AND_JUDGEMENT.md`.
- `docs/agent/rules/WHAT_AN_ASSISTANT_CAN_DO.md` -> `AskKim/buffy` `agent/WHAT_AN_ASSISTANT_CAN_DO.md`.
- `docs/agent/rules/HOUSEKEEPING.md` -> `AskKim/buffy` `agent/HOUSEKEEPING.md`.
- `docs/agent/team/CHANNEL.md` -> `AskKim/buffy` `agent/team/CHANNEL.md`.
- `docs/agent/team/STATE_OF_PLAY.md` -> `AskKim/buffy` `agent/team/STATE_OF_PLAY.md`.
- `docs/agent/team/RULINGS_2026-12-13.md` -> `AskKim/buffy` `agent/team/RULINGS_2026-12-13.md`.
- `docs/agent/team/OWNERSHIP.md` -> `AskKim/buffy` `agent/team/OWNERSHIP.md`.
- `docs/agent/team/LANDED.md` -> `AskKim/buffy` `agent/team/LANDED.md`.
- `docs/agent/team/MISC_BRIDGE.md` -> `AskKim/buffy` `agent/team/MISC_BRIDGE.md`.
- `docs/agent/team/WIRE_HOWTO.md` -> `AskKim/buffy` `agent/team/WIRE_HOWTO.md`.

The A3-5 copies were deleted. The moved pages keep their content; relative links were adjusted for buffy, but some live repo-path mentions were not. In `AskKim/buffy` `main` `99d55b66f`, `agent/START_FAST.md:73-74` still sends the reader to `AskKim/A3-5` `docs/agent/team/OWNERSHIP.md`, `STATE_OF_PLAY.md` and `RULINGS_*.md`, and `agent/START_AS_A_NEW_ASSISTANT.md:107,120` still names the newest `AskKim/A3-5` `docs/agent/team/RULINGS_*.md` (line 120 then names `AskKim/buffy` `agent/team/RULINGS_2026-12-13.md` as newest). The batch is listed in `AskKim/buffy` `agent/MOVED_FROM_A3_5.md` under Batch 4, 2026-12-18. The shared timings page stays where it already moved: `AskKim/buffy` `agent/TIMINGS.md`.

Pointers in A3-5 were rewired to the buffy paths in the README indexes, `MEMORY_JOGGER.md`, `AGENT_READING_MAP.md`, `START_HERE.md`, `MEASURING.md`, `team/README.md`, `team/DECISIONS.md`, `team/WIRE.md`, `team/wake/README.md`, `ROADMAP.md`, the spec and fixture READMEs, and dated state pages with live links. `AGENTS.md` was only partly rewired: line 36 points to buffy `agent/team/WIRE_HOWTO.md`, but line 181 still links the deleted `docs/agent/rules/HOUSEKEEPING.md` instead of `AskKim/buffy` `agent/HOUSEKEEPING.md`. The `docs/decisions/decisions.json` rows that named the moved pages now name `AskKim/buffy`, and `scripts/verify-decisions.ts` accepts a repo-qualified `AskKim/<repo> <path>` in `where`.

## PART 2 — FOR AI / DEVELOPERS

- **Buffy commit:** `4aa2e493fab7ade300e71eecd13104f47aeacc6b` on `AskKim/buffy` `main`, which adds the 14 pages and the Batch 4 rows to `agent/MOVED_FROM_A3_5.md`.
- **Deleted from A3-5:** the 14 files listed above.
- **README rows removed with one-line pointers left in their place:** `docs/README.md` and `docs/agent/README.md`.
- **Pointers rewired:** `ROADMAP.md`, `docs/agent/MEMORY_JOGGER.md`, `docs/agent/rules/AGENT_READING_MAP.md`, `docs/agent/rules/START_HERE.md`, `docs/agent/rules/MEASURING.md`, `docs/agent/team/README.md`, `docs/agent/team/DECISIONS.md`, `AskKim/buffy` `agent/team/WIRE.md`, `docs/agent/team/wake/README.md`, `AskKim/buffy` `V3_SHIPPABLE_SURFACE.md`, `AskKim/buffy` `specs/ALPHA_TO_BETA_SPEC.md`, `docs/fixtures/import-samples/README.md`, `docs/agent/state/FRIEND_READY_FLOOR.md`, `docs/agent/state/misc-bridge-2026-12-16.md` and `docs/agent/state/misc-bridge-doc-2026-12-15.md`.
- **Pointer partly rewired:** `AGENTS.md` line 36 points to `AskKim/buffy` `agent/team/WIRE_HOWTO.md`, but line 181 still links the deleted `docs/agent/rules/HOUSEKEEPING.md` instead of `AskKim/buffy` `agent/HOUSEKEEPING.md`.
- **Decision ledger:** `docs/decisions/decisions.json` rows `2026-12-14-v3-gate-csv-in-and-out-imports-after-v3` and `2026-12-16-dev-repo-keeps-only-what-the-build-check-or-poll-reads` now name `AskKim/buffy`; `scripts/verify-decisions.ts` accepts a repo-qualified `AskKim/<repo> <path>` in `where`, with a focused test case in `src/domain/__tests__/verifyDecisions.test.ts`.
- **Gate and script scan:** no gate or script kept a list of the moved rule pages or matched their paths; `scripts/check-doc-index.ts` checks explicit `docs/...md` paths in remaining `docs/agent/rules/*.md`, and the remaining rule pages were rewired.
- **Not moved:** the wire, ask and wake files, `MEMORY_JOGGER.md`, and the master prompt.
