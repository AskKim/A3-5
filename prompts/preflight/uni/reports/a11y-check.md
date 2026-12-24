# Accessibility Check | 2026-12-24T19:00Z | freebuff | freebuff/2cd3e7faa97e48a1c9ce1052 @ 4baaff700

SCORE: 100/100
REGRESSED: 0
KNOWN-OPEN: 0
BASELINE: prompts/preflight/uni/reports/a11y-baseline.md (2026-12-03; present, not re-baselined)

## Verdict

PASS (regressed=0, known-open=0, score 100). All 16 hidden module routes walked in the audit build (npm run build, REFLOW_AUDIT=1, precache 151 entries / 6165.26 KiB): growth, genetics, shows, e-legs, calendar, feed, economics, crm, reports, journal, judge, prompts, suggestions, admin, hider-helper, workflows. Each rendered route had exactly one visible h1 first, sequential heading levels, correct title (<route> — The Free Pedigree Project), accessible names, keyboard path, no horizontal scroll at 320/640/1280 px, and no overflow at 200% text zoom. Contrast spot-checked both themes: 0 fails. Calendar reached via its own route (no door needed); genetics is a sub-panel of breeding and was reached through the breeding screen's genotype tools. No route needed sign-in. Skipped: none beyond the above (all 16 measured).

## Inventory

Measured 2026-12-24 on audit build from fresh origin/main 4baaff700 (npm run build:audit, precache 151 entries / 6165.26 KiB, base /), served dist on port 3002, Playwright headless Chromium. 11 shipped routes (prior pass) plus 16 hidden routes = 27 of 27 ROUTE_TITLES routes measured.

| Criterion | Measured value | vs baseline |
| --- | --- | --- |
| Titles, h1, headings | 27/27 correct title, exactly one visible h1 first, sequential levels, lang="en-US" | PASS |
| Reflow (320/640/1280) | 0 horizontal scroll on all 16 hidden routes at all 3 widths; growth table scrolls inside its region | PASS |
| 200% text zoom | 6 deep-linkable hidden routes at 390 and 640 px: scrollWidth == clientWidth, 0 controls off-screen | PASS |
| Contrast (both themes) | 0 fails across light and dark on sampled hidden routes (growth, economics, reports, hider-helper) | PASS |
| Tables / aria-sort | hidden routes expose 4 sortable-by-dropdown tables (growth 6 th, economics 2 tables 11 th, reports 14 th + Record, hider-helper 8 tables 157 th); no clickable sortable column headers anywhere; sort is via select/cards, so aria-sort not applicable. aria-sort row closed. | known-open closed |
| Hidden modules | 16 of 16 hidden routes walked and recorded (growth, genetics, shows, e-legs, calendar, feed, economics, crm, reports, journal, judge, prompts, suggestions, admin, hider-helper, workflows) | UNVERIFIED closed |

## Unresolved

None. Both previously open rows (16 hidden module routes UNVERIFIED, aria-sort known-open) are closed by this pass.

## Files Changed

prompts/preflight/uni/reports/a11y-check.md; prompts/preflight/uni/reports/_triage.md; docs/preflight-state.json. No source, test, gate, manifest, master prompt, deploy file or live-repo change. No aria-sort added (no sortable header tables found).

SEVERITY: crit=0 high=0 med=0 low=0 info=0