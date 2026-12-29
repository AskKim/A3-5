# ci-setup — 2026-12-29

**Scope:** `main` @ `0.1.0-alpha.4` (`234b35186`).

## Verdict

Already done — PASS. CI workflow parity re-verified against `package.json`, `scripts/gates.json` and `ci.yml`.

## Inventory

- Workflows found: 46 under `.github/workflows/`; primary: `ci.yml`, `guardrails.yml`, `preflight.yml`, `security-audit.yml`, `release.yml`, `build-android-apk.yml`, `deploy-pages.yml`.
- `ci.yml` `verify` job runs the full `scripts/gates.json` gate list plus `verify:coverage` and `verify:test-baseline`; `verify:modules`, `verify:android`, `verify:windows-installer`, `verify:versions`, `lint`, `lint:code` are wired; `verify:contract` is not defined in `package.json` on this tree.
- `build-size` job runs `build`, `verify:syntax-floor`, `verify:chunks`, `verify:hidden-boot`, `verify:hidden-omission`, `verify:audit-budget -- --build`, `verify:bundle-budget`; no `needs:` from `verify`, so a red gate cannot skip size checks.
- Gates outside `verify`: `verify:indexability` (fails, `ci.yml`), subpath `verify:site-identity` (fails, `ci.yml` subpath build), `verify:reflow-browser` (fails, `ci.yml` + `deploy-pages.yml`, owner `a11y-check`), `verify:hidden-builds` deliberately outside both by design.
- Hardening workflows outside parity: `security-audit.yml`, `repo-ops.yml`, `ci-reusable.yml`; they duplicate local hardening/attribution/round-trip checks and advise or report rather than gating `npm run verify`.
- Optional Android keystore secrets absent must degrade to unsigned APK; no `NODE_ENV=production` on `npm ci`; workflows use least-privilege permissions.

## Unresolved

None.

## Files Changed

`prompts/preflight/uni/reports/ci-setup.md`

SEVERITY: crit=0 high=0 med=0 low=0 info=0
