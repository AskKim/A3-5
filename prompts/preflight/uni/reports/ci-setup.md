# One-Time CI Pipeline Setup | 2026-12-02 | freebuff

## Verdict
FLAG (flagged=2 unresolved=2) — every `verify` chain gate is wired into CI and `verify:sweep-parity`
proves it; the two open rows are workflows *outside* the parity net whose enforcing step only advises.

## Inventory

**Workflows on disk — 34** under `.github/workflows/`: `ci.yml`, `ci-reusable.yml`,
`guardrails.yml`, `preflight.yml`, `release.yml`, `security-audit.yml`, `build-android-apk.yml`,
`deploy-pages.yml`, `repo-ops.yml`, `export_repo_to_md.yml`, `unzip.yml`, and 23 `reusable-*.yml`
reusable workflows.

**Gate parity (`npm run verify` → CI).** `package.json` `verify:gates` chains 29 npm gates plus a
closing echo; `ci.yml` runs all 29 by name (`lint`, `improvements`, `entries`, `naming`, `prompts`,
`modules`, `module-hidability`, `audit:docs`, `inventory`, `readmes`, `layers`, `engine`,
`extraction`, `android`, `versions`, `dual-audience`, `facades`, `contract`, `plans`,
`plan-freshness`, `a11y-targets`, `reflow`, `human-ack`, `human-register`, `agent-config`,
`silent-catches`, `sweep-parity`, `sweep-hygiene`, `pages-publication`) and adds `verify:coverage`.
Proof rather than inspection:

```
$ npm run -s verify:sweep-parity            # exit 0
[verify:sweep-parity] PASS — 30 chain gate(s) all run in CI and reachable from the
full-sweep table, 36 CI command(s) accounted for, 12 named in the sweep, 6 build-only.
```

No chain gate is left out of CI, so there is nothing to justify per gate.

**Ordered / build-only gates in CI:** `build` (ci.yml:130) → `verify:chunks` (:133) →
`verify:hidden-omission` (:136) → `verify:indexability` (:139); `npx playwright install --with-deps
chromium` (:142) then `verify:reflow-browser` (:145). The build precedes every dist reader, as
required.

**Gates CI runs outside `verify`:** `verify:indexability`, the subpath `verify:site-identity --
--base="/<repo-name>/"` and `verify:reflow-browser` are in `ci.yml` but not the chain — the local
owners that duplicate them are `crawl-guide` (crawl pair), `crawl-guide` (site identity) and
`ci-guide` (reflow). All three fail, none only advises. `verify:hidden-builds` stays outside both by
the recorded decision in `scripts/README.md`.

**Hardening workflows outside the parity net (none of these are compared by `sweep-parity`):**

| Workflow | What it runs | Local owner | Fails or advises |
| --- | --- | --- | --- |
| `security-audit.yml` | tracked `.env`/keystore scan; Android minimal-dependency policy; `npm audit --audit-level=high` | tracked secrets → `security-check`; android policy → `verify:android`; advisories → `security-check` | the first two **fail**; the audit step ends in `\|\| echo "::warning::…"` and **only advises** |
| `repo-ops.yml` → `reusable-security-data.yml`, `reusable-build-hygiene.yml`, `reusable-web-extras.yml`, `reusable-repo-health.yml` | secret-material scan, JSON validation, dependency audit, licence check | `security-check` / `backup-check` | secret scan and JSON validation **fail**; dependency audit and licence steps carry `continue-on-error: ${{ inputs.audit-advisory }}` / `license-advisory` and **advise by default** |
| `ci-reusable.yml` → `reusable-pwa-audit.yml`, `reusable-schema-guard.yml`, `reusable-roundtrip-test.yml`, `reusable-build.yml`, `reusable-smoke-test.yml`, `reusable-android-apk.yml`, `reusable-license-check.yml`, `reusable-paths-filter.yml`, `reusable-actionlint.yml`, `reusable-repo-guard.yml` | dist manifest/sw/external-URL/CSP/gzip audit, schema-bump guard, backup round trips, build, smoke | `crawl-guide` (egress), `backup-check` (round trips), `hardening-check` (CSP) | pwa-audit, schema-guard and round-trip **fail** (no `continue-on-error`) — but this is the trial pipeline, not `ci.yml` |

**Secrets and permissions.** The only secrets referenced are `ANDROID_KEYSTORE_BASE64`,
`ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`, and their absence is
guarded (`if [ -n "${ANDROID_KEYSTORE_BASE64:-}" ]`) so the release build degrades to a debug-signed
APK instead of failing. `NODE_ENV=production` is set only on build steps, never on `npm ci`, in the
workflows read here. `release.yml` declares `permissions: contents: write`; no secret value is
echoed in any step read. The keystore is removed in an `if: always()` step.

## Unresolved

| Finding | Severity | Owner action that closes it |
| --- | --- | --- |
| `security-audit.yml`'s `npm audit --audit-level=high` step ends in `\|\| echo "::warning::…"`, so a high/critical advisory turns the workflow green with a warning — an advisory step is not enforcement | MED | Decide whether high/critical advisories should fail the workflow; if yes, drop the `\|\| echo` and let the exit code stand |
| `ci-reusable.yml` is the only place the dist egress/CSP/gzip audit, schema guard and round-trip test run as workflows, and it is a trial reusable pipeline rather than a job in `ci.yml` — the local equivalents are `crawl-guide`, `hardening-check` and `backup-check`, which only a preflight sweep runs | MED | State whether `ci-reusable.yml` is scheduled/required on `main`; if it is meant to enforce, make it a `ci.yml` job or a required check |

INFO (no action owed): `verify:sweep-parity` is framed on `npm run verify` and cannot see the two
workflows above — that is visible by design, which is why they are named here instead.

## Files Changed
None — report-only sweep.

SEVERITY: crit=0 high=0 med=2 low=0 info=2
