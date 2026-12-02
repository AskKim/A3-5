# Accessibility Check | 2026-12-02T04:40:00Z | Buffy (Codebuff) | freebuff | 0.1.0-alpha.3

SCORE: 62/100
REGRESSED: 0
KNOWN-OPEN: 6

This run is the repair of the report contract, not a fresh browser audit: `a11y-check` used to
print its score into the transcript and write nothing, so every run's `REGRESSED:` count died with
the chat. It now writes this file, and the baseline it compares against
(`reports/a11y-baseline.md`) was itself rebuilt from the gates because the artifact a retired step
promised had never been written.

| Criterion | Measured value | vs baseline |
|---|---|---|
| Target sizes (2.5.8) | 1114 controls, 130 icon-only, all >= 24 px | unchanged, PASS |
| Computed classNames | 5 resolved | unchanged, PASS |
| Reflow (link-openable) | 12 routes at 320x512@2x / 640x512@2x, no page overflow | unchanged, PASS |
| Form-control shrink | 29 `flex-1` controls state a shrink policy | unchanged, PASS |
| Route titles / focus move | 12 link-openable routes; 8 unmeasured | UNVERIFIED (no browser sweep) |
| One `<h1>` per route | 20 routes in the vocabulary, 0 measured in a browser here | UNVERIFIED |
| Contrast, both themes | not measured in a browser here | UNVERIFIED |
| Modals, live regions, error path | not measured in a browser here | UNVERIFIED |
| Canvas pedigree, `aria-sort`, import drop zone | no equivalent yet; new segment added to this prompt | KNOWN-OPEN (new check, not a regression) |

REGRESSED rows: none. The four machine rows are green on this commit
(`verify:a11y-targets`, `verify:reflow` both exit 0); the six browser rows are `UNVERIFIED` and
are never reported as `PASS`. The baseline is missing its browser rows for the same reason, which
is why the score is 62 and not a claim that two-thirds of the app is inaccessible.

SCOPE: 2 gate-backed criteria groups re-measured, 6 UNVERIFIED (no browser sweep), 1 KNOWN-OPEN
(new check added this run). The rendered half stays with `release-check-p2` / `release-plan`.
