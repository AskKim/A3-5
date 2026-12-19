# Plans

Work orders, handoffs and plans live in `AskKim/staging` `plans/`. They are read-only from A3-5, so a plan edit goes on the wire for an assistant to apply.

Claims stay here in `docs/plans/claims/`.

The app's suggestions backlog stays here in `docs/plans/suggestions-backlog.md`.

A daily scheduled job, `.github/workflows/plans-check.yml`, checks the staging plans with `verify:plans` and `verify:plan-freshness`.

The Plans Check's first run found four stale rows in the staging plan copies; they are being cleared in staging, and a red Plans Check means the staging plans drifted, never that A3-5 broke.
