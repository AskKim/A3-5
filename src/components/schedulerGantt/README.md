# `src/components/schedulerGantt/` — Scheduler Gantt Parts

The parts behind the scheduler Gantt: the implementation (drag-and-drop timeline, priority warnings
and device reconciliation panel), the chart render, the P2P drawer, the print sheet button, the lazy
loader and shared drag state. The host `SchedulerGantt.tsx` re-exports the implementation. Behaviour,
wording, ids and test selectors stay the same.

## What this module is for

A drag-and-drop timeline of upcoming workspace work: the day grid, task lane rows and drag/resize
bars, with priority warnings and a panel for reconciling changes between devices. It can print a
Gantt wall sheet (2-week or 30-day range) via a lazy-loaded button, and it reconciles local P2P/LAN
changes through a collapsible drawer.

## Screens and buttons it owns

- The scheduler Gantt timeline on the Tasks route.
- The day grid, task lane rows and drag/resize bars.
- The priority warnings.
- The Local P2P / LAN reconciliation drawer: pairing tokens, status, sync conflicts and manual
  reconcile controls.
- The Print Timeline button with its range picker and lazy print preview.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The timeline data comes from
the store through the implementation. The implementation owns the state and handlers. These parts
are presentational and hook-based. Shared drag state and layout class constants live in `shared.ts`.

## Module id

No part inside this folder keeps its own module flag. The scheduler Gantt is always available.

## Files

| File | Owns |
| --- | --- |
| `SchedulerGanttImplementation.tsx` | The drag-and-drop timeline, priority warnings and device reconciliation panel; re-exported by `SchedulerGantt.tsx`. |
| `SchedulerGanttChart.tsx` | The chart render: the day grid, task lane rows and drag/resize bars. |
| `SchedulerGanttP2pDrawer.tsx` | The collapsible Local P2P / LAN outbox reconciliation drawer. |
| `GanttPrintSheetButton.tsx` | The Print Timeline button, range picker and lazy print preview. |
| `ganttPrintLazy.ts` | Lazy loader for the Print Timeline button, hosted in the excluded `PrintUi` chunk. |
| `shared.ts` | Shared drag state and layout class constants for the barn timeline. |

## Import rules

- Data and rules come from `@domain/*` and `@hooks/*`. Shared UI comes from the parent
  `src/components/` files.
- The part components are presentational: they render the element tree and keep no state, no
  submit locks and no store writes. Keep state in the implementation.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
- The host lives in `src/components/SchedulerGantt.tsx`, which re-exports the implementation.
