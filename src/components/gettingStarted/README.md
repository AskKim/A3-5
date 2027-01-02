# `src/components/gettingStarted/` — Getting Started Split Parts

The split parts behind the Getting Started screen: the three steps, the start-mode form and the
shared types and class strings. The host keeps the screen; these parts render the steps and the
form and hold the screen state in a hook. Behaviour, wording, ids and test selectors stay the
same.

## What this module is for

The first-run screen a new keeper sees: pick a workspace name, choose the species, then choose a
start mode — an empty workspace, a sample herd or an import — with a sample-size estimate and a
low-memory refusal. It also shows the install banner and finish controls.

## Screens and buttons it owns

- The three Getting Started steps: workspace name, species selection and start mode.
- The start-mode form: choose an empty workspace, a sample herd or an import, with sample-size
  estimate and low-memory refusal.
- The install banner and the finish controls.

## Data owner

No data is owned here and no file opens storage or imports `sql.js`. The hook owns the screen
state, the sample-size estimate loading, the species selection and the finish handlers. The
components are presentational. Shared types and class strings come from `gettingStartedShared.ts`.

## Module id

No part inside this folder keeps its own module flag. The Getting Started screen is always
available for first run.

## Files

| File | Owns |
| --- | --- |
| `GettingStartedSteps.tsx` | The three Getting Started steps: workspace name, species selection and start mode, including the install banner and finish controls. |
| `GettingStartedSampleEstimateForm.tsx` | The start-mode form: choose an empty workspace, sample herd or import, with sample-size estimate and low-memory refusal. |
| `gettingStartedShared.ts` | Shared class strings, choice and estimate types, step labels and first-run messages. |
| `useGettingStartedScreen.ts` | Getting Started screen state, sample-size estimate loading, species selection and finish handlers. |

## Import rules

- Data and rules come from `@hooks/*` and `@domain/*`. Shared UI comes from the parent
  `src/components/` files.
- The step and form components are presentational: they render the element tree and keep no state,
  no submit locks and no store writes. Keep state and handlers in the hook.
- No file here opens storage, reads `indexedDB`, imports `sql.js` or calls `useWorkspaceStore()`.
