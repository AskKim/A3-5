SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Plan lifecycle — retired

**Last-Edited Timestamp:** 2026-12-20

## PART 1 — FOR HUMANS

The plans queue and its claim commands are retired. Plan files live in `AskKim/staging` `plans/`.
A finished plan is deleted there in the run that finishes it, then moved to `plans/completed/` per
the staging rule. For the current rule, read
[`WORK_ORDER_PROTOCOL.md`](../../user-terms/WORK_ORDER_PROTOCOL.md).

## PART 2 — FOR AI / DEVELOPERS

This path stays because the decisions ledger `where` rows name it. The current plan-file home, claim
and deletion rules are in [`WORK_ORDER_PROTOCOL.md`](../../user-terms/WORK_ORDER_PROTOCOL.md); nothing else lives
on this page.
