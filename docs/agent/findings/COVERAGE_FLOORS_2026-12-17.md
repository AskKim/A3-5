SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Coverage floors — real tests for the app, utils branches and component statements, 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

The reported five misses did not reproduce on a fresh fetch of `origin/main` (`9c6d07db2`). `npm run verify:coverage` already exited 0 there because newer landings had raised the numbers. I still added real tests in the three named areas, starting with `src/app`, then `src/utils` branches, then `src/components` statements, so every one of the five metrics moved further above its floor.

**Measured before and after (whole `npm run verify:coverage`; floors unchanged):**

| Metric | Floor | Fresh `origin/main` `9c6d07db2` before | Branch after | Change |
| --- | --- | --- | --- | --- |
| components statements | 91 | 91.76 | 91.94 (16440/17882) | +0.18 |
| app lines | 89 | 95.06 | 96.78 (902/932) | +1.72 |
| app functions | 87 | 91.48 | 95.08 (290/305) | +3.60 |
| app statements | 89 | 94.59 | 96.11 (1012/1053) | +1.52 |
| utils branches | 83 | 89.32 | 90.88 (1166/1283) | +1.56 |

32 tests were added; the after run had 8555 tests, 8552 passed, 0 failed and 3 skipped. `npm run verify:coverage` exited 0 on the branch. No threshold, exclude list, coverage-ignore comment or trivial test was added or changed.

## PART 2 — FOR AI / DEVELOPERS

- **Base and branch:** fresh `origin/main` `9c6d07db2`, new branch `docs/coverage-floors-2026-12-17`.
- **Why the premise differed:** the five misses in the request were from an older reported snapshot. On this base, the measured whole-suite areas were components `91.76/83.69/88.58/93.18`, app `94.59/88.60/91.48/95.06`, utils `96.19/89.32/96.77/97.14` (statements/branches/functions/lines), all above their floors, and `verify:coverage` exited 0. I did not lower or move any floor; the new tests still target the named gaps.

### New tests and what each covers

| File | Test(s) | Real behaviour covered |
| --- | --- | --- |
| `src/app/__tests__/animalProfileSchema.test.ts` (new, 9 tests) | every male/female sex alias and non-string; trimmed record with fallback species, rounded weight/legs and optional fields; negative/NaN defaults and genotype array precedence; genotypeRaw parsing; validation for missing name/tattoo, blank fallback species and bad birth date; plain-array archive with non-object entries; envelope round trip; refusal for another format, a scalar and malformed JSON | `normalizeAnimalSex`, `normalizeAnimalProfileRecord`, `serializeAnimalProfiles`, `deserializeAnimalProfiles`, `validateAnimalProfile` |
| `src/app/__tests__/pedigreeAppWiringHooks.test.ts` (new, 3 tests) | invokes every callback `initializePedigreeRuntimeDefaults` registers for update/reload/crash diagnostics, browser file bridge, OPFS scratchpad and Google Calendar hooks, then asserts each reaches the real module door or mock | `pedigreeAppWiring.ts` runtime-default wiring (lines 128-179), storage protection bridge installation |
| `src/app/__tests__/pedigreeAppWiringRefusals.test.ts` (extended, 1 test) | maps the heavy ZIP gate for a modern Tier 3 device (no confirmation) and a Tier 1 device (confirmation with the herd-record copy) | `getPedigreeHeavyZipGate` |
| `src/hooks/__tests__/utilsFeaturesAppResiduals.test.tsx` (extended, 5 tests) | regex trim fallback when legacy names are absent; `flatMap` skips holes; string `at(NaN)`; `replaceAll` with a non-empty function replacer; `queueMicrotask` falls back to `setTimeout` without `Promise.resolve`; host constructors without a prototype; non-string FileReader text result, text onerror/onabort fallbacks, and a throwing Response fallback | `es2018Shims.ts` branches and fallback arms |
| `src/app/__tests__/utilsFeaturesAppResiduals.test.tsx` (extended, 7 tests) | background siblings marked inert (SVG and already-inert siblings skipped) and unmarked on close; disabled/aria-disabled/hidden controls skipped with dialog fallback focus and Tab trap; initial focus without a named target and focus already inside; Tab from outside and Shift+Tab from container; topmost-only Escape with a prevented Escape and scroll lock until the last closes; trigger focus restore; throwing subscriber does not stop the others | `useAccessibleDialog.ts` focus, inert, Escape, Tab and subscriber branches |
| `src/components/__tests__/tasksScreen.render.test.tsx` (extended, 5 tests) | refused and thrown tick keeps the row with its named notice; refused reopen notice; held Done row until filter change; blank title not sent and a refused save keeps the form and draft | `TasksScreen.tsx` toggle refusal/throw, held-done release, blank-title guard and refused save |
| `src/components/__tests__/storageStressPage.export.test.tsx` (new, 2 tests) | Export before a run does nothing; after a real Small run it writes a timestamped `application/json` backup holding only `Storage Stress` animals, profile and photos | `StorageStressPage.tsx` `handleExport` and export snapshot assembly |

### Dead or unreachable arms noted, not forced by a test

| File | Line(s) / member | Why no honest test takes it |
| --- | --- | --- |
| `src/app/animalProfileSchema.ts` | 127-128, the negative/non-finite weight guard in `validateAnimalProfile` | The function normalises first, and `normalizeAnimalProfileRecord` already maps every non-finite or negative weight to `0`, so the guard can never fire through the public function. Safe to remove as dead code if desired; no feature was deleted here. |
| `src/app/moduleSharedCode.ts` | the single `MODULE_SHARED_CODE` initializer | A build-time prose table read by `scripts/verify-module-hidability.ts`; it has no runtime caller, so it is not dead code, just unmeasured by unit suites. |
| `src/utils/useAccessibleDialog.ts` | 110 `if (!dialog) return` | Every caller renders the dialog element with the returned ref while `isOpen` is true, so the ref is attached before the effect's inert pass. Defensive guard only. |
| `src/utils/es2018Shims.ts` | `ensureEs2018Globals` globalThis/window/self/global fallback chain; `if (!proto) return` in `defineNonEnumerableMethod` | Node and jsdom always define `globalThis`, and both callers already check `prototype` before calling the helper. Defensive portability guards only. |

### Proof and limits

- `npx tsc --noEmit` exit 0.
- Focused run of the 7 touched suites: 191 tests passed.
- Before full run on fresh `origin/main` `9c6d07db2`: `npm run verify:coverage` exit 0, totals 94.14% statements / 83.72% branches / 92.03% functions / 95.52% lines.
- After full run on the branch: `npm run verify:coverage` exit 0, totals 94.24% statements / 83.81% branches / 92.21% functions / 95.62% lines.
- No UI changed, so no browser look was needed. No prompt, scorecard, deploy file, budget, ceiling, `verify:*` threshold, `AskKim/Pedigree` or `export/`, `import/`, `upload/`, `old/` file changed.
