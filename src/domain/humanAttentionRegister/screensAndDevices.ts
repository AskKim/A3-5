/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Owner-register rows for Herd and Shows, Tasks, Dashboard hub, Reports and Economics, imports and offline, big-herd performance, pedigree and printing, and device proofs.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row literals moved verbatim out of `src/domain/humanAttentionRegister.ts` (R10(a)). Same ids,
 * order, text, tiers and evidence; the public exports stay in the parent module.
 */

export const SCREENS_AND_DEVICES_REGISTER_ITEMS = [
      {
        id: 'decision-sweep-campaign-calls',
        title: 'Settle the four sweep campaign calls',
        summary:
          'Conflict-supersede wording, the CSV locale for a lone dot triplet, weight round-trip exactness, and what a permission-less write 403 means each change visible behavior for real records.',
        action:
          'Read the measured evidence and both directions in `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md` and pick a side for each.',
        doneWhen: 'Each of the four calls is recorded in place of its open question.',
        tier: 'soft',
        evidence: [{ path: 'docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md', contains: 'Still open' }],
      },
      {
        id: 'decision-blank-print-six-generations',
        title: 'Say whether a blank write-in sheet keeps six generations',
        summary:
          'A blank write-in pedigree prints on one page at 3, 4, 5 and 6 generations now. At six it prints at 49% portrait and 37% landscape, so the hand-written lines are very small. The modal names the depth and warns, but nothing stops a keeper choosing it.',
        action:
          'Look at a six-generation blank sheet on paper and say whether 6G stays a choice, becomes a choice behind the existing warning, or is dropped.',
        doneWhen:
          'The depths the blank modal offers match your answer, and the reason under the picker says the same thing.',
        tier: 'soft',
        note: 'Raised by the 2026-12-13 blank-print proof; bea’s wire entry of 21:47 that day says the same.',
        evidence: [
          { path: 'src/domain/pedigreeDepthRules.ts', contains: 'PEDIGREE_BLANK_WRITE_IN_GENERATIONS' },
          { path: 'src/components/pedigree/BlankTemplatePrintPreview.tsx', contains: 'generations' },
        ],
      },
      {
        id: 'decision-shows-gc-eligibility-and-copy',
        title: 'Settle what earns Grand Champion status and what the award words mean',
        summary:
          'Typing 3 in Show Legs Won with Shows: 0 and no judge gave “GC Eligible (3/3)” and “100% toward 3-leg GC”; the code checks effectiveLegs >= 3 and collects distinct judges without requiring them. Setting Grand Champion # to GC-20418 with 0 shows and 1 leg gave “Grand Champion #GC-20418 (1 leg)” while E-Legs counted 0 at 3 legs or more, and the GCH award toggle alone is treated as Grand Champion. The seven award codes (BOB, BOS, BIS, GCH, BOV, BOSV, RIS) are never expanded and the intro names only four.',
        action:
          'State the real GC rule (legs, distinct judges, ARBA GC number), whether Show Legs Won or Grand Champion # may create champion status without a show, and the award/certificate wording; then change the rule and copy together.',
        doneWhen: 'The rule is written down, the screens agree on who is GC Eligible, and every award code is named where a keeper reads it.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Shows, awards and legs keeper walk.',
        evidence: [
          { path: 'src/domain/showResults.ts', contains: 'const isEligible = !isGrandChampion && effectiveLegs >= GC_LEG_TARGET;' },
          { path: 'docs/app/admin/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md', contains: 'decision-shows-gc-eligibility-and-copy' },
        ],
      },
      {
        id: 'decision-shows-identity-field-placement',
        title: 'Decide where the ARBA registration and Grand Champion numbers belong in the animal editor',
        summary:
          'The ARBA registration number is identity and survives hidden modules on the profile and in exports, but in the editor it sits inside a collapsed “More details (optional) — genetics, registry numbers and notes” section under the generic label “Registration #”, beside Grand Champion #.',
        action:
          'Say whether registration and Grand Champion numbers belong at the top of the animal editor as identity fields (with ARBA wording) or stay in the optional details section, and confirm the labels.',
        doneWhen: 'The editor placement and labels are agreed and the findings page records the choice.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Shows, awards and legs keeper walk.',
        evidence: [
          { path: 'src/components/herd/AnimalProfileView.tsx', contains: 'Registration / GC' },
          { path: 'docs/app/admin/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md', contains: 'decision-shows-identity-field-placement' },
        ],
      },
      {
        id: 'decision-import-show-fields',
        title: 'Say whether two importer-only show fields can be removed',
        summary:
          'The animal schema, importer merge and backup restore carry `importShowName` and `importShowAward`: two pieces of chart text written before the importer made a ShowEvent. No screen shows them and no CSV, PDF or certificate export writes them. A restored backup keeps both values invisible to the keeper.',
        action:
          'Choose whether to remove both fields from the animal schema, importer merge and backup reader, or to show them on a keeper screen. If you choose removal, say whether restoring an old backup may drop the stored values silently.',
        doneWhen:
          'The schema, importer, backup reader and finding page agree on one answer for both fields.',
        tier: 'soft',
        note: 'Found by the 2026-12-15 animal-field audit; no stored data was deleted.',
        evidence: [
          { path: 'src/domain/models/herdRecords.ts', contains: 'importShowName' },
          { path: 'src/domain/workspaceBackupParsing.ts', contains: 'importShowName' },
        ],
      },
      {
        id: 'decision-save-coalescing-durability',
        title: 'Coalescing queued saves and the fallback mirror',
        summary: 'Batch 11 cut per-save work, but each save still persists and mirrors before reporting; coalescing would widen the tab-kill loss window.',
        action: 'Choose: keep save-before-report durability, or coalesce with a stated loss window.',
        doneWhen: 'Keeper confirms the durability/speed trade for rapid saves.',
        tier: 'soft',
        evidence: [{ path: 'src/storage/webSqliteAdapter.ts', contains: 'mirrorSnapshotCache' }],
      },
      {
        id: 'decision-thumbnail-visibility-budget',
        title: 'Thumbnail budget by visible window vs primary-and-recent',
        summary: 'Batch 11 keeps primary then most-recent previews; true visibility ordering needs the herd screen to report on-screen rows.',
        action: 'Choose: keep primary-and-recent, or fund visible-window thumbnail priority.',
        doneWhen: 'Keeper confirms how previews are rationed on a big herd.',
        tier: 'soft',
        evidence: [{ path: 'src/storage/photoHydration.ts', contains: 'trimThumbnailsToBudget' }],
      },
      {
        id: 'decision-herd-search-copy',
        title: 'Settle the Herd search hint, field list and no-match sentence',
        summary:
          'The search box shows “Name, ID, breed…”, its accessible name is “Search Rabbit by name, Ear Tattoo, breed, variety, or cage”, and it also matches registration number, Grand Champion number and the internal record id. A search with no match says “No rabbit animals match this filter.”, and Clear Search clears the text only, so a pressed chip can keep the list empty after it.',
        action:
          'Decide the visible and accessible wording for the search, whether the extra matched fields are named, and whether the no-match sentence and clear control cover chips too.',
        doneWhen:
          'The hint, the accessible name and the matched fields agree, and the no-match state offers a clear path for every active filter.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Herd screen keeper walk; the missing visible label is already in the 2026-12-15 keyboard pass finding.',
        evidence: [
          { path: 'src/components/HerdScreen.tsx', contains: 'Search ${speciesProfile.name} by name' },
          { path: 'docs/app/admin/KEEPER_WALK_HERD_2026-12-15.md', contains: 'decision-herd-search-copy' },
        ],
      },
      {
        id: 'decision-reports-catalogue-hidden-modules',
        title: 'Decide whether Reports filters the catalogue by hidden modules',
        summary:
          'On the Reports catalogue at 390 and 1280, with `economics`, `crm`, `youth-4h-books`, `youth-ffa-books` and `calendar` hidden, the catalogue still counts and lists Economics & P&L, Meat & Pelt Yield, 4-H / FFA Youth Project Books, Buyer Waitlist, Reservations and the Calendar entries. The hidden youth report opens and says only “No rabbit records matched this report.”, and the Male Report card still says it includes show summaries while show columns are hidden.',
        action:
          'Decide whether Reports filters the 28-report catalogue by module switches or keeps it whole, and reword report descriptions that name hidden data such as the Male Report show summaries.',
        doneWhen:
          'The Reports catalogue and its descriptions agree with the module switches, and the findings page records the policy.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Reports and Economics keeper walk.',
        evidence: [
          { path: 'src/domain/reportCatalog.ts', contains: 'buildReportCatalogForSpecies' },
          {
            path: 'docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md',
            contains: 'Reports catalogue hidden-module policy',
          },
        ],
      },
      {
        id: 'decision-reports-ledger-project-book-field',
        title: 'Decide whether the ledger modal still offers a hidden 4-H / FFA project-book field',
        summary:
          'On Economics → Add Expense / Income at 390, with both youth modules off the ledger entry modal still shows “Link 4-H / FFA Project Book (optional)” with only None in the select. It also lists every saved project book without filtering by `youth-4h-books` or `youth-ffa-books`, so a book from a hidden organization would still be offered.',
        action:
          'Decide whether the modal hides the project-book field when both youth modules are off, and whether its options are filtered by the active youth organization.',
        doneWhen:
          'The ledger entry modal shows only the active youth organizations’ books, or hides the field when neither youth module is on.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Reports and Economics keeper walk.',
        evidence: [
          {
            path: 'src/components/economics/EconomicsModals.tsx',
            contains: 'Link 4-H / FFA Project Book (optional)',
          },
          {
            path: 'docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md',
            contains: 'Ledger modal project-book field',
          },
        ],
      },
      {
        id: 'decision-reports-mileage-export-error-presentation',
        title: 'Decide how a failed Mileage tax export tells the keeper',
        summary:
          'On Economics → Mileage & Tax Log at 390, a failed Export Tax CSV raises the global “Background Task Did Not Finish / Error: … — Open Diagnostics” alert instead of an inline action notice like the ledger and processing exports. `MileageTaxPanel.tsx` does not wrap `downloadMileageTaxCsv` in a local error handler.',
        action:
          'Decide whether the failed export uses the screen’s inline action notice or the diagnostics alert is the documented behavior, and choose the failure copy.',
        doneWhen:
          'A failed Mileage CSV export either shows an inline action notice in wording you chose or the findings page records that the diagnostics alert is accepted.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Reports and Economics keeper walk.',
        evidence: [
          {
            path: 'src/components/MileageTaxPanel.tsx',
            contains: 'downloadMileageTaxCsv = async () =>',
          },
          {
            path: 'docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md',
            contains: 'Mileage export error presentation',
          },
        ],
      },
      {
        id: 'decision-reports-processed-harvest-scheduled-date',
        title: 'Decide how a processed harvest shows its Scheduled date',
        summary:
          'On Economics → Meat & Pelt Yields at 390 and 1280, the Holiday fryer batch saved as Processed with Harvested Dec 12, 2026 also shows Scheduled: Dec 15, 2026 because the scheduled date defaults to today. The harvest data is stored, but the extra line reads like a future appointment.',
        action:
          'Decide whether a processed harvest hides the Scheduled line or the scheduled date default is required or blanked.',
        doneWhen:
          'A processed harvest row no longer shows a later Scheduled date, or the findings page records the chosen data rule.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Reports and Economics keeper walk.',
        evidence: [
          {
            path: 'src/components/economics/ProcessingTab.tsx',
            contains: 'Scheduled: {formatReadableDate(log.scheduledDateIso)}',
          },
          {
            path: 'docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md',
            contains: 'Processed-harvest scheduled date',
          },
        ],
      },
      {
        id: 'decision-reports-hub-card-hidden-module-naming',
        title: 'Decide whether the Rabbit hub card names 4-H while the youth modules are hidden',
        summary:
          'On the Rabbit hub at 390 and 1280, the Economics card still reads “Economics & 4-H Ledger” and counts “0 4-H” while the youth modules are hidden (observed as “Economics & 4-H Ledger · 4 ledger · 1 yield · 0 4-H”).',
        action:
          'Decide whether the hub card’s 4-H word and count are gated on `youth-4h-books` and `youth-ffa-books`.',
        doneWhen: 'The Rabbit hub card names or counts 4-H only when a youth module is on.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Reports and Economics keeper walk.',
        evidence: [
          {
            path: 'src/components/speciesDashboard/SpeciesPulseStrip.tsx',
            contains: 'Economics &amp; 4-H Ledger',
          },
          {
            path: 'docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md',
            contains: 'Hub card hidden-module naming',
          },
        ],
      },
      {
        id: 'decision-reports-empty-copy',
        title: 'Decide the empty sentence Reports shows for each report',
        summary:
          'On Reports → Roster with no animals at 390 and 1280, and on a hidden-module Youth report, the screen says “No rabbit records matched this report.” even when the empty cause is no animals, no data of that report type, or a module that is not enabled.',
        action:
          'Decide whether each report gets its own empty copy or module-aware empty copy instead of the generic sentence.',
        doneWhen:
          'Empty Reports say why they are empty in wording you chose, or the findings page records that the generic sentence is accepted.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Reports and Economics keeper walk.',
        evidence: [
          { path: 'src/domain/reportGenerators.ts', contains: 'built.emptyMessage ||' },
          {
            path: 'docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md',
            contains: 'Empty Reports wording',
          },
        ],
      },
      {
        id: 'decision-reports-projects-tab-youth-wording',
        title: 'Decide the ProjectsTab words when only one youth organization is on',
        summary:
          'On Economics → Projects, with only one youth organization on, ProjectsTab names both organizations in its empty heading (“No 4-H or FFA Project Record Books Yet”) and its button (“New 4-H / FFA Book”).',
        action:
          'Decide whether the empty heading and the button name only the active youth organization.',
        doneWhen:
          'The ProjectsTab heading and button name only the youth organization whose switch is on.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Reports and Economics keeper walk.',
        evidence: [
          {
            path: 'src/components/economics/ProjectsTab.tsx',
            contains: 'No {youthBooksLabel} Project Record Books Yet',
          },
          {
            path: 'docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md',
            contains: 'ProjectsTab one-organisation wording',
          },
        ],
      },
      {
        id: 'decision-offline-outbox-drain-or-stop',
        title: 'Decide what the keeper build does with the offline outbox',
        summary:
          'In the keeper build the outbox is a local change log, not an automatic send queue: p2p-sync and cloud-sync are hidden and the Sync panel is stubbed out, so no drain transport is reachable and Cloud App-Folder Sync stays disabled by default. Queued offline operations stay in IndexedDB pedigree_sync_v1.sync_outbox after the network returns and the switch is turned off.',
        action:
          'Kim’s leaning: the keeper should get settings rather than a hard stop, possibly more than one: one to turn the outbox on or off, and one to see and clear it, each with good description text in keeper words. Default to pruning entries after 30 days, which the keeper can change, because of memory, with a line that older devices have less room. Give two gentle timed notices when offline a long while, and a third by situation if storage pressure or failed saves appear; all are easy to dismiss and never block, and the third offers fixes and encourages a real backup. The warning must say it is not data loss yet. A purge keeps the phone’s data, but the keeper needs a fresh cloud backup next time. The phone must track how likely stale data is to overwrite current data. This area needs aggressive testing from many angles. The defects QUEUE-STALE-1, QUEUE-STALE-2 and QUEUE-UI-3 are recorded and no code changed.',
        doneWhen:
          'The leaning is recorded and built: the keeper has outbox settings, the gentle notices, the honest warnings and fresh-backup reminder, stale-data overwrite tracking, and aggressive testing, or the answer says otherwise.',
        tier: 'hard',
        note: 'Kim’s leaning is on the ideas page ideas/keeper-outbox-design-2026-12-17.md in the AskKim/buffy repo (commit b93e9f718).',
        evidence: [
          {
            path: 'docs/app/admin/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md',
            contains: 'all 16 outbox operations queued by 8 offline items stayed in IndexedDB',
          },
          {
            path: 'docs/app/admin/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md',
            contains: 'QUEUE-UI-3',
          },
        ],
      },
      {
        id: 'decision-offline-switch-stops-updates',
        title: 'Decide whether Manual App Offline Mode stops app updates or amends its promise',
        summary:
          'With the switch on and build B deployed, a reload at `/settings/` updated the app from build A to build B and auto-reloaded it, and a stale-shell 404 on Developer forced a `?fresh=` reload from build B to build C, with the switch still on. With the switch off the app updated exactly once. The switch still holds the focus check and the manual update button.',
        action:
          'Say whether the switch should stop the app updating and reloading on a new build (gate the service worker and reload paths), or whether its on-screen promise should say that an update can still arrive. The two defect ids OFFLINE-BUILD-UPDATE-ON-1 and OFFLINE-STALE-FRESH-RELOAD-ON-1 are recorded and no code changed.',
        doneWhen:
          'The answer is recorded, and either the switch gates updates and reloads or the on-screen promise says that an update can still arrive.',
        tier: 'hard',
        evidence: [
          {
            path: 'docs/app/admin/OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md',
            contains: 'the done condition is NOT met on the reload path',
          },
          {
            path: 'docs/app/admin/OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md',
            contains: 'OFFLINE-STALE-FRESH-RELOAD-ON-1',
          },
        ],
      },
      {
        id: 'device-real-device-smoke',
        title: 'Real-device smoke, offline reload and print',
        summary:
          'Touch sizing, airplane-mode reload and PDF pagination are exactly the things a desktop preview cannot catch. Absorbs HUM-3 and the PREFLIGHT-WARTS-2026-12-25 R9 device checks; only a real phone can answer them.',
        action:
          'Install on a phone, use the main screens in airplane mode after one online load, export and re-import a backup, then print a pedigree to PDF. Record each R9 device check result in the human queue row.',
        doneWhen: 'Offline load works, the backup round-trips cleanly, the PDF is readable with nothing cut off, the buttons are comfortable, and every R9 device check is recorded.',
        tier: 'soft',
        note: 'Absorbs HUM-3 and PREFLIGHT-WARTS-2026-12-25 R9; owner row per Bo’s 2026-12-25 decisions.',
        evidence: [{ path: 'prompts/preflight/uni/human-review-needed.md', contains: 'Airplane Mode' }],
      },
      {
        id: 'device-apk-upgrade',
        title: 'Install the newest APK on the Galaxy A16 over the previous version',
        summary:
          'An upgrade that conflicts or wipes local data is worse than a missing feature, and only an installed build can show it. Admin → Installer builds shows the newest successful Android APK on `main` and says plainly whether it is fresh or stale.',
        action:
          'On the Galaxy A16, open Admin → Installer builds, download the newest APK whose row says Fresh, install it over the old one, force-close it, reopen it, and check that local data persists and that external and mail links leave the app cleanly.',
        doneWhen: 'The install succeeds over the old version and every record is still there.',
        tier: 'soft',
        evidence: [
          { path: 'prompts/preflight/uni/human-review-needed.md', contains: 'Install And Smoke-Test' },
          {
            path: 'src/components/AdminInstallerBuildsPage.tsx',
            contains: 'The newest successful Android APK and Windows installer builds on',
          },
          {
            path: 'src/components/__tests__/adminInstallerBuildsPage.render.test.tsx',
            contains: 'shows both fresh builds with run commit, build date, artifacts, expiry and live links',
          },
        ],
      },
      {
        id: 'device-galaxy-site-data-clear',
        title: 'Clear site data on the Galaxy A16 and check what survives',
        summary:
          'A real Chrome-on-Android site-data clear has not been reproduced on the Galaxy A16. The release walk did not prove it, and the app promises recovery after the browser clears its storage: the prior-use marker outlives cleared site data and an exported backup should restore the herd.',
        action:
          'On the Galaxy A16 in Chrome, make a small test workspace and export a backup. In Chrome settings, clear site data for the app, reopen it, and record what the app shows. Check whether it names the cleared storage, whether any records or the marker remain, and whether importing the exported ZIP or JSON restores the records.',
        doneWhen:
          'The Galaxy A16 result is recorded: what the cleared app showed, what survived, and whether the exported backup restored the workspace.',
        tier: 'soft',
        note:
          'Raised by Casey’s task list in `AskKim/buffy` `agent/per-assistant/casey/tasks.md` via Kim. The 2026-12-15 and 2026-12-16 release walks say a real Chrome-on-Android Clear site data was not proved. Not in the files: no Galaxy A16 site-data result page is in this tree.',
        evidence: [
          {
            path: 'src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md',
            contains: 'Samsung Galaxy A16 with Chrome and Firefox for Android',
          },
          {
            path: 'src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md',
            contains: 'wipe site storage, reload offline and re-import the backup',
          },
          {
            path: 'src/components/WipedStorageRecoveryModal.tsx',
            contains: 'The prior-use marker outlives cleared site data',
          },
        ],
      },
      {
        id: 'device-windows-exe-run',
        title: 'Finish the real Windows checks on the Windows shell',
        summary:
          'Kim reported the real Windows 11 Phase 1 shell testing is done. The Phase 2 extras (start minimized, Jump List, `.json` file associations, drag-and-drop import, local backups, Open Backups/Logs Folder) are built on Linux and have only static and pure-std Rust checks; they still need one real Windows run.',
        action:
          'On Windows 11, install the NSIS `.exe` or open the portable zip built from current main. Check start minimized, both Jump List tasks, opening a `.json` file, drag-and-drop import, a scheduled and an on-exit backup, Open Backups/Logs Folder, and one A4 print preview. Then work through the real-Windows updater checklist in `desktop-wrapper/UPDATER_RELEASE.md` and record each result.',
        doneWhen:
          'Kim reports the Phase 2 Windows checks and the updater checklist passed, and the results are recorded in the state page.',
        tier: 'soft',
        note:
          'The Phase 2 state page is `docs/agent/state/windows-shell-phase2-2026-12-21.md`; the open checklists stay in `desktop-wrapper/README.md` and `desktop-wrapper/UPDATER_RELEASE.md`.',
        evidence: [
          {
            path: 'docs/agent/state/windows-shell-phase2-2026-12-21.md',
            contains: 'The owner reported the real Windows 11 Phase 1 testing is done',
          },
          {
            path: 'docs/agent/state/windows-shell-phase2-2026-12-21.md',
            contains: 'The real Windows checks for these extras still need a',
          },
          {
            path: 'desktop-wrapper/README.md',
            contains: 'still open and must be recorded on a real Windows machine',
          },
          {
            path: 'desktop-wrapper/UPDATER_RELEASE.md',
            contains: 'Kim has done real Windows runs of the shell, and more are coming',
          },
        ],
      },
      {
        id: 'device-breed-filter-phone-check',
        title: 'Check the No breed filter on your phone',
        summary:
          'HERD-NOBREED-FILTER-1 added a `No breed (N)` option with its Active count to the Herd breed filter, and the automated test passes. The phone test list lives outside this repo, so the real-device check still waits on Kim.',
        action:
          'On the phone, open the Herd screen, open the breed filter and confirm that `No breed (N)` shows the right count, picks only the animals with no breed, and closes cleanly.',
        doneWhen:
          'Kim says the No breed option shows the right count and lists only the no-breed animals on her phone.',
        tier: 'soft',
        note:
          'HERD-NOBREED-FILTER-1 landed on 2026-12-18; the phone test list is in `AskKim/buffy` `agent/PHONE_TEST_LIST.md` and is not in this repo.',
        evidence: [
          { path: 'src/components/herd/useHerdViewData.ts', contains: 'No breed (${noBreedCount})' },
          {
            path: 'src/components/__tests__/herdRegistry.render.test.tsx',
            contains: 'HERD-NOBREED-FILTER-1: adds a No breed option',
          },
        ],
      },
      {
        id: 'proof-ios-iphone-15',
        title: 'Run the iPhone 15 checks on the dev site',
        summary:
          'Apple treats a website in a browser tab differently from a site on the Home Screen, and only a real iPhone shows which tier the memory guess lands on and whether records survive the week. No agent has an Apple device in hand.',
        action:
          'On the iPhone 15, in this order: (1) open `https://askkim.github.io/A3-5/` in Safari, read the device line on the capability card and report it — the memory part should be empty, because Apple does not report it; (2) add the site to the Home Screen, use it, leave it a week and then check the records are still there, which is the only honest test of Apple’s seven-day rule; (3) import the friend’s Herd Boss goat bundle and report what the import says it read, linked, parked and could not read.',
        doneWhen:
          'All three are reported: the device line, the records still present after a week on the Home Screen, and the import’s read, linked, parked and unreadable counts.',
        tier: 'soft',
        note:
          'Asked for on 2026-12-12 20:38, in your words: "add it to my tasks, I\'m not with it in hand tonight".',
        evidence: [
          {
            path: 'docs/agent/rules/OLD_DEVICE_AND_BROWSER_FLOOR.md',
            contains: 'added to the Home Screen is exempt',
          },
          {
            path: 'docs/agent/rules/IOS_STORAGE_ROUTING.md',
            contains: 'added to the Home Screen is exempt from the seven-day rule',
          },
        ],
      },
      {
        id: 'device-webkit-select-keyboard-recheck',
        title: 'Recheck WebKit selects and the on-screen keyboard on real devices',
        summary:
          'A desktop WebKit walk showed pale native selects with faint text, and `interactive-widget=resizes-content` gave a console warning and is ignored by Safari. The 2026-12-16 ruling left a real-device recheck for both, and Playwright WebKit is not a real Safari or iPhone result.',
        action:
          'On real Safari on macOS or the iPhone 15, check whether the native selects and their values in dark mode are readable. On the iPhone 15 and on Android Chrome, focus a field near the bottom of a long form and check that it stays visible when the on-screen keyboard opens. Record what you see; if something is wrong, bring the wording or fix to Bea.',
        doneWhen:
          'Both checks are recorded on real Safari or the iPhone 15 and on Android Chrome and iPhone Safari, with any new wording or fix handed to Bea.',
        tier: 'soft',
        note:
          'Raised by Casey’s task list in `AskKim/buffy` `agent/per-assistant/casey/tasks.md` via Kim. The 2026-12-16 finding is archived in `AskKim/buffy` `agent/archive/findings/WEBKIT_SELECT_AND_VIEWPORT_2026-12-16.md`; a 2026-12-18 state page placed it in a plan row. Not in the files: the finding page itself is outside this repo.',
        evidence: [
          {
            path: 'src/App.tsx',
            contains: 'Safari ignores `interactive-widget=resizes-content`',
          },
          {
            path: 'packages/engine/src/utils/useKeyboardInset.ts',
            contains: 'Safari ignores that meta: the layout viewport keeps its full height',
          },
        ],
      },
      {
        id: 'device-share-sheet',
        title: 'Prove the share-sheet hand-off',
        summary:
          'When another app sends a file to Pedigree, the installed app must catch it once, import it once, and not import it again after a reload.',
        action:
          'On a deployed build, send a file from another app, confirm it lands in the inbox and imports once, then reload and confirm it does not re-import.',
        doneWhen: 'One send produces exactly one import, and the service-worker update needs no second reload.',
        tier: 'soft',
        evidence: [{ path: 'src/sw.ts', contains: 'shareTargetInbox' }],
      },
      {
        id: 'device-calendar-final-check',
        title: 'Import your full 469-event calendar on your own device',
        summary:
          'The calendar-import work landed as CAL-BRED-DUE-1 at merge `7e4106c74`, but the full 469-event bunnies calendar was only checked on a 24-event excerpt. You still need to turn on “My calendar titles have no species code” in Settings and pick a fallback species (Rabbit was used), pick animals from your herd for rows with a `?` parent, and import the full calendar with a wider date window.',
        action:
          'Turn on “My calendar titles have no species code” in Settings and pick the fallback species. In the calendar import, pick herd animals for any row with a `?` parent, widen the date window, and import the full 469-event bunnies calendar.',
        doneWhen: 'You say the full calendar imported as expected, or report what went wrong.',
        tier: 'soft',
        note: 'CAL-BRED-DUE-1 landed at merge `7e4106c74`; the state page and findings page dated 2026-12-17 hold the proof and what waits.',
        evidence: [
          {
            path: 'docs/app/admin/calendar-import-bred-due-2026-12-17.md',
            contains: 'My calendar titles have no species code',
          },
          {
            path: 'docs/app/admin/CALENDAR_BRED_DUE_2026-12-17.md',
            contains: 'a Kim-side import of the full `.ics` is the final check',
          },
        ],
      },
      {
        id: 'decision-tasks-breeding-hidden',
        title: 'Decide what Tasks shows when the breeding module is hidden',
        summary:
          'With the breeding module hidden, Home → Week Ahead hides tasks linked to a breeding, but the Tasks screen still lists them. The row stays usable, so the two screens disagree about the same task.',
        action:
          'Choose whether Tasks keeps breeding-linked tasks, hides them as Week Ahead does, or marks each row Breeding is hidden.',
        doneWhen:
          'Tasks and Home agree on whether a breeding-linked task shows while breeding is hidden, in the way you chose.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 Tasks screen keeper walk (WALK-TASKS-1).',
        evidence: [
          { path: 'src/components/home/HomeWeekAheadAgenda.tsx', contains: '!task.linkedBreedingId' },
          {
            path: 'src/components/TasksScreen.tsx',
            contains: 'linkedBreedingId: editingTask.linkedBreedingId',
          },
        ],
      },
      {
        id: 'decision-tasks-desktop-control-size',
        title: 'Decide the control size on the Tasks screen with a mouse',
        summary:
          'The 44 px touch floor comes from the hover-none rule in src/index.css. With a mouse at 1280, the row tick, Edit and Delete controls are 32 × 32 px and the toolbar controls are 36 px high.',
        action:
          'Choose whether the desktop mouse size stays as is or rises to 44 px for touch laptops.',
        doneWhen:
          'The Tasks screen meets the control size you chose with a mouse, and the findings page records it.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 Tasks screen keeper walk (WALK-TASKS-1).',
        evidence: [
          { path: 'src/index.css', contains: '@media (hover: none)' },
          { path: 'src/components/TasksScreen.tsx', contains: 'min-h-11 min-w-11' },
        ],
      },
      {
        id: 'decision-tasks-open-filter-empty-copy',
        title: 'Decide the empty sentence when every task is done',
        summary:
          'The Open filter shows No tasks yet — press Add Task above to add one. even when tasks exist and are all ticked off under Done.',
        action:
          'Choose whether that sentence changes when the list is empty only because every task is done.',
        doneWhen:
          'The Open filter says why it is empty in wording you chose, or the findings page records that the sentence is accepted.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 Tasks screen keeper walk (WALK-TASKS-1).',
        evidence: [
          {
            path: 'src/components/TasksScreen.tsx',
            contains: "'No tasks yet — press Add Task above to add one.'",
          },
        ],
      },
      {
        id: 'decision-tasks-delete-notice',
        title: 'Decide whether deleting a task shows a notice',
        summary:
          'After Yes, delete the row disappears and the header count drops, but there is no Deleted … notice. The row and count change is the only result.',
        action:
          'Choose whether to add a Deleted … notice after Yes, delete or leave the result as it is.',
        doneWhen:
          'The delete result shows the notice you chose, or the findings page records that no notice is wanted.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 Tasks screen keeper walk (WALK-TASKS-1).',
        evidence: [
          { path: 'src/components/TasksScreen.tsx', contains: 'onDeleteTask(task.id);' },
        ],
      },
      {
        id: 'decision-animal-empty-parent-wording',
        title: 'Choose the wording for an empty parent line',
        summary:
          'The empty parent line says use Edit Details or Pedigree, but the record’s own edit button reads Edit.',
        action:
          'Choose the words the empty parent line uses so it names the button the keeper can press.',
        doneWhen: 'The empty parent line and the record button use wording you chose.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 animal page keeper walk (WALK-ANIMAL-1).',
        evidence: [
          {
            path: 'src/components/herd/AnimalProfileView.tsx',
            contains: 'One parent is missing — use Edit Details or Pedigree to add or link one.',
          },
        ],
      },
      {
        id: 'decision-breeding-litter-live-count',
        title: 'Decide what Born and live count mean on a litter',
        summary:
          'The litter outcome dialog treats Born as total born before stillbirths: Born 5, Stillborn 2 creates 3 kit records. The Breeding ledger and calendar then show 5 live / 2 stillborn while the same record holds 3 kits, and growth analytics reads liveCount as already live-born.',
        action:
          'Choose which number is live-born in a saved litter and which is total born, then align the dialog label, ledger, calendar, certificate and analytics to it.',
        doneWhen:
          'One litter with stillborn kits shows the same live count in the outcome dialog, ledger, calendar and analytics, and the findings page records it.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 Breeding screen keeper walk (WALK-BREEDING-1).',
        evidence: [
          {
            path: 'src/domain/litterKitCount.ts',
            contains: 'countValue(bornCount) - countValue(stillbornCount)',
          },
          {
            path: 'src/components/breeding/BreedingLedgerSection.tsx',
            contains: '${b.liveCount} live / ${b.stillbornCount} stillborn',
          },
          { path: 'src/domain/growthAnalytics.ts', contains: 'liveCount / totalBorn' },
        ],
      },
      {
        id: 'decision-breeding-second-open-pairing',
        title: 'Decide whether a doe already in an open pairing gets a warning',
        summary:
          'A second pairing for a doe that already has an open Bred pairing saves with no warning. Ivy × Firestorm (bred Dec 2, 2026) and Ivy × Regent (bred Dec 22, 2026) both saved as open Bred pairings with no warning.',
        action:
          'Choose whether a second open pairing for the same doe warns, blocks, or stays allowed as a back-to-back breeding.',
        doneWhen:
          'A second open pairing for the same doe behaves the way you chose, and the findings page records it.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 breeding and litter read-back walk (LITTER-1).',
        evidence: [
          {
            path: 'src/hooks/workspaceStore/logBreedingActionLazy.ts',
            contains: 'saveBreedingWithTasks',
          },
        ],
      },
      {
        id: 'decision-breeding-delete-litter-kits',
        title: 'Decide what happens to kit animal records when a litter is deleted',
        summary:
          'Deleting a pairing with a recorded litter removes the breeding record and its linked tasks, while the 3 kit animal records stay in the herd. The delete prompt says Its linked post-birth tasks are removed too and does not mention the 3 kit animal records, which stay in the herd.',
        action:
          'Choose whether deleting a litter keeps the kit animal records, removes them, or says in the prompt that they stay.',
        doneWhen:
          'Deleting a litter with kit records does what you chose and the prompt says it, or the findings page records that the prompt stays as it is.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 breeding and litter read-back walk (LITTER-1).',
        evidence: [
          {
            path: 'src/components/breeding/BreedingLedgerSection.tsx',
            contains: 'Its linked post-birth tasks are removed too.',
          },
          {
            path: 'src/hooks/workspaceStore/useBreeding.ts',
            contains: 'await deps.adapter.deleteBreeding(id);',
          },
        ],
      },
      {
        id: 'decision-animal-no-copy-banner',
        title: 'Choose where the no-backup banner sits on an animal page',
        summary:
          'The No copy saved off this device yet banner above an animal record pushes the animal name down to y 424 at 390 wide when no backup copy is saved.',
        action:
          'Choose where the banner sits or how much room it takes so the animal name stays in the first screen.',
        doneWhen:
          'The animal page places the banner as you chose at 390 wide, or the findings page records that it stays.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 animal page keeper walk (WALK-ANIMAL-1).',
        evidence: [
          { path: 'src/App.tsx', contains: '{store.backupStatus.headline}' },
          { path: 'src/domain/backupStatus.ts', contains: 'No copy saved off this device yet' },
        ],
      },
      {
        id: 'decision-animal-h1-heading',
        title: 'Choose the heading shape on an animal page',
        summary:
          'The page’s only h1 is the screen-reader-only route title Herd, while the animal’s name is an h2.',
        action:
          'Choose whether the animal name becomes the page h1 with Herd as a section heading, or the heading order stays as it is.',
        doneWhen:
          'The animal page heading order matches the shape you chose, and the findings page records it.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 animal page keeper walk (WALK-ANIMAL-1).',
        evidence: [
          { path: 'src/components/RouteHeading.tsx', contains: 'className="sr-only"' },
          {
            path: 'src/components/herd/AnimalProfileView.tsx',
            contains: 'detailHeadingRef',
          },
        ],
      },
      {
        id: 'decision-dashboard-kindlings-active-count',
        title: 'Decide what the Kindlings active count means',
        summary:
          'The Dashboard reads `Kindlings 2 active` while the Breeding ledger shows 3 records. The strip counts the Bred pairing and the already-kindled litter, and the ledger opens on All Statuses.',
        action:
          'Choose whether a kindled litter still counts as active, whether the label says how many are still due, or whether the Breeding screen opens filtered to active pairings.',
        doneWhen:
          'The Dashboard Kindlings count and the Breeding ledger agree in the way you chose.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 Dashboard hub keeper walk (WALK-DASHBOARD-1).',
        evidence: [
          {
            path: 'src/components/speciesDashboard/SpeciesPulseStrip.tsx',
            contains: '{activeGestations.length} active',
          },
        ],
      },
      {
        id: 'decision-dashboard-task-filter-remember',
        title: 'Decide whether the Dashboard remembers the Tasks Open / Done choice',
        summary:
          'The Dashboard Tasks card resets to Open (5) and scrolls back to the top after a door is opened and the keeper comes back. No record is lost.',
        action:
          'Choose whether the Dashboard remembers the Tasks Open / Done choice on return.',
        doneWhen:
          'The Dashboard keeps the Tasks choice on return, or the findings page records that it should reset.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 Dashboard hub keeper walk (WALK-DASHBOARD-1).',
        evidence: [
          {
            path: 'src/components/speciesDashboard/useSpeciesDashboardFormState.ts',
            contains: "useState<'open' | 'completed'>('open')",
          },
        ],
      },
      {
        id: 'decision-dashboard-pedigree-calendar-doors',
        title: 'Decide whether the Dashboard carries Pedigree or Calendar doors',
        summary:
          'The Dashboard has no Pedigree or Calendar card. Pedigree opens from the shared nav, and the Calendar module is hidden in the keeper build with no door.',
        action:
          'Choose whether the Dashboard hub adds a Pedigree door, a Calendar door when that module is on, or neither.',
        doneWhen: 'The Dashboard doors match your choice, and the findings page records it.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 Dashboard hub keeper walk (WALK-DASHBOARD-1).',
        evidence: [
          {
            path: 'docs/agent/state/MODULE_KEEP_OFF.md',
            contains: 'It also has no door in the app',
          },
        ],
      },
      {
        id: 'hold-native-backup-vault-plaintext',
        title: 'Decide the Android backup vault plaintext risk',
        summary:
          '`NativeBackupVault.kt` copies backups into the app sandbox as plaintext, readable on a rooted device.',
        action: 'Choose encryption at rest, or record the accepted risk and warning in `docs/THREAT_MODEL.md` §10.',
        doneWhen: 'The vault encrypts at rest, or the risk is recorded and warned.',
        tier: 'soft',
        evidence: [
          {
            path: 'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/NativeBackupVault.kt',
            contains: 'SECURITY NOTE: snapshots are stored as plaintext files',
          },
        ],
      },
      {
        id: 'hold-ios-host-wrapper-code',
        title: 'Decide whether to build the iOS host wrapper code',
        summary: 'The Apple wrapper is a blueprint only; no Swift host code exists yet, so iOS host findings wait on the wrapper.',
        action: 'Say yes to build the Swift/WKWebView host, or park the wrapper as a blueprint.',
        doneWhen: 'The iOS host wrapper exists and meets the Apple contracts, or stays parked.',
        tier: 'soft',
        evidence: [{ path: 'apple-wrapper/README.md', contains: 'No Swift host implementation exists in this repo yet' }],
      },
      {
        id: 'decision-photo-viewer-caption-header',
        title: 'Decide the photo viewer header at phone width',
        summary:
          'At 390 the photo viewer header clips a long caption with `truncate` and hides the whole `(2/2 · 1280×900 · 43.7 KB)` position and size run (measured 655 px in a 318 px box). At 1280 the full line fits.',
        action:
          'Choose the phone header layout: wrap the caption, or move the photo position and size to their own line.',
        doneWhen:
          'The viewer header shows the full caption and the position and size at 390, and the findings page records it.',
        tier: 'soft',
        note: 'Raised by the 2026-12-26 photo viewer keeper walk, row 4.',
        evidence: [
          { path: 'src/components/AnimalPhotoGallery.tsx', contains: 'className="truncate"' },
        ],
      },
      {
        id: 'decision-photo-cover-or-primary-word',
        title: 'Choose one keeper word for Cover and Primary',
        summary:
          'One photo flag has two names on one card: the active photo badge and button say `Cover Photo` / `Set as Cover`, while the prompt, thumbnail label and checkbox say `Primary Photo`, `Primary ★`, `Set Primary` and `Primary`. Both words show together at 390 and 1280.',
        action:
          'Choose the one keeper word for this setting across the gallery and the printed-pedigree checkbox.',
        doneWhen:
          'The gallery badge, button, prompt, thumbnail label and checkbox use the word you chose, and the findings page records it.',
        tier: 'soft',
        note: 'Raised by the 2026-12-26 photo viewer keeper walk, row 5.',
        evidence: [
          { path: 'src/components/AnimalPhotoGallery.tsx', contains: 'Set as Cover' },
        ],
      },
] as const;
