SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Preflight warts — row R11 cluster B (dispatch tables, 2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Order:** `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25-b.yaml`, id `PREFLIGHT-WARTS-R11-B-DISPATCH-TABLES`, child of the warts plan row R11 (cluster B: replace three large `switch` dispatchers with handler tables). Base: `AskKim/A3-5` `origin/main` `02c7f4447`.

## PART 1 — FOR HUMANS

All three switches were still switches on current `main`. Their paths in the stale sweep had moved: the real files are `src/components/animalEditor/useAnimalEditorForm.ts`, `src/domain/reportGenerators.ts` and `src/domain/syncOutbox/merge.ts`. Each switch is now a typed handler table with one small named function per case, and the behaviour, exported names and side effects are unchanged.

### Sites, tables and tests

| Site | Switch line found | Case count + default | Table now held | Test |
| --- | --- | --- | --- | --- |
| `src/components/animalEditor/useAnimalEditorForm.ts` | `221` (`switch (action.type)`) | 41 cases, no default | `animalEditorFormHandlers` keyed by every form field, backed by 41 named `apply*` functions | Added `src/components/__tests__/animalEditorFormHandlerTable.test.tsx`: one test that calls all 41 setters and checks each returned field value. |
| `src/domain/reportGenerators.ts` | `223` (`switch (ctx.spec.id)`) | 28 cases + default | `reportBodyHandlers` keyed by report id, mapping each id to its named report builder, with `reportBodyHandler` and `buildUnknownReportBody` for the default | Added `src/domain/__tests__/reportBodyHandlerTable.test.ts`: one test that routes every one of the 28 catalog report ids and checks its returned columns, then checks the unknown-id default notice. |
| `src/domain/syncOutbox/merge.ts` | `343` (`switch (op.entity_type)`) | 23 cases + default | `applyOpHandlers` keyed by `SyncEntityType`, backed by 23 named `apply*Op` functions, with `applyUnknownEntityOp` for the default | Existing tests cover every branch: `syncOutboxMergeResolution.test.ts` field-edit loop covers 21 entity types, its species test covers `species`, its settings tests cover `settings`, and the default is unreachable because `isValidSyncOperation` rejects unknown `entity_type` (tested with `dragon`). No test added. |

### Checks

- `npx tsc --noEmit` — PASS.
- Touched tests: `animalEditorFormHandlerTable.test.tsx`, `animalEditorForm.test.tsx`, `reportBodyHandlerTable.test.ts`, `reportGenerators.test.ts`, `reportModules.test.ts`, `syncOutboxMerge.test.ts`, `syncOutboxMergeResolution.test.ts` — 7 files, 63 tests, PASS.
- `npm run verify:test-baseline` — PASS (7413 tests ran, none failed).
- `npm run verify:gates` — PASS.
- `npm run verify:live-docs` does not exist on `main` (deleted by `78c9839bf`); not claimed.

### Limits

- The evidence for "all branches covered" on `merge.ts` is the existing test names above; no new behaviour test was added for that table per the order.
- No app UI changed, so no browser walk was needed.

## PART 2 — FOR AI / DEVELOPERS

- `useAnimalEditorForm.ts`: `AnimalEditorFormHandlerMap` maps each `AnimalEditorFormState` key to a `(state, value) => state` handler; `AnimalEditorFormFieldValue<K>` derives the value type from `AnimalEditorFormAction`. The reducer indexes the table by `action.type` and calls the handler with `action.value`; a single typed assertion bridges the indexed union. Each handler spreads state and calls the same `resolve` helper the switch called. No exported name changed.
- `reportGenerators.ts`: `ReportBodyHandler = (ctx, helpers) => ReportBody`; `reportBodyHandlers: Record<string, ReportBodyHandler>` maps the same 28 ids to the same imported builders; `reportBodyHandler` returns `reportBodyHandlers[reportId] ?? buildUnknownReportBody`, and `buildUnknownReportBody` returns the exact old default body (`notice` column, empty rows, `Report ID` warning metric, `Unknown report template "<id>".`).
- `syncOutbox/merge.ts`: `applySettingsOp` keeps the old inline settings logic verbatim; the other 22 `apply*Op` handlers call `applyToMap` with the same maps; `applyUnknownEntityOp` returns `'noop'`. `applyOp` looks up the table and falls back to `applyUnknownEntityOp`.
- No new dependency, no new script, no `as any`, no `@ts-ignore`, no exported signature change, no gate/cap/ceiling/boot/engine-pin/deploy/`AGENTS.md` edit. One site per source commit; docs in their own commit.
