SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# NETWORK-GAIN-LOSS-1-N and -X state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/network-gain-loss-1-nx-2026-12-19.md`](../state/network-gain-loss-1-nx-2026-12-19.md)
on fresh `origin/main` `37ac43a28` (`37ac43a283882d2095c6d699dd71ddde211438fe`), fetched on
2026-12-19. All 64 lines (4,163 bytes) were read. The page was added in `051590785` (parent
`6951816db`) and has no later edits. The target page, code, workflows, plans and old wire entries
were not edited; only this findings page, one row in each README and one wire entry are added.

**Result: 3 breaks.**

**Fix status (2026-12-19, fix round on fresh `origin/main` `b2a4d48b5`).** All 3 breaks are fixed in [`docs/agent/state/network-gain-loss-1-nx-2026-12-19.md`](../state/network-gain-loss-1-nx-2026-12-19.md). Break 1: the Defects bullet now cites the live carrier `docs/agent/state/findings-retirement-landed-2026-12-18.md:96` and marks `NETWORK_FRESH_EYES_2026-12-18.md` retired and removed in `ea885b4aa`. Break 2: the Limits bullet now lists the open rows at `051590785` as S, T, U, V, W, Y and the physical Android recheck and says row E was already `[DONE]`; the old wire entry line 207 is left as written history and was not edited. Break 3: `docs/agent/README.md` now has a state row for this page beside the other state rows, and the state page's new Docs bullet names both README rows it uses (`docs/README.md` and `docs/agent/README.md`). The `docs/README.md` state row did not repeat either wrong claim in breaks 1-2 and is unchanged. A new chats wire entry records this fix. The read below is kept as written and the break count stays 3.

**Breaks.**

1. **Lines 19-21 cite a retired findings page as the source.** The line names
   `docs/agent/findings/NETWORK_FRESH_EYES_2026-12-18.md`, but that file is absent at the tip:
   `ea885b4aa` (2026-12-18T21:21:57Z, before fix `6951816db` and record `051590785`) retired and
   removed it with 150 other findings files. The old file at `ea885b4aa^` did list X and mention N
   as already covered, but a cold reader who follows the path finds nothing. Mark the path retired
   or name the carrier (`docs/agent/state/findings-retirement-landed-2026-12-18.md:96`). Plan rows
   S, T, U, V and Y have the same stale source wording; this read covers only N/X.
2. **Line 63 calls row E an open row.** It says `The other open rows (E, S, T, U, V, W, Y and the
   physical Android recheck) were not touched.` At the record commit `051590785`, plan row E is
   `[DONE]` (`defect E — ruling and handoff recorded`, no code change). The open rows there are S,
   T, U, V, W, Y and the physical Android recheck (all `[TODO]`). The old wire entry line 207
   repeats the same wrong claim (`other rows E, S, T, U, V, W, Y ... stay open`). At the tip S, T,
   U, V, W and Y are all `[DONE]`; the Android recheck is still `[TODO]`.
3. **`docs/agent/README.md` has no row for the N/X state page.** Only `docs/README.md:132` has a
   row. Record commit `051590785` changed `docs/README.md` and did not change
   `docs/agent/README.md`, and `rg network-gain-loss docs/agent/README.md` at the tip lists W/Y
   (line 38), S/T (line 58), U/V (line 116) and other state rows but no N/X row. A cold reader who
   uses the agent README state table cannot find this page.

**What matched.**

- **Fix and landing history.** `6951816db` (2026-12-19T02:44:13Z, parent `95816bdf9`) changed the
  five callers, five test files and the generated `KNOWLEDGE_BASE.md`,
  `docs/agent/state/REMAINING_WORK.md` and `src/app/adminPlanRunSummary.ts` (13 paths).
  `051590785` (02:46:12Z, parent `6951816db`) added the page, README row, plan rows, plan claims
  JSON and wire entry (8 paths). Both are on `origin/main` through merge `ea449e8df` (second
  parent `73889ebe9`, queue branch `queue-1797648797095-73889ebe9`, after `73889ebe9` merged main
  into the author branch). No gate, ceiling, budget, master prompt, `release.yml` or boot-locked
  file changed in either commit.
- **Shared helper.** `recordAcceptedResponseDateSkew` in `src/storage/storageProtection.ts`
  (lines 657-662) returns `null` when `response.ok` is false and otherwise calls
  `recordServerDateHeaderSkew` with the response `Date` header. Every caller calls it after its
  status and payload check, as listed below.
- **N — update manifest.** `fetchJsonNoStore` in `src/storage/pwaUpdateManager.ts` checks
  `res.ok`, rejects a non-`json|text/plain` content type, awaits `res.json()` and then calls
  `recordAcceptedResponseDateSkew(res)` (line 460). The test name on line 42 exists exactly at
  `src/storage/__tests__/pwaUpdateManager.test.ts:402`; it covers a 200 `text/html` captive page
  and a 503, expects `unavailable` and a null skew.
- **X — probe, About, Google Calendar and cloud sync.** `probeNetworkConnectivity` records after
  `res.ok`, the content-type check and `res.json()` (line 807). `AdminBuildStamp` records after
  `!response.ok` throw, `await response.json()` and the abort check (line 325). In
  `src/utils/googleCalendarClient.ts` the six `onServerDateHeader` hooks now run after `res.ok` and
  JSON parse in `listWritableGoogleCalendars`, `pushGenericTasksToGoogleCalendar`, the OAuth token
  exchange in `consumeGoogleCalendarOAuthCallback`, `fetchUpcomingGoogleCalendarEvents`,
  `listGoogleCalendars` and `fetchGoogleCalendarEventsForCalendar`; the 409 retry removes both old
  hooks and adds one after the accepted response's JSON parse. In
  `src/storage/cloudAppFolderSync.ts`, `fetchWithTimeout` no longer records the header; the Google
  Drive and OneDrive methods record after `assertCloudResponseOk` and the payload parse or read,
  and the OAuth token exchange records after `res.ok`, `res.json()` and an `access_token` check.
- **Red-first test names and counts.** All five test paths and names on lines 41-55 exist:
  `pwaUpdateManager.test.ts:402`, `storageProtection.test.ts:329`,
  `adminBuildStamp.updateCheck.test.tsx:291`, `utilsFeaturesAppResiduals.test.tsx:954` and
  `cloudAppFolderSync.test.ts:472`. At `6951816db` and `051590785` the eight named suites hold
  278 tests (23 + 46 + 17 + 115 + 34 + 29 + 11 + 3), matching line 59; at the tip they hold 283
  (later tests added to storageProtection and adminBuildStamp), and the focused run passed all
  283. `npx tsc --noEmit` exited 0.
- **Plan rows N and X.** Both are `[DONE]` and repeat the fix commit, helper, caller list, red-first
  names, 278-test count, tsc 0 and "no live browser walk" note. Row N uses the same
  "failed on `95816bdf9`" wording as line 40.
- **README row and wire entry.** `docs/README.md:132` matches the page summary and links resolve.
  The wire entry at `docs/agent/team/wire/chats.md:203-208` matches the fix commit, helper,
  red-first result, plan rows and Merge Train landing; its line 207 repeats the row-E open claim
  noted above. The missing `docs/agent/README.md` row is break 3.
- **Limits.** No separate walk file exists and the page says no live 390 x 844 browser walk was
  run. The plan rows and wire entry repeat that limit.

**Notes (not extra breaks, but a cold reader should know).**

- **"Failed on `95816bdf9`" is a red-first shorthand.** The five failing test cases were added in
  `6951816db`; none of those test names exists in a plain checkout of `95816bdf9`. The sentence
  means the new checks were run against `95816` code before the fix. Plan row N and
  `docs/README.md:132` repeat the phrase.
- **Cloud DELETE methods have no body.** `deleteFile` on Google Drive and OneDrive records the
  header right after `assertCloudResponseOk` with no payload read. The page's "payload read or
  parse" phrase does not literally cover those two empty-body calls, but the safety claim (no
  recording before the status is accepted) holds.
- **The failure numbers are run-specific.** Lines 43, 46, 49 and 52 quote values from a
  `new Date(Date.now() + ...)` test fixture, so the exact numbers vary with test timing and cannot
  be reproduced exactly. The pre-fix code did record the skew; the assertions check `null`.
- **Old wire history.** Old wire line 207 is a dated snapshot; old wire entries are not edited.

**What could not be checked.**

- The red-first failing run on `95816bdf9` code and its exact skew numbers, and the historical
  tsc/test run at `6951816db` were not replayed. The target page, code, workflows, plans and old
  wire entries were not edited.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `37ac43a283882d2095c6d699dd71ddde211438fe`, fetched 2026-12-19.
Target page `docs/agent/state/network-gain-loss-1-nx-2026-12-19.md`: 64 lines, 4,163 bytes, blob
`50122068e2bba113caba8c9694cf53a147b3cf73`; added in `051590785` (2026-12-19T02:46:12Z), no later
edits. Fix commit `6951816db` (parent `95816bdf9`); landing merge `ea449e8df` (queue
`queue-1797648797095-73889ebe9`, second parent `73889ebe9`).

**Checks run.** Read all 64 target lines; `git show` on `6951816db`, `051590785`, `95816bdf9`,
`ea885b4aa`, `ea449e8df`, `73889ebe9`; read the five caller files, five test files, plan rows N/X/E
and other row statuses at `051590785` and the tip, both README tables and the wire entry; counted
tests at `6951816db` and `051590785` (278) and `origin/main` (283); focused Vitest run of the eight
suites (8 files, 283 tests pass); `npx tsc --noEmit` exit 0; `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links`, `npm run verify:gates` and `git diff --check` after this docs-only
change.

**Break count.** 3: retired source path (lines 19-21); row E called open when it is `[DONE]` at the
record commit (line 63, repeated in old wire line 207); and the missing N/X state-page row in
`docs/agent/README.md` (only `docs/README.md:132` has one). The code, helper, test names, 278-test
count, plan rows N/X, docs README row and wire entry otherwise match.
