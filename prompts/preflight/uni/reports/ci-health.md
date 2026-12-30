# CI Health Audit — 2026-12-30 — freebuff — main @ be91a4c9d — 0.1.0-alpha.4

## Verdict

SCORE 90/100 — FLAG (flagged=1 unresolved=1). Local build, chunk graph, hidden-omission, hidden-boot, syntax floor and dist smoke pass; the remote Merge Train run for this commit is red because it quarantined an unrelated queue branch on a dev-precache budget.

## Inventory

Remote workflow status for `be91a4c9d8eb4b977b5c6581a75824cfba51f034`:
| Workflow | Status | Conclusion |
| --- | --- | --- |
| CI | completed | success |
| Deploy to GitHub Pages | completed | success |
| Repo Guardrails & Workflow Validation | completed | success |
| Preflight CI | completed | success |
| CodeQL | in_progress | not failed |
| Merge Train (queue-* -> main) | completed | failure — `drain-queue` quarantined `queue-1798595911531-af184ab` (`dev precache: 5029KiB exceeds the 5022KiB budget`; largest `sql-wasm-Bu87Kycj.wasm` 673 KiB) |
| Check | Exit / result |
| --- | --- |
| `npm run build` | 0 — root `dist/` 186 files, 7,132,594 B (prior 184 files / 7,033,200 B; +1.4%) |
| Preview `/` | HTTP 200, expected title; rendered non-empty `#root` UNVERIFIED (no browser) |
| `verify:chunks` | 0 — PASS, 105 chunks, 586 static edges, 0 cycles, largest 306 KiB; stale allowlist names warned |
| `verify:hidden-omission` | 0 — PASS, 16 hidden screens absent, 100/133 precache entries, 105/112 chunks |
| `verify:hidden-boot` | 0 — PASS, boot 16 chunks / 1178 KiB, 40 hidden modules |
| `verify:syntax-floor` | 0 — PASS, es2018 accepts 16 eager chunks from `index-C1EKjEDw.js` |
| Dist leak / manifest / SW | no `prompts/preflight/uni/` path or `localhost` file in dist; manifest `id=./ scope=./ start_url=./`; `sw.js` present; no `noindex` on index; no `Disallow: /` in built robots; `version.json` appVersion 0.1.0-alpha.4, schema 6 |
| Deferred Phase A gates (`hardening-dist-egress`, `pwa-audit`) | discharged — dist external origins are documented/metadata/reference hosts only, no font/analytics/third-party script origin; manifest/icons/sw present; gzip total 2,725,917 B (~2,662 KiB) under `ci-reusable.yml` 2,900 KB budget |
| `PERF:` | UNVERIFIED (no browser; `verify:reflow-browser` blocked by missing `libglib-2.0.so.0`) |
## Unresolved

| Finding | Why | Owner action |
| --- | --- | --- |
| Merge Train red for this commit | `drain-queue` quarantined external queue branch `queue-1798595911531-af184ab` for 5029 KiB dev precache vs 5022 KiB budget; not caused by `be91a4c9d` | Clear/re-run that queue branch or adjust its budget in its own work order |
| Runtime performance UNVERIFIED | Chromium cannot start on this host (`libglib-2.0.so.0` missing, non-root) | Measure on a browser-capable host |

## Files Changed

`prompts/preflight/uni/reports/ci-health.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=0 med=1 low=0 info=1
