# CI Health Audit — 2026-12-29 — freebuff — main @ 234b35186 — 0.1.0-alpha.4

## Verdict

SCORE 100/100 — PASS (flagged=0 unresolved=0). Local build, chunk graph, hidden-omission, hidden-boot and syntax floor pass on current main.

## Inventory

| Check | Exit / result |
| --- | --- |
| `npm run build` | 0 — 184 files, 7,033,200 B in `dist/`; root build restored after subpath build |
| `npm run -s verify:chunks` | 0 — PASS, no new circular chunk imports, every bundle budget held; warnings: boot closure 16 < 29 budget; allowlist stale names noted |
| `npm run -s verify:hidden-omission` | 0 — PASS; warnings for hidden no-route modules rescue-bundle, withdrawal-poster, scoped-cache-reset still shipping code |
| `npm run -s verify:hidden-boot` | 0 — PASS, boot 16 chunks / 1,186 KiB, 42 hidden modules, no hidden module costs first paint |
| `npm run -s verify:syntax-floor` | 0 — PASS, es2018 accepts 16 eager chunks from entry `index-DJel0cpP.js` |
| `npm run -s verify:reflow-browser` | BLOCKED — Chromium missing `libglib-2.0.so.0` (owned by a11y-check) |
| `dist/` leak check | no `prompts/preflight/uni/` path in shipped assets; no `noindex` on `dist/index.html`; no `Disallow: /` in `dist/robots.txt` |
| `PERF:` | UNVERIFIED (no browser timing run this sweep) |

## Unresolved

None for `ci-guide`; browser reflow/perf stay open to the browser-capable host.

## Files Changed

`prompts/preflight/uni/reports/ci-health.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=0 med=0 low=0 info=0
