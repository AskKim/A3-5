SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — WEIGHT-UNITS-ENTRY-1 (weight units and `#` entry)

## PART 1 — FOR HUMANS

Kim's weigh-in weight unit report is fixed: main Settings lists Imperial and Metric weight units, a
species can override them or say `Use main setting`, weight boxes accept `#` and unit words on a
phone keyboard, pounds-ounce fields read dot as pounds.ounces, and ounces 16 or more shows a plain
inline message. The new Step 11 in `PHONE_TEST_LIST.md` is the real-phone check.

## PART 2 — FOR AI / DEVELOPERS

## The six fields

- **Chat and plan:** chat label `1f11ce254120a2b3ac1668e5` on branch
  `freebuff/1f11ce254120a2b3ac1668e5`; no plan file or claim file was recorded.
- **What is done:** main Settings now shows all five weight units in Imperial and Metric groups
  with a plain species-override note; the species editor blank choice says `Use main setting`; every
  weigh-in box uses a text keyboard and shows examples for the active unit; `parseWeightInputToGrams`
  reads dot form as pounds.ounces in `lbs_oz` / `lbs_oz_hash`, `#` as pounds#ounces, named units
  including g/kg as written, and bare numbers in the active unit; ounces 16 or more shows a plain
  inline message and is not silently rewritten; hints show real accepted examples such as `10.5` or
  `10#5` meaning 10 lb 5 oz with no slash notation; `formatWeightInputValue` and display formatting
  match the chosen unit. The four weight input helpers live in `src/domain/models/weightInput.ts`, grouped
  into the lazy `comboboxNav` chunk with `utils/useVirtualWindow.ts` (which pays back the one new
  edge to `offThreadWorkerClient`), so keeper boot is 1212 KiB (under the unchanged 1213 KiB
  ceiling), dev preview edges are 670 (under the unchanged 674 ceiling), and both directions pass
  `verify:bundle-budget` (dev precache 4947 KiB, keeper 4581 KiB, boot 1215 / 1212 KiB; `favicon.ico` is left out of the
  precache because the offline app never reads the browser tab icon). Red-first tests failed before
  implementation (8 files / 12 tests), then 7 focused files / 376 tests passed; `tsc --noEmit` and
  `npm run build` pass; `verify:chunks` passes; `audit:docs`, `verify:wire`, `verify:wire-index`,
  `preflight:lint`, `gen-preflight` and `verify:landing-tree` pass.
- **Browser look:** Settings showed the Imperial and Metric groups and override note at 1024 width
  with no horizontal overflow at 390; Add Rabbit showed `type=text`, `inputMode=text`, placeholder
  `e.g. 10#5 or 10.5 (10 lb 5 oz)` with no slash notation, showed `Ounces must be 15 or less. Use 11.0.` for
  `10.20`, and saved a rabbit typed as `10#8` that then displayed `10#8`, with no overflow at 390.
- **Landed:** merged on `main` as `647713479` from queue
  `queue-1797574635015-41d8e97ea`; `41d8e97ea` is confirmed an ancestor of `origin/main`, and this
  state page was refreshed by a small follow-up docs commit after landing.
- **What waits on whom:** Kim runs the new Step 11 on a real phone.
- **Files touched:** the findings page was retired in `ea885b4aa`; its list is in git at
  `25118047a:docs/agent/findings/WEIGHT_UNITS_ENTRY_1_FINDING_2026-12-18.md`.
- **Next exact step:** none for Merge Train; Kim runs Step 11.
- **Housekeeping:** no plan or claim file was recorded; dev server stopped, temporary `/tmp`
  worktree removed; the other chat's worktree (`ae8af607f6c4bbf3fbea2f2b`, prunable) and other
  chats' branches were left untouched.

## Judgement calls

Judgement calls (the findings page was retired in `ea885b4aa`): `#` honored in any
unit, `#` and dot with 16+ ounces refused with a plain message and 0 grams, dot fractional digits
limited to two, all weight boxes on a text keyboard, and the `lbs_oz` box fill using ARBA dot form.
