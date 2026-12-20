SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Remaining work — plans, handoffs and work orders

**Last-Edited Timestamp:** 2026-12-20

## PART 1 — FOR HUMANS

Plans, work orders and handoffs live in `AskKim/staging` `plans/`. That folder is their permanent
home. Work chats treat it as read-only; a plan edit goes on the wire for an assistant to apply.

An open plan is claimed on the wire. Check the wire before you start, and do not take a plan another
chat has claimed. This page is a signpost, not a plan and not a queue.

Open `plans/README.md` in `AskKim/staging` first, then the plan file you are reading. An open
`workorder-*.yaml`, `handoff-*.yaml` or handoff `*.md` file there holds its own steps, state and next
action. The wire is `docs/agent/team/wire/` in A3-5.

Owner-only decisions live in `src/domain/humanAttentionRegister.ts`, not in a plan. To pick up work,
read **Admin → Agent expectations** (`src/app/adminDocs/AGENT_EXPECTATIONS.md`).

## PART 2 — FOR AI / DEVELOPERS

The plan ledger is `AskKim/staging` `plans/`, read-only from A3-5. Read `plans/README.md` there, then
the specific plan file. A plan edit goes on the wire for an assistant to apply. Claim an open plan on
the wire before work; a live claim on the wire belongs to that chat. This page holds no generated
tables and no plan rows; it is a standing pointer only.
