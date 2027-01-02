# `src/components/founderAndHeritability/` — Founder and Heritability Panel Parts

The split parts behind the Founder Loss, Ancestor Genetic Contribution and Heritability panel.
The host `src/components/FounderAndHeritabilityPanel.tsx` keeps the panel shell; these parts
render the cohort chart and the pedigree-mode founder section. Behaviour, wording, ids and test
selectors stay the same.

## What this module is for

A genetics screen the keeper reads for one animal or a cohort: how much of the ancestry traces
back to the original founders, the founder balance, a ranked ancestor list, and how strongly a
trait is passed on. It also plots birth-year trends for effective founders, mean inbreeding
coefficient and weight heritability, with a data table. Embedded in Pedigree Explorer and the
Breeding Lab.

## Screens and buttons it owns

- The founder contributions, founder balance and ranked ancestor list for one animal.
- The birth-year cohort trend chart and its data table for effective founders, mean inbreeding
  coefficient and weight heritability.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The host panel owns the
shell and the data. These parts render the chart and the pedigree section. Genetics math comes
from `@domain/*`. Shared UI comes from the parent `src/components/` files.

## Module id

No part inside this folder keeps its own module flag. The host panel is hidden behind the
`genetics` module flag; hiding `genetics` removes the `/genetics/` route and its chunk, including
this panel and these parts.

## Files

| File | Owns |
| --- | --- |
| `FounderCohortChart.tsx` | Plots birth-year trends for effective founders, mean inbreeding coefficient and weight heritability, with a data table. |
| `FounderPedigreeSection.tsx` | Shows one animal's founder contributions, founder balance and ranked ancestor list. |

## Import rules

- Data and rules come from `@domain/*`. Shared UI comes from the parent `src/components/` files.
- The parts are presentational: they render the element tree and keep no state, no submit locks
  and no store writes. Keep state and data in the host panel.
- A hidden route is read through `isAppRouteEnabled` from `@app/ModuleHider`, never by reading
  module state directly.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
