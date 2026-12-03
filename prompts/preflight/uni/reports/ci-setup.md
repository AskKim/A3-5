# CI setup parity — re-run 2026-12-03

**Scope:** `freebuff/02e04065791bceafa64f341c` @ `0.1.0-alpha.3`.

## Evidence

- `.github/workflows/` holds `ci.yml`, `ci-reusable.yml`, `guardrails.yml`, `preflight.yml`, `repo-ops.yml`, `release.yml`, `deploy-pages.yml`, `build-android-apk.yml` and two lint workflows.
- `ci.yml` runs 40 distinct gate commands, and every gate in `npm run verify:gates` appears in it — parity holds.
- Build-only gates (`chunks`, `hidden-omission`, `indexability`, `reflow-browser`, `site-identity`) run outside `verify` in CI, so the split is deliberate rather than a gap.
- `security-audit` fails on high or critical findings; `repo-ops` and `ci-reusable` fan out to reusable jobs.

Nothing needed editing.

## Files Changed

`prompts/preflight/uni/reports/ci-setup.md`

SEVERITY: crit=0 high=0 med=0 low=0 info=0
