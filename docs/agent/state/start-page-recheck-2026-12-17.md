SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — start-page recheck (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** One docs job by chat `freebuff/e0479fb423cabc827ec352c8` on branch
  `docs/start-page-recheck-2026-12-17`, cut from fresh `origin/main` `38a6e8623`. No plan file or
  claim owns this job.
- **What is done.** Fixed the two stale items found by the daily recheck of
  `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`:
  - set `Last-Edited Timestamp` to `2026-12-17` on `START_AS_A_NEW_ASSISTANT.md` and
    `START_FAST.md` (both last changed on 2026-12-17 in `5e6f58dbe`);
  - added the `HANDS_OFF.md` bullet to `docs/agent/team/README.md` and one clause naming
    `docs/agent/team/HANDS_OFF.md` in reading-order item 3 of `START_AS_A_NEW_ASSISTANT.md`, with
    no step renumbered or rewritten.
  Added this state page, README rows, one `chats` wire entry and one `LANDED.md` line.
- **What is in flight.** The docs commit is ready to merge fresh `origin/main` and queue through
  the Merge Train.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Files touched.** `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`,
  `docs/agent/rules/START_FAST.md`, `docs/agent/team/README.md`, this state page,
  `docs/README.md`, `docs/agent/README.md`, `docs/agent/team/LANDED.md`,
  `docs/agent/team/wire/chats.md` and `docs/agent/team/wire/INDEX.md`.
- **Next exact step.** Merge fresh `origin/main`, push the `queue-*` branch and confirm the
  landing by ancestry on `origin/main`.
- **Never touched.** Wake cards, the lessons log, `START_FAST.md` hard-rule wording, any rule
  wording a gate parses, prompts, the scorecard, deploy files, budgets, ceilings or
  `AskKim/Pedigree`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `docs/start-page-recheck-2026-12-17` from fresh `origin/main` `38a6e8623`.

**Changes.**

- `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`: timestamp set to `2026-12-17`; reading-order
  item 3 gains one clause pointing at `docs/agent/team/HANDS_OFF.md` before opening a gate, the
  chunk budget, the merge train or a plan file.
- `docs/agent/rules/START_FAST.md`: timestamp set to `2026-12-17`; no hard-rule wording changed.
- `docs/agent/team/README.md`: added the `HANDS_OFF.md` bullet beside the other team-file
  bullets; existing wording unchanged.
- Added this state page and rows in `docs/README.md` and `docs/agent/README.md`.
- Appended one `chats` wire entry with `npm run wire:append -- --author chats --chat
  "freebuff/e0479fb423cabc827ec352c8"` and rebuilt `docs/agent/team/wire/INDEX.md`.
- Added a landing line in `docs/agent/team/LANDED.md`.

**Checks.** Results are in the wire entry and the landing line.
