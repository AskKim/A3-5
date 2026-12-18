SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Google Calendar download state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/google-calendar-download.md`](../state/google-calendar-download.md)
on fresh `origin/main` `516da1e4682062662a30a89586530470e76e81fe` (`516da1e46`), fetched on
2026-12-17. All 99 lines (79 non-blank; 5,633 bytes) were read in one pass; no part was skipped.
Every path, scope, API parameter, builder detail, UI label, test name, workflow setting, README and
wire row, commit and landing claim was checked against the current tree, the page's creation commit
`5470a07bd`, the refactor commit `f1e671651`, landing merge `8cb75980b`, the stated base `7c0417ac0`,
the source files, the focused tests and live remote refs. The source page was not edited; docs only.
No code, copy, gate, script, test or workflow file changed.

**Result: 2 breaks.**

| Lines | What the page says | What the tree shows | Fix in one sentence | Fix status |
| --- | --- | --- | --- | --- |
| 85-96 | **Files touched.** The list names eight source/workflow files, the six test files named above, this page and its two README index rows. | The net job diff from merge base `e7e5f709a` to `f1e671651` changes **21** files, not 17. The four omitted files are `KNOWLEDGE_BASE.md`, `scripts/verify-landing-tree.ts`, `docs/agent/team/wire/chats.md` and `docs/agent/team/wire/INDEX.md`. `KNOWLEDGE_BASE.md` was updated in both commits; the landing-tree exemption and the wire entry/index were added in `5470a07bd`. | Add `KNOWLEDGE_BASE.md`, `scripts/verify-landing-tree.ts`, `docs/agent/team/wire/chats.md` and `docs/agent/team/wire/INDEX.md` to Files touched. | Open — not fixed in this read. |
| 98-99 | **Next exact step.** Run `npm run verify:gates`, then `npm run land`, after Kim sets the repository variable and console settings so the deployed preview ships the client ID. | The work already landed at merge `8cb75980b` (2026-12-15 00:56:22Z, parents `b16ac5fa0` + `f1e671651`), and the job branch `freebuff/2106ee04c024dd6b4f1a49c5` is gone from origin. The page's own blob is unchanged from `f1e671651` through landing and current main. Kim's Google Cloud console and repository-variable steps cannot be verified from the tree; the workflow now reads `vars.VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID`. | Replace the completed next step with the landing at `8cb75980b` and the remaining Kim console/variable steps. | Open — not fixed in this read. |

### What matched

- **Page shape and history:** 99 lines, 79 non-blank, 5,633 bytes, blob
  `152eff311fe1c24c83c1ab038b2329b7e6c4694a`; `**Last-Edited Timestamp:** 2026-12-15`. First added
  in `5470a07bd` (2026-12-15 00:31:39Z, parent `7c0417ac0`), last changed in `f1e671651`
  (2026-12-15 00:54:41Z), landed in `8cb75980b` (2026-12-15 00:56:22Z). `7c0417ac0` exists and is
  an ancestor of the job commits; the job branch is gone from origin. The page blob at landing and
  current main is the same.
- **Index and wire rows:** the source page row exists at `docs/README.md:564` and
  `docs/agent/README.md:157`; the wire entry exists at `docs/agent/team/wire/chats.md:25-30` and
  names the job, state page and Kim's console/variable steps. The page's Files touched list omits
  the wire files and the other three files above.
- **Connect flow:** base `7c0417ac0` had no `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` in
  `.github/workflows/deploy-pages.yml`; `.gitignore` has `.env*`; current workflow passes
  `${{ vars.VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID }}` into the Bun build. Base redirect URI used
  `origin + pathname`; current `resolveGoogleCalendarRedirectUri` normalises `/index.html` to `/`.
  Base `useWorkspaceShellEffects` only tracked `google_calendar` mode and dropped a callback error;
  current code clears the connected flag and sets the status message on `result.error`.
- **Read path:** `GOOGLE_CALENDAR_SCOPES` includes `calendar.events`, `calendar.events.readonly` and
  `calendar.calendarlist.readonly`; `listGoogleCalendars` follows `nextPageToken`;
  `fetchAllGoogleCalendarData` reads every calendar and event page with `singleEvents=true`,
  `orderBy=startTime`, `maxResults=2500`, skips cancelled rows and keeps timed/all-day fields and
  time zones. `src/app/pedigreeCalendarClient.ts` re-exports the helpers and adds
  `buildGoogleCalendarIcsExport`.
- **`.ics` builder:** `buildGenericIcsCalendarFromEvents` is in `src/domain/calendarExport.ts` and
  emits VCALENDAR/VEVENT, UID, DTSTAMP, DTSTART/DTEND, SUMMARY, DESCRIPTION, LOCATION and URL, with
  escaped text, `foldIcsContentLines` 75-octet UTF-8 folding, CRLF, all-day DATE values and timed
  UTC `Z` or floating values. `vite.config.ts` keeps `calendarExport.ts` in the existing
  `calendarExport` chunk.
- **UI and import:** `useSettingsSyncBindings.tsx` adds `downloadGoogleCalendarIcs` (through
  `shareGoogleCalendarIcsFile` in `pedigreeCalendarClient.ts`, which uses
  `shareTextFileOrDownload` re-exported by `pedigreeAppWiring.ts` from `webFileActions.ts`) and
  `importGoogleCalendarEvents` (through `reviewGoogleCalendarEventsFrom`). `CalendarSection.tsx`
  shows both buttons and the notice inside the connected `google_calendar` block. No offline path,
  import rule or matching rule changed.
- **Tests and checks:** the six named test files exist and pass on current main: **6 files, 170
  tests passed**. The builder test covers timed UTC, escaping, CRLF, 75-octet folding, all-day DATE,
  floating time, missing end and generated UID; the fetch test covers calendarList/event pagination,
  recurrence expansion, timed/all-day/timezone mapping, errors, scopes and redirect normalisation.
  The other four named files exist and pass. No server, Firebase, secret or new Google Cloud project
  was added; no Apple Calendar export/import feature exists in the tree.

### Notes

- `calendarExport` is already in the boot allowlist in `scripts/chunk-budget.json`, so the builder
  adds bytes to the boot closure; the entry chunk `index` gains no new static edge or bytes. The
  page's "boot chunk gains no edge or bytes" wording is read as the entry chunk.
- `src/features/ics-calendar/icsBuilder.ts` was modified in both job commits but ends identical to
  main, so it is not in the net landing diff; the four files above are the net omissions.
- Kim's Google Cloud console changes and repository variable cannot be checked from the tree. The
  workflow now reads the repository variable; the page's "wait on Kim" statement remains plausible.
- The historical phone share-sheet/download behaviour was not rerun in a browser; the code path and
  focused tests support the page's description.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `516da1e4682062662a30a89586530470e76e81fe` (`516da1e46`), fetched
2026-12-17. Source page 99 lines (79 non-blank), 5,633 bytes, blob
`152eff311fe1c24c83c1ab038b2329b7e6c4694a`; first added `5470a07bd` (parent `7c0417ac0`), last
changed `f1e671651`, landed `8cb75980b` (parents `b16ac5fa0` + `f1e671651`). Read-only on the source
page; docs only.

**Evidence read.**
- `docs/agent/state/google-calendar-download.md` (99 lines), `docs/README.md`,
  `docs/agent/README.md`, `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md`.
- `src/utils/googleCalendarClient.ts`, `src/app/pedigreeCalendarClient.ts`,
  `src/app/pedigreeAppWiring.ts`, `src/utils/webFileActions.ts`, `src/domain/calendarExport.ts`,
  `src/engine/codecs/textFormats.ts`, `src/components/settings-sync/useSettingsSyncBindings.tsx`,
  `src/components/settings-sync/CalendarSection.tsx`,
  `src/hooks/workspaceStore/useWorkspaceShellEffects.ts`, `.github/workflows/deploy-pages.yml`,
  `.gitignore`, `vite.config.ts`, `scripts/chunk-budget.json`, `scripts/verify-landing-tree.ts`.
- Tests: `src/domain/__tests__/icsGoogleExportBuilder.test.ts`,
  `src/utils/__tests__/googleCalendarFetchAll.test.ts`,
  `src/utils/__tests__/googleCalendarOAuth.test.ts`,
  `src/hooks/__tests__/workspaceShellEffects.test.tsx`,
  `src/components/__tests__/componentsBindingResiduals.test.tsx`,
  `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx`.
- Git history: `5470a07bd`, `f1e671651`, `181e2fced`, `e7e5f709a`, `b16ac5fa0`, `8cb75980b`,
  `7c0417ac0`.

**Probes run.**

| Check | Result |
| --- | --- |
| `git rev-parse HEAD`, `git rev-parse origin/main` | both `516da1e4682062662a30a89586530470e76e81fe` |
| `wc -l -c` and non-blank count on source page | 99 lines, 5,633 bytes, 79 non-blank |
| `git log --follow` on source page | `5470a07bd` then `f1e671651`; blob `152eff311fe1c24c83c1ab038b2329b7e6c4694a` |
| `git show -s --format='%h %p %cI %s'` on job/landing commits | `5470a07bd` parent `7c0417ac0`; `f1e671651` parent `181e2fced`; `8cb75980b` parents `b16ac5fa0` + `f1e671651`, 2026-12-15T00:56:22Z |
| `git diff --name-status $(git merge-base b16ac5fa0 f1e671651)..f1e671651` | 21 files; four omitted from page: `KNOWLEDGE_BASE.md`, `scripts/verify-landing-tree.ts`, `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md` |
| `git ls-remote --heads origin` for job branch | `freebuff/2106ee04c024dd6b4f1a49c5` absent |
| Base `7c0417ac0` workflow/scopes/redirect/callback checks | no client-ID env; scopes had `calendar.events` + `calendar.calendarlist.readonly`; redirect used `origin + pathname`; callback had no error branch |
| Current source checks: scopes, pagination, fetch parameters, builder, UI, callback, workflow | match page except Files touched and Next exact step |
| Focused tests (6 named files) | 6 files passed, 170 tests passed |
| README/wire rows | `docs/README.md:564`, `docs/agent/README.md:157`, wire entry `chats.md:25-30` |
| Standing checks after edits | `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check`; results in the landing report |

**Coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-15 | Header, date, phone download/import summary, offline path | match current code and tests |
| 17-30 | Kim's Google Cloud console and repository-variable steps | scopes and redirect match code; console/variable state not verifiable from tree |
| 32-43 | What waits on Kim; Apple Calendar later; keeper sees buttons/notice | no server/Firebase/secret/new project; no Apple Calendar feature; UI labels and connected block match |
| 45-56 | Chat/branch/base; deployed-preview client-ID fix; redirect; callback error | match history and current code; branch gone is historical |
| 58-63 | Read path: scopes, calendarList pagination, fetchAll parameters, re-exports | match |
| 65-69 | `.ics` builder details and chunk placement | builder details match; chunk wording noted above |
| 71-77 | Download/import handlers, share path, CalendarSection, unchanged offline/import rules | match |
| 79-83 | Named tests and topics | all six files exist and pass; topics match |
| 85-96 | Files touched | 4 net files omitted |
| 98-99 | Next exact step | stale: work landed at `8cb75980b`; job branch gone |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. This read changed no source page, code, copy, gate, script, test or
workflow. The next job it reveals is the fix round for these two source-page breaks.
