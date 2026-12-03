# CI setup parity — re-run 2026-12-03

**Scope:** `freebuff/02e04065791bceafa64f341c` @ `0.1.0-alpha.3`.

## Evidence

- `.github/workflows/` holds `ci.yml`, `ci-reusable.yml`, `guardrails.yml`, `preflight.yml`, `repo-ops.yml`, `release.yml`, `deploy-pages.yml`, `build-android-apk.yml` and two lint workflows.
- `ci.yml` runs 40 distinct gate commands, and every gate in `npm run verify:gates` appears in it — parity holds.
- Build-only gates (`chunks`, `hidden-omission`, `indexability`, `reflow-browser`, `site-identity`) run outside `verify` in CI, so the split is deliberate rather than a gap.
- `security-audit` fails on high or critical findings; `repo-ops` and `ci-reusable` fan out to reusable jobs.

The earlier pass found nothing needing an edit. The re-run below changed the schema guard.

## Files Changed

`prompts/preflight/uni/reports/ci-setup.md`

## Re-run counts — 2026-12-03

Counts re-measured individually outside the launcher at `1c5e16a8` (this step is retired behind its
`AGENT_SKIP_LINE`).

**HIGH closed in this run.** The storage-schema guard ran only on pull requests, while `main` takes
direct pushes, and `ci.yml` never compared the schema surface to `SQLITE_SCHEMA_VERSION`. It now runs
as a `ci.yml` job, so every push and every pull request is checked, and the call names the real schema
modules and adapters with the version file pointing at `src/storage/webSqliteSchema.ts` — the module
that holds the constant, not the adapter that re-exports it. The duplicate PR-only call was removed
from `ci-reusable.yml`. The push path diffs the commit it replaced rather than the tip's parent, so a
multi-commit landing is seen whole.

Unchanged from the re-run: 2 MED, 4 LOW, 4 INFO (CI-parity warts the run itemised; the ledger holds
their counts).

SEVERITY: crit=0 high=0 med=2 low=4 info=4
