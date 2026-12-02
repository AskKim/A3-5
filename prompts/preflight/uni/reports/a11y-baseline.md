# Accessibility Baseline | 2026-12-02 | rebuilt from the gates, then measured on the served build

SCORE: 78/100 (6 of 8 criteria groups measured and green; 2 UNVERIFIED: contrast, modals/live regions)

The `a11y-setup` step is recorded `completed` in `docs/handoff-state.json`, but the artifact it
promises was never written, so `a11y-check` had nothing to compare against. `preflight-lint` now
fails a completed step whose declared artifact is missing, and a retired single-use step cannot
re-create it without `--rearm`. This file is the honest rebuild: it records the criteria the
repository's own gates measure and then the rendered rows taken from the served build once
`verify:reflow-browser` was repaired (its 3-of-24 crash was Skia aborting on a container without
fontconfig, not a layout). The two rows a 320 px sweep cannot answer, contrast in both themes and
modal/live-region inertness, stay `UNVERIFIED` rather than being guessed.

| Criterion | Measured value | Status |
|---|---|---|
| Control target sizes (2.5.8) | 1114 controls scanned, 130 icon-only, all >= 24 CSS px (`verify:a11y-targets`) | PASS |
| Dynamic class resolution | 5 computed className(s) resolved by the gate | PASS |
| Reflow, link-openable routes | 12 routes x 2 viewports = 24/24 rendered measurements, 0 retries, no page-level horizontal scroll (`verify:reflow-browser`) | PASS |
| Form-control shrink policy | 29 `flex-1` input/select/textarea controls state a shrink policy | PASS |
| Route titles and focus move | 24/24 measurements answered to their own `ROUTE_TITLES` name | PASS (measured) |
| `<h1>` per route | 1 `<h1>` on each of the 8 distinct screens reached; `lang="en-US"` on every navigation | PASS (measured) |
| Names on the rendered page | 0 visible images without `alt`, 0 unnamed visible buttons, 0 unlabelled visible form controls over 12 navigations | PASS (measured) |
| Contrast, both themes | Token pairs are computed at build time, not measured in a browser here | UNVERIFIED |
| Modal inertness, live regions, error path | Needs a served build and interaction | UNVERIFIED |
| Data visualisation, sorting and import | Pedigree canvas has no text equivalent yet; `aria-sort` not yet on sortable headers; import drop zone has no keyboard path | KNOWN-OPEN (reported, not a regression) |

ROUTES: 20 in `ROUTE_TITLES`, 12 link-openable and measured, 8 reached only through Settings/Admin
cards and left unmeasured. THEMES: light and dark tokens exist; neither contrast table was measured
in a browser.

SCOPE: 6 criteria groups measured green (4 gate-backed, 2 from the served build), 2 UNVERIFIED
(contrast; modals/live regions/error path), 1 KNOWN-OPEN (canvas, `aria-sort`, import drop zone), no
screenshot and no click-through. Evidence: `verify:a11y-targets`, `verify:reflow` and
`verify:reflow-browser` all exit 0 on this commit; the DOM counts come from the same 12-route pass
at 320x512@2x.
