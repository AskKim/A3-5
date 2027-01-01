# `src/components/tasksScreen/` — Tasks Screen Parts

The header, toolbar, list, form, panel and state units split out of the Tasks screen. The public
entry `src/components/TasksScreen.tsx` re-exports `TasksScreen` and `TasksScreenProps` from
`index.ts`; callers do not change. Behaviour, wording, ids and test selectors stay the same.

## What this module owns

The `tasks` module owns every screen, button and line of text in this folder: the page header with
its open and done counts, Back to Hub control, CSV import card and sold-or-archived animal notice;
the Open, Done and All filters; the print buttons, Clear outdated and overdue tasks, Seasonal
Checklists button and Add Task / Cancel button; the zone and person filter buttons; the seasonal
pack menu with its preview and add result line; the overdue controls that push all overdue tasks to
Tomorrow or clear them with their confirmations; the add and edit chore form with title, due date,
category, priority, linked animal, zone and repeat interval; the task list rows with their tick,
due labels, breeding and animal badges, snooze buttons, inline delete confirmation and Edit and
Delete controls; and the original empty sentence when there are no chores.

## Data owner

The host owns the data, not a plugin. No file here opens storage or imports `sql.js`. The list is
`activeData.tasks` from the route's species data. The route `src/components/routes/tasks.tsx` hands
the screen `activeData`, `settings`, navigation callbacks and the store writes `onSaveTask`,
`onToggleTaskCompleted`, `onDeleteTask` and `onDeleteTasks` in `TasksScreenProps` from `shared.ts`.
The hooks and action builders here (`useTasksScreenState.ts`, `useTaskListWindow.ts`,
`useOverdueTaskActions.ts`, `useSeasonalChecklist.ts`, `taskToggle.ts`, `taskFormActions.ts`) keep
the state and handlers so the panels stay presentational. The repeat interval lives in a sidecar
map keyed by task id, read and written through `@domain/recurringChore`.

## Module flag

The `tasks` module flag (`MODULE_STATUS.tasks` in `src/app/moduleHiderIds.ts`) hides the Tasks
route, its chunk and the hub's task block. It is `active` in the keeper build. The mounted panels
keep their own flags: the show-season checklist pack is shown only while the `shows` route is on
(`isAppRouteEnabled('shows')` in `useSeasonalChecklist.ts`).

## Panels and controls

| File | Owns |
| --- | --- |
| `TasksScreen.tsx` | The screen composition: calls the state and action units and mounts the header, toolbar, zone filter, seasonal panel, overdue panel, form and list in order. |
| `TasksHeaderSection.tsx` | The page header: title, open and done counts, Back to Hub control, the Tasks CSV import card and the sold-or-archived animal notice. |
| `TasksToolbar.tsx` | The status filters, breeding tick-sheet print button, task list print button, Clear outdated and overdue tasks, Seasonal Checklists toggle and Add Task / Cancel button. |
| `TaskZoneFilter.tsx` | The zone and person filter buttons above the task list, with All and Unassigned choices. |
| `TaskFormSection.tsx` | The add and edit chore form with its fields, the shared NewTaskForm body and the save-failure notice under it. |
| `TaskListPanel.tsx` | The empty sentence, virtualised task rows, each row's tick, badges, snooze buttons, inline delete confirmation, Edit and Delete controls and the action notice. |
| `SeasonalChecklistPanel.tsx` | The seasonal barn checklist menu, the selected pack preview and the add result message. |
| `OverdueTasksPanel.tsx` | The Push all overdue to Tomorrow and Clear outdated and overdue tasks controls with their confirmations and messages. |
| `RecurringChoreControls.tsx` | Re-export of the repeat-interval controls from `@askkim/pedigree-tasks`. |

## State hooks and shared helpers

| File | Owns |
| --- | --- |
| `useTasksScreenState.ts` | The screen state, refs and effects: filter, held done rows, delete confirmation, focus returns, form fields, submit lock, zone filter, sorted rows and counts. |
| `useTaskListWindow.ts` | The visible list: held done rows, status and zone filters, the virtual window, linked breeding and animal labels, the print filter label and printable rows. |
| `useOverdueTaskActions.ts` | The overdue actions: outdated and snoozable lists, Tomorrow date, single snooze, push all overdue and bulk clear. |
| `useSeasonalChecklist.ts` | The seasonal checklist state, the show-season pack gate and the add handler that saves each planned task. |
| `taskToggle.ts` | The tick handler: complete or reopen a chore, queue the next repeat, and reschedule the Tidy app data reminder. |
| `taskFormActions.ts` | The form handlers: close, start edit and submit for a new or edited chore, including its repeat interval. |
| `shared.ts` | The `TasksScreenProps` and `TaskFilter` types, filter list, due tone and label rules, status words, the Tidy reminder check, the four-month date shift and the saved-banner scroll helper. |
| `index.ts` | The folder's public entry: exports `TasksScreen` and the `TasksScreenProps` type. |

## Import rules

- Every write goes through the store callbacks in `TasksScreenProps`. No file here opens storage,
  reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
- Data and rules come from `@domain/*` and `@app/*` (models, `recurringChore`, `taskZoneFilter`,
  `taskMaster`, `taskSnooze`, `seasonalTaskPacks`, `localSaveNotice`). Shared UI comes from the
  parent `src/components/` files (`BackControl.tsx`, `ActionNotice.tsx`, `SaveFailureNotice.tsx`,
  `speciesDashboard/NewTaskForm.tsx`, `tasks/TasksCsvImportCard.tsx`,
  `tasks/TasksPrintButton.tsx`, `breeding/BreedingTickSheetPrintButton.tsx`).
- Panels receive state and handlers as props; keep them presentational and keep the store writes
  in the hooks and action builders.
- A hidden route is read through `isAppRouteEnabled` from `@app/ModuleHider`, never by reading
  module state directly.
