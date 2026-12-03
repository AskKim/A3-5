# Accessibility Check | 2026-12-03T02:43:03Z | freebuff | freebuff/02e04065791bceafa64f341c @ 0.1.0-alpha.3

SCORE: 78/100
REGRESSED: 0
KNOWN-OPEN: 1
BASELINE: prompts/preflight/uni/reports/a11y-baseline.md (2026-12-03 re-validation)

## Verdict

FLAG (regressed=0, known-open=1, score 78) against the baseline above. No criterion regressed: the
four gate-measured rows are green, and the three rendered rows are unmeasured in this runner rather
than changed.

## Inventory

| Criterion | Measured value | vs baseline |
|---|---|---|
| Target sizes (2.5.8) | `verify:a11y-targets` exit 0 — 1,126 controls, 129 icon-only, all >= 24 px, 5 computed classNames | unchanged, PASS |
| Contrast (1.4.11 / AA) | `verify:contrast` exit 0 — 60 pairs, light+dark, lowest 3.11:1 (control-border) | unchanged, PASS |
| Reflow (source) | `verify:reflow` exit 0 — 29 shrink policies, 12 link-openable routes | unchanged, PASS |
| Browser floor | `verify:browser-floor` exit 0 — 5 engines | unchanged, PASS |
| Rendered reflow / names / titles | `verify:reflow-browser` did not finish in this runner | UNVERIFIED (last 2026-12-02: 24/24) |
| Modals, live regions, error path | needs interaction | UNVERIFIED |
| Canvas text equivalent, `aria-sort`, keyboard import | still absent | KNOWN-OPEN, unchanged |

Route count measured by gates: 12 link-openable of 20 in `ROUTE_TITLES`; sites that only the nav or
Admin cards reach (memos, development, prompts, suggestions, modules) are not in the render sweep.

## Unresolved

| Item | Owner action that closes it |
|---|---|
| Data visualisation and import keyboard gap (canvas equivalent, `aria-sort`, file input) | Owner decision, then a component change measured by the browser half |

## Files Changed

None.

## Durable measurement record

- Prior rendered pass (2026-12-02, the last run that had a browser): 24/24 rendered measurements,
  `measured, PASS`. It is quoted as prior evidence, never as this run's result.
- This run (2026-12-03): `verify:reflow-browser` produced no measurement inside five minutes in
  this container, so the rendered rows above stay UNVERIFIED instead of inheriting that pass.

SEVERITY: crit=0 high=0 med=0 low=1 info=0
