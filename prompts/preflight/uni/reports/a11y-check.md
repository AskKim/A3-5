# Accessibility Check | 2026-12-02T17:12:00Z | freebuff | 0.1.0-alpha.3 | b935c9c0

## Verdict

FLAG (flagged=3 unresolved=3)

SCORE: 72/100 (4 criteria groups measured green by the source gates; 2 browser-only groups UNVERIFIED on this runner; 1 KNOWN-OPEN group unchanged from the baseline)

REGRESSED: 0
KNOWN-OPEN: 1

No regression since `a11y-baseline.md`. The two source gates are green on this commit, so the control
sizes and the form-control shrink policy are measured, not inferred. The rendered half of the last
pass (`24/24` reflow, route titles, `<h1>` counts, accessible names) came from a runner that had
Chromium; this one does not, so those rows are `UNVERIFIED` for this commit rather than copied
forward as a pass. CI installs the browser and enforces `verify:reflow-browser`.

## Inventory

| Criterion | Measured this run | vs baseline |
|---|---|---|
| Control target sizes (2.5.8) | `verify:a11y-targets` exit 0 — 1,123 controls, 130 icon-only, all >= 24 px, 5 computed classNames resolved | PASS (1,123 vs 1,114 controls; tree grew, no violation) |
| Reflow source policy | `verify:reflow` exit 0 — 29 `flex-1` form controls state a shrink policy; 12 link-openable routes swept at 320x512@2x / 640x512@2x | PASS, unchanged |
| Rendered reflow / titles / `<h1>` / names | `verify:reflow-browser` **BLOCKED** — headless Chromium missing at `~/.cache/ms-playwright/chromium_headless_shell-1255/...`; no measurements taken | UNVERIFIED for this commit |
| Contrast, both themes | no browser, so no computed colours; token pairs are build-time only | UNVERIFIED (unchanged) |
| Modals, live regions, error path | needs a served build and interaction; no browser here | UNVERIFIED (unchanged) |
| Canvas pedigree, `aria-sort`, import drop zone | source read only: canvas has no text equivalent, sortable headers carry no `aria-sort`, drop zone has no keyboard path | KNOWN-OPEN (reported, not a regression) |

ROUTES: 20 in `ROUTE_TITLES`; 12 are link-openable and the gate measures them; 8 need a preselected
record (feed, crm, judge, development, prompts, suggestions, admin, modules) and stay unmeasured by
the link sweep. THEMES: light and dark tokens exist; neither contrast table was measured.

## Unresolved

- [MED] The rendered rows (reflow geometry, title/focus move, `<h1>` order, accessible names) are not measured on `b935c9c0` because this runner has no Chromium → owner action: let CI's `verify:reflow-browser` job run on the release commit and read its conclusion; install the browser locally with `npx playwright install --with-deps chromium` if a local pass is wanted.
- [MED] Contrast in both themes and the modal/live-region/error-path rows remain unmeasured, in the baseline and again here → owner action: one interactive pass with a browser profile (both themes, one invalid-form submit, one modal open/close) and record the ratios in this report.
- [LOW] Known-open data semantics: canvas pedigree has no text/table equivalent (1.1.1/1.3.1), sortable headers expose no `aria-sort`, the import drop zone has no keyboard-reachable `<input type="file">` → owner action: file these as improvements and fix in a UI slice; they are pre-existing, not regressions.

## Files Changed

None — report-only sweep. (The `_triage.md` line for this run is appended by the sweep driver, which owns that shared file.)

SEVERITY: crit=0 high=0 med=2 low=1 info=0

## Prior measurement kept on record (not repeated in this sweep)

The 2026-12-02 browser pass answered the rendered rows below. This sweep has no Chromium binary, so
they are kept verbatim as a dated record instead of being replaced by `UNVERIFIED`; the source-gate
rows above were re-measured today.

| Row | Prior measurement | Status then |
| --- | --- | --- |
| Reflow (link-openable) | 12 routes x 2 viewports = 24/24 rendered measurements, 0 retries, no page overflow (`verify:reflow-browser`) | unchanged, PASS |
| Route titles / focus move | 24/24 measurements answered to their own `ROUTE_TITLES` name; 8 routes need a record and stay unmeasured | measured, PASS |
| One `<h1>` per route | 1 `<h1>` on each of the 8 distinct screens the sweep reached; `lang="en-US"` on all 12 navigations | measured, PASS |
| Names on the rendered page | 0 visible images without `alt`, 0 visible buttons with no accessible name, 0 visible form controls with no label across the 12 navigations | measured, PASS |
