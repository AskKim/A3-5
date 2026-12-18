SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fix reminder copy state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/fix-reminder-copy-2026-12-15.md`](../state/fix-reminder-copy-2026-12-15.md)
on fresh `origin/main` `5ccbfa0ff074680d7d8c7e3877c02d9f04ecaac6` (`5ccbfa0ff`), fetched on
2026-12-17. All 96 lines (69 non-blank), 4,572 bytes, were read in one pass; no part was skipped.
Every path, claim, code path, test, commit, landing, README row, screenshot and live ref was checked
against the current tree, the page's creation commit `0869a7bfb`, fix commits `49cfc5c44` and
`0f1cd84c0`, landing merge `7b662a928`, later commit `2da8dd582`, the source files, the focused
tests and live remote refs. The reusable fresh-eyes read shape in `AskKim/buffy`
`agent/IDLE_WORK_SHAPES.md` was read through GitHub raw (HTTP 200, 13,510 bytes). The source page
was not edited; docs only. No code, copy, gate, script, test or workflow file changed.

**Result: 6 breaks.**

**Fix status (2026-12-17):** the six breaks were fixed in `d853adf96` (merge `6d1f54696`).
The two state-page README rows noted below are fixed in `c15e2d2ab`: both now match the fixed page
with the `Two-way` badge and read/send sentence, the `Calendar event with an alarm` tick label, the
alarm sentence in the save and export toasts, and 4 files / 111 focused tests.

| Lines | What the page says | What the tree shows | Fix in one sentence | Fix status |
| --- | --- | --- | --- | --- |
| 19-20, 88-89 | **Settings summary.** The header quote is `Outgoing only: the app makes a calendar event with an alarm. The alarm rings only once you import the file or connect Google Calendar.` and the browser look says Settings showed the new summary. | `src/components/settings-sync/CalendarSection.tsx:144` now shows **Two-way**, and lines 155-156 say `The app can read events from Google Calendar and send calendar events with alarms out. The alarm rings only once you import the file or connect Google Calendar.` Commit `2da8dd582` (2026-12-17, `fix(settings): auto-save preferences and show two-way calendar words`) changed the badge and line. | Update the header quote and the browser-look line to the current **Two-way** summary. | Fixed, docs only — d853adf96. |
| 64-73 | **What changed.** The list names `CalendarSection.tsx`, `useBreedingAndTasks.ts`, `humanAttentionRegister.ts` and the four test files. | Both `49cfc5c44` and `0f1cd84c0` change `KNOWLEDGE_BASE.md`; `git show --name-status` lists it in both commits. | Add `KNOWLEDGE_BASE.md` (regenerated) to the What changed list. | Fixed, docs only — d853adf96. |
| 69-71 | **Shared sentence.** The sentence `The alarm rings only once you import the file or connect Google Calendar.` is one module constant so the three statements cannot drift. | `ALARM_RINGS_NOTE` at `src/hooks/workspaceStore/useBreedingAndTasks.ts:77-78` is used only at lines 137 and 214 (the save toast and the `.ICS` export toast). `src/components/settings-sync/CalendarSection.tsx:155-156` repeats the sentence inline. The three statements can drift. | Say the two toasts share one constant, or move the sentence to a shared module used by all three. | Fixed, docs only — d853adf96. |
| 70-71, 83-84 | **Chunk proof.** The entry chunk stays at the 372 KiB ceiling (380,928 B exactly), and `npm run verify:chunks` passes with 108 chunks, 620 static edges, 0 cycles and largest code chunk 380,928 B = 372 KiB. | After `npm run build`, `npm run verify:chunks` passes with 108 chunks, 630 static edges, 0 cycles and largest code chunk 371 KiB (`index-BN3xA4r2.js`), precache 129 entries / 4570 KiB, boot 25 chunks / 1213 KiB. | Update the edge count and largest chunk to 630 and 371 KiB, or qualify the numbers as the fixed-tree run. | Fixed, docs only — d853adf96. |
| 80 | **Focused test count.** Focused suites: 4 files, 98 tests passed. | The current focused run of the same four files passes 4 files, 111 tests. | Update the count to 111, or qualify it as the fixed-tree run. | Fixed, docs only — d853adf96. |
| 96 | **Next exact step.** Land through the merge train when the `main` tip CI is green. | The work landed at merge `7b662a928` (2026-12-15T11:00:04Z, parents `0cf29a9c8` + `4fe747632`); page commit `0869a7bfb` is an ancestor of `origin/main`. | Replace the completed next step with the landing at `7b662a928`. | Fixed, docs only — d853adf96. |

### What matched

- **Page shape and history:** 96 lines, 69 non-blank, 4,572 bytes, blob
  `d798cba59036e2fc2cc941e7f7bcbe66d8c17f38`; `**Last-Edited Timestamp:** 2026-12-15`. First added
  in `0869a7bfb` (2026-12-15T10:07:04Z, parent `0f1cd84c0`), landed in `7b662a928`
  (2026-12-15T11:00:04Z, parents `0cf29a9c8` + `4fe747632`). The page blob at landing and current
  main is the same. The page names no branch; the landing merge is `7b662a928`.
- **Linked files:** `docs/agent/findings/KEEPER_WALK_TASKS_AND_REMINDERS_2026-12-15.md` exists and
  its finding 1 records the old `Include alarm notifications` tick and the toast
  `Downloaded 1 calendar event (.ICS) with alarm.` The six screenshots exist and are 390 × 844 and
  1280 × 900.
- **Commits:** `49cfc5c44` (copy and tests, 8 files) and `0f1cd84c0` (shared alarm note, 6 files)
  exist; `0f1cd84c0` parent is `49cfc5c44`; `0869a7bfb` parent is `0f1cd84c0`. `49cfc5c44` changes
  `CalendarSection.tsx`, `humanAttentionRegister.ts`, `useBreedingAndTasks.ts`, the four test files
  and `KNOWLEDGE_BASE.md`; `0f1cd84c0` changes `CalendarSection.tsx`, `useBreedingAndTasks.ts`,
  three test files and `KNOWLEDGE_BASE.md`.
- **Failing first:** the four test files at parent `dff4a943a` have 97 tests; `49cfc5c44` adds one
  new test in `settingsAndSyncScreenFlows.render.test.tsx` (98 total). The diff changes 6
  assertions in `calendarExportAndGoogleSync.test.tsx`, 1 in `breedingAndTasks.test.ts`, 1 in
  `careAndBreedingWritesResiduals.test.ts` and adds 1 new test = 9 failing tests; 9 failed + 89
  passed = 98. Matches.
- **Current copy:** the alarm tick label `Calendar event with an alarm` is at
  `CalendarSection.tsx:704`; the save toast `Chore saved. Exported to calendar (.ICS) with an alarm.
  The alarm rings only once you import the file or connect Google Calendar.` comes from
  `entityCrudController.ts:167` plus `useBreedingAndTasks.ts:136-139`; the `.ICS` export toast
  `Downloaded 1 calendar event (.ICS) with an alarm. The alarm rings only once you import the file
  or connect Google Calendar.` comes from `useBreedingAndTasks.ts:207-215`; the alarm-off toasts
  `Chore saved. Exported to calendar (.ICS).` and `Downloaded 1 calendar event (.ICS).` match.
- **Register row:** `copy-reminder-firing-promise` is absent from
  `src/domain/humanAttentionRegister.ts`; line 28 says the queue is open-only.
- **Scope:** neither commit touches a notification engine, service worker push path, prompt, boot
  file, scorecard, deploy file, module status or keep-off list.
- **Current checks:** `npx tsc --noEmit` exits 0; `npm run build` exits 0; `npm run verify:gates`
  passes; `npm run audit:docs -- --check` reports 0 findings; `npm run verify:chunks` passes with
  the current numbers in break 4.
- **README rows:** the source page rows exist at `docs/README.md:610` and
  `docs/agent/README.md:160`; both repeat the stale 98 count and the old summary.
- **Screenshots:** the six files exist and their dimensions match; they show the 2026-12-15 copy.

### Notes

- Line 12 calls the post-save toast the save toast; the finding page records the toast after saving
  as `Downloaded 1 calendar event (.ICS) with alarm.`, which is the `.ICS` export toast. The page
  later distinguishes the two correctly. Not counted.
- The source page's README rows at `docs/README.md:610` and `docs/agent/README.md:160` also say
  "98 focused tests" and describe the old summary. They are outside the source page and not
  counted as breaks. Fixed, docs only — c15e2d2ab: both rows now describe the `Two-way` badge and
  read/send sentence, the `Calendar event with an alarm` tick label, the alarm sentence in the
  save and export toasts, and 4 files / 111 focused tests.
- The screenshots at lines 32-42 show the 2026-12-15 copy; they are historical and still exist. Not
  counted.
- The page's "What this does not prove" and "The copy is the whole change" are historical scope
  statements; the register row removal and generated `KNOWLEDGE_BASE.md` are also in the commits,
  but the page already records the register row. Not counted.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `5ccbfa0ff074680d7d8c7e3877c02d9f04ecaac6` (`5ccbfa0ff`), fetched
2026-12-17. Source page 96 lines (69 non-blank), 4,572 bytes, blob
`d798cba59036e2fc2cc941e7f7bcbe66d8c17f38`; first added `0869a7bfb` (parent `0f1cd84c0`), landed
`7b662a928` (parents `0cf29a9c8` + `4fe747632`). Read-only on the source page; docs only.

**Evidence read.**
- `docs/agent/state/fix-reminder-copy-2026-12-15.md` (96 lines),
  `docs/agent/findings/KEEPER_WALK_TASKS_AND_REMINDERS_2026-12-15.md`, `docs/README.md`,
  `docs/agent/README.md`.
- `src/components/settings-sync/CalendarSection.tsx`,
  `src/hooks/workspaceStore/useBreedingAndTasks.ts`,
  `src/hooks/workspaceStore/entityCrudController.ts`,
  `src/domain/humanAttentionRegister.ts`,
  `src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx`,
  `src/hooks/__tests__/breedingAndTasks.test.ts`,
  `src/hooks/__tests__/careAndBreedingWritesResiduals.test.ts`,
  `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx`.
- Commits `49cfc5c44`, `0f1cd84c0`, `0869a7bfb`, `7b662a928`, `2da8dd582`, `dff4a943a`.
- Six screenshots under `docs/agent/state/fix-reminder-copy-*.png`.

**Probes run.**

| Check | Result |
| --- | --- |
| `git rev-parse HEAD`, `git rev-parse origin/main` | both `5ccbfa0ff074680d7d8c7e3877c02d9f04ecaac6` |
| `wc -l -c` and non-blank count on source page | 96 lines, 4,572 bytes, 69 non-blank |
| `git hash-object` on source page | `d798cba59036e2fc2cc941e7f7bcbe66d8c17f38` |
| `git log --follow` on source page | `0869a7bfb` |
| `git show -s --format='%h %p %cI %s'` on job/landing/later commits | `49cfc5c44` parent `dff4a943a`; `0f1cd84c0` parent `49cfc5c44`; `0869a7bfb` parent `0f1cd84c0`; `7b662a928` parents `0cf29a9c8` + `4fe747632`, 2026-12-15T11:00:04Z; `2da8dd582` 2026-12-17T00:30:24Z |
| `git show --name-status --format='' 49cfc5c44` and `0f1cd84c0` | 8 files and 6 files; both include `KNOWLEDGE_BASE.md` |
| `git show 49cfc5c44^:src/components/settings-sync/CalendarSection.tsx` | old `Include alarm notifications` at line 698; old summary `Outgoing only: sends task reminders...` at line 152 |
| `git show 49cfc5c44^:src/hooks/workspaceStore/useBreedingAndTasks.ts` | old save toast `Exported to calendar (.ICS).` at line 126; old export toast `Downloaded ... with alarm.` at line 199 |
| `git grep` for `ALARM_RINGS_NOTE` | only `useBreedingAndTasks.ts:77,137,214`; `CalendarSection.tsx:155-156` repeats the sentence inline |
| `git grep` for `copy-reminder-firing-promise` | absent; `humanAttentionRegister.ts:28` says open-only |
| `file` on six screenshots | 390 × 844 and 1280 × 900 |
| Focused tests | `npx vitest run` on the four files: 4 files, 111 tests passed |
| `npx tsc --noEmit` | exit 0 |
| `npm run build` | exit 0 |
| `npm run verify:chunks` | PASS — 108 chunks, 630 static edges, 0 cycles, largest code chunk 371 KiB (`index-BN3xA4r2.js`), precache 129 entries / 4570 KiB, boot 25 chunks / 1213 KiB |
| `npm run verify:gates` | PASS |
| `npm run audit:docs -- --check` | 0 findings |
| `npm run verify:agent-doc-links` | PASS |
| `git diff --check` | exit 0 |

**Coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-15 | Header, date, finding 1, old `Include alarm notifications`, old `with alarm` toast, no permission or in-app reminder | old code and finding page support the dead end; matches |
| 17-28 | Copy quotes: Settings summary, alarm tick label, save toast, export toast, alarm-off toasts | Settings summary stale → break 1; tick label, save toast, export toast and alarm-off toasts match |
| 30-45 | Six screenshots, dimensions, register row removal, open-only queue | screenshots exist and match dimensions; register row absent; open-only comment matches |
| 47-50 | Commits `49cfc5c44` and `0f1cd84c0` | both exist and chain to the page commit; matches |
| 52-62 | Failing-first count and four test-file descriptions | 9 failing tests and 98 total match the fixed tree; descriptions match the diff |
| 64-73 | What changed list, shared constant, chunk ceiling | omits `KNOWLEDGE_BASE.md` → break 2; constant claim false → break 3; chunk claim stale → break 4 |
| 75-86 | Scope exclusions, tsc, build, verify:chunks, verify:gates, audit:docs | scope matches; tsc, build, gates and audit pass; verify:chunks numbers stale → break 4; test count stale → break 5 |
| 88-94 | Browser look, save toast, what this does not prove | save toast matches; Settings summary stale → break 1; scope statement holds |
| 96 | Next exact step | stale; landed at `7b662a928` → break 6 |

### Housekeeping

- **Removed:** scratch logs `/tmp/build.log`, `/tmp/chunks.log`, `/tmp/gates.log`, `/tmp/tsc.log`
  and `/tmp/idle-shapes.md`; no source page edit; no code, copy, gate, script, test or workflow
  change.
- **Kept:** the new findings page and its two README rows. The source page and its screenshots are
  unchanged.
- **Why:** this is a read-only fresh-eyes read; only the findings record and its index rows stay
  tracked.

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. This read changed no source page, code, copy, gate, script, test or
workflow. The next job it reveals is the fix round for these six source-page breaks.
