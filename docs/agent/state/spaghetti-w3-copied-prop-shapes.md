SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — W3: CRM draft declarations and calendar modal props share one source

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**Plan:** `docs/plans/workorder-spaghetti-shape-residuals.yaml`, row **W3**.
**Commit:** `f3935b6bb`. **Claim:** `cf605b3`, released.

Row W3 named two copied prop shapes: `ClientCrmScreen` / `client-crm/crmTypes` and
`BreedingCalendarPanel` / `BreedingCalendarModal`. I read each of the four files at those sites
before changing anything.

| Site | What the copy was |
| --- | --- |
| `ClientCrmScreen.tsx` vs `client-crm/crmTypes.ts` — draft shapes, tab/filter unions, `RemovedProps` | Same names, same fields and same values; `RemovedProps` was unused. |
| `ClientCrmScreen.tsx` vs `client-crm/crmTypes.ts` — `centsToInputString`, `parseInputToCents`, `buildEmptyClientDraft` | Same names, byte-identical bodies. The plan's note that these bodies differed was stale. |
| `BreedingCalendarModal.tsx` vs `BreedingCalendarPanel.tsx` | Same seven props with the same types; the modal adds only `isOpen` and `onClose`. |

Because every copy had the same shape and the same behaviour, each now comes from one declaration.
Nothing a keeper sees changed.

## PART 2 — FOR AI / DEVELOPERS

### The change

| File | What changed |
| --- | --- |
| `src/components/ClientCrmScreen.tsx` | Deleted the local `RemovedProps`, `CrmTab`, `ReservationFilter`, `WaitlistFilter`, the three draft interfaces and the three helper functions; imports them from `./client-crm/crmTypes`. Dropped the imports that only the deleted copies used. |
| `src/components/BreedingCalendarPanel.tsx` | `BreedingCalendarPanelProps` is now exported. |
| `src/components/breeding/BreedingCalendarModal.tsx` | `BreedingCalendarModalProps` extends `Pick<BreedingCalendarPanelProps, 'speciesProfile' | 'breedings' | 'tasks' | 'shows' | 'animals' | 'settings' | 'onUpdateSettings'>` and adds `isOpen`, `onClose`. Dropped the six model type imports that only the copied fields used. |

No new module, no new edge, no dependency, no budget, gate, floor or allowlist moved. No function
was lost; three duplicated functions became one copy each.

### Evidence before and after

- **Body comparison:** a script extracted the three helper bodies from both files before the
  change and reported `IDENTICAL_BODIES: true` for `centsToInputString`, `parseInputToCents` and
  `buildEmptyClientDraft`; the three draft interfaces matched field for field.
- **Contract:** `npx tsc --noEmit` 0 after the change, against every caller of
  `BreedingCalendarModal` and every panel that picks from `CrmBindings`.
- **Neighbouring suites:** nine CRM and Breeding render suites, 190 tests, all pass:
  `clientCrm.render`, `clientCrmWorkflows.render`, `clientCrm.deep.render`,
  `breedingScreen.deep.render`, `breedingScreenResiduals.render`,
  `breedingCalendarPanelFlows.render`, `weatherDrawer.render`,
  `saveFailureNotice.breedingTasks.render`, `componentsBindingBacklogResiduals`.
- **Browser at 390 (dev app):** the modules `crm` and `genetics` were turned on with the
  `pedigree.dev.moduleStatusOverrides.v1` override. The Client CRM screen rendered at 390 with its
  heading, tabs and actions (`w3-crm-390.png`); New Reservation showed agreement `SA-0001` and
  empty money fields, and New Client opened with its ten fields. On the Breeding screen the
  Breeding Calendar button opened the modal with heading `Breeding Calendar — Rabbit` and the
  December 2026 month grid (`w3-breeding-calendar-modal-390.png`); Close shut it.
- **Gates:** `npm run build` 0, `verify:chunks` PASS, `audit:docs --check` 0 findings,
  `verify:gates` PASS, `verify:wire` PASS, `verify:plan-freshness` PASS.

### Row state

- W5, W6, W3: done. W1: waits on Buffy's go-ahead (`decision-w1-store-split`). W2, W4, W7: wait on
  the owner's choice. No open row can be taken without one of those answers.
