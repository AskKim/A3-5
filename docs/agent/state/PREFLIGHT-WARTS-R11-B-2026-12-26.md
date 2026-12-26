SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Preflight warts — row R11 cluster B (dispatch tables, 2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Order:** `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25-b.yaml`, id `PREFLIGHT-WARTS-R11-B-DISPATCH-TABLES`, child of the warts plan row R11. Base: `AskKim/A3-5` `main` `8e430ed66`.

## PART 1 — FOR HUMANS

### Change

Three switch dispatchers became typed handler tables, with one small named function per case. Exports, outputs, side effects and their order stay the same. The order named older paths (`src/hooks/animalEditor/useAnimalEditorForm.ts`, `src/features/reports/reportGenerators.ts`, `src/data/syncOutbox/merge.ts`); on current main the same three switches live at the paths below.

| File | Switch | Cases | Table | Test |
| --- | --- | --- | --- | --- |
| `src/components/animalEditor/useAnimalEditorForm.ts` | reducer on `action.type` | 42 | `ANIMAL_EDITOR_FORM_HANDLERS` (42 named `applyAnimalEditorForm*` handlers) | `src/components/__tests__/animalEditorFormDispatchTable.test.tsx` — `routes every action type to its handler and returns the switch result` |
| `src/domain/reportGenerators.ts` | `buildReportBody` on `ctx.spec.id` | 28 + default | `REPORT_BODY_HANDLERS` (28 named report builders; fallback `unknownReportBody`) | `src/domain/__tests__/reportGeneratorDispatchTable.test.ts` — `routes every report id to its handler and returns the switch result` |
| `src/domain/syncOutbox/merge.ts` | `applyOp` on `op.entity_type` | 23 + default | `applyEntityHandlers` (named `apply*Op` handlers; `applySettingsOp`; fallback `applyUnknownEntityOp`) | `src/domain/__tests__/syncOutboxMergeDispatchTable.test.ts` — `routes every entity type to its handler and returns the switch result` |

### Before and after counts

| File | File lines | Switch count |
| --- | --- | --- |
| `src/components/animalEditor/useAnimalEditorForm.ts` | 364 -> 633 | 1 -> 0 |
| `src/domain/reportGenerators.ts` | 350 -> 273 | 1 -> 0 |
| `src/domain/syncOutbox/merge.ts` | 509 -> 603 | 1 -> 0 |

### Checks

- `npx tsc --noEmit` — PASS.
- Tests for the three files and the three new tests (7 files, 51 tests) — PASS.
- `npm run build` — PASS; `verify:chunks` PASS, precache 4684 KiB of 4686 KiB.
- `npm run verify:test-baseline` — PASS (7412 tests, none failed).
- `npm run verify:gates` — PASS.

## PART 2 — FOR AI / DEVELOPERS

- `ANIMAL_EDITOR_FORM_HANDLERS` is a mapped type over `keyof AnimalEditorFormState`; each named handler takes its narrowed `Extract<AnimalEditorFormAction, { type: K }>` action, and `runAnimalEditorFormHandler` dispatches without casts or suppressions.
- `REPORT_BODY_HANDLERS` maps each catalog report id to its existing named report builder; unknown ids call `unknownReportBody`, which returns the same notice body as the old default branch.
- `applyEntityHandlers` is `Record<SyncEntityType, EntityOpHandler>` built inside `mergeDeltaOperations` over `applyToMap` and the collection maps; each `apply*Op` function is named per case, and the old default is `applyUnknownEntityOp` returning `'noop'`.
- No new dependency, no new script, no `as any`, no `@ts-ignore`, no exported signature change, no prompt/AGENTS/deploy/gate/cap/ceiling/boot change.
