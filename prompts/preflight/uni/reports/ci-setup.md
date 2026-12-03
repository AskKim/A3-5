# CI Pipeline Setup — completion record

## Verdict

PASS

## Inventory

Workflows found: 22 (`ci`, `guardrails`, `preflight`, `security-audit`, `release`, `build-android-apk`,
`deploy-pages`, `repo-ops`, `ci-reusable`, `unzip`, `export_repo_to_md`, `reusable-actionlint`,
`reusable-android-apk`, `reusable-archive-snapshot`, `reusable-branch-promote`,
`reusable-build-hygiene`, `reusable-build`, `reusable-community-ops`, `reusable-doc-generators`,
`reusable-docs-sync`, `reusable-license-check`, `reusable-paths-filter`, `reusable-pii-scrub`,
`reusable-pwa-audit`, `reusable-release`, `reusable-repo-guard`, `reusable-repo-health`,
`reusable-repo-transfer`, `reusable-roundtrip-test`, `reusable-schema-guard`,
`reusable-security-data`, `reusable-smoke-test`, `reusable-triage-core`, `reusable-web-extras`).

`npm run verify` = `verify:gates && verify:coverage`. Every gate in that chain is wired into
`ci.yml`: lint, improvements, entries, naming, prompts, modules, module-hidability, inventory,
readmes, dual-audience, layers, engine, extraction, android, versions, changelog-modules,
knowledge-base, facades, contract, plans, plan-freshness, a11y-targets, contrast, browser-floor,
reflow, human-ack, human-register, agent-config, silent-catches, merge-integrity, memory,
sweep-parity, sweep-hygiene, pages-publication, coverage. Nothing is left out of `ci.yml`.

Gates outside `verify`, and where they run: `verify:chunks`, `verify:hidden-omission` and
`verify:indexability` run after `npm run build` in `ci.yml`; `verify:reflow-browser` runs there
too, after `npx playwright install --with-deps chromium`; `verify:site-identity -- --base=…` runs
on the subpath build; `deploy-pages.yml` repeats the build, chunks and site-identity checks under
Bun. Local owners: `ci-guide` duplicates reflow/chunks/hidden-omission, `crawl-guide` duplicates
indexability. `verify:hidden-builds` stays outside both by design (`scripts/README.md`).

Hardening workflows outside the parity net: `security-audit.yml` runs `npm audit --audit-level=high`
and **fails** on high/critical (local owner: the security-check step); `repo-ops.yml` and
`ci-reusable.yml` fan out to the reusable build/smoke/PWA/round-trip/schema/licence/actionlint
workflows, which build and advise per job (local owners: `ci-guide`, `backup-check`,
`attribution-audit`) — each job's own step is the enforcement, the fan-out adds no new gate.

Secrets: the four Android keystore secrets are optional and degrade to an unsigned APK; no workflow
echoes a secret or sets `NODE_ENV=production` on an install; `permissions:` is `contents: read`
except release's `contents: write`.

## Unresolved

None.

## Files Changed

None.

SEVERITY: crit=0 high=0 med=0 low=0 info=0
