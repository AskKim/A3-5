# `src/components/pairingComparisonMatrix/` — Pairing Comparison Matrix Parts

The split parts behind the pairing comparison matrix: the header, controls, candidate picker,
summary, table, goal finder, the host component, the index and shared types. The host holds the
anchor, candidate selection, sort and filter state and composes the parts. Behaviour, wording, ids
and test selectors stay the same.

## What this module is for

A tool that compares many possible pairings at once: pick an anchor animal, choose candidate
partners, sort and filter by COI and risk, and read a summary of matching pairs, COI range and
risk flags. A goal finder ranks the best pairs for a target variety, COI limit and carrier-free
filter. Each row shows predicted varieties, risk flags and an expandable detail, and a pairing can
be loaded into the logger.

## Screens and buttons it owns

- The pairing comparison matrix, reached through the hidden `genetics` module.
- The header: title, colour genetics notice, finder mode toggle and anchor direction switch.
- The controls row: anchor animal and role, sync from logger, sort, COI filter and danger-risk
  toggle.
- The candidate picker: search, same-breed, select-all and clear actions plus the toggle list of
  partner animals.
- The summary strip: matching pair counts, COI range, low-COI count and risk flags.
- The comparison table: per-candidate rows, risk flags, predicted varieties, actions and
  expandable details.
- The goal finder: target variety, COI limit, carrier-free filter and ranked best pairs.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The host holds the anchor,
candidate selection, sort and filter state. The parts are presentational. Shared types, the
candidate cap constant, the COI badge class helper and the goal finder result state type live in
`shared.ts`.

## Module id

No part inside this folder keeps its own module flag. The host is hidden behind the `genetics`
module flag; hiding `genetics` removes the `/genetics/` route and its chunk, including this
matrix and these parts.

## Files

| File | Owns |
| --- | --- |
| `PairingComparisonMatrix.tsx` | The host: holds anchor, candidate selection, sort and filter state and composes the header, controls, candidate picker, summary, table and goal finder parts. |
| `PairingComparisonMatrixHeader.tsx` | The header: title, colour genetics notice, finder mode toggle and anchor direction switch. |
| `ComparisonControlsRow.tsx` | Anchor selection, sort, max COI and high-risk filter controls. |
| `CandidatePickerPanel.tsx` | Candidate multi-selector panel with search, same-breed, select-all and clear actions. |
| `ComparisonSummaryStrip.tsx` | Summary strip with matching pair counts, COI range, low-COI count and risk flags. |
| `ComparisonTableSection.tsx` | Comparison table with per-candidate rows, risk flags, predicted varieties, actions and expandable details. |
| `GoalFinderPanel.tsx` | Goal Finder form and ranked pair results. |
| `shared.ts` | Shared types, the candidate cap constant, the COI badge class helper and the goal finder result state type. |
| `index.ts` | The public entry for the pairing comparison matrix parts. |

## Import rules

- Data and rules come from `@domain/*`. Shared UI comes from the parent `src/components/` files.
- The part components are presentational: they render the element tree and keep no state, no
  submit locks and no store writes. Keep state in the host.
- A hidden route is read through `isAppRouteEnabled` from `@app/ModuleHider`, never by reading
  module state directly.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
