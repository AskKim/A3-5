# Accessibility Check | 2026-12-03T13:20:00Z | freebuff | freebuff/c6d4b256055330dd8245c665 @ 0.1.0-alpha.3

SCORE: 78/100
REGRESSED: 0
KNOWN-OPEN: 1
BASELINE: prompts/preflight/uni/reports/a11y-baseline.md (2026-12-03, retired-step report)

## Verdict

FLAG (regressed=0, known-open=1, score 78) against the baseline above. No criterion regressed: the four
gate-measured rows are green on this tree, and the rendered rows are unmeasured in this runner rather
than changed.

## Inventory

| Criterion | Measured value | vs baseline |
|---|---|---|
| Target sizes (2.5.8) | `verify:a11y-targets` exit 0 — control sizes and icon-only names gated | unchanged, PASS |
| Contrast (1.4.11 / AA) | `verify:contrast` exit 0 — light + dark pairs, control-border floor | unchanged, PASS |
| Reflow (source) | `verify:reflow` exit 0 — shrink policies and link-openable routes | unchanged, PASS |
| Browser floor | `verify:browser-floor` exit 0 | unchanged, PASS |
| Rendered reflow / names / titles | `verify:reflow-browser` **BLOCKED (no Chromium binary)** | UNVERIFIED (prior pass 2026-12-02: 24/24) |
| Modals, live regions, error path | needs interaction | UNVERIFIED |
| Canvas text equivalent, `aria-sort`, keyboard import | still absent | KNOWN-OPEN, unchanged |

Route vocabulary: 20 routes in `ROUTE_TITLES`; 12 are link-openable and page-emitting, the rest are
reached through Settings/Admin cards and are not separate crawlable URLs.

## Unresolved

| Item | Owner action that closes it |
|---|---|
| Data visualisation and import keyboard gap (canvas text equivalent, `aria-sort`, keyboard-reachable file input) | Owner decision, then a component change measured by the browser half |

## Files Changed

`prompts/preflight/uni/reports/a11y-check.md`

## Durable measurement record

- Prior rendered pass (2026-12-02, the last run that had a browser): 24/24 rendered measurements,
  `measured, PASS`. It is quoted as prior evidence, never as this run's result.
- This run (2026-12-03): no Chromium binary exists in this container, so `verify:reflow-browser` did
  not run and the rendered rows stay UNVERIFIED instead of inheriting that pass.

SEVERITY: crit=0 high=0 med=0 low=1 info=0
