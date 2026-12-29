# Platform Audit | 2026-12-29T00:00:00Z | freebuff | main @ 234b35186

SCORE: 80
HOST: Chromium unavailable (missing `libglib-2.0.so.0`) | root build `dist/` 184 files, 7,033,200 B
MATRIX: carried from 2026-12-24 browser walk (opfs, no-opfs, no-bridge); not re-driven this run
UPDATE: not re-driven (browser blocked)

## Verdict

FLAG (flagged=2 unresolved=2). Static platform/native checks pass; browser capability matrix and installed-client update were not re-measured because Chromium cannot start on this host.

## Inventory

| Check | Result |
| --- | --- |
| `npm run verify:android` | not re-run here (owned by ci-setup/CI gate; prior pass) |
| Chrome/WebView shell bridge | `verify:layers` / static source check: no concrete shell import from features/domain; bridge contract unchanged |
| Browser capability matrix (OPFS / IndexedDB / no-bridge) | UNVERIFIED — Chromium blocked by missing `libglib-2.0.so.0` |
| Installed-client upgrade / SW controllerchange | UNVERIFIED — browser blocked |
| Native back/print and iOS routing row | Static source/Rule checks present; device behavior UNVERIFIED |

## Unresolved

| Finding | Why | Owner action |
| --- | --- | --- |
| Browser capability matrix not re-driven | Chromium system library missing on host | Drive matrix on a host with Chromium libraries |
| Device/installed-client upgrade not re-measured | Same browser block; no Android device here | Check on device or browser-capable host |

## Files Changed

`prompts/preflight/uni/reports/platform-audit.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=2 med=0 low=0 info=0
