SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# CRASH-REPORT-WITHOUT-TERMINAL — crash report state page fresh-eyes read — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/crash-report-without-terminal-2026-12-18.md`](../state/crash-report-without-terminal-2026-12-18.md)
on fresh `origin/main` `5a874a228542a05064d74638fc45bb6001960ff5` (`5a874a228`), fetched 2026-12-19.
All 151 lines (116 non-blank, 38,360 bytes) were read. The page was added in `615a6fb5e`, changed
through `55557db57`, `e704ed6c3`, `166bc2ba5`, `7cf8306d6`, `4d83a94d0`, `7c722d28d`, `3231a143e`,
`4a70cebc1` and last in `0f85fb90e`; `a86a5dfe0` and `0f85fb90e` are in merge `f1e378f394`. The page
was not edited; only this findings page, one README row in each README, and one `chats` wire entry
are added.

**Result: 15 breaks.**

The page was written before CRASH-REPORT-1 through -3 were fixed and before CRASH-REPORT-4 and -5
landed. Its later fix notes were appended, but the summary, route table, crash-screen row, test
counts, and several Part 2 sentences still describe the old build or code that was later trimmed.

1. **Line 14 — the summary still says the reports do not meet the done test and only CRASH-REPORT-3
   was fixed.** The page says the files have no build/version, no keeper-action field, and the primary
   ZIP includes workspace data and photos by default. The tree has `App Version:` and `Build Stamp:`
   in TXT and JSON (`src/domain/supportBundle.ts:346-349,421-422`), a `What were you doing?` field in
   Developer (`src/components/diagnostics/DiagnosticsSupportExportCard.tsx:131-138`), and logs-only
   redacted defaults (`src/hooks/workspaceStore/useDiagnosticsBindings.ts:99-100`;
   `src/components/CrashErrorBoundary.tsx:171-172`). The page itself has fix notes/fixed sections for
   all five defects.
2. **Line 38 — the Developer route table still gives the old default checks, labels and defects.**
   The page says workspace data and photos are checked by default, quotes
   `Include a copy of my-workspace data (293 animals) so crashes can be reproduced` and
   `Include photos (1 photos · 313 B) — uncheck if emailing crashes or is too large`, shows
   `Send Bug Report + Data (.ZIP)` and `Download Bug Report + Data (.ZIP)` as the default buttons, and
   says defects 1–3 apply. The tree starts both boxes unchecked
   (`useDiagnosticsBindings.ts:99-100`), labels them
   `Include a copy of my workspace records and settings (N animals)` and `Include photos (N · size)`
   behind a `Redacted logs and settings by default. Data and photos attach only if ticked below.` note
   (`DiagnosticsSupportExportCard.tsx:95-125`), adds the `What were you doing?` box
   (`DiagnosticsSupportExportCard.tsx:129-139`), defaults to `Send Bug Report (.ZIP)` /
   `Download Bug Report (.ZIP)` (`:175-189`), and defects 1–3 are fixed.
3. **Line 39 — the logs-only ZIP row is stale.** The page says the keeper must uncheck workspace data
   to get logs-only ZIP, and that it still lacks build/version and keeper action while diagnostics
   still carry workspace name and device details. Logs-only is now the default
   (`useDiagnosticsBindings.ts:99-100`); the report has app version and build stamp and
   `What you were doing: Not given` (`supportBundle.ts:346-361`); diagnostics carry only settings and
   a short browser label, with names and counts removed (`supportBundle.ts:145-157,262-271,292-310`).
4. **Line 40 — the `Send Bug Report + Data` verdict still says the default bundle carries data and
   photos (`CRASH-REPORT-3`).** The default ZIP is logs-only and redacted; the workspace copy and
   photos enter only after the keeper ticks the data box and, separately, the photo box
   (`supportBundle.ts:467-505`; `DiagnosticsSupportExportCard.tsx:95-105`;
   `useDiagnosticsBindings.ts:99-100`). `Open Email Draft` and `Copy Text Report` still exist in the
   Developer feedback block (`DiagnosticsSupportExportCard.tsx:308-341`), so those words match the
   Developer panel; the default-bundle verdict does not.
5. **Line 43 — the top-level crash-screen row has old words, old checkbox labels and old defaults.**
   The page quotes `The error was logged locally with device & memory diagnostics. Your saved offline
   herd database and photos remain safe in browser storage.`, section heading
   `Export Crash Logs & Send Bug Report`, `Recipient Email (optional):`,
   `Include a copy of my offline herd & breeding data`, `Include animal photos (uncheck for smaller
   email attachment)`, and says data/photos default checked (`includeData: true`, `includePhotos:
   true`) with memory-pressure crashes still keeping data checked. The tree says `Something
   interrupted this screen`, `Your saved offline herd and photos stay safe in browser storage.`,
   `Crash Logs`, `Recipient Email:`, `Include a copy of my offline herd — optional, off by default`,
   and `Include animal photos` (`src/components/CrashErrorBoundary.tsx:327-330,411-418,448-459`).
   Both defaults are false (`:171-172`) and a memory-pressure crash leaves data false too
   (`:179-186`); defects 1–3 are also fixed.
6. **Line 44 — the Developer crash screen no longer lacks build/version.** The page says it has "Same
   missing build/version and keeper action." `DevelopmentErrorBoundary` passes
   `runningShellBuildInfo()` to `formatSupportReportText` (`src/components/DevelopmentErrorBoundary.tsx:89-95`),
   so its TXT has `App Version:` and `Build Stamp:` (`supportBundle.ts:346-349`). It still has no
   keeper-action field.
7. **Lines 48 and 114 — the Quick Launchers label is not the quoted one.** The page says Settings
   Quick Launchers show `Import / Export & Backup`. The button text is `Import/Export`
   (`src/components/settings-sync/SettingsOverviewPanel.tsx:186-197`); the quoted
   `Import / Export & Backup` text does not exist in `src/`. The other claims there match: no Admin
   in the keeper build, `Developer` and `About` buttons, and the `Page not found` shell in
   `public/404.html`.
8. **Lines 69 and 145 — the mailto prompt quote and the keeper-action gap are stale.** The page
   quotes `What I was doing when the problem occurred:` and `(Please describe what you tapped before
   the crash/error, ...)`, and line 145 places `buildSupportMailtoHref` at
   `src/domain/supportBundle.ts:409-465`. The tree's function is at `:518-570` and its body says
   `What I was doing:` and `(What did you tap? Attach the .ZIP above.)` (`supportBundle.ts:563-564`);
   the Developer report area now has the keeper-action box (`DiagnosticsSupportExportCard.tsx:131-138`),
   which line 145 omits. `CrashErrorBoundary` still has no description state.
9. **Line 93 — "no existing report data was removed" is no longer true.** The later CRASH-REPORT-3
   fix removed workspace/breeder names, animal/photo/breeding counts and species counts from
   `appState`, and replaced `userAgent`, `platformInfo` and `deviceMemoryGb` with the short browser
   label and memory/storage figures (`supportBundle.ts:145-157,262-271,346-366`; commit `e704ed6c3`).
10. **Line 99 — the CRASH-REPORT-4 red-first test names include JSON and Copy actions that never
    existed.** The page names `downloads TXT and JSON reports with app version and running build, and
    copies the text report` and `offers the same report actions on the chunk update notice and keeps
    Reload to update`. Commit `a86a5dfe0` added
    `downloads a TXT report with app version and running build, and no workspace data` and
    `offers the same report action on the chunk update notice and keeps Reload to update`
    (`src/components/__tests__/routeErrorReport.render.test.tsx:102,129`;
    `git show a86a5dfe0:src/utils/__tests__/routeErrorReport.render.test.tsx:102,129`). The route
    error screen has only the TXT action (`src/utils/lazyRoute.tsx:535-548`).
11. **Line 107 — the CRASH-REPORT-5 red-first row claims two tests, including a JSON/Copy test.** The
    page says both a TXT test and `downloads a JSON report and copies the text report with no
    workspace data` failed before the fix. Commit `a86a5dfe0` and the tip have only one test,
    `downloads a TXT report before any recovery choice, with version/build and no workspace data`
    (`src/components/__tests__/wipedStorageRecoveryReport.render.test.tsx:145-146`;
    `git show a86a5dfe0:src/components/__tests__/wipedStorageRecoveryReport.render.test.tsx:146`).
    The dialog has only `Download Error Logs (.TXT)` (`src/components/WipedStorageRecoveryModal.tsx:338-353`).
12. **Line 120 — the focused test counts are stale and the "no existing check proves" sentence is
    false.** The page says 8 files / 70 tests with 5, 5, 10, 4, 7, 19, 10 and 10 tests. Re-running
    those same eight files gives 7, 6, 11, 4, 7, 21, 10 and 10 tests = **76 tests**, and all pass;
    the tests now prove build/version (`src/domain/__tests__/supportBundle.test.ts:262`), keeper
    action (`:153`), default redaction (`src/storage/__tests__/supportBundleRedaction.test.ts:136`),
    default logs-only export
    (`src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx:754`), and the route
    and wiped-storage report actions (`routeErrorReport.render.test.tsx:102,129`;
    `wipedStorageRecoveryReport.render.test.tsx:146`). A combined focused run of 11 files passed
    106 tests.
13. **Line 143 — "Unchecking workspace data changes labels" describes the old default.** The tree
    starts with workspace data unchecked and shows `Send Bug Report (.ZIP)` /
    `Download Bug Report (.ZIP)` (`useDiagnosticsBindings.ts:99-100`;
    `DiagnosticsSupportExportCard.tsx:175-189`); ticking the data box changes the labels to `+ Data`,
    and unchecking returns to the logs-only labels already shown. `Copy Text Report` and
    `Copied Report` still exist in the Developer panel (`DiagnosticsSupportExportCard.tsx:327-338`),
    so that part matches; the route-error and wiped dialogs do not offer Copy.
14. **Lines 144 and 147 — the report-fix helper name and TXT header layout are stale.** The page
    names `redactKnownPrivateNames` and says the TXT header has `Browser / OS` and a four-line
    `Privacy Note:`. No `redactKnownPrivateNames` exists in `src/` (the helper is
    `redactTextForSupportExport`, `supportBundle.ts:124-125`). The current header has `Privacy Note:
    Redacted logs/settings; no names, records or photos unless ticked.` on one line (`:346`),
    `Generated:` (`:347`) and `Browser:` (`:351`), not `Generated UTC:` and `Browser / OS`; commit
    `9b0f3a199` trimmed the report helpers.
15. **Line 150 — "no existing test covers defects 1–5" is false at the tip.** The fix commits added
    and the tree contains tests for all five defects: build/version (`supportBundle.test.ts:262`),
    keeper action (`:153`), default redaction (`supportBundleRedaction.test.ts:136`), route-error
    export (`routeErrorReport.render.test.tsx:102,129`) and wiped-storage export
    (`wipedStorageRecoveryReport.render.test.tsx:146`). The combined focused run passed 11 files /
    106 tests.

Smallest fixes:

1. Replace the stale line 14 summary with the current state: all five defects fixed; reports carry
   app version/build stamp and `What you were doing:`; workspace data and photos are opt-in.
2. Update line 38 to the unchecked defaults, new checkbox labels, `What were you doing?` box and
   logs-only default buttons; move the defects 1–3 remark to historical text.
3. Rewrite line 39 and line 40 for logs-only-by-default, redacted diagnostics and explicit opt-in
   data/photos.
4. Update line 43 with the current crash-screen sentence, `Crash Logs` heading, labels and false
   defaults; line 44 should say only keeper action is missing.
5. Change line 48/114 to `Import/Export`; update lines 69 and 145 to the current mailto prompt and
   function line range, and mention the Developer keeper-action field.
6. Correct lines 93, 99, 107, 120, 143, 144, 147 and 150 to the current code, test names, counts and
   header wording.

### What matched

- **Page size and history.** 151 lines (116 non-blank, 38,360 bytes); added `615a6fb5e`, last changed
  `0f85fb90e`; `a86a5dfe0`, `2140be838` and `0f85fb90e` are in merge `f1e378f394`; no source state
  page edit.
- **Base and build walked.** Base `165096d1e` and the old build `assets/index-CXlmRRpb.js` are
  historical walk facts; the old walk outputs and downloaded file sizes were not replayed.
- **Defect 1 fix.** `stamps the app version and running build into every downloaded report`
  (`supportBundle.test.ts:262`), `REPORT_APP_VERSION` pinned by `releaseReadiness.test.ts:86`,
  `DiagnosticBuildInfo`, `runningShellBuildInfo`, `SupportBundleBuildParams.buildInfo`, and JSON
  `appVersion` / `buildStamp` exist (`supportBundle.ts:87-103,403-429,434-446`).
- **Defect 2 fix.** `What were you doing?`, `Optional. Goes in report.`, `What you were doing:`,
  `whatYouWereDoing` and `Not given` match (`DiagnosticsSupportExportCard.tsx:131-138`;
  `supportBundle.ts:309,361,426`); both named tests exist (`supportBundle.test.ts:153`;
  `diagnosticsAndSupportPanel.deep.render.test.tsx:710`).
- **Defect 3 fix.** Defaults are false/false in both callers (`useDiagnosticsBindings.ts:99-100`;
  `CrashErrorBoundary.tsx:171-172`); `buildCompactAppStateSummary` has exactly the six settings
  named, `buildExportedSummary` replaces the raw browser/platform fields and drops
  `deviceMemoryGb` (`supportBundle.ts:145-157,262-271`); the named redaction tests exist.
- **Defects 4 and 5 fix.** `Download Error Logs (.TXT)` is rendered on both route-error branches
  (`lazyRoute.tsx:535-548`), registered through `window.__RECOVERY_REPORT__`
  (`CrashErrorBoundary.tsx:76-107,202-206`) with default prefix `pedigree-route-error`, and in the
  wiped dialog before every recovery choice with prefix `pedigree-storage-recovery` and the note
  `No workspace data or animal photos are included.` (`WipedStorageRecoveryModal.tsx:338-353`);
  `closeOnEscape: false` and `onClose: () => {}` remain (`:98-101`). The route/wiped checks pass
  2 + 1 = 3 tests; `tierARecoveryAndEditor` has 27 tests and `shellModals` 10 tests.
- **Route observations.** `DEEP_LINKABLE_ROUTE_NAMES` excludes `development` and `admin`
  (`src/domain/deepLinkRoutes.ts:16-32`), `addressBarHrefFor` is at
  `src/hooks/useWorkspaceStore.ts:499`, and `public/404.html` has the 404 shell words; `AsyncErrorToastHost`
  has `Open Diagnostics` and `Open Recovery & Backups` (`src/components/AsyncErrorToastHost.tsx:167,179`).
- **Unchanged source.** No source page, source file, test, gate, ceiling, budget, `release.yml`, live
  deploy, master prompt or `AskKim/Pedigree` file was edited by this fresh-eyes job.

### What was not re-run

- The original browser walk at 390 × 844 and 1280 × 900, offline download, file sizes and the old
  red-first runs were not replayed; they are historical records at `165096d1e`.
- The mobile/desktop look was not repeated; all current report wording and test names were checked
  from source and the focused tests were re-run.
- `npm run verify:gates` and `npm run audit:docs -- --check` were run after this page was written;
  the landing hand-off records their result.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Read on fresh `origin/main` `5a874a228542a05064d74638fc45bb6001960ff5`, fetched
2026-12-19. Target page is 151 lines (116 non-blank, 38,360 bytes), added in `615a6fb5e`, last
changed in `0f85fb90e`, with `a86a5dfe0` and `0f85fb90e` in `f1e378f394`. Method: `git log`,
`git show`, `git merge-base --is-ancestor`, `rg` and source reads of `supportBundle.ts`,
`CrashErrorBoundary.tsx`, `DiagnosticsSupportExportCard.tsx`, `useDiagnosticsBindings.ts`,
`DevelopmentErrorBoundary.tsx`, `lazyRoute.tsx`, `WipedStorageRecoveryModal.tsx`,
`SettingsOverviewPanel.tsx`, `deepLinkRoutes.ts`, `useWorkspaceStore.ts`, `public/404.html`, the
focused tests, READMEs and wire files; focused Vitest run.

**Counts.** 15 breaks.

**Break 1 — summary (line 14).** Current report has version/build stamp (`supportBundle.ts:346-349,421-422`),
Developer keeper action (`DiagnosticsSupportExportCard.tsx:131-138`), logs-only defaults
(`useDiagnosticsBindings.ts:99-100`; `CrashErrorBoundary.tsx:171-172`), and fixed sections for all
five defects.

**Break 2 — Developer route table (line 38).** Defaults are unchecked (`useDiagnosticsBindings.ts:99-100`),
labels and note changed (`DiagnosticsSupportExportCard.tsx:95-125`), keeper-action box added
(`:129-139`), default ZIP buttons are logs-only (`:175-189`), defects 1–3 fixed.

**Break 3 — logs-only ZIP row (line 39).** Logs-only is default; report has build/version and
`What you were doing: Not given` (`supportBundle.ts:346-361`); diagnostics have no workspace/device
names or counts (`:145-157,262-271,292-310`).

**Break 4 — Send Bug Report + Data row (line 40).** Default bundle is logs-only/redacted; data and
photos need explicit ticks (`supportBundle.ts:467-505`; `DiagnosticsSupportExportCard.tsx:95-105`).

**Break 5 — top-level crash screen (line 43).** Text, section title, labels and defaults changed
(`CrashErrorBoundary.tsx:171-172,179-186,327-330,411-418,448-459`); memory-pressure crash does not
default data on.

**Break 6 — Developer crash screen (line 44).** `DevelopmentErrorBoundary.tsx:89-95` passes
`runningShellBuildInfo()`; report carries `App Version:` and `Build Stamp:`.

**Break 7 — Quick Launchers label (lines 48, 114).** Button text is `Import/Export`
(`SettingsOverviewPanel.tsx:197`); no `Import / Export & Backup` string exists in `src/`.

**Break 8 — mailto/keeper-action gap (lines 69, 145).** `buildSupportMailtoHref` is at
`supportBundle.ts:518-570`; prompts are `What I was doing:` and
`(What did you tap? Attach the .ZIP above.)` (`:563-564`); Developer has the
`What were you doing?` field (`DiagnosticsSupportExportCard.tsx:131-138`); `CrashErrorBoundary` has
no description state.

**Break 9 — removed report data (line 93).** CRASH-REPORT-3 removed names and counts from appState and
replaced userAgent/platformInfo/deviceMemoryGb (`supportBundle.ts:145-157,262-271,346-366`; commit
`e704ed6c3`).

**Break 10 — CRASH-REPORT-4 red-first names (line 99).** Commit `a86a5dfe0` and the tip have the TXT
test names at `routeErrorReport.render.test.tsx:102,129`; no JSON or Copy test exists; the boundary
renders only TXT (`lazyRoute.tsx:535-548`).

**Break 11 — CRASH-REPORT-5 red-first test (line 107).** Commit `a86a5dfe0` and the tip have one TXT
test (`wipedStorageRecoveryReport.render.test.tsx:145-146`); the dialog has only the TXT button
(`WipedStorageRecoveryModal.tsx:338-353`).

**Break 12 — focused checks (line 120).** Re-run of the eight listed files: 7, 6, 11, 4, 7, 21, 10,
10 = 76 tests (not 70); tests named at `supportBundle.test.ts:153,262`,
`supportBundleRedaction.test.ts:136`, `diagnosticsAndSupportPanel.deep.render.test.tsx:710,754`,
`routeErrorReport.render.test.tsx:102,129`, `wipedStorageRecoveryReport.render.test.tsx:146` cover
the claimed gaps. Combined run: 11 files / 106 tests pass.

**Break 13 — unchecking labels (line 143).** Defaults are already unchecked; checking data changes
labels to `+ Data` (`useDiagnosticsBindings.ts:99-100`; `DiagnosticsSupportExportCard.tsx:175-189`).

**Break 14 — helper name and header layout (lines 144, 147).** `redactKnownPrivateNames` is absent
from `src/`; `redactTextForSupportExport` is at `supportBundle.ts:124-125`. Header is one-line
`Privacy Note:` (`:346`), `Generated:` (`:347`) and `Browser:` (`:351`), not `Generated UTC:` /
`Browser / OS` / four-line note; commit `9b0f3a199` trimmed it.

**Break 15 — no tests cover defects 1–5 (line 150).** Tests exist and pass for all five (`supportBundle.test.ts:153,262`;
`supportBundleRedaction.test.ts:136`; `routeErrorReport.render.test.tsx:102,129`;
`wipedStorageRecoveryReport.render.test.tsx:146`; `diagnosticsAndSupportPanel.deep.render.test.tsx:710,754`).

**Matched evidence (one line per claim).** Page 151/116/38,360 and history `615a6fb5e` ->
`0f85fb90e` -> merge `f1e378f394`; base `165096d1e` historical; defect-1 test/API names
`supportBundle.test.ts:262`, `releaseReadiness.test.ts:86`, `supportBundle.ts:87-103,403-429,434-446`;
defect-2 field/hint/key/test names `DiagnosticsSupportExportCard.tsx:131-138`,
`supportBundle.ts:309,361,426`, `supportBundle.test.ts:153`,
`diagnosticsAndSupportPanel.deep.render.test.tsx:710`; defect-3 compact state fields and defaults
`supportBundle.ts:145-157,262-271`, `useDiagnosticsBindings.ts:99-100`,
`CrashErrorBoundary.tsx:171-172`; defect-4/5 TXT buttons, `window.__RECOVERY_REPORT__`, prefixes,
non-dismissible dialog and test counts `lazyRoute.tsx:535-548`, `CrashErrorBoundary.tsx:76-107`,
`WipedStorageRecoveryModal.tsx:98-101,338-353`, `routeErrorReport.render.test.tsx:102,129`,
`wipedStorageRecoveryReport.render.test.tsx:146`, `tierARecoveryAndEditor.render.test.tsx` 27,
`shellModals.render.test.tsx` 10; deep-link exclusion `deepLinkRoutes.ts:16-32`, selector line
`useWorkspaceStore.ts:499`, 404 words `public/404.html`, toast actions
`AsyncErrorToastHost.tsx:167,179`; focused 11 files / 106 tests pass.

**Not replayed.** Old browser walk, offline download, historical file sizes and original red-first
runs; no source state page, code, test, gate, ceiling, budget, release workflow, live deploy, master
prompt or live repo file changed.
