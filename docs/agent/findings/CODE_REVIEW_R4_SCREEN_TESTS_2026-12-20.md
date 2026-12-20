SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Code review: screen tests (R4 screen-tests), 2026-12-20

**Last-Edited Timestamp:** 2026-12-20

## PART 1 — FOR HUMANS

Read-only review of every test file under `src/components` and `src/screens` on fresh `origin/main` `ac46a1d01` (2026-12-20). `src/screens` does not exist; all **251 files** sit under `src/components` (including `breeding/`, `dev/` and `herd/`). The suite declares **2,853** `it`/`test` calls; the per-file rows below total **2,872 runtime cases** because a few looped tests expand into more cases than they declare. This round proves which tests earn nothing; no test or source file was changed.

### Counts at the top

| Decision | Files | Tests in those files (table rows) |
| --- | ---: | ---: |
| 1 Earns its place | 228 | 2,789 |
| 2 Earns nothing | 23 | 83 |
| 3 Broken or blind | 0 | 0 |
| **All files** | **251** | **2,872** |

**Whole-file leftovers:** 23 files hold only type 2 or type 3 tests and can go whole, saving **83 tests**. Type 3 tests: **0** — a global scan found no `.skip`, `.only` or `.todo` tests, no inline or file snapshots, and no constant-true assertions. No file is mixed type 2 + 3 without a type-1 test, so every leftover file is type 2.

**Classification rule:** a file is **1 Earns its place** when at least one test would fail if the behavior it covers broke; **2 Earns nothing** when every test only repeats another test, asserts visible output/style/constant data, or checks a mock callback; **3 Broken or blind** when no test earns its place and at least one test passes no matter what the code says, is skipped, or reads a snapshot nobody reads. A file is deletable whole only when every test in it is type 2 or type 3. A file kept as type 1 can still hold a weak row; those are not deletion candidates this round.

## PART 2 — FOR AI / DEVELOPERS

### Method

- Fresh branch from `origin/main` `ac46a1d01`; all test files under `src/components` and `src/screens` collected; `src/screens` is absent.
- Counts from `grep -E '^\s*(it|test)(\.(skip|only|todo|concurrent))?\\('` = 2,853 declarations. Global scans for `.skip`/`.only`/`.todo`, snapshots (`toMatchSnapshot`, `toMatchInlineSnapshot`, `__snapshots__`), `expect(true)` and no-expect tests found no type 3 candidate; early-return guards were checked and are unreachable only after a prior assertion or run on a hidden route today.
- Six chunk reviews covered 43, 40, 42, 43, 42 and 41 files; the last chunk was reviewed directly. Type 2 proofs name a representative test, its line, and the lines that show the assertion. Type 2 files were also checked for duplicate coverage (for example the judge tab/modal files repeat assertions already made by `judgeNotebook.render.test.tsx` and `judgeNotebookScreenFlows.render.test.tsx`).

### Group 1 — Earns its place (228 files, 2,789 tests)

| File | Tests | What it protects |
| --- | ---: | --- |
| `src/components/__tests__/CalendarIntegrationModals.render.test.tsx` | 6 | Protects the Google Calendar confirm dialog: hides without dated tasks, wires offline .ICS, cancel and confirm handlers, and disables controls while busy. |
| `src/components/__tests__/CloudAppFolderSyncPanel.test.tsx` | 10 | Protects opt-in cloud folder sync: token validation, offline/PKCE failures, on-demand sync report, circuit-breaker reset/dismiss and honest failed-sync report. |
| `src/components/__tests__/DevelopmentErrorBoundary.render.test.tsx` | 8 | Protects crash handling: child fault trap, route-chunk refresh handoff, retry recovery, stack toggle/exit and crash-log export/failure reporting. |
| `src/components/__tests__/DeviceCapabilityCard.test.tsx` | 16 | Protects the low-memory preset apply callback, dismissed/reopen state, plain tier wording and storage/backup limits on the device card. |
| `src/components/__tests__/DialogShell.test.tsx` | 6 | Protects dialog shell behavior: backdrop-only dismiss, accessible-name priority, tabIndex omission and focus-ref handoff. |
| `src/components/__tests__/HelpDocumentationModal.test.tsx` | 10 | Protects help modal close button/backdrop dismissal and the guides list (8 of 10 tests only assert static guide-data strings). |
| `src/components/__tests__/aboutModal.render.test.tsx` | 11 | Protects module-gated doors, backdrop-only close, quick-link action wiring and release-link bridge/browser fallback. |
| `src/components/__tests__/actionNotice.render.test.tsx` | 3 | Protects action-notice timing: minimum readable time pauses on scroll/busy, resumes, and a real error stays until dismissed. |
| `src/components/__tests__/activeSpeciesSwitcher.render.test.tsx` | 4 | Protects species change and hub-option callbacks and route gating (hidden in Admin and species-free screens). |
| `src/components/__tests__/adminBackupNow.render.test.tsx` | 2 | Protects offline Back Up Now saving a valid backup from a non-empty herd and the plain error when the workspace is not ready. |
| `src/components/__tests__/adminBuildStamp.render.test.tsx` | 17 | Protects build/version display, update detection and reload/cache clearing, Windows shell update states and dev-server wording. |
| `src/components/__tests__/adminBuildStamp.updateCheck.test.tsx` | 20 | Protects update-check clock-skew, offline/manual-offline/stall handling and blocked/hung reload fallbacks. |
| `src/components/__tests__/adminClusterIcons.test.ts` | 1 | Guards the Admin cluster from adding a lucide icon no other source loads, protecting the dev-preview boot bundle budget. |
| `src/components/__tests__/adminInstallerBuildsPage.render.test.tsx` | 10 | Protects installer build freshness/staleness, offline/rate-limit/stall states, retry and back navigation. |
| `src/components/__tests__/adminInstallerBuildsQuickAddPack.test.tsx` | 1 | Protects downloading the installer quick-add pack once and writing it to the device cache. |
| `src/components/__tests__/adminQuickAdd.render.test.tsx` | 7 | Protects Quick Add visibility, custom-count validation, singular/plural label and qadd-only add/clear behavior; the width-loop test runs twice (7 declarations, 8 cases). |
| `src/components/__tests__/adminRescueBackupNow.render.test.tsx` | 2 | Protects rescue Back Up Now offline backup and inclusion of the Admin rescue chunk in the precache. |
| `src/components/__tests__/adminScreen.render.test.tsx` | 11 | Protects Admin screen navigation: opening each tool/page in place, back to Admin/Settings, pre-release sweep, attention register and expectations page. |
| `src/components/__tests__/adminWorkflowsScreen.render.test.tsx` | 5 | Protects workflow list/grouping, info dialog open/close, hash-opened/unknown workflow and back navigation. |
| `src/components/__tests__/animalEditor.deep.render.test.tsx` | 25 | Protects editor status transitions, listing/identity, GC validation, sex/ear/pen/cage/delete guards, cross-tab edits and module gates. |
| `src/components/__tests__/animalEditor.render.test.tsx` | 8 | Protects animal save/cancel/discard guard, forced-sex create, footer/scroll cue and Add-form focus. |
| `src/components/__tests__/animalEditorBlankBreed.render.test.tsx` | 4 | Protects the blank breed+variety save warning on Add/Edit and the Go Back/Save Anyway choice. |
| `src/components/__tests__/animalEditorBreedDefault.render.test.tsx` | 5 | Protects empty Breed default, typed breed saving and the variety warning on Add. |
| `src/components/__tests__/animalEditorForm.test.tsx` | 4 | Protects editor form state: seeding from animal/species defaults, isolated field setters and stable setters. |
| `src/components/__tests__/animalEditorGeneticsSection.render.test.tsx` | 6 | Protects genetics display, allele setter, preset modifiers, clearance proof updates and custom-species text fallback. |
| `src/components/__tests__/animalEditorGeneticsSection.states.render.test.tsx` | 9 | Protects genetics states: X-linked/codominant/custom species, rejected tokens, presets, builder clear, carrier comboboxes and clearance defaults. |
| `src/components/__tests__/animalEditorModal.render.test.tsx` | 30 | Protects editor modal accessible names, weight-unit parsing/saving, breed/photo staging, save-failure recovery, genetics presets and withdrawal hold. |
| `src/components/__tests__/animalEditorModalRefusals.render.test.tsx` | 28 | Protects editor refusals/conflicts: name/birth-date checks, sex/offspring guard, delete choices, concurrent edits, offload prompts, tattoo collision and cull hold. |
| `src/components/__tests__/animalEditorSpeciesFields.render.test.tsx` | 14 | Protects ARBA/mutt breed lists, variety/Broken warning, breed-picker open/close, keyboard, filtering and viewport positioning. |
| `src/components/__tests__/animalPhotoGalleryBacklog.render.test.tsx` | 21 | Protects gallery edge behavior: inspect requests, upload/caption/primary/delete failures, focus return, lightbox and late hydration. |
| `src/components/__tests__/animalPhotoGalleryEdges.render.test.tsx` | 23 | Protects gallery guards/writes: duplicate/oversize/non-image refusal, primary prompt, caption/delete/promote saves, viewer keys and decoded-photo cap/release. |
| `src/components/__tests__/animalPhotoGalleryHydrationFailure.render.test.tsx` | 1 | Protects reporting a failed full-size photo hydration with a visible message and diagnostic instead of a blank frame. |
| `src/components/__tests__/animalProfileView.render.test.tsx` | 49 | Protects profile counts, age warnings, actions/banners, lineage sentences, shows/genetics panels, breeding entry and module-gated controls. |
| `src/components/__tests__/backupExportSurfaces.render.test.tsx` | 19 | Protects import/export workspace switching, CSV export download, module gating, backup status and diagnostics repair entry points. |
| `src/components/__tests__/backupSavedSentence.test.ts` | 5 | Protects BIND-1 saved-line wording: binder files appear only when binder export is on, with singular/plural counts. |
| `src/components/__tests__/benchQuickAddModal.render.test.tsx` | 16 | Protects Bench quick-add save/dedupe, validation, parent lists, breed picker, reset and weight-unit session memory. |
| `src/components/__tests__/benchScreenFlows.render.test.tsx` | 32 | Protects Bench queue/filters/breed bar, entry commit/save/weight/BCS/cage rules, navigation, placed save notice and refusal handling. |
| `src/components/__tests__/bootLogPanel.render.test.tsx` | 2 | Protects BootLogPanel copying the full newest-first log text through the clipboard and listing entries in full on screen. |
| `src/components/__tests__/breedPicker.test.tsx` | 3 | Protects breed-picker open/close, keyboard navigation/selection, typing filter, empty state and Escape/outside close. |
| `src/components/__tests__/breedPickerArms.render.test.tsx` | 4 | Protects picker empty-state restore, keyboard-open/positioning and resize/scroll viewport handling. |
| `src/components/__tests__/breedingCalendarPanelFlows.render.test.tsx` | 27 | Protects calendar grid events/counts/navigation/completed chores, weather opt-in/coords/search/forecast requests and saved breedings in the grid. |
| `src/components/__tests__/breedingCascadeHub.render.test.tsx` | 1 | Protects the retired-dam cascade chore count/preview and clearing those chores on delete. |
| `src/components/__tests__/breedingDateValidation.test.ts` | 4 | Refuses invalid breeding/kindling/due dates and allows valid or empty dates. |
| `src/components/__tests__/breedingScreen.deep.render.test.tsx` | 43 | Breeding logger flows: parent rules, fee/notes/outcome saves, kit creation, ledger filter/delete, duplicate-litter guard, certificate/print. |
| `src/components/__tests__/breedingScreenResiduals.render.test.tsx` | 18 | Breeding warnings, COI/carrier data, weaning/milestone edits and refusals, offspring duplicate-tattoo check. |
| `src/components/__tests__/breedingTickSheetPrintButton.render.test.tsx` | 2 | Tick-sheet button opens and filters the printed breedings by the 35/60-day window. |
| `src/components/__tests__/cagesHiddenModule.render.test.tsx` | 12 | Hidden cages module gates cage UI/words, restores them when on, and preserves cage data through export/backup/repair. |
| `src/components/__tests__/calendarImportHubApply.render.test.tsx` | 1 | Calendar import apply creates the missing pair, saves both breedings and reports an unknown code. |
| `src/components/__tests__/calendarImportMessy6.render.test.tsx` | 1 | Calendar import counts an impossible date as skipped with its reason, not as outside the date window. |
| `src/components/__tests__/calendarImportModal.render.test.tsx` | 22 | Calendar review matching/selection, date window, focus/Escape, confirmed-only writes and messy-input refusals. |
| `src/components/__tests__/calendarImportModalArms.render.test.tsx` | 8 | Calendar import failure arms: empty/out-of-window/unreadable/slow files, skipped rows, partial and refused host writes. |
| `src/components/__tests__/calendarImportWrite.test.ts` | 1 | Calendar import writer reuses one newly created sire across every pairing that names him. |
| `src/components/__tests__/calendarScreen.render.test.tsx` | 6 | Calendar month grid/day panel/navigation, date ordering, empty message, and Shows link gated by module. |
| `src/components/__tests__/carrierTraitComboboxFlows.render.test.tsx` | 21 | Carrier-trait combobox selection, filtering, keyboard/focus rules, duplicate/disabled guards and custom entry. |
| `src/components/__tests__/clientCrm.deep.render.test.tsx` | 13 | CRM deep flows: reports CSV, reminders to tasks/check-ins/payments, reservation/payment/sale/inquiry/contact editing and refusals. |
| `src/components/__tests__/clientCrm.render.test.tsx` | 5 | CRM summary/filter behavior: reservation status filter, waitlist switch, directory search/edit modal, empty state. |
| `src/components/__tests__/clientCrmWorkflows.render.test.tsx` | 24 | CRM form workflows: contact/inquiry/reservation saves and refusals, agreement print, payments, hand-off, queue filters/search. |
| `src/components/__tests__/coatExplorerSandboxFlows.render.test.tsx` | 17 | Coat sandbox prediction updates, locus/preset apply/cancel, Punnett/uncertainty, parent seeding/swap. |
| `src/components/__tests__/coldStoreKeeperWords.test.ts` | 1 | Guards keeper-facing source copy from banned cold-store, bundle, stub, vault and OPFS words. |
| `src/components/__tests__/componentsBindingBacklogResiduals.test.tsx` | 85 | Component bindings backlog: lineage prompts, pulse/shortcuts, calendar sync/import, backup/vault/restore/reset/archive, pedigree/print and store wiring. |
| `src/components/__tests__/componentsBindingResiduals.test.tsx` | 76 | Backup/restore arms, CSV/SQLite export, store callback/facet wiring, preferences, Google Calendar, feed/tag/import/diagnostics flows. |
| `src/components/__tests__/componentsEditorAndModalResiduals.test.tsx` | 23 | Editor/modal flows: ledger/project/harvest linking, photo viewer, folder/PDF pickers, animal modal forms, drag/keyboard guards and pedigree tabs. |
| `src/components/__tests__/componentsModalBacklogResiduals.test.tsx` | 31 | Modal/backup recovery flows: animal picker, migration, OPFS/rolling/cold-store restore, uploads, resets, snapshots, sync/cold-store and assignment form. |
| `src/components/__tests__/componentsRoutesAndPanelsTailResiduals.test.tsx` | 12 | Routes/panels tail: shows entries/E-Leg certificates, bid statuses/contracts, delete confirmations, bulk controls and growth-compare hide. |
| `src/components/__tests__/componentsScreenPanelsResiduals.test.tsx` | 66 | Screen panels: species/profile removal, combo/listbox keys, show placement/awards/attachments, switches, gallery, candidate matrix, dev/runtime probes, tasks/facility interactions. |
| `src/components/__tests__/componentsScreenResiduals.test.tsx` | 48 | Screen residuals: calendar overlays/agenda, species/onboarding steps, queue skip/commit guards, report preview/filter/export, editors/receipts/4-H/certificates/notes. |
| `src/components/__tests__/crashErrorBoundaryBundleFailure.render.test.tsx` | 12 | Crash bundle failure: error/stack/recovery, cache purge, report photo policy, bundle/mail/share, log download and keeper action in report. |
| `src/components/__tests__/crashErrorBoundarySupportSnapshot.render.test.tsx` | 4 | Support snapshot fallback names omissions when adapter/rolling backup fail, distinguishes absent vs unreadable, and keeps the success path. |
| `src/components/__tests__/crossbreedHidden.render.test.tsx` | 4 | Hidden crossbreed module hides naming/split/check UI and keeps stored breed through pedigree, backup and restore. |
| `src/components/__tests__/desktopPrintScript.test.ts` | 6 | Desktop print script: sanitizer parity, sanitized HTML/attribute mount, and afterprint/throw/plugin-close window lifecycle. |
| `src/components/__tests__/desktopSandboxChooser.test.ts` | 1 | Desktop chooser uses an inline rename input instead of `window.prompt` and invokes the bridge rename. |
| `src/components/__tests__/desktopSandboxSection.render.test.tsx` | 1 | Desktop sandbox settings lists state, disables active delete, and requires backup-first confirmation before delete. |
| `src/components/__tests__/desktopTauriInstallPrompts.render.test.tsx` | 5 | Desktop Tauri shell suppresses install banner/button/card, keeps backup UI and browser offers, and checks iPhone wording. |
| `src/components/__tests__/devBuildBanner.test.tsx` | 5 | Dev banner gates on manifest status/errors and derives repo-move, uncommitted and unknown messages. |
| `src/components/__tests__/developmentConsole.render.test.tsx` | 5 | Development console workspaces, tab-panel binding, expand/collapse and phrase-locked destructive resets. |
| `src/components/__tests__/developmentPanels.render.test.tsx` | 8 | Development panels: headers/telemetry/tier matrix, tab switching, storage probes, diagnostics validation and armed reset gate. |
| `src/components/__tests__/developmentScreen.deep.render.test.tsx` | 16 | Development screen flows: telemetry/canary/quota, update/offline controls, queue resume, diagnostics, snapshot/wipe/factory reset gates and failures. |
| `src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx` | 21 | Diagnostics/support: report download formats/redaction, bundle confirmations/quota, copy fallback, photo/health repairs, DB reset/rebuild phrase. |
| `src/components/__tests__/diagnosticsPort.render.test.tsx` | 5 | Diagnostics port: active-port swap/restore, toast host, sticky-notice route gating, backup recovery and paused job resume. |
| `src/components/__tests__/eLegsScreen.render.test.tsx` | 9 | E-Legs screen derives effective legs, lists judges/certificates, logs show/leg without rewriting animal legs, and opens certificate/image flows. |
| `src/components/__tests__/earNumberCollisionDialog.render.test.tsx` | 6 | Ear-number collision dialog: displays clashes, save-anyway/edit/cancel/Escape/settings callbacks and caps a long list. |
| `src/components/__tests__/economicsHeaderBar.render.test.tsx` | 4 | Tabs keep `aria-selected` state when switched, Add opens the ledger editor, and Back to Hub fires (`L39`, `L49`, `L56`). |
| `src/components/__tests__/economicsHiddenYouthCopy.render.test.tsx` | 2 | Youth-book copy/tabs are removed when modules are off and return with the 4-H override; 4-H tab click renders its panel (`L26`, `L36`). |
| `src/components/__tests__/economicsLedger.render.test.tsx` | 15 | Ledger filters/CRUD, CSV exports, validation refusals, receipt compression error, butcher/yield/project/feed/mileage flows (`L238`-`L631`). |
| `src/components/__tests__/economicsModals.render.test.tsx` | 9 | Ledger/harvest/project modal validation, full save payloads, close behavior (`L32`-`L200`). |
| `src/components/__tests__/engineExtractionSection.render.test.tsx` | 6 | Engine readiness disclosure opens/closes and report stays read-only with no controls/clipboard (`L29`-`L115`). |
| `src/components/__tests__/externalImporterHookResiduals.test.tsx` | 4 | Async parse race guards: superseded success/failure and results landing after close settle without stale errors (`L104`-`L168`). |
| `src/components/__tests__/externalImporterPanel.deep.render.test.tsx` | 32 | Deep importer flows: file caps/oversize/empty/unreadable files, mapping/remap/reset, conflict, lifecycle and species overrides (`L302`-`L1232`). |
| `src/components/__tests__/externalImporterPanel.render.test.tsx` | 7 | Importer first-mount order, 2A roster CSV door, staging controls and receipt outcome ordering (`L132`-`L272`). |
| `src/components/__tests__/externalImporterPanelDateWindow.render.test.tsx` | 6 | Date-window filter defaults and parser date limits (`L189` and interactive cases). |
| `src/components/__tests__/facilityPenBoardFlows.render.test.tsx` | 20 | Pen-board filters/counts, module-hidden feed and cards, section flags, empty state and scroll-into-view (`L133`-`L406`). |
| `src/components/__tests__/factoryResetPanel.test.tsx` | 6 | Reset confirmation/refusal flow, no store call before confirm, and mounts in Settings and Storage Stress (`L73`, `L143`). |
| `src/components/__tests__/feedLedger.render.test.tsx` | 13 | Feed KPI/recall/lot rendering plus ration add/remove, validation and project/feed operations (`L240`-`L577`). |
| `src/components/__tests__/feedLedgerWorkflows.render.test.tsx` | 16 | Feed workflow export/purge windows, disabled actions and batch/ration state transitions (`L423`-`L488` and interactive tests). |
| `src/components/__tests__/firstRunDeepLinks.render.test.tsx` | 21 | First-run routing holds all 9 enabled deep links on Getting Started; skip link is first Tab stop and focuses main. Note: the hidden-module case at `L143` returns early if no route is hidden (conditional test inside an earning file). |
| `src/components/__tests__/gettingStarted.render.test.tsx` | 26 | Onboarding flows: setup choices, sample/import/setup steps, navigation and state changes (`L31`-`L776`). |
| `src/components/__tests__/growthAndSurvivalLab.deep.render.test.tsx` | 23 | Growth lab table/cards/charts, ADG formatting, phone stacking and interactive lab flows (`L1`-`L788`). |
| `src/components/__tests__/growthAndSurvivalLabResiduals.render.test.tsx` | 15 | Growth lab residual branches and edge cases, driven through UI actions (`L1`-`L434`). |
| `src/components/__tests__/healthAndSettingsPanels.render.test.tsx` | 8 | Health reference filter/editor/section switch and Settings blur save, add-species consume, storage section (`L1`-`L164`). |
| `src/components/__tests__/healthReferencePanel.deep.render.test.tsx` | 19 | Health reference deep flows: filters, editors, copy/write and error handling (`L1`-`L788`). |
| `src/components/__tests__/herdFilterState.test.tsx` | 5 | `useHerdFilterState` defaults, independent setters, updater forms and stable setter identities (`L10`-`L74`). |
| `src/components/__tests__/herdOverlays.render.test.tsx` | 29 | Herd overlay/modal open, close, focus and action flows (`L1`-`L1116`). |
| `src/components/__tests__/herdPanels.render.test.tsx` | 6 | Herd rows/empty search/selection, profile view, log form and animal editor dialog (`L1`-`L131`). |
| `src/components/__tests__/herdRegistry.render.test.tsx` | 51 | Herd registry add/edit/delete, validation, selection and list state (`L1`-`L1374`). |
| `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx` | 37 | Herd bulk actions, filters, sorting and selection state (`L1`-`L959`). |
| `src/components/__tests__/herdScreenModalsAndBatchPrint.render.test.tsx` | 6 | Herd modals and batch print preview flows (`L1`-`L273`). |
| `src/components/__tests__/herdScreenPrintAndColdStore.render.test.tsx` | 7 | Herd print and cold-store actions (`L1`-`L280`). |
| `src/components/__tests__/herdScreenResidualBranches.render.test.tsx` | 9 | Residual herd-screen branches driven by interactions (`L1`-`L324`). |
| `src/components/__tests__/herdScreenResiduals.render.test.tsx` | 11 | Residual herd-screen flows and state changes (`L1`-`L386`). |
| `src/components/__tests__/herdSelectors.test.ts` | 33 | Pure selector logic: counts/scopes, filters/sorts, breed lists, inclusive windows and COI/cache behaviors (`L135`-`L585`). |
| `src/components/__tests__/hiddenModuleFieldHomes.render.test.tsx` | 7 | Module-owned Acquisition Cost/E-Legs/Shows/Tasks visibility, override re-show and E-Legs click (`L60`-`L145`). |
| `src/components/__tests__/hideModuleHelperPage.render.test.tsx` | 6 | Helper page independent disclosure folding, chart/switch tables, duplicate-heading guard and maintenance checkbox/filter (`L33`-`L140`). |
| `src/components/__tests__/homeBannerCalm.render.test.tsx` | 4 | Compact Home notices/actions, visible real-beside-sample warning and device card Details toggle (`L107`-`L204`). |
| `src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx` | 37 | Home species cards/agenda/alerts/tasks, module-hidden doors, sample doors and All-Species reading order (`L1`-`L787`). |
| `src/components/__tests__/hubBackupPanel.render.test.tsx` | 9 | Backup panel wiring: sample-exclusion toggle, passphrase reveal when encryption is on, admin/dev-preview note gating, failure-alert scroll, and Memo Pad backup facts. |
| `src/components/__tests__/hubHeader.render.test.tsx` | 11 | Hub header tabs: click/keyboard-arrow selection, aria-controls/panel pairing, pluralized counts and cold-store telemetry. |
| `src/components/__tests__/hubImportsPanel.render.test.tsx` | 15 | Import panel doors: native/external importer entries, starter template download, dry-run inspector, pre-birth-date warnings, roster-vs-foreign CSV refusals, and focus on refusal. |
| `src/components/__tests__/hubImportsPanel.states.render.test.tsx` | 9 | Import panel edge states: no-file guard, SQLite/archive large-restore paths, unavailable raw SQLite copy, encrypted-archive error, OCR preview staging and completed import summary. |
| `src/components/__tests__/hubPanelsAndActions.render.test.tsx` | 21 | Hub sync and export actions: transport list, sync-passphrase reveal, timestamped/records-only exports, delta caps and merges, folder pause/resume/permission/error paths, exporter artifacts. |
| `src/components/__tests__/humanAttentionRegisterPage.render.test.tsx` | 6 | Human-attention register: open-row filtering, tick persistence across remount in localStorage, clearing ticks, and back-to-Admin navigation. |
| `src/components/__tests__/identitySection.render.test.tsx` | 5 | Identity section: closed-state fallback, saved names/logo display, field setter writes, privacy copy, and logo refusal/optimizing disable. |
| `src/components/__tests__/importCommitSectionCounts.test.tsx` | 2 | Import commit button copy: records clause appears only when breedings or care rows exist (derived count formatting). |
| `src/components/__tests__/importExportHubBackupRestore.render.test.tsx` | 46 | Backup and restore flows: JSON/ZIP/SQLite exports, previews and confirmations, drop-list warnings, unreadable-file refusals, encryption, conflict/delta/folder sync, and safety-backup reporting. |
| `src/components/__tests__/importExportHubModes.render.test.tsx` | 36 | Hub mode branches: heavy-export/restore cautions, passphrase unlock, conflict resolution, vault/rolling restore, HerdBoss archive, schema/hydration guards, encryption wrappers, and section state. |
| `src/components/__tests__/importOutcomeMessages.test.tsx` | 14 | Import outcome copy: gained-records reporting, zero-row and error sentences, restore-refusal clearing, and handler count handoff. |
| `src/components/__tests__/importRestorePlainSentences.test.tsx` | 14 | Plain-language error mapping for unreadable or refused backups across JSON, archive, SQLite, vault, CSV and XPEDX doors; prevents parser text reaching the keeper. |
| `src/components/__tests__/journalScreen.deep.render.test.tsx` | 15 | Journal screen: empty state, totals/filters, tag chips, crud create/edit/delete, validation refusal, body toolbar/preview, star/pin/checklist updates, Markdown/CSV export and print. |
| `src/components/__tests__/judgeAssignmentModal.render.test.tsx` | 6 | Judging assignment form: missing-name refusal, edit prefill, cancel, all field edits, club-directory autofill, linked-club fill and save payload. |
| `src/components/__tests__/judgeHeader.render.test.tsx` | 2 | Judge header: overview metrics/tab render and section tab selection on click. |
| `src/components/__tests__/judgeNotebook.render.test.tsx` | 9 | Judge notebook: activation gate, KPI/tab counts, bid/contract transitions, pipeline filters, assignment and expense validation/save/edit/delete, club-contact CRUD. |
| `src/components/__tests__/judgeNotebookScreenFlows.render.test.tsx` | 16 | Judge notebook flows: contract list/empty/editor save, previews, reimbursement/signature/fee state, overlap warning, year scope, CSV exports, disabled-module state and navigation. |
| `src/components/__tests__/ledgerTab.render.test.tsx` | 4 | Ledger tab: KPI/row render, search/type/category/date filtering, two-step delete confirmation and margin sections. |
| `src/components/__tests__/lostAndFoundPage.render.test.tsx` | 19 | Lost and Found page: route/404/panel behavior, seen-log persistence and summary, export/clear/clipboard, JSON-LD and storage/offline demos, corrupt-log and unmount race handling. |
| `src/components/__tests__/lostAndFoundPageRepoLog.render.test.tsx` | 3 | Committed log merged with device log: newest date wins per row, device date shown when it differs, and committed verdicts listed without local marks. |
| `src/components/__tests__/markdownLite.render.test.tsx` | 12 | Markdown renderer: headings, inline formatting, lists, tables, fenced code, quotes, nesting/non-hanging edge cases, and link allowlist security. |
| `src/components/__tests__/mileageTaxPanelWorkflows.render.test.tsx` | 13 | Mileage tax panel: year/purpose totals, filters, validation order, odometer mileage, trip save/edit/delete, refusal handling, CSV export and annual report preview. |
| `src/components/__tests__/moduleBadgeInspector.render.test.tsx` | 9 | Module badge inspector: owner heading resolution, pointer/long-press pinning, storage preferences, heavy-section flag and pointer pill behavior. |
| `src/components/__tests__/moduleGating.render.test.tsx` | 22 | Module gating: hidden-route redirect, Admin button visibility/placement, hidden nav/shortcut/launcher removal, sidebar/back-control rules, route registry and feature-switch consistency. |
| `src/components/__tests__/moduleMaintenanceSection.render.test.tsx` | 10 | Module maintenance: module/status listing and filtering, badge-inspector toggle persistence, status copying, bracket charts, empty state and tracked-item filters. |
| `src/components/__tests__/moduleOwned.render.test.tsx` | 4 | Module ownership wrapper: display:contents owner wrapper, hidden-module rendering with preview override, live sandbox override response, heavy-threshold flagging. |
| `src/components/__tests__/moduleOwnershipInventory.render.test.tsx` | 2 | DOM ownership summary grouping/sorting/untagged rows, plus static read-only inventory card render. |
| `src/components/__tests__/moduleReferenceScreen.render.test.tsx` | 9 | Module reference screen: registry rows/groups/legend, MODULE_TALKS_TO consistency, summary counts, and quick-jump aria-controls/scroll wiring. |
| `src/components/__tests__/moduleSeams.render.test.tsx` | 3 | Cross-surface consistency: one leg-count form and one Grand Champion number across profile, Shows, E-Legs, Reports and pedigree card. |
| `src/components/__tests__/monthGridLayout.render.test.tsx` | 7 | Month grid: short event-label mapping, day-cell accessible names, phone short label/full title/class contract. |
| `src/components/__tests__/navBars.render.test.tsx` | 8 | Navigation bars: phone track count from rendered buttons, desktop links/doors, hidden Growth and active parent, Settings/install-note positioning, navigation callback. |
| `src/components/__tests__/pairingComparisonMatrixFlows.render.test.tsx` | 16 | Pairing matrix: anchor/pool switching, candidate chip selection/search/collapse, COI/sort/filter/risk/empty states, ancestor breakdown, logger handoff and selection cap. |
| `src/components/__tests__/pairingEditFlow.render.test.tsx` | 2 | Pairing edit flow: prefilled logger, same-record save, chore shifts without duplicates, and Edit control on hub row. |
| `src/components/__tests__/parentPickerAndMemory.test.ts` | 5 | Parent picker and memory bounds: option-node cap/virtualization, selected/archived/attention tags, keyboard control, unknown/no-match states, HerdScreen virtual window bounds. |
| `src/components/__tests__/pdfPrintWarningDialog.render.test.tsx` | 4 | PDF print warning dialog: warning content, print-anyway/go-back/Escape resolution through the store, no-warning fast path and no-listener refusal. |
| `src/components/__tests__/pedigreeExplorer.render.test.tsx` | 22 | Pedigree generation choice/floor, zoom and keyboard, subject picker, candidate linking, previews and blank-template flows. |
| `src/components/__tests__/pedigreeOcrScannerPanel.render.test.tsx` | 14 | OCR start modes, scan progress/review, upload/PDF errors, page switching, slot staging and photo-attach wiring. |
| `src/components/__tests__/pedigreeRepeatedAncestorRows.test.tsx` | 3 | Repeated ancestor GC number rendered at most once, subject GC line shown, and no GC row when absent. |
| `src/components/__tests__/pedigreeScreenModes.render.test.tsx` | 25 | COI/conflict alerts, readiness totals, branch expansion and filters, print/share preview and keyboard pan/zoom. |
| `src/components/__tests__/pedigreeScreenResiduals.render.test.tsx` | 12 | Photo hydration, deeper-neighborhood print, PDF depth handoff, pinch/wheel zoom, three-gen floor and conflict navigation. |
| `src/components/__tests__/photoHomeMigration.render.test.tsx` | 6 | Gallery primary/viewer/delete callbacks, Home naming and species-hub open, migration confirm step. |
| `src/components/__tests__/printPreview.controls.render.test.tsx` | 19 | Orientation/style/weight controls, logo upload and clear, binder/batch options, busy/failure states, clipboard, print refusals, module toggles. |
| `src/components/__tests__/printPreview.render.test.tsx` | 5 | Preview module id, printable document open/close, zoom and photo toggle, export format selector and shareable-card module gate. |
| `src/components/__tests__/printPreviewCoverage.render.test.tsx` | 24 | PDF warning dialog, fit/resize/load measurement, sanitisation, print fallback timers, unmount and race handling. |
| `src/components/__tests__/printPreviewFileActions.test.ts` | 8 | AbortError classification, download/share error formatting and toasts, busy-state cleanup, unmount, and web-file bridge reset. |
| `src/components/__tests__/printPreviewHelpers.test.ts` | 10 | Print CSS scoping, `@page` extraction, orientation detection, XSS sanitisation/URL guards and native share predicate. |
| `src/components/__tests__/printPreviewModalRefusals.render.test.tsx` | 8 | Share timeout/fallback rejection, close paths, blank-preview printing, late fallback/unmount cleanup and sheet scaling. |
| `src/components/__tests__/printPreviewModes.render.test.tsx` | 55 | Share/download/PDF flows with timeouts and errors, clipboard, fit/zoom/pinch, print-stage cleanup, logo/options/QR toggles and copy-expiry. |
| `src/components/__tests__/privacyLinks.render.test.tsx` | 1 | Base-path privacy link wiring on Settings and About, including `staticFileHrefFor` for `/` and `/A3-5/`. |
| `src/components/__tests__/processingTab.render.test.tsx` | 11 | Harvest list/filter, schedule chip and edit prefill, linked-animal open, delete guard/confirm, and blank-cost save payload. |
| `src/components/__tests__/projectsTab.render.test.tsx` | 4 | Project tab, feed-log drawer, editor open, and delete-confirmation guard. |
| `src/components/__tests__/promptsDirectoryScreenFlows.render.test.tsx` | 13 | Catalogue render, back callback, search filters, source preview, refresh added/removed/unchanged and fallback/error states. |
| `src/components/__tests__/pwaInstallBanner.render.test.tsx` | 7 | Install offer visibility, responsive lines, tap/install and persisted dismiss, iOS/Android fallbacks, storage-failure handling. |
| `src/components/__tests__/pwaInstallDialog.render.test.tsx` | 5 | iOS instructions open and close via Done/X/Escape, hidden when unavailable, and card variant calling `promptInstall`. |
| `src/components/__tests__/pwaInstallPort.render.test.tsx` | 4 | Injected install-port states: installed hidden, `promptInstall` called, iOS button and offline indicator rerender. |
| `src/components/__tests__/reportsJournalBench.render.test.tsx` | 16 | Report catalog/filter/date-window, empty states, CSV download/failure/search scope, journal editor/filter, cage walk and bench focus. |
| `src/components/__tests__/reportsVirtualRows.a11y.test.tsx` | 2 | Windowed report table `aria-rowcount`/`aria-rowindex` truth and keyboard-entry tabindex. |
| `src/components/__tests__/routeErrorReport.render.test.tsx` | 3 | Error TXT report version/build/no-workspace-data, chunk notice action, and typed keeper action in both report variants. |
| `src/components/__tests__/routeHeading.test.tsx` | 12 | Per-route document title, navigation focus, scroll reset/scrollRestoration, first-paint quiet, main fallback and shell heading. |
| `src/components/__tests__/routeTable.test.tsx` | 9 | Route-map consistency/unique ids, one `<h1>` per route, and real mounts/navigation callbacks (one `it.each` runs 27 routes). |
| `src/components/__tests__/runtimeBrowserMatrix.test.ts` | 3 | Fourteen signal ids/labels/order and supported/fallback-detail mapping from capability input. |
| `src/components/__tests__/sampleDataNudges.render.test.tsx` | 19 | Sample counts/export notice/dismissal, menu open/close/outside/Escape, species confirmation and load/remove actions. |
| `src/components/__tests__/sampleParentReminder.render.test.tsx` | 7 | Sample-parent warning in editor/quick add, clearing on keeper/unknown, sample counts/banner/purge flow. |
| `src/components/__tests__/saveFailureNotice.breedingTasks.render.test.tsx` | 2 | Failed-save short line placement beside breeding and task controls, and clear after recovery. |
| `src/components/__tests__/saveFailureNotice.dashboard.render.test.tsx` | 1 | Failed hutch save line appears inside the hutch card, once, and clears. |
| `src/components/__tests__/saveFailureNotice.herdProfile.render.test.tsx` | 2 | Failed-save line in herd bulk bar and animal profile journal/gallery, and clear after recovery. |
| `src/components/__tests__/saveFailureNotice.settingsPanels.render.test.tsx` | 2 | Failed-save line near Settings form and import/backup/sync/maintenance panels, and clear. |
| `src/components/__tests__/saveFailureNoticeLine.test.tsx` | 2 | Scope filtering/clear of the short line and scroll/focus of the full warning banner. |
| `src/components/__tests__/schedulerGantt.render.test.tsx` | 17 | Gantt bar selection/inspector, chore actions, escalation/conflicts, delta merge/reconcile, timeline shift, drag/resize and keyboard moves. |
| `src/components/__tests__/schedulerGanttLan.render.test.tsx` | 10 | LAN host offer/answer handshake, session guards, outbox push/failure, peer-folder merge, unmount close and DTLS verification code. |
| `src/components/__tests__/schedulerGanttResiduals.render.test.tsx` | 11 | Escalation/conflict ordering, pointer/keyboard selection, drag bounds, inspector move, animal open, pair-code copy/close, failure and peer reconcile states. |
| `src/components/__tests__/screensSmoke.render.test.tsx` | 7 | Herd screen Add opens the editor dialog; six other tests are mount/smoke checks of major screens. |
| `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx` | 49 | Save-on-blur/no sticky Save bar, units/theme/storage/contact/export scope, module/calendar/install/logo/task-export/Google Calendar flows. |
| `src/components/__tests__/shellModals.render.test.tsx` | 10 | Overlay gating, documentation dialog, wiped-storage gate, calendar sync prompt, species picker opens herd/dismisses, shortcuts docs and health reference. |
| `src/components/__tests__/showsScreen.render.test.tsx` | 14 | Shows screen: save/edit/delete shows, result date and withdrawal-hold warnings, entry form prefill, busy guard and back navigation. |
| `src/components/__tests__/simulateErrorsPage.render.test.tsx` | 12 | Simulated-fault page: eight fault tiles, armed catalog/storage/memory/OCR/connectivity/update/crash faults and stop/reload recovery. |
| `src/components/__tests__/speciesAgeBounds.render.test.tsx` | 3 | Age-bound warning shows beside Save for old Add/Edit rows, saving still works, and a valid pony raises no warning. |
| `src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx` | 19 | Dashboard cage/location flows: over-capacity confirm, assign/remove occupant, location CRUD and clamped fields, hidden-feed copy. |
| `src/components/__tests__/speciesDashboardHub.render.test.tsx` | 25 | Dashboard hub: kindling/pairing ordering, kit counts, block reorder by drag and keyboard, and card actions. |
| `src/components/__tests__/speciesDashboardResiduals.render.test.tsx` | 6 | Dashboard QR sheet/card print variants, per-pen plain card, drawer close and batch preview. |
| `src/components/__tests__/speciesDashboardScreenFlows.render.test.tsx` | 5 | Highlighted-chore scroll/Done switch and missing/self-drop dashboard flow guards. |
| `src/components/__tests__/speciesDashboardShowsBlockModule.render.test.tsx` | 1 | Shows & Events card and door appear only while the shows module is on. |
| `src/components/__tests__/speciesEditorModal.deep.render.test.tsx` | 21 | Species editor: weight-unit override, blank/duplicate validation, preset prefill/rename, growth and delete flows. |
| `src/components/__tests__/speciesMemoScreenFlows.render.test.tsx` | 17 | Memo pad: title/counter, last-saved label, sanitizing, unsaved state, debounced autosave and draft restore. |
| `src/components/__tests__/speciesPanels.render.test.tsx` | 7 | Species notes blur-save/confirm clear, preview toggle, fibre summary, harvest and trip forms. |
| `src/components/__tests__/speciesPulseStrip.render.test.tsx` | 10 | Route-gated pulse tiles (chores/Shows/Cages/judge) and tile click callbacks. |
| `src/components/__tests__/speciesTaskListPrintButton.render.test.tsx` | 2 | Print-list button opens the paper copy and warns the keeper to split a long list. |
| `src/components/__tests__/storageStressPage.confirm.test.tsx` | 5 | Confirmation gates: writes only after confirm, keeps rows on cancel, no question when nothing to remove. |
| `src/components/__tests__/storageStressPage.edge.test.tsx` | 4 | Refused stress write names rows/bytes and keeps rows; distinguishes cap from phone and reports an absent refusal. |
| `src/components/__tests__/storageStressPage.export.test.tsx` | 2 | Export action is a no-op with no stress rows and exports the written bloat workspace as a timestamped file. |
| `src/components/__tests__/storageStressPage.finish.test.tsx` | 2 | Finish line reports rows in seconds/rate and keeps the last counter until dismissed. |
| `src/components/__tests__/storageStressPage.markedCount.test.tsx` | 3 | Counts and clears only generated stress rows, leaves keeper rows, and names only the Clear failure. |
| `src/components/__tests__/storageStressPage.refusals.test.tsx` | 6 | Refuses Small without local storage, names refused backup/clear, keeps rows and handles cancel. |
| `src/components/__tests__/storageStressPage.render.test.tsx` | 4 | Empty Last-run state, shared factory-reset wording, keeper-row write refusal, and record panel placement. |
| `src/components/__tests__/storageStressPage.safety.test.tsx` | 5 | Free-space sentence, whole-site estimate honesty, restored-Rabbit refusal, generated-only clear, and no stuck UI. |
| `src/components/__tests__/storageWarningBanner.render.test.tsx` | 6 | Warning banner keeps first warning, notifies listeners, detects full device, dismisses, and hides initially (one class test at L77). |
| `src/components/__tests__/storePropsContracts.render.test.tsx` | 6 | Store facade seams: module-gated calendar launcher, void wrappers/options, active-species and silent-patch adapters. |
| `src/components/__tests__/suggestionsBacklogWorkflows.render.test.tsx` | 12 | Suggestions backlog: tab/search, empty state, composer validation/save/pending, clipboard/export, clear, load error and back. |
| `src/components/__tests__/suggestionsIdeasPort.render.test.tsx` | 4 | Pending ideas render, save, remove and clear through the injected port. |
| `src/components/__tests__/syncConflictHarnessPanel.render.test.tsx` | 4 | Harness panel hides on normal visits, runs merge, reports conflicts and resolves with or without rAF. |
| `src/components/__tests__/tasksScreen.render.test.tsx` | 16 | Tasks screen: open/completed filtering, tick/delete/open-animal callbacks, confirm focus, double-save guard, overdue naming/clear/failures. |
| `src/components/__tests__/tasksScreenPrintButton.render.test.tsx` | 3 | Print button prints handed-over rows with fields, empty sentence without disabling, and filtered list without changing screen count. |
| `src/components/__tests__/tierARecoveryAndEditor.render.test.tsx` | 27 | Recovery/editor: eviction recovery, OPFS/rolling restore, corrupted DB, backup import/refusal, archive delete/restore, animal prefill/save/cancel. |
| `src/components/__tests__/usePedigreeScreenBindings.test.tsx` | 26 | Pedigree hook: subject selection/fallback/archive, trail/history, COI, viewport/zoom/responsive fit, keyboard/wheel, generations, print hydration and link filters. |
| `src/components/__tests__/weatherDrawer.render.test.tsx` | 6 | Weather drawer keeps cached forecast offline/timeout/failure with Retry and clears failure on reconnect. |
| `src/components/__tests__/welcomeBack.render.test.tsx` | 8 | Welcome-back steps: three answers, held backup listing/empty copy, file loader, return links and Import/Export handoff. |
| `src/components/__tests__/wipedStorageRecoveryReport.render.test.tsx` | 2 | Wiped-storage recovery TXT report downloads before recovery with version/build, no workspace data, and typed keeper action. |
| `src/components/__tests__/woolHarvestPanel.render.test.tsx` | 8 | Wool panel: harvest save/unit conversion/blank/oversize caps, IAGARB scorecard, clip totals, empty record and delete. |
| `src/components/__tests__/woolHiddenModule.render.test.tsx` | 8 | Wool hidden gating across panels, pedigrees/PDF, cards/show docs, stored harvests, IAGARB preset and re-enable. |
| `src/components/breeding/__tests__/kindlingCsvImportCard.render.test.tsx` | 2 | Kindling CSV import saves valid rows, lists refused rows and works without crypto.randomUUID. |
| `src/components/breeding/__tests__/kindlingCsvImportCard.test.ts` | 3 | Import outcome sentences count rows, report duplicates, and never return empty when all rows are refused. |
| `src/components/dev/__tests__/syncConflictHarness.test.ts` | 2 | Harness fixture builds divergent devices and runs the real merge to report logged conflicts. |
| `src/components/herd/__tests__/archivedCullKind.test.ts` | 4 | Archived cull logic: hard cull locked out of breeding, sold soft cull restorable, legacy soft cull and unculled animal. |
| `src/components/herd/__tests__/editorValidation.test.ts` | 7 | Editor validation: future birth dates, care/Bench date bounds, blank fields, tattoo duplicate warning and GC/leg show-judge rules. |

### Group 2 — Earns nothing (23 files, 83 tests)

Every test in each file below is type 2; the proof names a representative test, its line, and the assertion lines. These files can be deleted whole (short list at the end).

| File | Tests | Test and line that proves it (type 2) |
| --- | ---: | --- |
| `src/components/__tests__/backControl.render.test.tsx` | 4 | `says Back when it returns to the one obvious parent screen` @ L24 and `says Back to <Place> when the place is not the obvious parent` @ L30 assert only the pure label helper strings (L25-27, L31-34); `renders the shared 44px control at the top-left of a screen top bar` @ L37 asserts `data-back-control`, `min-h-[44px]`, DOM order and an `onBack` spy (L49-57); `puts the place on the same control...` @ L60 repeats the class and callback spy (L65-68). Label/style/placement/mock only; screen tests already assert the same contract. |
| `src/components/__tests__/coloredGenotypeDisplay.render.test.tsx` | 8 | `keeps a homozygous pair readable with one span per allele and the provenance colour of each parent` @ L57 — asserts rendered allele text, `data-provenance`, CSS colour class `text-[var(--workspace-slate)]` and absence of `italic` @ L72-77; all 8 tests assert CSS classes, colours, tooltip text or visible legend text. |
| `src/components/__tests__/exporterModuleMap.test.ts` | 1 | `it('maps every registered non-native exporter to its owning module')` @ `L14` asserts only a registry-constant map (`expect(unmapped).toEqual([])` @ `L18`), with no runtime render or interaction. |
| `src/components/__tests__/facilityPenCard.render.test.tsx` | 12 | `it('renders the pen label, unit type, capacity, occupants, feed and maintenance strips')` @ `L177` is static DOM text only (`L179`-`L188`); other tests are the same static/module-visibility render or click handlers that only assert `props.*` vi.fn callbacks (e.g. `prints a pen card...` @ `L202` -> `onPrintCageCardsForAnimals` @ `L205`). No internal state change. |
| `src/components/__tests__/geneticsScreen.render.test.tsx` | 3 | `it('names the species and says when the herd has no carrier records')` @ `L40` is static headings/empty copy (`L42`-`L46`); `L49` only renders a derived chip; `L63` clicks Back and only asserts `onBackToHub` spy (`L66`). No stateful UI behavior. |
| `src/components/__tests__/growthHiddenModule.render.test.tsx` | 2 | `it('marks growth hidden in the keeper module switch')` @ `L41` asserts the `MODULE_STATUS.growth` constant (`L42`); `L45` only renders static screens and asserts hidden labels absent (`L47`, `L72`, `L91`). No interaction or state change. |
| `src/components/__tests__/herdBulkActionBar.test.tsx` | 10 | `it('archives the ticked ids and clears the selection')` @ `L57` clicks and only asserts mock callbacks (`spy.archiveAnimals`/`spy.setCheckedIds` @ `L60`-`L61`); every other test is static render or a callback spy (e.g. `asks for confirmation...` @ `L95`, `L98`). No internal state change. |
| `src/components/__tests__/herdCarrierFilter.test.tsx` | 5 | `it('offers every disclosure mode and passes the chosen one back')` @ `L41` changes the select and only asserts `setCarrierFilterMode` spy (`L47`) plus static option count; the rest are static prop-conditional text or callback spies (`L50`, `L60`, `L66`, `L74`). No internal state change. |
| `src/components/__tests__/herdLightboxes.render.test.tsx` | 3 | `it('closes from the close button and from the backdrop, not from the card')` @ `L40` clicks and only asserts `onClose` spy (`L51`, `L54`, `L57`); the other two tests are static render/close-spy checks (`L25`, `L62`). No internal state change. |
| `src/components/__tests__/herdScreenStoreProps.test.ts` | 8 | `it('wraps the four fire-and-forget deletes and conflict calls in void')` @ `L178` only asserts vi.fn store mocks (`expect(store.deleteAnimal).toHaveBeenCalledWith(animal)` @ `L188`); `it('renames every shell input...')` @ `L74` asserts plain prop pass-through. All 8 tests are mock/passthrough checks with no rendered behavior. |
| `src/components/__tests__/hiddenModuleDoors.render.test.tsx` | 1 | `it('prints no Printable Reports door on the Import / Export Hub while the reports module is hidden')` @ `L33` asserts the `MODULE_STATUS.reports` constant (`L36`) and a static absence query (`expect(doorsNaming(/Printable Reports/i)).toEqual([])` @ `L40`); no interaction or state change. |
| `src/components/__tests__/judgeClubModal.render.test.tsx` | 2 | `prefills the contact form when editing` @ L19 duplicates `judgeNotebook.render.test.tsx:492` (Edit Tri-County Club prefills Dana Reed); `reports a missing club name instead of saving` @ L27 duplicates `judgeNotebook.render.test.tsx:461-469` (blank Save Club Contact shows required alert without saving) |
| `src/components/__tests__/judgeClubsTab.render.test.tsx` | 3 | `lists the host clubs and offers the add-contact action` @ L19, `filters the register from the search box` @ L26, `asks for a two-step confirmation before deleting a contact` @ L33 — all duplicate `judgeNotebook.render.test.tsx:451` (Tri-County Club list, search hiding, Edit/Delete/confirm flow at L453-508) |
| `src/components/__tests__/judgeContractsTab.render.test.tsx` | 2 | `shows the contract table for the pipeline` @ L19 duplicates `judgeNotebookScreenFlows.render.test.tsx:202-222` (Show contracts table, headers, 3 View Agreement buttons); `opens the printable agreement preview from a row` @ L26 duplicates `judgeNotebookScreenFlows.render.test.tsx:249-258` (View Agreement opens/closes Judging Agreement) |
| `src/components/__tests__/judgeExpenseModal.render.test.tsx` | 2 | `hands a complete expense to the save callback` @ L19 duplicates `judgeNotebook.render.test.tsx:416-441` (Log Judging Expense, Parking 25.50, save payload); `prefills the editor when editing an expense` @ L29 duplicates `judgeNotebook.render.test.tsx:393-394` (Edit Judging coat prefills Description) |
| `src/components/__tests__/judgeExpensesTab.render.test.tsx` | 3 | `lists the logged expenses with their reimbursement state` @ L19 and `filters by search text and expense category` @ L27 duplicate `judgeNotebook.render.test.tsx:374-390` (same Hotel stay/Judging coat/Pending assertions and search/category filters); `opens the expense editor from the log button` @ L38 duplicates `judgeNotebook.render.test.tsx:416-421` (dialog + Description fields) |
| `src/components/__tests__/judgePrintPreviews.render.test.tsx` | 2 | `opens the annual summary preview from the header` @ L19 duplicates `judgeNotebookScreenFlows.render.test.tsx:392-405` (Annual Report opens/closes Judge's Notebook Summary (2026)); `opens the agreement preview for one contract` @ L25 duplicates `judgeNotebookScreenFlows.render.test.tsx:249-258` (View Agreement preview) |
| `src/components/__tests__/judgeShowsTab.render.test.tsx` | 3 | `lists the assignments with their contract state and quick actions` @ L19 duplicates `judgeNotebook.render.test.tsx:213-229` (Tri-County Spring, Contract: Sent to Club, Mark Bid Accepted); `narrows the list from the search box and restores it when cleared` @ L26 and `filters by bid status` @ L35 duplicate `judgeNotebook.render.test.tsx:243-261` (search and bid-status filter) |
| `src/components/__tests__/navigationLandmarks.test.tsx` | 2 | `leaves the phone bar able to hide at the desktop breakpoint` @ L25 (only `bar.style.display`/`className`/grid-track style, L30-34); `gives the top links and the phone bar their own names` @ L37 (static landmark names, L45-49) |
| `src/components/__tests__/phoneTapAndContrastFix.test.tsx` | 2 | `TAP-UNDER-44-1: touch floor gives widths and heights of 44 px...` @ line 35 — reads `src/index.css` and `SettingsAndSyncScreen.tsx` source and regex-matches exact CSS/token classes (lines 36-66); `CONTRAST-DOE-1...` @ line 69 — regex-matches `PedigreeCanvas.tsx` classes (lines 70-77) and computes a theme contrast ratio (line 83). Source/style pins, no rendered behavior. |
| `src/components/__tests__/restoreResultCard.render.test.tsx` | 2 | `says exactly the lines the restore returned, in order` @ line 22 — asserts only prop-to-text plus `status.className` (lines 26-27); `renders nothing when...` @ line 30 — null/empty prop branch (lines 31-34). Static presentational props/class only. |
| `src/components/__tests__/settingsEraseAllPosition.test.tsx` | 1 | `puts the erase-everything box at the bottom, after every section` @ line 28 — only compares `compareDocumentPosition` order of six landmarks and the reset panel (lines 44-66); layout/style order only, no behavior. |
| `src/components/__tests__/weightFieldLayout.test.tsx` | 2 | `keeps both boxes on one line with 16px gap and 44px minimum targets, without a 48% select cap` @ L18 asserts class strings/min-height/gap only (L29-38); `shows compact unit words while keeping each option full accessible name` @ L41 asserts static option labels (L52-57). Style/layout pins, no behavior. |

### Group 3 — Broken or blind (0 files, 0 tests)

| File | Tests | Proof test @ line (type 3) |
| --- | ---: | --- |
| _None._ | 0 | No skipped/todo/only tests, no snapshots, no always-true assertions, and no file with only blind tests. |

### Files that could be deleted whole

23 files, **83 tests saved**:

- `src/components/__tests__/backControl.render.test.tsx` — 4 tests saved.
- `src/components/__tests__/coloredGenotypeDisplay.render.test.tsx` — 8 tests saved.
- `src/components/__tests__/exporterModuleMap.test.ts` — 1 tests saved.
- `src/components/__tests__/facilityPenCard.render.test.tsx` — 12 tests saved.
- `src/components/__tests__/geneticsScreen.render.test.tsx` — 3 tests saved.
- `src/components/__tests__/growthHiddenModule.render.test.tsx` — 2 tests saved.
- `src/components/__tests__/herdBulkActionBar.test.tsx` — 10 tests saved.
- `src/components/__tests__/herdCarrierFilter.test.tsx` — 5 tests saved.
- `src/components/__tests__/herdLightboxes.render.test.tsx` — 3 tests saved.
- `src/components/__tests__/herdScreenStoreProps.test.ts` — 8 tests saved.
- `src/components/__tests__/hiddenModuleDoors.render.test.tsx` — 1 tests saved.
- `src/components/__tests__/judgeClubModal.render.test.tsx` — 2 tests saved.
- `src/components/__tests__/judgeClubsTab.render.test.tsx` — 3 tests saved.
- `src/components/__tests__/judgeContractsTab.render.test.tsx` — 2 tests saved.
- `src/components/__tests__/judgeExpenseModal.render.test.tsx` — 2 tests saved.
- `src/components/__tests__/judgeExpensesTab.render.test.tsx` — 3 tests saved.
- `src/components/__tests__/judgePrintPreviews.render.test.tsx` — 2 tests saved.
- `src/components/__tests__/judgeShowsTab.render.test.tsx` — 3 tests saved.
- `src/components/__tests__/navigationLandmarks.test.tsx` — 2 tests saved.
- `src/components/__tests__/phoneTapAndContrastFix.test.tsx` — 2 tests saved.
- `src/components/__tests__/restoreResultCard.render.test.tsx` — 2 tests saved.
- `src/components/__tests__/settingsEraseAllPosition.test.tsx` — 1 tests saved.
- `src/components/__tests__/weightFieldLayout.test.tsx` — 2 tests saved.

**Total saved: 83 tests in 23 files.** No fixes in the read-only review round.

### Done — deletion pass, 2026-12-20

Landed on `main` in merge `1e3cd175d` (branch `queue-1797792299562-4f39e9359`), cut from `origin/main` `8a96a2002`: **23 of 23 files deleted** in commit `524e1a19fb333c01f0f42aa0bf0d598f93db79b8`; the five one-line assertions moved into staying tests in commit `b1556818f9df593dd6ff8e915341bd3c4552ae1b`, and the remaining protections were already covered. The moves and the deletes are separate commits so either can be dropped alone. Full unit suite on this branch: 853 test files passed, 1 failed (`src/domain/__tests__/openTaskRule.test.ts`, a pre-existing failure on `src/domain/taskMaster.ts:427` that also fails on clean `origin/main`); 9647 tests passed, 1 failed, 1 skipped; no deleted file was restored. All 23 source files were byte-identical to the review base `ac46a1d01` before deletion.

| File | Deleted | Where its protection lives now |
| --- | --- | --- |
| `src/components/__tests__/backControl.render.test.tsx` | Yes | `tasksScreen.render.test.tsx:89-98` (Back control label, 44px floor, top-left order, callback); `benchScreenFlows.render.test.tsx:614-616` (same shared control). |
| `src/components/__tests__/coloredGenotypeDisplay.render.test.tsx` | Yes — 1 assertion moved | `animalProfileView.render.test.tsx:1145-1158` — moved the fallback genotype text assertion (`A-B-`) into the genotype test. |
| `src/components/__tests__/exporterModuleMap.test.ts` | Yes | `backupExportSurfaces.render.test.tsx:343-362` — hiding every format module must remove the Exporters tab and heading; an unmapped exporter keeps them and fails. |
| `src/components/__tests__/facilityPenCard.render.test.tsx` | Yes | `facilityPenBoardFlows.render.test.tsx:232-249, 335-396` — pen card print, save, assign, over-capacity confirm, unassign and feed flows. |
| `src/components/__tests__/geneticsScreen.render.test.tsx` | Yes — 1 assertion moved | `componentsScreenResiduals.test.tsx` — new test `returns from the Genetics Lab to the hub`; moved the Back to Home callback assertion. |
| `src/components/__tests__/growthHiddenModule.render.test.tsx` | Yes | `navBars.render.test.tsx:60-97` (Growth link absent); `herdRegistry.render.test.tsx:741-756` (growth compare and chart hidden). |
| `src/components/__tests__/herdBulkActionBar.test.tsx` | Yes | `componentsRoutesAndPanelsTailResiduals.test.tsx:353-362` (archive ticked ids, clear selection, confirm); `herdRegistry.render.test.tsx:759-770`. |
| `src/components/__tests__/herdCarrierFilter.test.tsx` | Yes — 1 assertion moved | `herdScreenBulkAndFilters.render.test.tsx` — new test `offers the carrier filter modes once the genetics module is on`; moved the six-option assertion. |
| `src/components/__tests__/herdLightboxes.render.test.tsx` | Yes | `herdScreenResiduals.render.test.tsx:369-386` — E-Leg certificate preview opens and closes from its close button. |
| `src/components/__tests__/herdScreenStoreProps.test.ts` | Yes | `herdRegistry.render.test.tsx:1141-1157` — real HerdScreen save adapter sends the editor `undefined` sentinel; `herdScreenBulkAndFilters.render.test.tsx:686-703` — conflict alert restore adapter. |
| `src/components/__tests__/hiddenModuleDoors.render.test.tsx` | Yes — 1 assertion moved | `backupExportSurfaces.render.test.tsx:343-362` — moved the Printable Reports door absent assertion; `hiddenOmissionPlan.test.ts:214-218` — stub table. |
| `src/components/__tests__/judgeClubModal.render.test.tsx` | Yes | `judgeNotebook.render.test.tsx:451-512` — club edit prefill and blank-name refusal. |
| `src/components/__tests__/judgeClubsTab.render.test.tsx` | Yes | `judgeNotebook.render.test.tsx:451-511` — club list, search and delete confirm. |
| `src/components/__tests__/judgeContractsTab.render.test.tsx` | Yes | `judgeNotebookScreenFlows.render.test.tsx:201-221, 249-258` — contract table and agreement preview. |
| `src/components/__tests__/judgeExpenseModal.render.test.tsx` | Yes | `judgeNotebook.render.test.tsx:374-447` — expense edit prefill, blank refusal and save payload. |
| `src/components/__tests__/judgeExpensesTab.render.test.tsx` | Yes | `judgeNotebook.render.test.tsx:374-447` — expense list, search/category filter, reimburse, edit, delete and log. |
| `src/components/__tests__/judgePrintPreviews.render.test.tsx` | Yes | `judgeNotebookScreenFlows.render.test.tsx:392-405, 249-258` — annual summary and agreement print previews. |
| `src/components/__tests__/judgeShowsTab.render.test.tsx` | Yes | `judgeNotebook.render.test.tsx:213-230, 243-273` — show assignments and search/bid/contract/timeframe filters. |
| `src/components/__tests__/navigationLandmarks.test.tsx` | Yes | `navBars.render.test.tsx:15-60, 96` — distinct `Primary Navigation` and `Mobile Bottom Navigation` landmark names. |
| `src/components/__tests__/phoneTapAndContrastFix.test.tsx` | Yes | `tasksScreen.render.test.tsx:89-98` — phone Back control uses `min-h-[44px]`; `themeContrastPins.test.ts:35-55` — theme contrast pins. |
| `src/components/__tests__/restoreResultCard.render.test.tsx` | Yes | `importExportHubBackupRestore.render.test.tsx:451-467, 840-866` — restore status lines and summary render through `RestoreResultCard`. |
| `src/components/__tests__/settingsEraseAllPosition.test.tsx` | Yes — 1 assertion moved | `settingsAndSyncScreenFlows.render.test.tsx` — first test; moved the order assertion that factory reset follows every section. |
| `src/components/__tests__/weightFieldLayout.test.tsx` | Yes | `animalEditorModal.render.test.tsx:238-248` — compact `g`/`kg` unit labels keep full accessible names. |
