SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Reading cycle — eight warm-read groups over four days

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

Every assistant reads the same pages in the same order over a four-day cycle. Each day has two
slots: the morning slot right after the 07:00 start-page recheck, and the afternoon slot right after
the 13:00 poll (Central time). A slot is a queue position, not a calendar alarm. If a chat is deep in
work, or Kim is away for a whole day, the next free slot takes the oldest unread group. Nothing is
skipped and nothing jumps ahead. Two slots a day is the target, not a cap that forces a read in a bad
moment, and evening work hours carry no reading block.

Every warm page is read top to bottom once per cycle. A fresh assistant starts at Day 1 morning. A
new warm page joins the group that fits its topic, and its name goes into that group on the day it
lands. A chat working only one order still reads its group, because the rules cover every kind of
chat.

The awareness check is a short daily pass, not a read. On-demand pages are read only when the task
touches them.

## PART 2 — FOR AI / DEVELOPERS

The eight warm-read groups, with each page's current path. Paths without a repository name are in
`AskKim/A3-5`; pages marked `AskKim/buffy` are read in `AskKim/buffy`. Every A3-5 path named on this
page is checked by `npm run verify:reading-cycle` (`scripts/verify-reading-cycle.ts`), which fails
when one is gone. A moved or renamed page must be updated here in the same change.

### Day 1 morning — the core

- `docs/agent/MEMORY_JOGGER.md`
- `AskKim/buffy` `agent/START_FAST.md`
- `AskKim/buffy` `agent/START_AS_A_NEW_ASSISTANT.md`
- `AskKim/buffy` `agent/WORKING_TOGETHER.md`

### Day 1 afternoon — how a brief and a reply work

- `docs/agent/rules/AGENT_READING_MAP.md`
- `docs/agent/rules/ASSISTANT_ROUND.md`
- `docs/agent/rules/WORK_ORDER_PROTOCOL.md`
- `docs/agent/rules/PLAN_LIFECYCLE.md`
- `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`

### Day 2 morning — changes and landing

- `docs/agent/rules/LANDING.md`
- `AskKim/buffy` `agent/HOUSEKEEPING.md`
- `docs/agent/team/HANDS_OFF.md`
- `AskKim/buffy` `agent/RECAP.md`

### Day 2 afternoon — who decides and where we stand

- `docs/agent/team/DECISIONS.md`
- `AskKim/buffy` `agent/team/RULINGS_2026-12-13.md`
- `AskKim/buffy` `agent/team/OWNERSHIP.md`
- `AskKim/buffy` `agent/team/STATE_OF_PLAY.md`

### Day 3 morning — proof and measuring

- `docs/agent/rules/MEASURING.md`
- `docs/agent/rules/DOC_CLAIMS.md`
- `docs/agent/rules/DOC_INDEX_ROWS.md`
- `AskKim/buffy` `agent/MEMORY_AND_JUDGEMENT.md`

### Day 3 afternoon — the team channels and bridges

- `docs/agent/team/README.md`
- `AskKim/buffy` `agent/team/CHANNEL.md`
- `AskKim/buffy` `agent/team/MISC_BRIDGE.md`
- `docs/agent/team/ASK.md`
- `AskKim/buffy` `agent/team/WIRE_HOWTO.md`
- `AskKim/buffy` `agent/work-chat-guidance.md`
- `AskKim/buffy` `agent/chat-with-buffy-guidance.md`

### Day 4 morning — the job rules

- `docs/agent/rules/SHAPES_AND_WORDS.md`
- `docs/agent/rules/RULE_DETAILS.md`
- `docs/agent/rules/WORKER_UPDATE.md`
- `docs/agent/rules/NIGHTLY_UPKEEP.md`
- `docs/agent/rules/WEEKLY_DOC_SWEEP.md`
- `docs/agent/rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md`
- `docs/agent/rules/OWNER_REGISTER_DIGEST.md`

### Day 4 afternoon — the role and the lessons

- `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`
- `AskKim/buffy` `agent/WHAT_AN_ASSISTANT_CAN_DO.md`
- `docs/agent/rules/START_HERE.md`
- `docs/agent/rules/PLATFORM_SHELLS.md`
- `docs/agent/rules/HIDE_MODULE.md`
- `docs/agent/rules/MODULE_FIELD_HOMES.md`
- `docs/agent/rules/MODULES_AND_OVERLAPS.md`

### On-demand pages

These are rules, but each one is for a particular kind of job. They stay out of the cycle so it
never becomes a pile of forced reading. Read one only when the task touches it.

- `docs/agent/rules/COVERAGE.md`
- `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md`
- `docs/agent/rules/ARCHITECTURE_PASS.md`
- `docs/agent/rules/FULL_SWEEP_RUNBOOK.md`
- `docs/agent/rules/OLD_DEVICE_AND_BROWSER_FLOOR.md`
- `docs/agent/rules/BROWSER_EVIDENCE.md`
- `docs/agent/rules/SILENT_CATCH_REASONS.md`
- `docs/agent/rules/PLATFORM_RULES_FINDINGS.md`
- `docs/agent/rules/FRIEND_TEST_KIT.md`
- `docs/agent/rules/REFACTOR_PLAN_WORKSPACE_STORE.md`
- `docs/agent/rules/ENGINE_REPO_SETUP.md`
- `docs/agent/rules/ENGINE_DIGEST.md`
- `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md`
- `docs/agent/rules/IOS_STORAGE_ROUTING.md`
- `docs/agent/rules/PEDIGREE_FROM_BACKUP.md`
- `docs/agent/rules/PEDIGREE_EXPRESS_PLAN.md`
- `docs/agent/rules/AI_STUDIO_FAST_BOOT.md`
- `docs/agent/rules/ALPHA_3_RELEASE_READINESS.md`
- `docs/agent/rules/OFFLINE_DEEP_LINKS.md`
- `docs/agent/state/FRIEND_READY_FLOOR.md` (kept on the closing-a-row step, as before)
- the work-order files in `docs/plans/`
- `docs/agent/state/REMAINING_WORK.md`

### Awareness check

A short daily pass, not a read:

- Check the newest state and findings rows in `docs/agent/README.md` and `docs/README.md`, and read
  only the pages that touch your current work.
- Check the newest entries in `AskKim/buffy` `agent/team/STATE_OF_PLAY.md` and the newest
  `AskKim/buffy` `agent/team/RULINGS_*.md` page.
- Recall the page exists; the pointer stays in `MEMORY_JOGGER.md` or the start page.

State pages and findings pages stay awareness only. They are not in the cycle.

### Queue rule and slot times

- **Morning slot:** right after the 07:00 start-page recheck, Central time.
- **Afternoon slot:** right after the 13:00 poll, Central time.
- A block is a slot in a queue, not a calendar alarm. A chat deep in work, or a day when Kim is
  away, leaves the block for the next free slot.
- The next free slot takes the oldest unread group. Nothing is skipped and nothing jumps ahead.
- Evening work hours carry no reading block.
- `BROWSER_EVIDENCE.md` is on demand because it is read only for a screen-check task.
  `MEMORY_AND_JUDGEMENT.md` is in Day 3 morning.
