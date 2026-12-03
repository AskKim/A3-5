# Accessibility baseline — re-run 2026-12-03

**Scope:** `freebuff/02e04065791bceafa64f341c` @ `0.1.0-alpha.3`. Baseline only; `a11y-check` scores it.

## Gate-measured today

| Gate | Result |
| --- | --- |
| `verify:a11y-targets` | PASS — every control ≥24 px, icon-only targets named |
| `verify:contrast` | PASS — light and dark pairs, lowest pair above the floor |
| `verify:browser-floor` | PASS |
| `verify:reflow` | PASS — shrink policies cover the documented widths |
| `verify:reflow-browser` | UNVERIFIED — no browser pass in this container |

Rendered rows (titles, headings, accessible names at 320 px) stay **UNVERIFIED**: `verify:reflow-browser` produced no measurement here. The last real browser pass (2026-12-02, 24/24) is prior evidence, not this run's result.

## Known open

- Pedigree canvas has no text or table equivalent.
- No `aria-sort` on sortable tables.
- Import has no keyboard path.

## Files Changed

`prompts/preflight/uni/reports/a11y-baseline.md`

## Re-run counts — 2026-12-03

Counts re-measured individually outside the launcher at `1c5e16a8` (this step is retired behind its
`AGENT_SKIP_LINE`); the narrative above is the earlier pass, kept as written. The two MEDs are the
missing `contentinfo` landmark (the shell `<footer>` sits inside `<main>`) and the pedigree chart that
has no text or table equivalent; the rest are INFO items.

SEVERITY: crit=0 high=0 med=2 low=0 info=7
