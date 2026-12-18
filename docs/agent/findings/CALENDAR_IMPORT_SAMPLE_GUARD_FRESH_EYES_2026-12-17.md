SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Calendar import sample guard state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/calendar-import-sample-guard.md`](../state/calendar-import-sample-guard.md)
on fresh `origin/main` `392bc5cc592618cbc97b8b714622f51b2d5edf5e` (`392bc5cc5`), fetched on
2026-12-17. All 93 lines (67 non-blank), 4,455 bytes, were read in one pass; no part was skipped.
Every path, claim, code path, test, commit, landing, README row, wire row and live ref was checked
against the current tree, the page's creation commit `fabab7b1c`, landing merge `db5682f82`, later
commits `2da8dd582` and `24cd2fcab`, the source files, the focused tests and live remote refs. The
reusable fresh-eyes read shape in `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` was read through GitHub
raw (HTTP 200, 13,510 bytes). The source page was not edited; docs only. No code, copy, gate, script,
test or workflow file changed.

**Result: 5 breaks; all 5 fixed, docs only — `10b5753e6`.**

| Lines | What the page says | What the tree shows | Fix in one sentence | Fix status |
| --- | --- | --- | --- | --- |
| 32-34, 66-67 | **Settings card.** The **Calendar Integration & Task Alarms** card carries an **Outgoing** badge and a line that says it only sends chores out; **What a keeper sees** repeats **Outgoing**. | `src/components/settings-sync/CalendarSection.tsx:144` now shows **Two-way**, and lines 155-156 say `The app can read events from Google Calendar and send calendar events with alarms out.` Commit `2da8dd582` (2026-12-17, `fix(settings): auto-save preferences and show two-way calendar words`) changed the badge and line. | Update both places to **Two-way** and the current line. | Fixed, docs only — `10b5753e6`. |
| 29-31 | **Review dialog scope.** Only a title shaped like `RAB - bred Buck x Dam` becomes a breeding record. | `src/components/CalendarImportModal.tsx:598-602` now says `Only pairing titles — like RAB - bred Buck x Dam, Bred - Dam x Sire, Due - Dam x Sire or T033 - Due (Jake) — can become breeding records.` Commit `24cd2fcab` (`CAL-UNPREFIXED-1`) added the other pairing shapes. | Update the page to list the current pairing shapes. | Fixed, docs only — `10b5753e6`. |
| 47-57, 90-91 | **Files touched and wire claim.** The list names six source/test files, `docs/README.md` and this page; Part 2 says the wire files were not touched. | The job commit `fabab7b1c` changes **11** files, including `KNOWLEDGE_BASE.md`, `docs/agent/team/wire/chats.md` and `docs/agent/team/wire/INDEX.md`. The wire entry is at `docs/agent/team/wire/chats.md:821`; the index changed in the same commit. | Add the three files to Files touched and change the wire sentence to say the wire entry/index were updated by script, not hand-edited. | Fixed, docs only — `10b5753e6`. |
| 59-62, 93 | **Next exact step.** Run `npx tsc --noEmit`, the focused tests and `npm run verify:gates`, then land through the merge train with `npm run land`. | The work already landed at merge `db5682f82` (2026-12-14T23:44:41Z, parents `7d5b3fb19` + `f754bd421`), and the job branch `freebuff/e065fdebf58240fab89fdedc` is gone from origin. | Replace the completed next step with the landing at `db5682f82` and note the branch is gone. | Fixed, docs only — `10b5753e6`. |
| 79 | **Placeholder names.** `CalendarImportSample` has no placeholder name and no `SAM` fallback left. | The `SAM` fallback is gone (only a comment at `src/domain/calendarImportSample.ts:18`), but `Example Doe`, `Example Sire` and `Example Dam` remain at lines 82, 118 and 119. They are unreachable because `herd` filters empty names and `herd.length > 0`, but the literal claim is false. | Remove the dead fallbacks or reword to "no placeholder name is used in a built sample; the old `SAM` fallback is gone." | Fixed, docs only — `10b5753e6`. |

### What matched

- **Page shape and history:** 93 lines, 67 non-blank, 4,455 bytes, blob
  `5a4b131c0f344c08bba72c3b41e049b54fe57ace`; `**Last-Edited Timestamp:** 2026-12-14`. First added
  in `fabab7b1c` (2026-12-14T23:36:48Z, parent `1762f1b55`), landed in `db5682f82`
  (2026-12-14T23:44:41Z, parents `7d5b3fb19` + `f754bd421`). The page blob at landing and current
  main is the same. The job branch `freebuff/e065fdebf58240fab89fdedc` is gone from origin; merge
  `f754bd421` and the wire entry confirm the branch.
- **Chat and plan:** branch `freebuff/e065fdebf58240fab89fdedc` and label
  `freebuff-calendar-sample-guard` match the wire entry at `docs/agent/team/wire/chats.md:821`; no
  `workorder-*` plan file names the branch or job.
- **Cause and old behavior:** old `buildCalendarImportSample` used the `SAM` fallback
  (`git show fabab7b1c^:src/domain/calendarImportSample.ts:79`) and placeholder names (lines 87-88);
  old `CalendarImportModal.tsx` built `matchedCount` and `Create ${pendingRows.length} pairing`
  (lines 399 and 571), supporting the 4 entries / 0 matched / Create 0 pairings dead end.
- **Current code:** `blocked?: 'no-species-code' | 'no-animals'`; `ics: ''` and `entryCount: 0` when
  blocked; `calendarImportSampleGuidance` holds the two keeper sentences; `startSampleCalendarImport`
  opens the dialog with `calendarImportNotice` when blocked; `openCalendarImport` and
  `reviewGoogleCalendarEventsFrom` clear the notice; `CalendarImportModal` takes `notice?: string`
  and renders it as a status line above the file picker; matching, `titlesHaveNoSpeciesCode` and
  `planCalendarImportTasks` are untouched (commit file list). The sample is never built in a state
  where it cannot match: no species code, no animal in the coded species, empty herd, all archived,
  empty names and a one-animal herd all block or match (one-animal probe built 4 entries and matched
  1).
- **Settings import heading:** `Calendar import — incoming` at `CalendarSection.tsx:231`, the Google
  Calendar export line at 240, and `Load the sample calendar` at 350 match. The badge/line is the
  break above.
- **Tests:** `src/domain/__tests__/calendarImportSample.test.ts` passed **8 tests**;
  `src/components/__tests__/componentsBindingBacklogResiduals.test.tsx` passed **85 tests** (one
  unrelated stderr warning about maximum update depth in the print modal test). The sample arms at
  lines 385 and 407 cover the notice and clear behavior.
- **README and wire rows:** the source page row exists at `docs/README.md:571` and
  `docs/agent/README.md:200`; the `docs/agent/README.md` row was added later in `9edfad5b7`
  (2026-12-17), not by this job. The wire entry exists at `docs/agent/team/wire/chats.md:821`;
  `docs/agent/team/wire/INDEX.md` changed in `fabab7b1c`.

### Notes

- The page's "one plain sentence" for the no-species-code notice (line 68) is three sentences in
  `calendarImportSampleGuidance`; the meaning is the same. Not counted.
- The page's "only sends chores out" was already a paraphrase at landing: the job commit's line said
  `Outgoing only: sends task reminders to Google Calendar, desktop apps, or offline .ICS files.
  Nothing in this section reads a calendar back in.` The current tree changed the badge and line in
  `2da8dd582`; the break is the stale `Outgoing` wording.
- The page's "no wire file was hand-edited" (line 45) may still hold: the wire entry/index were
  changed by the job commit, likely through the wire append script. The break is Part 2's "wire files
  were not touched" and the Files touched omission.
- The page's "What a keeper sees" says "one plain sentence" and "Outgoing"; the Outgoing part is the
  same stale badge/line break.
- The page's "Next exact step" was true at landing time, but the work landed at `db5682f82` and the
  branch is gone; stale.
- The page's "The sample is never built in a state where it cannot match" holds for the cases probed;
  the one-animal herd built a sample with the same animal on both sides and one row matched.
- The page's "The test fix in `agentWirePlainTextProof.test.ts` belongs to another chat and was not
  touched" holds: `fabab7b1c` does not touch that file; its history is other commits (`17e004765`,
  `682fc2292`, etc.).
- The page's "What is in flight: Nothing" and "What waits on whom: Nothing waits on another chat"
  hold.
- The page's "Chat and plan" branch is gone from origin; that is expected after landing, not a break.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `392bc5cc592618cbc97b8b714622f51b2d5edf5e` (`392bc5cc5`), fetched
2026-12-17. Source page 93 lines (67 non-blank), 4,455 bytes, blob
`5a4b131c0f344c08bba72c3b41e049b54fe57ace`; first added `fabab7b1c` (parent `1762f1b55`), landed
`db5682f82` (parents `7d5b3fb19` + `f754bd421`). Read-only on the source page; docs only.

**Evidence read.**
- `docs/agent/state/calendar-import-sample-guard.md` (93 lines), `docs/README.md`,
  `docs/agent/README.md`, `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md`.
- `src/domain/calendarImportSample.ts`, `src/domain/__tests__/calendarImportSample.test.ts`,
  `src/components/CalendarImportModal.tsx`,
  `src/components/settings-sync/CalendarSection.tsx`,
  `src/components/settings-sync/useSettingsSyncBindings.tsx`,
  `src/components/__tests__/componentsBindingBacklogResiduals.test.tsx`,
  `src/domain/calendarImportMatching.ts`, `src/domain/calendarImportSettings.ts`,
  `src/domain/calendarImportTasks.ts`.
- Commits `fabab7b1c`, `f754bd421`, `db5682f82`, `2da8dd582`, `24cd2fcab`, `9edfad5b7`.

**Probes run.**

| Check | Result |
| --- | --- |
| `git rev-parse HEAD`, `git rev-parse origin/main` | both `392bc5cc592618cbc97b8b714622f51b2d5edf5e` |
| `wc -l -c` and non-blank count on source page | 93 lines, 4,455 bytes, 67 non-blank |
| `git hash-object` on source page | `5a4b131c0f344c08bba72c3b41e049b54fe57ace` |
| `git log --follow` on source page | `fabab7b1c` |
| `git show -s --format='%h %p %cI %s'` on job/landing/later commits | `fabab7b1c` parent `1762f1b55`; `f754bd421` parents `fabab7b1c` + `7c0417ac0`; `db5682f82` parents `7d5b3fb19` + `f754bd421`, 2026-12-14T23:44:41Z; `2da8dd582` 2026-12-17T00:30:24Z; `24cd2fcab`; `9edfad5b7` 2026-12-17T13:35:23Z |
| `git show --name-status --format='' fabab7b1c` | 11 files; three omitted from Files touched: `KNOWLEDGE_BASE.md`, `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md` |
| `git ls-remote --heads origin` for job branch | `freebuff/e065fdebf58240fab89fdedc` absent |
| `git grep` for `SAM`/`Example` in `calendarImportSample.ts` | `SAM` only in comment line 18; `Example Doe` line 82, `Example Sire` line 118, `Example Dam` line 119 |
| `git show fabab7b1c:src/components/settings-sync/CalendarSection.tsx` vs current | job commit had `Outgoing` and `Outgoing only: sends task reminders...`; current has `Two-way` and `The app can read events from Google Calendar and send calendar events with alarms out.` |
| `git show fabab7b1c:src/components/CalendarImportModal.tsx` vs current | job commit header said `Only titles shaped like RAB - bred Buck x Dam can become breeding records.`; current header lists `RAB - bred Buck x Dam`, `Bred - Dam x Sire`, `Due - Dam x Sire` and `T033 - Due (Jake)` |
| `git grep` for guidance sentences in `src` | only `src/domain/calendarImportSample.ts:57,60` and test substring at `calendarImportSample.test.ts:110` |
| `git grep` for `setCalendarImportNotice` | `openCalendarImport` line 195 and `reviewGoogleCalendarEventsFrom` line 298 clear it; `startSampleCalendarImport` line 213 sets it |
| Focused tests | `calendarImportSample.test.ts` 8 tests passed; `componentsBindingBacklogResiduals.test.tsx` 85 tests passed (one unrelated stderr warning) |
| One-animal herd probe | `buildCalendarImportSample` built 4 entries; `matchCalendarEvents` statuses `matched`, `animal-unmatched`, `species-unknown`, `unparsed`; 1 matched |
| Standing checks after edits | `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check`; results in the landing report |

**Coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-15 | Header, date, Kim/Bo walk, 4 entries / 0 matched / Create 0 pairings, `SAM` cause | old code and old dialog support the dead end; current code removes the `SAM` fallback |
| 17-21 | Chat branch, label, one job, no plan file | branch/label match merge and wire entry; no plan file names the job |
| 23-35 | What is done: blocked states, guidance, dialog scope, Settings badge/line, import heading, unchanged rules | blocked states, guidance, import heading and unchanged rules match; dialog scope and Settings badge/line are stale → breaks 1 and 2 |
| 37-45 | In flight, waits, test fix in `agentWirePlainTextProof.test.ts`, no hand-edited wire file | in flight and waits hold; `fabab7b1c` does not touch that test file; wire files were changed by the job commit |
| 47-57 | Files touched | three net files omitted → break 3 |
| 59-62 | Next exact step | stale; landed at `db5682f82`, branch gone → break 4 |
| 64-69 | What a keeper sees | import heading and sample button match; `Outgoing` is stale → break 1; "one plain sentence" noted |
| 71-86 | Part 2 done items 1-5 | blocked shape, guidance source, notice flow, modal prop and untouched rules match; placeholder claim is false → break 5 |
| 88-93 | In flight, waits, wire files, next step | wire files were touched → break 3; next step stale → break 4 |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. This read changed no source page, code, copy, gate, script, test or
workflow. The next job it reveals is the fix round for these five source-page breaks.
