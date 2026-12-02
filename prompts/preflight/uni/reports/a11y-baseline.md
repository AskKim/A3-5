# Accessibility Baseline | 2026-12-02 | freebuff — re-verified from the gates, rendered rows dated

SCORE: 78/100 (4 criteria groups gate-verified on this commit, 2 from the last rendered pass, 2
UNVERIFIED, 1 KNOWN-OPEN)

The `a11y-setup` step is `completed` in `docs/handoff-state.json`, but the artifact it promises was
never written, so `a11y-check` had nothing to compare against. `preflight-lint` now fails a completed
step whose declared artifact is missing, and a retired single-use step cannot re-create it without
`--rearm`. This file is the honest rebuild. It separates what this sweep actually measured on the
commit from what a previous rendered pass measured and what nothing has measured yet — reading source
is not a measurement, so no row below is marked PASS on inspection alone.

## Verdict

FLAG (flagged=4 unresolved=4) — no regression; four rows stay open because this runner cannot render
or interact with the app. Nothing here is a newly broken criterion.

## Inventory

| Criterion | Measured value | Status |
|---|---|---|
| Control target sizes (2.5.8) | 1,123 controls scanned, 130 icon-only, all >= 24 CSS px; 5 computed className(s) resolved — `verify:a11y-targets`, exit 0, this sweep (`/tmp/pf-gates.log`) | PASS (gate, today) |
| Form-control shrink policy | 29 `flex-1` input/select/textarea controls state a shrink policy — `verify:reflow`, exit 0, this sweep | PASS (gate, today) |
| Route titles and focus move | 24/24 measurements answered to their own `ROUTE_TITLES` name — last rendered pass (`verify:reflow-browser`), 2026-12-02; not re-run in this sweep | PASS (last rendered pass) |
| Reflow / no horizontal scroll | 12 link-openable routes x 2 viewports = 24/24 rendered measurements, 0 retries, no page-level horizontal scroll — same pass as the row above | PASS (last rendered pass) |
| `<h1>` per route | 11 prerendered `dist/<route>/index.html` files carry exactly one `<h1>` outside `<noscript>`; the root shell carries one; `lang="en-US"` on every emitted page (`node` scan of `dist/`) | PASS (measured today, static markup) |
| Metadata and names on the rendered page | 0 visible images without `alt`, 0 unnamed visible buttons, 0 unlabelled visible form controls over 12 navigations — last rendered pass | PASS (last rendered pass) |
| Contrast, both themes | Token pairs are computed at build time, not measured in a browser here | UNVERIFIED |
| Modal inertness, live regions, error path | Needs a served build and interaction (open a dialog, submit an invalid form) | UNVERIFIED |
| Data visualisation, sorting and import | Pedigree canvas has no text/table equivalent yet; `aria-sort` not yet on sortable headers; the import drop zone has no keyboard path | KNOWN-OPEN (reported, not a regression) |

ROUTES: 20 in `ROUTE_TITLES`, 12 link-openable and swept, 8 reached only through Settings/Admin cards
and left unmeasured. THEMES: light and dark tokens both exist; neither contrast table was measured in
a browser. BROWSER: `verify:reflow-browser` was not run in this sweep — no Chromium in this runner —
so every rendered row carries the date of the pass that produced it.

NOTES: each prerendered page also carries the `<noscript>` boot fallback, which contains its own
`<h1>` ("… Needs JavaScript Enabled"). With JavaScript on it is not rendered, so the document has one
`<h1>`; with JavaScript off a crawler sees two. Recorded as INFO, not a criterion failure.

## Unresolved

| # | Row | Severity | Owner action |
|---|---|---|---|
| 1 | Contrast in both themes is unmeasured | MED | Run the theme contrast pass on a served build (read `getComputedStyle` per text/background pair, composite translucent layers, compute the ratio) and record the numbers here |
| 2 | Modal inertness, focus trap, live regions and the invalid-form error path are unmeasured | MED | Same served-build pass: open a dialog, tab past it, submit an invalid form, confirm `aria-invalid`/`aria-describedby` and the announcement |
| 3 | Pedigree canvas has no text or table equivalent; no `aria-sort`; import has no keyboard path | MED | Give the canvas an accessible name plus a table equivalent carrying the same ancestry, add `aria-sort` to sorted headers, add a real `<input type="file">` inside the drop zone |
| 4 | Rendered rows were not re-measured in this sweep | LOW | Re-run `verify:reflow-browser` where Chromium exists and re-date the rows |

## Files Changed

None — report-only sweep; this report is the only file written.

SEVERITY: crit=0 high=0 med=3 low=1 info=1
