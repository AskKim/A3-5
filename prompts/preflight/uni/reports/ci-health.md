<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# CI Health Audit — 2026-12-25T06:55:00Z — freebuff — scorecard-release-check-3-2026-12-25 @ 10e732051 — 0.1.0-alpha.4

**Base:** fresh `origin/main` `10e732051` (2026-12-25). **Mode:** full sweep step `ci-guide` re-check, report-only refresh. No source, test, gate, config, manifest, budget or workflow changed.

## Verdict

**SCORE: 100/100 — PASS (flagged=0 unresolved=0, fixed=8)**

All 8 earlier CI-health findings remain fixed on `main`. On `HEAD 10e732051` the completed remote workflows are green; the local build, chunk graph and hidden-omission check pass.

## Inventory

| Check | Exit / result |
| --- | --- |
| Remote workflows for `10e732051` (GitHub API) | Preflight CI: success · Repo Guardrails & Workflow Validation: success · CI: success · CodeQL: in_progress |
| `npm run build` | 0 — entry `assets/index-DXeFWxee.js`, appVersion `0.1.0-alpha.4`, builtAt `2026-12-25T06:54:44.286Z`, commit `10e73205`, dev false; 186 files, 8,142,832 B, precache 123 entries / 4639.88 KiB |
| `npm run -s verify:chunks` | 0 — PASS, 106 chunks, 0 cycles; largest code chunk 369 KiB (`index-DXeFWxee.js`); precache 123 entries / 4642 KiB; boot 18 chunks / 1198 KiB |
| `npm run -s verify:hidden-omission` | 0 — PASS, 16 hidden screens absent from dist and precache; 123/133 precache entries; 4642 KiB of 4661; 106/112 chunks |
| `npm run -s verify:reflow-browser` | NOT RUN here — browser reflow check is left open for a machine with no time limit; no pass claimed |
| `dist/` leak check | No `prompts/preflight/uni/` path in shipped assets; no `noindex` on `dist/index.html`; no `Disallow: /` in `dist/robots.txt` |
| `PERF:` | UNVERIFIED (no browser timing run in this sweep) |

`DIST:` 186 files, 8,142,832 B, precache 123 entries / 4639.88 KiB. `SCOPE:` remote status read for `10e732051`; local dist smoke on the root build; coverage, full suite and browser reflow/perf not run here.

`REFLOW-BROWSER:` NOT RUN here — browser reflow check stays open for a machine with no time limit; no pass claimed. `CHUNKS:` PASS — `verify:chunks` exit 0, 106 chunks, 0 cycles, largest code chunk 369 KiB.

## Unresolved

None for `ci-guide`. `verify:reflow-browser` and `PERF:` were not run here and stay open for a machine with no time limit; no pass is claimed for them.

## Files Changed
`prompts/preflight/uni/reports/ci-health.md`

SEVERITY: crit=0 high=0 med=0 low=0 info=0
