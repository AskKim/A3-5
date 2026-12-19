SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — new-assistant reading path wired to the two guidance pages (2026-12-18)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

The two `AskKim/buffy` guidance pages were already in the memory jogger but missing from the
new-assistant reading path. The start pages and the reading map now point to them, each one naming
which chat it is for. No guidance text was copied into A3-5. The two A3-5 start pages moved to
`AskKim/buffy` in Batch 4 (`a1dc8c987`, buffy `4aa2e49`), and the buffy copies keep the pointers.

## PART 2 — FOR AI / DEVELOPERS

- **Sources:** `AskKim/buffy` `agent/work-chat-guidance.md` (how the team briefs and manages A3-5
  work chats) and `agent/chat-with-buffy-guidance.md` (how Bea, Bo and Casey talk with Kim in the
  Buffy chat).
- **Changed:**
  - `AskKim/buffy` `agent/START_FAST.md` (was `docs/agent/rules/START_FAST.md`, moved in Batch 4
    `a1dc8c987`, buffy `4aa2e49`): one-line pointers in "How the team works" for each guidance
    page, each naming the chat it is for; Last-Edited Timestamp 2026-12-18. The pointers remain in
    the buffy copy.
  - `AskKim/buffy` `agent/START_AS_A_NEW_ASSISTANT.md` (was
    `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`, moved in Batch 4 `a1dc8c987`, buffy `4aa2e49`):
    one pointer paragraph in "How we work together" and reading-order items 13 and 14, each naming
    which chat its page is for; Last-Edited Timestamp 2026-12-18. The paragraph and items remain in
    the buffy copy.
  - `docs/agent/rules/AGENT_READING_MAP.md`: one required-reading line in §1 and two rows in the
    §4 rule table, with exact `AskKim/buffy` paths; Last-Edited now 2026-12-18.
  - `docs/agent/team/LANDED.md`: landing line with the recorded check results (docs checks PASS;
    `verify:gates` reported separately); now `AskKim/buffy` `agent/team/LANDED.md` after Batch 4.
  - `docs/agent/team/wire/INDEX.md` and `docs/agent/team/wire/chats.md`: new `chats` wire entry and
    the rebuilt index.
  - `docs/README.md` and `docs/agent/README.md`: state-page rows added. Batch 4 removed the
    `START_AS_A_NEW_ASSISTANT.md` descriptions, so neither README says `fourteen pages` now;
    moved-page pointers remain at `docs/README.md:497,680` and `docs/agent/README.md:475`.
- **Untouched:** `AskKim/Pedigree`, `release.yml`, the live deploy, gates, ceilings, budgets,
  `prompts/` and the master prompt.
- **Proof:** the wire entry has no check result, and there is no final report in the repo; the check
  results are in the `LANDED.md` entry added by `970a5b23a` (now `AskKim/buffy` `agent/team/LANDED.md`
  after Batch 4).
- **Housekeeping:** no temp branch, worktree, claim file, scratch file or test data created; tracked
  repo test data and other chats' worktrees/branches were left in place.
