# Accessibility Check | 2026-12-30T02:13:07Z | freebuff | main @ be91a4c9d

SCORE: 100/100
REGRESSED: 0
KNOWN-OPEN: 0
UNVERIFIED: 1
BASELINE: prompts/preflight/uni/reports/a11y-baseline.md (2026-12-29, present)

## Verdict

FLAG (flagged=1 unresolved=1) — static accessibility gates pass on `be91a4c9d`; the rendered browser reflow and print-page walks did NOT RUN because the installed Chromium headless shell cannot start on this host (`libglib-2.0.so.0` missing, non-root). No source change.

## Inventory

| Check | Exit | Result |
| --- | ---: | --- |
| `npm run -s verify:a11y-targets` | 0 | PASS — 1,599 controls scanned, 163 icon-only, all >= 24px, 77 className sets resolved |
| `npm run -s verify:reflow` | 0 | PASS — 26 flex-1 controls with shrink policy; 18 link-openable routes swept at 320x512@2x / 640x512@2x |
| `npx tsx scripts/verify-contrast.ts` | 0 | PASS — 402 pairs, lowest 3.07:1 (control-border on subtle, light) |
| `npm run -s verify:a11y-keyboard` | 0 | PASS — 1,444 source files, scrollers named and keyboard reachable |
| `npm run -s verify:browser-floor` | 0 | PASS — 5 engine floors recorded; warning acknowledged |
| `npm run -s verify:reflow-browser` | 2 | BLOCKED — Playwright Chromium installed, but `libglib-2.0.so.0` is missing; no route measured |
| `npm run -s verify:print-pages` | 1 | BLOCKED — same missing Chromium library |
| Diff since prior sweep | — | Current `main` tree; static checks found no regression |

## Unresolved

| Finding | Why | Owner action |
| --- | --- | --- |
| Rendered accessibility walk NOT RUN on `be91a4c9d` | Host lacks Chromium system libraries (`libglib-2.0.so.0`); non-root cannot install them | Run `verify:reflow-browser` and the rendered route walk on a host with Chromium libraries |

## Files Changed

`prompts/preflight/uni/reports/a11y-check.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=0 med=1 low=0 info=1
