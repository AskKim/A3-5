SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — new-assistant reading path wired to the two guidance pages (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

The two `AskKim/buffy` guidance pages were already in the memory jogger but missing from the
new-assistant reading path. The start pages and the reading map now point to them, each one naming
which chat it is for. No guidance text was copied into A3-5.

## PART 2 — FOR AI / DEVELOPERS

- **Sources:** `AskKim/buffy` `agent/work-chat-guidance.md` (how the team briefs and manages A3-5
  work chats) and `agent/chat-with-buffy-guidance.md` (how Bea, Bo and Casey talk with Kim in the
  Buffy chat).
- **Changed:**
  - `docs/agent/rules/START_FAST.md`: one-line pointers in "How the team works" for each guidance
    page, each naming the chat it is for; Last-Edited Timestamp now 2026-12-18.
  - `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`: one pointer paragraph in "How we work
    together" and reading-order items 13 and 14, each naming which chat its page is for;
    Last-Edited Timestamp now 2026-12-18.
  - `docs/agent/rules/AGENT_READING_MAP.md`: one required-reading line in §1 and two rows in the
    §4 rule table, with exact `AskKim/buffy` paths; Last-Edited now 2026-12-18.
  - `docs/README.md` and `docs/agent/README.md`: state-page rows added, and the
    `START_AS_A_NEW_ASSISTANT.md` description now says fourteen pages and names the two guidance
    pages.
- **Untouched:** `AskKim/Pedigree`, `release.yml`, the live deploy, gates, ceilings, budgets,
  `prompts/` and the master prompt.
- **Proof:** docs checks and `verify:gates` run on this branch; see the wire entry and the final
  report for the result.
- **Housekeeping:** no temp branch, worktree, claim file, scratch file or test data created; tracked
  repo test data and other chats' worktrees/branches were left in place.
