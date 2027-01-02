# `src/components/storageStress/` — Storage Stress Parts

The parts behind the Storage Stress page: the panels (cleared, confirm press, edge report, failure,
finished report, last numbers, last run, outside tools, progress, remove set, header, workspace,
write set), the shared types, classes, formatting helpers, stress rows, last-run record, outside
tools and the run hook. The host `StorageStressPage.tsx` keeps the page shell; these parts render
the blocks. Behaviour, wording, ids and test selectors stay the same.

## What this module is for

A storage stress tool for the keeper: write fixed or growing sets of rows into browser storage,
measure rows, seconds, rows per second, bytes written and the space the site uses, and find the edge
where the phone refuses or the tool stops at its cap. It keeps a last-run record that survives a
hard crash, and can clear the set, export the result and compare outside storage tools.

## Screens and buttons it owns

- The Storage Stress page, reached from Admin.
- The workspace panel: the stress species, the marked row count and the refusal messages.
- The write set panel: the four sizes, Detonate, Find the edge and Export.
- The progress panel: phase word, live row count, elapsed time and the progress bar.
- The last numbers panel: the live counter and its time.
- The last run panel: the record a hard crash could not take with it.
- The finished report panel: rows, seconds, rows per second, bytes written and space used.
- The edge report panel: where the phone refused or the tool stopped at its cap.
- The cleared panel: rows removed, time taken and the storage estimate change.
- The failure panel: the named failure, its numbers and the way forward.
- The remove set panel: the Clear button and its confirm question.
- The outside tools panel: the hand-back warning and the outside links.
- The confirm press: one in-page confirm question and two buttons.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The stress data comes from the
snapshot and the last fixed run. The run hook owns the run state, the fixed-size write and growing
edge run loops, Clear, Export, timer and run record. These parts are presentational and hook-based.
Shared types live in `types.ts`; classes in `classNames.ts`; formatting helpers in `format.ts`.

## Module id

No part inside this folder keeps its own module flag. Storage Stress is always available.

## Files

| File | Owns |
| --- | --- |
| `StorageStressHeader.tsx` | The header: title, plain description and the Back to Admin control. |
| `WorkspacePanel.tsx` | The workspace panel: the stress species, the marked row count and the refusal messages. |
| `WriteSetPanel.tsx` | The Write a set panel: the four sizes, Detonate, Find the edge and Export. |
| `ProgressPanel.tsx` | The progress panel: phase word, live row count, elapsed time and the progress bar. |
| `LastNumbersPanel.tsx` | The Last numbers panel: the live counter and its time. |
| `LastRunPanel.tsx` | The Last run panel: the record a hard crash could not take with it. |
| `FinishedReportPanel.tsx` | The Finished panel: rows, seconds, rows per second, bytes written and space used. |
| `EdgeReportPanel.tsx` | The Find the edge report panel. |
| `ClearedPanel.tsx` | The Cleared panel: rows removed, time taken and the storage estimate change. |
| `FailurePanel.tsx` | The Failed panel: the named failure, its numbers and the way forward. |
| `RemoveSetPanel.tsx` | The Remove the set panel: the Clear button and its confirm question. |
| `OutsideToolsPanel.tsx` | The Tools on other sites panel. |
| `ConfirmPress.tsx` | One in-page confirm question and two buttons. |
| `classNames.ts` | Shared Tailwind class strings. |
| `format.ts` | Pure formatting helpers: bytes, durations, counts, preset totals and failure titles. |
| `lastRunRecord.ts` | The synchronous last-run record: fixed storage key, heartbeat and stall constants. |
| `outsideTools.ts` | The outside storage tools row type and parser. |
| `stressRows.ts` | Gather and merge the stress rows. |
| `types.ts` | Types, run phases and the printed size labels. |
| `useStorageStressRun.ts` | The run state and its run loop. |

## Import rules

- Data and rules come from `@domain/*` and `@hooks/*`. Shared UI comes from the parent
  `src/components/` files.
- The part components are presentational: they render the element tree and keep no state, no
  submit locks and no store writes. Keep state in the hook.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
- Some parts are thin wrappers that re-export from `@askkim/pedigree-admin`.
- The host page lives in `src/components/StorageStressPage.tsx`.
