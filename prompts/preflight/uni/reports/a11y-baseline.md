# Accessibility baseline — 2026-12-29

**Scope:** `main` @ `0.1.0-alpha.4` (`234b35186`). Re-created after the 2026-12-25 rearm.

SCORE: 85/100

## Verdict

Done — FLAG (flagged=2 unresolved=2). Static accessibility contract re-verified on the current tree; rendered browser walk and 320px target measurements could not be taken because Chromium's system libraries (`libglib-2.0.so.0`) are missing on this host.

## Inventory

Routes enumerated from `ROUTE_TITLES`: 27. Static criteria measured: `lang="en-US"`, canonical metadata, landmarks in source, skip link, control names and target classes, both themes via the contrast gate, print styles. Themes run with numeric color measurement: 2 (light/dark through `scripts/verify-contrast.ts`). Rows left UNVERIFIED: rendered route table (browser blocked).

| Gate | Result |
| --- | --- |
| `npx tsx scripts/verify-contrast.ts` | PASS — 402 pairs across light and dark, lowest 3.07:1 (`control-border` on `subtle`, espresso-homestead light) |
| `npm run verify:a11y-targets` | PASS — 1,566 controls scanned, 160 icon-only, all >= 24px |
| `npm run verify:a11y-keyboard` | PASS — 1,300 source files, windowed scrollers named and keyboard reachable |
| `npm run verify:reflow` | PASS — 26 flex-1 controls with shrink policy; 18 link-openable routes swept at 320x512 / 640x512 |
| `npm run verify:browser-floor` | PASS — 5 engine syntax floors and warning floors recorded; warning acknowledged (not raised) |
| `npm run verify:reflow-browser` | BLOCKED — Chromium missing system library `libglib-2.0.so.0`; no route measured |
| `npm run verify:print-pages` | BLOCKED — same missing Chromium library |

## Unresolved

| Criterion | Why | Owner action |
| --- | --- | --- |
| Rendered route table (titles, `<h1>`, landmarks, names, targets, reflow at 320px) | Chromium cannot start on this host (`libglib-2.0.so.0` missing) | Run the rendered walk on a host with Chromium libraries and refresh this baseline |
| 200% text resize and print-media rendering | Same browser block; static print stylesheet only | Same host re-measurement |

## Files Changed

`prompts/preflight/uni/reports/a11y-baseline.md`

SEVERITY: crit=0 high=0 med=1 low=0 info=1
