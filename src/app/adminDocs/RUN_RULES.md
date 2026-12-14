# This run

A run takes one open plan from `docs/plans/`, claims it, does every row in order, checks its work, lands it on `main`, and deletes the plan. The counts above come from that queue. This page only reports; it changes nothing.

# Where the rules live

- **The decision table** — `docs/decisions/decisions.json`. Every settled answer with the reason and the file it binds. `npm run verify:decisions` keeps it true. Read it before you start a plan: most of what looks like a choice in this repo is already a row there, and the row beats a hunch.
- **The queue** — `docs/plans/` for the plans, `docs/plans/claims/` for who holds each one. It is the list on this page, nothing more.
- **How a plan is taken and finished** — `docs/agent/rules/WORK_ORDER_PROTOCOL.md`. Claim before the first code change; delete the file when the last row is done.
- **What the assistant may do for the owner** — `RUN_PERMISSIONS.md`, next block down.

# Two facts the table does not hold

- **Budgets are mission critical.** Memory and bundle budgets do not move quietly, and a raise must buy a real feature and carry its reason. The row is `2026-12-12-memory-and-bundle-budgets-are-mission-critical` in the decision table.
- **The dev site publishes itself.** Each merge to the dev repo publishes the dev Pages site. It broke twice on 2026-12-11: a duplicate publish path, and crawl gates reading route names that had moved. A deploy change is never a quiet change.
