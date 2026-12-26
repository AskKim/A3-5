SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 33 — save twice fast on keeper forms (2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Job:** shape 33 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Save twice fast; submit the same form twice. Done when no duplicate row appears, or the duplicate is a defect with its check." Submit the keeper forms that write a new record twice as fast as the page allows, reload, and count the rows. One defect was found before the fix and fixed with its failing-then-passing check; the rest already held.

**Base and build stamps:** clean `main` on `AskKim/A3-5` at **`077d3ec59`**. The browser walk ran on the working tree with the fix at that base (`repo 077d3ec59 · page 077d3ec5`). Build with the fix in the working tree (`npm run build`): entry **`assets/index-BU-PuhTP.js`**, `builtAt` **`2026-12-26T12:59:27.413Z`**, `appVersion` `0.1.0-alpha.4`, `commit` `077d3ec5`, `dev: false`.

## PART 1 — FOR HUMANS

### Browser walk — forms submitted twice

Each row was submitted with the same form twice as fast as the page allowed, then reloaded and counted. All counts are on the working tree build above.

| Keeper form | How it was submitted twice | Rows before | Rows after reload | Result |
| --- | --- | ---: | ---: | --- |
| `Add Rabbit` (Herd) | Double-tap `Save Rabbit` | 11 active animals | 12 active animals, name once | No duplicate |
| `Log weight or care` (animal profile) | Double-tap `Save Entry` | 0 entries | 1 entry | No duplicate |
| Breeding pairing logger (`Log Rabbit Breeding`) | Double-tap `Log Rabbit Breeding` | 3 breeding records | 4 breeding records | No duplicate |
| Kindling CSV import confirm (`Import them as sample data`) | Double-tap `Import them as sample data` | 4 breeding records | 5 breeding records, imported row once | **Defect before fix** — save was called twice; fixed below |
| `Import from a file` 2B merge (`Merge 1 Animal Into This App`) | Two clicks in the same task | 6 animals | 7 animals, merged name once | No duplicate |
| Bench `Save & Next Animal` | Double-tap `Save & Next Animal` | 1 care entry on the animal | 2 care entries | No duplicate |
| `Add Task` | Submit the task form twice in one frame | 6 open tasks | 7 open tasks, title once | No duplicate |
| `Add weaned kits to the herd` (litter ledger) | Double-tap `Add weaned kits to the herd` | 2 animals, 0 kits | 6 animals, 4 kits, each name once | No duplicate |

### The defect and the fix

The Kindling CSV import preview's three confirm buttons (`Import these rows`, `Skip the sample-parent rows`, `Import them as sample data`) were disabled only by the file-read `busy` state, which is not set while `savePlan` writes. Two presses before the first save finished called `onSave(records)` twice with the same preview. The fix wraps `savePlan` in the shared `useAsyncSubmitLock` with the same 250 ms post-settle cooldown as the other keeper forms, disables the confirm buttons while `saveSubmitLock.isSubmitting`, and keeps the existing success clear (`setPendingPlan(null)`) and status message. No field, module, screen shape or storage lane changed.

Named test: `saves one batch when Import these rows is pressed twice before the first save finishes` in `src/components/breeding/__tests__/kindlingCsvImportCard.render.test.tsx`.

- **Before the fix:** the test failed: `expected "vi.fn()" to be called 1 times, but got 2 times`.
- **After the fix:** the test passes and the full touched test files pass (6 tests in the render file, 4 in the parser test file; 10 total).

### Checks

- `npx tsc --noEmit` — PASS.
- Touched tests: `kindlingCsvImportCard.render.test.tsx` and `kindlingCsvImportCard.test.ts` — PASS (10 tests).
- `npm run build` — PASS (`assets/index-BU-PuhTP.js`, `builtAt` `2026-12-26T12:59:27.413Z`, `commit` `077d3ec5`, `dev: false`).
- No whole-suite rerun, no gate change, no formatting sweep, no rename, no dependency bump. `AGENTS.md`, the master prompt, workflows and deploy files were not touched. `verify:live-docs` was not run.

### Duplicate count

**0 duplicate rows** after the fix; **1 duplicate-write defect** found before the fix (Kindling CSV import confirm, now guarded and checked).

### Next job this revealed

Other confirm buttons that use only React state for their in-flight guard — the calendar-import confirm (`applyBusy`) and the Admin quick-add batch (`busy`) — do not use the shared synchronous submit lock. Add the same failing-first double-submit check to each.

## PART 2 — FOR AI / DEVELOPERS

**Code changes (1 file):** `src/components/breeding/KindlingCsvImportCard.tsx` imports `useAsyncSubmitLock`, creates `saveSubmitLock` with `postSettleCooldownMs: 250`, wraps the `savePlan` body in `saveSubmitLock.runLocked`, and adds `saveSubmitLock.isSubmitting` to the confirm buttons' `disabled` check. Success still clears `pendingPlan` and shows the imported status; failure still shows `failKindlingImport` and keeps the preview.

**Test changes (1 file):** `src/components/breeding/__tests__/kindlingCsvImportCard.render.test.tsx` adds the named failing-then-passing test with a gated save promise and two confirm clicks before release.

**Other record-writing save handlers checked in code** use the shared `useAsyncSubmitLock` (animal editor, care log, pairing logger, litter outcome, wool harvest, tasks, shows, species editor, cages, CRM dialogs, economics, feed ledger, journal, bench, mileage, e-legs, suggestions and settings saves) or their existing synchronous busy guard. No other keeper form showed a duplicate row in the browser walk above.

**Files not changed:** no other form, storage lane, module, screen shape, gate, budget, ceiling, prompt, workflow, `AGENTS.md`, deploy file or engine pin. The untracked `shape24-files/` folder from the earlier shape 24 job is not in this commit.
