/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Raw Admin module reference data (`@app/moduleReferenceTable.ts`). Split from
 * `adminModuleReference.ts` so the chart helpers stay cheap to read. Keep values, ids, order and
 * types unchanged.
 *
 * PART 1 — FOR HUMANS: Raw Admin module reference data: each module's backing, evidence status, check author and hide effect, split from the module reference helper so chart helpers stay cheap to read.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */

import type { AppModuleId } from './ModuleHider';

/**
 * What backs a module, as far as this repo can show.
 *
 * - `tested` — a suite in the repo drives it; `suite` names the file.
 * - `untested` — the code exists, but no evidence proves it works on real input; `suite`, when
 *   named, covers an invented sample.
 * - `nothing` — no implementation behind the id at all; it exists only in the hide list.
 */
export type ModuleEvidence = 'tested' | 'untested' | 'nothing';

/** Who ran a check outside the automated suite. */
export type ModuleCheckAuthor = 'ai' | 'human';

/** One confirmation that a module was exercised by something other than its suite. */
export interface ModuleCheck {
  readonly by: ModuleCheckAuthor;
  /** Who did it, kept so the chart names the checker rather than an anonymous tick. */
  readonly who: string;
  /** ISO date the check happened. */
  readonly on: string;
  /** What was actually exercised, in one sentence. */
  readonly what: string;
}

/**
 * What flipping a module to `hidden` actually does.
 *
 * - `screen` — the id is a route id, so the screen, its nav entry, its shortcut and its chunk go away.
 * - `launcher` — the id has no route; specific launcher buttons check it and disappear.
 * - `controls` — the id has no route; in-canvas controls and the overlay they own check it and disappear.
 * - `none` — nothing reads the id, so hiding it changes nothing at runtime.
 */
export type ModuleHideEffect = 'screen' | 'launcher' | 'controls' | 'none';

/** One row of human copy for a registered module. */
export interface ModuleReference {
  readonly id: AppModuleId;
  /** Short human name for the chart. */
  readonly title: string;
  /** One sentence: what the module is for. */
  readonly summary: string;
  /** The suite that drives it, repo-relative, or `null` when nothing does. */
  readonly suite: string | null;
  /** Evidence class, kept consistent with `suite` by the test beside this file. */
  readonly evidence: ModuleEvidence;
  /** What hiding the module removes. */
  readonly hideEffect: ModuleHideEffect;
  /** Where the id is read, or why flipping it does nothing. */
  readonly hideNote: string;
  /** Outside-suite confirmations, one per checker; absent means only the suite has run it. */
  readonly checks?: readonly ModuleCheck[];
}

export type ModuleReferenceTable = Readonly<Record<AppModuleId, ModuleReference>>;

/**
 * The copy for every registered module.
 *
 * `AppModuleId` is derived from the two id lists in `./appConfig`, so this record cannot drift:
 * a new module id is a compile error here until it is described, and a removed id is a compile
 * error until its entry goes.
 */
export const ADMIN_MODULE_REFERENCE_TABLE: ModuleReferenceTable = {
  // ── Framework: plumbing the shell ships ────────────────────────────────────────────────
  admin: {
    id: 'admin',
    title: 'Admin',
    summary:
      'This page: operator tools in one place, plus the module chart you are reading. Registered as a framework module so it appears in its own hide list.',
    suite: 'src/components/__tests__/adminScreen.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden in the keeper build because Admin is the dev team’s tool and is meant to be hidden out of a release build; only the owner’s dev preview compiles it on. Route id — hiding it removes the page, the header Admin button, its Settings launcher, and the Prompts Directory and Suggestion Backlog it owns, plus the Module reference page it hosts. The change lands at the next build.',
  },
  development: {
    id: 'development',
    title: 'Development console',
    summary: 'Storage, runtime, logs and the armed maintenance resets.',
    suite: 'src/components/__tests__/developmentConsole.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote: 'Removes the console route, so a link to /development/ says it is switched off.',
  },
  'read-only-safe-mode': {
    id: 'read-only-safe-mode',
    title: 'Read-Only Safe Mode',
    summary:
      'Blocks all herd data writes while browsing and exporting stay available, with a persistent top banner and an explicit exit.',
    suite: 'src/domain/__tests__/readOnlySafeMode.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route: ships hidden by default. The shell banner is gated on this module at runtime; the Developer page toggle and the ?safe=1 recovery link set a browser-local override that turns the feature and its banner on without a rebuild. Exiting safe mode clears the override.',
  },
  documentation: {
    id: 'documentation',
    title: 'Documentation & Species Guides',
    summary:
      'The in-app guides for everyday workflows and each species. The guides are not written yet, so the section ships hidden and no door opens it.',
    suite: 'src/components/__tests__/HelpDocumentationModal.test.tsx',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'No route: three doors check the id — the Settings Help Guides launcher, the About window button and the button inside the keyboard-shortcuts dialog — and its modal file is stubbed out of the next build. The shortcuts dialog itself is a separate file and stays.',
  },
  workflows: {
    id: 'workflows',
    title: 'Admin workflows',
    summary:
      'The read-only workflow directory: every .github/workflows file, grouped by the work it does, with the human summary from the top of each file. Owned by Admin, so it leaves with it.',
    suite: 'src/app/__tests__/adminWorkflowsCatalog.test.ts',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Follows Admin: hiding Admin removes this page, its card and the generated catalog with it. The change lands at the next build.',
  },
  prompts: {
    id: 'prompts',
    title: 'Prompts Directory',
    summary:
      'The prompt inventory: every system instruction this project keeps, with its status and purpose. Owned by Admin, so it is reached from there and leaves with it.',
    suite: 'src/domain/__tests__/verifyDecisions.test.ts',
    evidence: 'untested',
    hideEffect: 'screen',
    hideNote:
      'Follows Admin: its own status is only half the answer — hiding Admin removes this screen, its card and its Admin card too. The change lands at the next build.',
  },
  'hider-helper': {
    id: 'hider-helper',
    title: 'Hide Module Helper',
    summary:
      'The read-only Admin helper for the hide-module system: the module reference chart and the live switch list with the copyable MODULE_STATUS block. Owned by Admin, so it leaves with it.',
    suite: 'src/components/__tests__/hideModuleHelperPage.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Follows Admin: hiding Admin removes this helper page, its card and its Admin door, while the hide-module engine itself stays active.',
  },
  'hide-module': {
    id: 'hide-module',
    title: 'Hide Module (Module Hider)',
    summary:
      'The four-part module-hiding engine: runtime surface filter (moduleHiderIds.ts / ModuleHider.ts), build-time screen/panel stubber (vite-plugin-omit-hidden-screens.ts), public/ payload pruner (vite-plugin-omit-hidden-payloads.ts), and changelog synchronizer (changelog-modules.ts).',
    suite: 'src/app/__tests__/moduleHider.test.ts',
    evidence: 'tested',
    hideEffect: 'none',
    hideNote:
      'Not hideable: this is the switchboard itself. It stays active in every build so it can keep admin (including hider-helper) and other hidden modules turned off.',
  },
  suggestions: {
    id: 'suggestions',
    title: 'Suggestion Backlog',
    summary:
      'The owner\'s scratch pad of ideas, worked one entry at a time between releases. Owned by Admin, so it is reached from there and leaves with it.',
    suite: 'src/components/__tests__/suggestionsIdeasPort.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Follows Admin: its own status is only half the answer — hiding Admin removes this screen, its card and its Admin card too. The change lands at the next build.',
  },
  'csv-importer': {
    id: 'csv-importer',
    title: 'CSV importer',
    summary:
      'Reads third-party herd exports (HerdBoss, spreadsheets, generic CSV) and maps their columns onto animal records.',
    suite: 'src/domain/__tests__/herdBossImporter.test.ts',
    evidence: 'untested',
    hideEffect: 'launcher',
    hideNote:
      'Read by Import/Export: the File type selector only offers the spreadsheet/JSON importer while this module is active, and the importer panel and OCR queue go when no importer module is left — the panel is stubbed out of the hub chunk then, so no format loses it early.',
  },
  'csv-exporter': {
    id: 'csv-exporter',
    title: 'CSV exporter',
    summary: 'Writes animals, ledger and care records out as spreadsheet-safe CSV, plus one animal as a transfer file.',
    suite: 'src/domain/__tests__/csvExport.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Three exporter cards leave the hub: Herd, Breed Registry & Show Worksheets and Animal Transfer File. The exporter section is stubbed only once every export format is hidden.',
  },
  'backup-vault': {
    id: 'backup-vault',
    title: 'Backup vault',
    summary:
      'Portable encrypted backup envelopes, rolling snapshots and the restore path behind Import/Export.',
    suite: 'src/domain/__tests__/backupVault.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'The hub loses the local vault panel and its telemetry tile, and the panel is stubbed out of the hub chunk at the next build; the native JSON/ZIP/SQLite backup and restore stay, because that is the app\'s own disaster recovery.',
  },
  'ics-calendar': {
    id: 'ics-calendar',
    title: 'ICS calendar',
    summary:
      'Builds the .ics files and Google/Outlook links for breeding, kindling, weaning and task dates.',
    suite: 'src/domain/__tests__/calendarExport.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'The calendar card leaves the hub, the Calendar Integration subunit and its jump link leave Settings, and the .ICS hand-off buttons go with it; the confirmation modal is stubbed out of the build at the next build, while the .ics builder code stays with the boot wiring that imports it.',
  },
  'ocr-parser': {
    id: 'ocr-parser',
    title: 'OCR parser',
    summary:
      'Reads text off pedigree cards and vet documents and turns it into animal fields for review before import.',
    suite: 'src/domain/__tests__/pedigreeOcrParser.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden for its payload size. The Offline Paper & PDF Pedigree Scanner leaves the importer it stages into, its engine folder leaves the release, and the scanner panel is stubbed out of the import hub’s chunk at the next build. The importer itself stays while one of its own modules is active.',
  },
  'p2p-sync': {
    id: 'p2p-sync',
    title: 'LAN device-to-device sync',
    summary:
      'The WebRTC/LAN delta exchange: two devices on the same network swap changes through a pairing code, with no server. This is not the printed QR code path — a QR code only opens a record, it never transfers a herd.',
    suite: 'src/domain/__tests__/p2pSyncProtocol.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden because LAN device-to-device sync is not part of this release. The shared Sync / Multi-Device panel leaves the hub — stubbed out of the hub chunk at the next build once cloud folder sync is hidden too — and the All Species Gantt loses its LAN outbox trigger and drawer. The delta outbox and protocol facades stay, because the store and the scheduler drive them.',
  },
  'cloud-sync': {
    id: 'cloud-sync',
    title: 'Cloud folder sync',
    summary:
      'Optional sync through a user-chosen cloud folder (Drive or a local folder), including permission re-confirmation.',
    suite: 'src/domain/__tests__/cloudAppFolderSync.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden because cloud folder sync is not part of this release. The shared Sync / Multi-Device panel leaves the hub — stubbed out of the hub chunk at the next build because its peer half is hidden too — and Settings loses the cloud quota alert and the peer/cloud preview notice; the folder adapter stays for the Settings actions.',
  },
  herdboss: {
    id: 'herdboss',
    title: 'HerdBoss transfer',
    summary:
      'The HerdBoss round trip: its multi-ZIP importer and the relational four-table transfer bundle that re-imports cleanly.',
    suite: 'src/domain/__tests__/herdBossImporter.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden and stubbed out of the keeper build as an unproven import until a real export proves it; the 2026-12-21 Evans ruling names HerdBoss as the same unproven-import case (EVANS-READER-1). Both directions leave together — the HerdBoss entry in the File type selector and the HerdBoss Transfer Tables card leave the hub, and its reader is stubbed out of the build at the next build, taking the four-table parsing files with it. The transfer-table exporter descriptor stays in the shared exporters registry, where the hub still lists it.',
  },
  evans: {
    id: 'evans',
    title: 'Evans XML import and export',
    summary:
      'Reads an Evans XML export (the ExportedData .XML file, not a .XPEDX file) into a review, installs the animals with their sire and dam links, and writes the same XML shape back out.',
    suite: 'src/domain/__tests__/importerHelpers.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden until a real Evans XML export proves the import (Bea, 2026-12-21, under Kim’s 2026-12-14 rule). The Evans XML entry leaves the File type selector and the export card leaves the hub; the reader, preview and writer are stubbed out of the keeper build, so the keeper precache carries none of its bytes. Unhiding is a separate landing after the real-file proof.',
  },
  'pedigree-print': {
    id: 'pedigree-print',
    title: 'Formal pedigree certificate',
    summary:
      'Writes the formal multi-generation pedigree as .HTM for browser print or PDF — the same document the pedigree screen previews and prints. “Classic Full Tree” is only one layout preset of it, not a file format or another app’s file.',
    suite: 'src/domain/__tests__/exportersRegistry.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Only the Formal Pedigree card leaves the hub; the pedigree screen’s own preview and print stay, because they call the same builder directly. The exporter section is stubbed only once every export format is hidden.',
  },
  'pedigree-cards': {
    id: 'pedigree-cards',
    title: 'Share cards & breeder showcase',
    summary:
      'The shareable pedigree card and the zero-server breeder showcase with its for-sale catalog page.',
    suite: 'src/domain/__tests__/exportersRegistry.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden because the sales/showcase documents were never proven on a device, and the core promise is the ordinary pedigree. The two shareable document cards leave the hub, the herd toolbar loses its For-Sale Catalog button, the animal page loses Showcase, and the animal editor stops offering the For Sale listing block. The formal certificate, its print/save and Share .HTM stay. The exporter section is stubbed only once every export format is hidden.',
  },
  'cage-cards': {
    id: 'cage-cards',
    title: 'Cage, hutch & pen cards',
    summary:
      'The 4×2 thermal cage card, hutch card and pen name tag, and the 8-up cage-card sheet with cut guides.',
    suite: 'src/domain/__tests__/batchPrint.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden for this tag because the printed card surface has not been verified against a real thermal printer or sheet cut. The animal page loses Cage Card, the facility pen board loses its plain card buttons, and batch print loses its Cage Cards layout; the pedigree layouts and the shared card builders stay. The QR card buttons belong to `qr-codes`, not to this module, and keep printing with QR codes still inside them.',
  },
  importExport: {
    id: 'importExport',
    title: 'Import/Export',
    summary:
      'The single screen for backup, restore, import, archive and raw database export — one place instead of scattered buttons.',
    suite: 'src/components/__tests__/importExportHubBackupRestore.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Route id — hiding it removes the hub screen, nav entry and shortcut. The change lands at the next build.',
  },

  // ── Content: screens and feature packs ─────────────────────────────────────────────────
  dashboard: {
    id: 'dashboard',
    title: 'Species Dashboard',
    summary:
      'The per-species start screen: pregnancies due, today’s tasks, ready-to-breed animals and quick actions.',
    suite: 'src/components/__tests__/speciesDashboardHub.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Route id — hiding it removes the screen, its cards and its shortcuts. The change lands at the next build.',
  },
  herd: {
    id: 'herd',
    title: 'Herd Registry',
    summary:
      'Every animal for the active species: search, filters, sorting, bulk archive and the animal care page.',
    suite: 'src/components/__tests__/herdRegistry.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Route id — hiding it removes the registry and every card that links to it. The change lands at the next build.',
  },
  bench: {
    id: 'bench',
    title: 'Bench',
    summary:
      'The working bench: pairing plans, litters in progress and the side-by-side comparisons used while breeding.',
    suite: 'src/components/__tests__/reportsJournalBench.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Route id — hiding it removes the bench screen and its nav entry; the dashboard keeps no bench card. The change lands at the next build.',
  },
  breeding: {
    id: 'breeding',
    title: 'Breeding lab',
    summary:
      'Breeding records, due-date maths, pairing matrix and the genetics prediction behind a planned litter.',
    suite: 'src/components/__tests__/breedingScreen.deep.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Route id — also removed from the dashboard quick actions. The change lands at the next build.',
  },
  growth: {
    id: 'growth',
    title: 'Growth & Survival Lab',
    summary:
      'Comparative weight-at-age curves, rate of gain (ADG) charts, target curves and litter survival rankings.',
    suite: 'src/components/__tests__/growthAndSurvivalLab.deep.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden by Kim’s HIDE-GROWTH-1 ruling (2026-12-15). Route id — owned by breeding; hiding it removes the Growth & Survival Lab screen, its Breeding page button, the top-bar link, the animal-page Growth Chart button, the herd bulk Compare Rate of Gain button and the litter outcome milestones card. Stored weights, target curves and milestones stay readable in backups and imports.',
  },
  pedigree: {
    id: 'pedigree',
    title: 'Pedigree Explorer',
    summary:
      'Interactive ancestry tree with inbreeding coefficients, ancestor drilling and printable pedigrees.',
    suite: 'src/components/__tests__/pedigreeExplorer.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Route id — hiding it removes the ancestry explorer and its nav entry; no other screen embeds the tree. The change lands at the next build.',
    checks: [
      {
        by: 'ai',
        who: 'Codebuff',
        on: '2026-12-03',
        what: 'Primary photo is passed into the printed .HTM / PDF pedigree and the shareable card, and the Settings toggle suppresses it again.',
      },
    ],
  },
  feed: {
    id: 'feed',
    title: 'Feed Ledger',
    summary:
      'Feed batches, allocations and cost per animal, with inventory tracking and consumption history.',
    suite: 'src/components/__tests__/feedLedger.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden by Kim’s decision of 2026-12-14: Feed stays off for now; it is intertwined with the other four and returning alone will be messy, so it needs its own proof. Route id — also removed from the dashboard cards. The change lands at the next build.',
  },
  economics: {
    id: 'economics',
    title: 'Economics & 4-H Ledger',
    summary:
      'Income and expenses, per-animal profitability, processing schedules and the youth project book.',
    suite: 'src/components/__tests__/economicsLedger.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden because the Economics ledger is not part of this release. Route id — also removed from the dashboard cards. The change lands at the next build.',
  },
  crm: {
    id: 'crm',
    title: 'Client CRM & Waitlist',
    summary:
      'Buyer contacts, waitlist entries and reservations, so a litter can be spoken for before it is born.',
    suite: 'src/components/__tests__/clientCrm.deep.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden by Kim’s decision of 2026-12-14: Client CRM stays off for now, not ready; it is not bundled with the other four and may return on its own with its own proof. Route id — also removed from the dashboard cards. The change lands at the next build.',
  },
  reports: {
    id: 'reports',
    title: 'Reports',
    summary:
      'Generated herd, breeding and financial reports, plus the report catalogue and its export formats.',
    suite: 'src/components/__tests__/reportsJournalBench.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden for this release as a scope cut, not a fault (switched off 2026-12-07 in commit d8a2db74b; recorded in REPORTS_MODULE_OFF_BY_DEFAULT). Route id — hiding it removes the reports screen, its report catalogue and its nav entry. The change lands at the next build.',
  },
  memo: {
    id: 'memo',
    title: 'Species memo',
    summary:
      'A permanent scratch pad per species, opened from that species panel, with basic formatting. Once it holds saved text, that species panel on the All Species home screen raises a dismissible “Memo Pad Notes” reminder with a preview and an Open Pad button.',
    suite: 'src/domain/__tests__/speciesMemo.test.ts',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Route id — hiding it removes the memo screen, its dashboard cards, and the home-panel reminder that opens it. The change lands at the next build.',
  },
  journal: {
    id: 'journal',
    title: 'Personal Journal',
    summary: 'Dated journal entries per species, attached to animals when it matters.',
    suite: 'src/components/__tests__/journalScreen.deep.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden by Kim’s choice (2026-12-12) for the lean V3 release; turning it on needs a real door in the same change. Route id — also removed from the dashboard cards. The change lands at the next build.',
  },
  judge: {
    id: 'judge',
    title: "Judge's Notebook",
    summary:
      'Show judging: clubs, assignments and expenses, kept separate from the herd economics ledger.',
    suite: 'src/components/__tests__/judgeNotebook.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden by Kim’s decision of 2026-12-14: Judge’s Notebook stays off for now and may return on its own with its own proof. Route id — also removed from the dashboard cards.',
  },
  genetics: {
    id: 'genetics',
    title: 'Genetics',
    summary:
      'The carrier/genotype engine and the coat sandbox: predicted genotypes, carrier status and pairing outcomes.',
    suite: 'src/domain/__tests__/geneticsEngine.test.ts',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden by Kim’s decision of 2026-12-14: the Genetics Lab stays off for now and may return on its own with its own proof. Hides the Genetics Lab screen and the hub launcher; the carrier engine still ships inside breeding and the bench, so those keep their predictions.',
  },
  tasks: {
    id: 'tasks',
    title: 'Tasks',
    summary:
      'The species task list: add a task, tick it off or delete it, and open the animal it belongs to; the hub task block and launcher are the same module.',
    suite: 'src/components/__tests__/tasksScreen.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hides the Tasks screen, its hub launcher and hub task block, the Home task count, task alert and Week Ahead card, the phone More entry, and the calendar export and task alarm controls in Settings; task records stay and nothing is deleted.',
  },
  shows: {
    id: 'shows',
    title: 'Shows & Events',
    summary:
      'The exhibitor show ledger for a species: show strings, entry deadlines, entered animals, placements, awards, judge notes, E-Leg certificates, and the entry-form and remark-card documents.',
    suite: 'src/components/__tests__/showsScreen.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden by Kim’s ruling (2026-12-13): Shows goes out of sight and returns later with legs and judges. Hides the Shows & Events screen and its screen chunk, the whole Shows & Events card and its "Open Shows & Events" button on the species hub, the Shows tile in the hub pulse strip, the Shows entry in the phone More sheet, the Show Season Kickoff pack in Seasonal Checklists, Show Legs Won in the animal editor, the show parts of the care journal heading and its show entries, the show counts and show events in the Breeding Calendar, and the show columns and metrics in the Male and Female reports; show records stay on the animal and its Show Legs / GC honors block and awards line stay, and the judge notebook in judge is unaffected.',
  },
  'e-legs': {
    id: 'e-legs',
    title: 'E-Legs',
    summary:
      "The leg ledger for a species: each animal's effective legs toward a Grand Championship, the judges who gave them, certificate numbers, the certificate vault, and logging a leg from one place.",
    suite: 'src/components/__tests__/eLegsScreen.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden by Kim’s ruling (2026-12-13): E-Legs is hidden and the legs an animal earned stay on the animal; the screen returns with legs and judges. Hides the E-Legs screen and its screen chunk plus the E-Legs button on the herd screen (stubbed out of the build), and the E-Leg certificate thumbnails and their captions on the animal profile (the E-Leg Certificates heading and its count stay); show records and certificate photos stay in shows, the animal profile keeps its read-only leg summary, and no leg count changes.',
  },
  calendar: {
    id: 'calendar',
    title: 'Calendar',
    summary:
      'One month view of everything dated for a species: shows and entry deadlines, open tasks, and breedings (bred and due), with moon phases and holiday markers.',
    suite: 'src/components/__tests__/calendarScreen.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden by Kim’s decision of 2026-12-14: Calendar stays off for now, and its doors leave with the module. Hides the Calendar screen and its screen chunk, the Calendar entry in the phone More sheet, the Calendar option in the phone Customize bar slots and the hub QUICK ACTIONS → Customize slots, the Calendar result in the Quick-Jump Finder, and the calendar sync words in the Shortcuts Help Settings row; show, task and breeding records stay, the breeding calendar in Breeding keeps its own month grid, and the screen returns when the door is built.',
  },
  healthReference: {
    id: 'healthReference',
    title: 'Health Library',
    summary:
      'The offline health reference wikis and locally stored vet PDFs, opened from the animal page, the dashboard and Settings.',
    suite: 'src/domain/__tests__/healthReference.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden because the local health wiki and vet PDF library are not ready for keepers. No route: hiding it removes the Home vet PDF backup reminder banner with its Mark Backed Up Today, Open Vet PDF Folder and Snooze 7d buttons; the Health Library button in Settings; the Health Wikis & Vet PDFs button in Settings → Backup, Install & Shortcuts (where the heading changes from Backup & Health Library to Backup); the Health Wikis & Vet PDFs buttons on the hub and the animal page; and the Health Library modal. The phone More sheet has no Health entry either way. Its module is stubbed out of the build at the next build; the vet PDF reminder leaves, while the reminder engine stays in the shell.',
  },
  binder: {
    id: 'binder',
    title: 'Binder',
    summary:
      'The printable per-species reference book: table of contents, herd sheets, embedded pedigrees, breedings, cages and memos.',
    suite: 'src/domain/__tests__/binder.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden because the printable binder is not part of this release. No route: hiding it removes the Printable Binder pulse card (Printable Binder / Print, PDF or .HTM book), the hub header button Printable Rabbit Binder, and changes the hub backup button from Backup Rabbit (.ZIP + Binder) to Backup Rabbit (.ZIP); closes the Rabbit Binder modal and its options with no opener left; the binder option bar leaves through the build stubs, so Ink-Saver (Black & White) leaves shared print previews such as Pedigree Export .HTM / Print PDF; in Import/Export the Complete Backup + Binders (.ZIP) button becomes Complete Backup (.ZIP), the Export Rabbit Printable Binder (.HTM) exporter and the Include archived / sold in Binder label leave, and the Include printable Binder pages in the complete backup checkbox stays visible as it is. The print modal and the binder generator are shared with screens that stay, as MODULE_SHARED_CODE records; nothing else is removed.',
  },
  'qr-codes': {
    id: 'qr-codes',
    title: 'QR codes & scannable cards',
    summary:
      'The offline QR payload and its printed home: the QR card buttons on the species hub and facility board, the batch-print QR toggle, and the QR block on a thermal cage card.',
    suite: 'src/domain/__tests__/qrCode.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'No route: QR buttons leave species hub, facility board — hub QR Cards, herd toolbar and Bench header Scan Card, facility Print All QR Cards, Print Row QR Cards (N). Cages subtitle Visual hutch-row board & QR cage cards → Visual hutch-row board. Batch print loses QR Cards (8-Up) layout and QR Profile Codes checkbox; QR Cage Cards — Rabbit Facility (11) preview and phone-scan note leave; single cage card preview loses QR Profile Code checkbox and QR Barn Card label preset; printed cage card has no QR block. Cards, QR codec, deep-link payload stay. OPEN: share card QR decodes to local address, no pedigree, opens nothing on buyer’s phone (card words fixed 7c470ae21); qr-codes not in V3 tag. 3 questions for Kim next worked: keep share card QR; apply/retire PEDIGREE_QR_GENERATIONS = 3; is pedigree QR reachable in keeper build?',
  },
  'youth-4h-books': {
    id: 'youth-4h-books',
    title: '4-H project books',
    summary:
      'One 4-H youth project record book per project year: member, club, enrolled stock, feed logs and a printable completion report.',
    suite: 'src/components/__tests__/economicsLedger.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden with Economics ledger; no route. 4-H · 2026 Active Walk 4-H Book card leaves Economics project list; 4-H Youth Project leaves project book modal; 4-H — Walk 4-H Book (2026) leaves ledger link select; no 4-H book listed/created; FFA books unaffected. New Project Book stays: opens Create FFA Project Book, loses 4-H Youth Project; Club / FFA Chapter → FFA Chapter. Shared tab → FFA Project Books (1). FFA · 2026 Active Walk FFA Book card stays; FFA creation works; Link FFA Project Book (optional) keeps FFA option. Hub tile → Economics & FFA Ledger, 0 ledger · 0 yield · 1 FFA; heading → Rabbit Economics, Yields & FFA Books; subtitle loses 4-H / FFA; empty state → No FFA Project Record Books Yet / Create FFA Project Book. Ledger link field → Link FFA Project Book (optional); Reports → Youth / FFA, FFA Youth Project Books (Rabbit), 28 reports.',
  },
  'youth-ffa-books': {
    id: 'youth-ffa-books',
    title: 'FFA project books',
    summary:
      'One FFA supervised agricultural experience book per project year: chapter, advisor, enrolled stock, feed logs and a printable completion report.',
    suite: 'src/components/__tests__/economicsLedger.render.test.tsx',
    evidence: 'untested',
    hideEffect: 'launcher',
    hideNote:
      'FFA · 2026 Active Walk FFA Book card leaves Economics project list; FFA SAE / Project leaves project book modal; FFA — Walk FFA Book (2026) leaves ledger link select; no FFA book created. New Project Book stays: Create 4-H Project Book, 4-H Youth Project only; Club / FFA Chapter → Club / Chapter. Shared tab stays 4-H Project Books (1). 4-H · 2026 Active Walk 4-H Book card, 4-H creation stay; Link 4-H Project Book (optional) keeps 4-H option. Hub tile → Economics & 4-H Ledger, 0 ledger · 0 yield · 1 4-H; heading → Rabbit Economics, Yields & 4-H Books, subtitle loses / FFA; empty state → No 4-H Project Record Books Yet / Create 4-H Project Book. Reports: Youth / 4-H; 4-H Youth Project Books (Rabbit); 28 reports.',
  },
  cages: {
    id: 'cages',
    title: 'Cages, pens & the facility board',
    summary:
      'Housing locations with capacity, the species hub Cages & Pens block, the full-screen facility pen board, cage assignment fields on the animal profile/editor, and the Bench cage walkthrough.',
    suite: 'src/components/__tests__/cagesHiddenModule.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden by Kim’s HIDE-CAGES-1 ruling (2026-12-15) for V3. No route. Hidden: hub cage block, its over-capacity alert, full-screen Rabbit Facility Pen & Hutch-Row Board and animal profile/list/editor cage fields leave; Bench loses Cage Move, row filter and cage walkthrough, runs its animal walkthrough lane over stored cage assignments; stored cages and assignments, backups, CSV import/export and restores stay. Daily Chores and Bench Mode slot: Tasks + Breedings + Cages → Tasks + Breedings; Tap any checkbox cage-side to mark completed → Tap any checkbox to mark completed. Bench description changes; Cage Walkthrough Queue (11) → Animal Walkthrough Queue (11); Save & Next Cage → Save & Next Animal; working line loses Hutch cage suffix. Shortcuts Help Bench words change; herd search name loses or cage.',
  },
  wool: {
    id: 'wool',
    title: 'Wool & fiber harvests',
    summary:
      'Wool and fiber harvest records with prime and grade weights, 90-day yield and IAGARB 7-position scoring on the animal profile.',
    suite: 'src/components/__tests__/woolHiddenModule.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden by Kim’s WOOL-HIDE-1 ruling (2026-12-15): wool has many problems and is a specialty she is not qualified to assess, so the module ships hidden until it is proved right. No route: while hidden the animal-profile panel and its save/delete controls are stubbed out of the build and do not mount, the IAGARB layout leaves the pedigree print panel, and wool lines, sections and Fur/Wool document columns are omitted. Stored wool records, backups and restores stay untouched.',
  },
  'storage-forecast': {
    id: 'storage-forecast',
    title: 'Storage Forecast',
    summary:
      'A card inside Device Storage that shows quota used, recent growth, an honest fill-up window when history supports one, and the top space contributors with safe trim links.',
    suite: 'src/domain/__tests__/storageForecast.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden by Kim’s 2026-12-27 rule for a new feature beyond a small quality-of-life item. No route: hidden omits the Settings Storage card and stubs its module from keeper build. Card shows Storage Forecast, used/free, growth estimate sentence or Not enough growth history yet, top space contributors with record and photo counts, Backup Copies, Photo Management; nothing is deleted automatically. Stored localStorage history stays untouched.',
  },
  'rescue-bundle': {
    id: 'rescue-bundle',
    title: 'Rescue Bundle',
    summary:
      'A one-tap Download Rescue Bundle button on the Developer page and a quiet link in Backup Copies pack the database image, JSON mirror, rolling safety copies, diagnostics, recent error log and storage lane summary in a zip with an honest MANIFEST.txt. Home footer points to Developer.',
    suite: 'src/domain/__tests__/rescueBundleManifest.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden by Kim’s 2026-12-27 rule for a new feature beyond small quality-of-life work. No route: when hidden, Developer omits the Rescue Bundle card; Backup Copies omits the quiet link; both exports are stubbed out of keeper build. Home footer stays. Assembly is read-only and never writes or deletes stored data.',
  },
  'withdrawal-poster': {
    id: 'withdrawal-poster',
    title: 'Withdrawal Hold Board',
    summary:
      'Species Hub strip “Rabbit withdrawal holds” with Print Hold Board and a preview titled “Withdrawal Hold Board — Rabbit” (Share HTML File, Save HTML File, Print); prints an empty-state sheet (“No active withdrawal holds as of …”) or CLEAR DATE MISSING — HOLD.',
    suite: 'src/domain/__tests__/withdrawalHoldPoster.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route. Set `withdrawal-poster` ACTIVE. While hidden the Species Hub strip, Print Hold Board and preview leave, the poster and print preview are stubbed out of the keeper build, and Herd keeps Sort: Withdrawal Clear Date.',
  },
  'scoped-cache-reset': {
    id: 'scoped-cache-reset',
    title: 'Scoped Cache Reset',
    summary:
      'Path-scoped only Scoped Cache Reset panel in Database Health, Photo Pruner & Cache Recovery. It counts workers: “Service workers for this path: 1 to unregister; 1 other-scope worker(s) stay.” Clear App Shell Cache opens a warning that herd records, photos and browser database data are not touched; Confirm Clear App Cache or Cancel (Escape) follows, then “Cleared … Left … Herd records, photos and browser database data were not changed.” Sibling deployments and the pedigree-manual-offline cache stay.',
    suite: 'src/domain/__tests__/scopedCacheFilter.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route: while hidden Database Health, Photo Pruner & Cache Recovery omits the Scoped Cache Reset preview and button, and the panel module is stubbed out of the keeper build. Reset DB Connection (Keep Data), Purge Stale Caches + Retain Backup and Purge & Rebuild Local DB (Auto-Backup First) stay. Clearing is path-scoped and never deletes IndexedDB, OPFS or localStorage herd data.',
  },
  'linebreeding-map': {
    id: 'linebreeding-map',
    title: 'Linebreeding Map',
    summary:
      'Repeated-ancestor badges, exact Sire and Dam counts, and branch highlighting on the Pedigree canvas. A Linebreeding Map toggle shows the Repeated ancestors legend; an empty tree says 0 repeated and “No repeated ancestors in this N-generation tree.” Pick a legend row for “Highlighted …”; Clear highlight or Escape gives “Highlight cleared.” and off gives “Linebreeding map hidden.” No launcher and no Quick-Jump entry; reached only from Pedigree.',
    suite: 'src/domain/__tests__/linebreedingMap.test.ts',
    evidence: 'tested',
    hideEffect: 'controls',
    hideNote:
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route. Set `linebreeding-map` ACTIVE in src/app/moduleHiderIds.ts. While hidden the Pedigree canvas omits the map controls and overlay, and the panel module is stubbed out of the keeper build.',
  },
  descendants: {
    id: 'descendants',
    title: 'Descendant Poster',
    summary:
      'On the Pedigree screen only, with no launcher, route or Quick-Jump entry. When the chosen rabbit has offspring, the Kit (1): strip adds “1 child · 2 grandchildren · 3 descendants”, a Descendant Poster button (title “Print a descendant poster”) and an Active only checkbox. Active only is off by default and leaves archived, deceased and sold descendants in the chart; checked, it drops them and can show “0 children · 0 grandchildren · 0 descendants”. The preview is “Descendant Poster — <name>” with Share HTML File, Save HTML File and Print; the poster is headed “<workspace> · Rabbit · Descendant Chart”, shows status notes such as “(Archived)”, “Show winner · 2 legs” and “Printed … · Depth 4 · All descendants” or “Active only”, and says “No descendants recorded.” when the filtered chart is empty. Over 100 printed nodes it says “Showing first 100 of N descendants. The printed chart stops at 100 nodes; the total counts every generation up to depth 4.”',
    suite: 'src/domain/__tests__/descendantTree.test.ts',
    evidence: 'tested',
    hideEffect: 'controls',
    hideNote:
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route. Set `descendants` ACTIVE in src/app/moduleHiderIds.ts. While hidden the Pedigree Kit (1): chips and other Pedigree actions (Export .HTM / Print PDF, Blank Template, Transfer Packet, Emergency Summary) stay; the totals, Descendant Poster button and Active only checkbox leave, and the module is stubbed out of the keeper build.',
  },
  ownership: {
    id: 'ownership',
    title: 'Co-Ownership / Lease',
    summary:
      'In Edit on an animal only, with no launcher, route or Quick-Jump entry. An optional “Co-Ownership / Lease (optional)” fold holds “Arrangement” (“Sole owner”, “Co-owned”, “On lease”, “Stud service”), “Partner farm or person (optional)”, “Lease return date (optional)” and “Custom pedigree line (optional)” (placeholder “Owned by Farm A / Leased to Farm B”). The fold opens by itself when an arrangement, partner, date or custom line is saved. When the Shareable Pedigree Card is on, it prints “Owned by <owner> / Co-owned with <partner>”, “Owned by <owner> / Leased to <partner>” or “Owned by <owner> / Stud service: <partner>”; a custom line wins, and a plain Sole owner adds no line.',
    suite: 'src/domain/__tests__/ownershipAttribution.test.ts',
    evidence: 'tested',
    hideEffect: 'controls',
    hideNote:
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route. Set `ownership` ACTIVE in src/app/moduleHiderIds.ts. While hidden the animal editor omits the Co-Ownership / Lease (optional) fold; the Owner field, the More details (optional) folds and the rest of the editor stay. The keeper build stubs out the fold, its save helper and the Shareable Pedigree Card attribution line.',
  },
  'vet-visit-packet': {
    id: 'vet-visit-packet',
    title: 'Vet Visit Packet',
    summary:
      'On an animal profile only, from a “Vet Visit Packet” button (title “Print a one-page vet visit summary with weights, care notes and active withdrawal holds”); no route or Quick-Jump entry. The button opens a preview titled “Vet Visit Packet — <name>” with Share HTML File, Save HTML File and Print. The sheet is titled “Vet Visit Packet — <name>”, with “<workspace> · Prepared <date> · Offline summary from stored records” and the sections Signalment, Recent Weights (Up to 6), Active Medication Withdrawals, Care Notes — Last 14 Days and Owner Notes for the Vet. Missing values show Not recorded, no active holds says “None active as of <date>.”, and the footer says “Generated on this device from stored records. Blank fields mean no record was entered.”',
    suite: null,
    evidence: 'untested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route. Set `vet-visit-packet` ACTIVE in src/app/moduleHiderIds.ts. While hidden the animal profile omits the Vet Visit Packet button; Pedigree, Print or save PDF, Birth Certificate, Edit and the Weights & Care Journal stay, and the button module is stubbed out of the keeper build.',
  },
};

