# Accessibility Check | 2026-12-29T00:00:00Z | freebuff | main @ 234b35186

SCORE: 100/100
REGRESSED: 0
KNOWN-OPEN: 0
UNVERIFIED: 1
BASELINE: prompts/preflight/uni/reports/a11y-baseline.md (2026-12-29, present)

## Verdict

FLAG (flagged=1 unresolved=1) — static accessibility gates pass on `234b35186`; the rendered browser reflow walk did NOT RUN because Chromium cannot start on this host (`libglib-2.0.so.0` missing). No source change.

## Inventory

| Check | Exit | Result |
| --- | ---: | --- |
| `npm run -s verify:a11y-targets` | 0 | PASS — 1,566 controls scanned, 160 icon-only, all >= 24px |
| `npm run -s verify:reflow` | 0 | PASS — 26 flex-1 controls with shrink policy; 18 link-openable routes swept |
| `npx tsx scripts/verify-contrast.ts` | 0 | PASS — 402 pairs, lowest 3.07:1 (control-border on subtle, light) |
| `npm run -s verify:a11y-keyboard` | 0 | PASS — 1,300 source files, scrollers named and reachable |
| `npm run -s verify:browser-floor` | 0 | PASS — 5 engine floors recorded; warning acknowledged |
| `npm run -s verify:reflow-browser` | BLOCKED | Chromium system library `libglib-2.0.so.0` missing; no rendered route measured on this build |
| `npm run -s verify:print-pages` | BLOCKED | Same missing Chromium library |
| Diff since prior sweep | — | 3,098 files differ from 2026-12-22 main snapshot; static checks found no regression |

## Unresolved

| Finding | Why | Owner action |
| --- | --- | --- |
| Rendered accessibility walk NOT RUN on `234b35186` | Host lacks Chromium system libraries (`libglib-2.0.so.0`) | Run `verify:reflow-browser` and the rendered route walk on a host with Chromium libraries |

## Files Changed

`prompts/preflight/uni/reports/a11y-check.md`

SEVERITY: crit=0 high=0 med=1 low=0 info=1
