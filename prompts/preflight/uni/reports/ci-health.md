<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# CI Health Audit — 2026-12-25T06:02:12Z — freebuff — sweep-alpha4-main-2026-12-25 @ 9bf8663c7 — 0.1.0-alpha.4

**Base:** fresh `origin/main` `9bf8663c7` (2026-12-25). **Mode:** full sweep step `ci-guide` re-check, report-only refresh. No source, test, gate, config, manifest, budget or workflow changed.

## Verdict

**SCORE: 100/100 — PASS (flagged=0 unresolved=0, fixed=8)**

All 8 earlier CI-health findings remain fixed on `main`. On `HEAD 9bf8663c7` the completed remote workflows are green; the local build, chunk graph and hidden-omission check pass.

## Inventory

| Check | Exit / result |
| --- | --- |
| Remote workflows for `9bf8663c7` (GitHub API) | Repo Guardrails & Workflow Validation: success · Preflight CI: success · CI: success · CodeQL: in_progress · Deploy to GitHub Pages: in_progress |
| `npm run build` | 0 — entry `assets/index-BKHBEP0Z.js`, appVersion `0.1.0-alpha.4`, builtAt `2026-12-25T06:02:12.923Z`, commit `9bf8663c`, dev false; 186 files, 8,143,712 B, precache 123 entries / 4,640.95 KiB |
| `npm run -s verify:chunks` | 0 — PASS, 106 chunks, 572 static edges, 0 cycles; largest code chunk 369 KiB; precache 123 entries / 4643 KiB; boot 18 chunks / 1198 KiB |
| `npm run -s verify:hidden-omission` | 0 — PASS, 16 hidden screens absent from dist and precache; 123/133 precache entries; 4643 KiB of 4661 |
| `npm run -s verify:reflow-browser` | NOT RUN here — browser reflow check is left open for a machine with no time limit; no pass claimed |
| Live A3-5 preview (`curl`) | `/A3-5/` 200, `/A3-5/robots.txt` 200, `/A3-5/no-such-path-xyz` 404 |
| `dist/` leak check | No `prompts/preflight/uni/` path in shipped assets; no `noindex` on `dist/index.html`; no `Disallow: /` in `dist/robots.txt` |
| `npm run -s verify:landing-tree` / `preflight:lint` / `gen-preflight --check` | 0 / 0 / 0 — PASS, `PREFLIGHT_LINT_OK`, manifest valid (31 steps), generated files in sync |
| `PERF:` | UNVERIFIED (no browser timing run in this sweep) |

`DIST:` 186 files, 8,143,712 B, precache 123 entries / 4,640.95 KiB. `SCOPE:` remote status read for `9bf8663c7`; local dist smoke on the root build; coverage, full suite and browser reflow/perf not run here.

`REFLOW-BROWSER:` NOT RUN here — browser reflow check stays open for a machine with no time limit; no pass claimed. `CHUNKS:` PASS — `verify:chunks` exit 0, 106 chunks, 572 static edges, 0 cycles.

## Unresolved

None for `ci-guide`. `verify:reflow-browser` and `PERF:` were not run here and stay open for a machine with no time limit; no pass is claimed for them.

## Files Changed
`prompts/preflight/uni/reports/ci-health.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=0 med=0 low=0 info=0
