/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The words behind the Admin module chart — what each module does, what hiding it actually changes, and which test drives it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin Module Reference (`@app/adminModuleReference.ts`).
 *
 * The chart the Admin screen renders is the app's own module registry (`APP_MODULES` in
 * `./ModuleHider`) joined to this table of human copy. Nothing here decides visibility: the
 * Module Hider is `FRAMEWORK_MODULE_IDS` / `CONTENT_MODULE_IDS` in `./ModuleHider`, and a module
 * is hidden by flipping its registration to `status: 'hidden'` in `./moduleHiderIds`. This file
 * only documents the consequence, including `MODULE_HIDER_BEHAVIOUR` — what hiding removes at
 * runtime and what it removes from the next build.
 *
 * The behavior contract lives here rather than in `ModuleHider.ts` on purpose (IMP-295): it is
 * prose, and `ModuleHider.ts` is in the boot chunk. Admin is a lazy route, so the words ship with
 * the page that shows them and cost the shell nothing.
 *
 * Accuracy is enforced by the compiler, not by prose: `ModuleReferenceTable` is a
 * `Record<AppModuleId, ModuleReference>`, so a module added to the registry without an entry
 * (or an entry left behind for a module that no longer exists) fails `tsc --noEmit`. The
 * `hideEffect` values were measured against the real call sites — `isAppRouteEnabled('<id>')`
 * and the feature-module registration ids — and are re-checked by `adminModuleReference.test.ts`.
 *
 * Verification has two axes, and a module does not need both: `evidence`/`suite` records the
 * automated suite that drives it, while `checks` records who exercised it outside that suite — an
 * agent (`ai`) or a person (`human`) — so the chart answers "who checked this?" without pretending
 * an automated run is a human sign-off, or the reverse.
 */

import {
  APP_MODULES,
  CONTENT_MODULE_IDS,
  FRAMEWORK_MODULE_IDS,
  type AppModuleId,
} from './ModuleHider';
import type { AppModuleRegistration, ModuleCategory, ModuleStatus } from '@engine/primitives/appConfig';

/**
 * What backs a module, as far as this repo can show.
 *
 * - `tested` — a suite in the repo drives it; `suite` names the file.
 * - `untested` — the code exists, but no evidence proves it works on real input; `suite`, when
 *   named, covers an invented sample.
 * - `nothing` — no implementation behind the id at all; it exists only in the hide list.
 */
type ModuleEvidence = 'tested' | 'untested' | 'nothing';

/** Who ran a check outside the automated suite. */
type ModuleCheckAuthor = 'ai' | 'human';

/** One confirmation that a module was exercised by something other than its suite. */
interface ModuleCheck {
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
 * - `none` — nothing reads the id, so hiding it changes nothing at runtime.
 */
type ModuleHideEffect = 'screen' | 'launcher' | 'none';

/** One row of human copy for a registered module. */
interface ModuleReference {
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

/** A registered module joined to its copy, ready for rendering. */
interface AdminModuleRow extends ModuleReference {
  readonly category: ModuleCategory;
  readonly status: ModuleStatus;
}

type ModuleReferenceTable = Readonly<Record<AppModuleId, ModuleReference>>;

/**
 * The copy for every registered module.
 *
 * `AppModuleId` is derived from the two id lists in `./appConfig`, so this record cannot drift:
 * a new module id is a compile error here until it is described, and a removed id is a compile
 * error until its entry goes.
 */
export const ADMIN_MODULE_REFERENCE: ModuleReferenceTable = {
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
    suite: 'src/domain/__tests__/evansImporterEntry.test.ts',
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
  'binder-export': {
    id: 'binder-export',
    title: 'Printable binder export',
    summary:
      'The printable per-species binder as a standalone .HTM export from the hub.',
    suite: 'src/domain/__tests__/exportersRegistry.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden as a scope cut, not by a ruling. The Printable Binder card leaves the Import/Export hub, so a keeper can no longer export the binder as a standalone .HTM file. The Binder content module and its print preview are separate and stay. The exporter section is stubbed only once every export format is hidden.',
  },
  'report-dto': {
    id: 'report-dto',
    title: 'Normalized report DTO',
    summary:
      'The normalized PDF-ready report DTO as .JSON, for a report pipeline outside the app.',
    suite: 'src/domain/__tests__/exportersRegistry.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden because no keeper screen uses the report JSON yet. The Normalized Species Report DTO (.JSON) card leaves the Import/Export hub, so a keeper can no longer download the PDF-ready report data. The Reports screen and its own report catalogue are a separate module. The exporter section is stubbed only once every export format is hidden.',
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
      'Hides the Tasks screen, its hub launcher and the hub task block; task records stay, so breeding check-offs and the calendar export keep working.',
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
      'Hidden by Kim’s ruling (2026-12-13): Shows goes out of sight and returns later with legs and judges. Hides the Shows & Events screen and its screen chunk, the "Open Shows & Events" button on the species hub card (the card keeps its upcoming and recorded counts), and the show columns and metrics in the Male and Female reports; show records stay and the judge notebook in judge is unaffected.',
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
      'Hidden by Kim’s ruling (2026-12-13): E-Legs is hidden and the legs an animal earned stay on the animal; the screen returns with legs and judges. Hides the E-Legs screen and its screen chunk plus the E-Legs button on the herd screen (stubbed out of the build); show records and certificate photos stay in shows, the animal profile keeps its read-only leg summary, and no leg count changes.',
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
      'Hidden by Kim’s decision of 2026-12-14: Calendar stays off for now, and it has no door in the app, so switching it on alone opens a screen nobody can reach until that door is built. Hides the Calendar screen and its screen chunk; show, task and breeding records stay, and the breeding calendar in Breeding keeps its own month grid.',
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
      'Hidden because the local health wiki and vet PDF library are not ready for keepers. No route: hiding it removes the Health Library button from Settings, the animal page and the species dashboard, and closes the Health Library modal. Its module is stubbed out of the build at the next build; the reminder engine stays in the shell.',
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
      'Hidden because the printable binder is not part of this release. No route: hiding it removes the Binder block from the species dashboard hub and closes its print modal, so a keeper can no longer open the printable per-species reference book from there. Nothing is stubbed — the print modal and the binder generator are shared with screens that stay, which `MODULE_SHARED_CODE` records.',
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
      'No route: the QR buttons leave the species hub and facility board, batch print loses its QR toggle and its QR Cards (8-Up) layout, and a cage card prints without its QR block; the cards themselves, the QR codec and the deep-link payload stay. OPEN — no decision needed today: the share card QR decodes to a local address with no pedigree and opens nothing on a buyer’s phone (card words fixed in 7c470ae21); qr-codes is not in the V3 tag. Three scope questions wait for Kim when qr-codes is next worked on: keep the share card QR, apply or retire PEDIGREE_QR_GENERATIONS = 3, and whether the pedigree QR is reachable in the keeper build.',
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
      'Hidden because 4-H project books belong to the hidden Economics ledger. No route of its own: a slice of the economics screen, gated where the 4-H books tab, list and New Book button are drawn. With it off, 4-H books are neither listed nor created; FFA books are unaffected.',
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
      'Hidden because FFA project books belong to the hidden Economics ledger. No route of its own: a slice of the economics screen, gated where the 4-H books tab, list and New Book button are drawn. With it off, FFA books are neither listed nor created; 4-H books are unaffected.',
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
      'Hidden by Kim’s HIDE-CAGES-1 ruling (2026-12-15) for V3. No route: while hidden the species hub cage block and its over-capacity alert, the animal profile/list/editor cage fields and the Bench cage walkthrough, row filter and cage move leave the app; Bench runs its animal walkthrough lane over stored cage assignments. Stored cages and cage assignments, backups, CSV import/export and restores stay untouched.',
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
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route: while hidden the Settings Storage section omits the card and the card module is stubbed out of the keeper build. Nothing is deleted automatically, and stored sample history stays in localStorage untouched.',
  },
  'rescue-bundle': {
    id: 'rescue-bundle',
    title: 'Rescue Bundle',
    summary:
      'A one-tap Download Rescue Bundle button on the Developer page and a quiet link in Backup Copies that packs the database image, JSON mirror, rolling safety copies, diagnostics, recent error log and storage lane summary into one zip with an honest MANIFEST.txt.',
    suite: 'src/domain/__tests__/rescueBundleManifest.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route: while hidden the Developer page omits the Rescue Bundle card, Backup Copies omits the quiet link, and both exports are stubbed out of the keeper build. Assembly is read-only and never writes or deletes stored data.',
  },
  'withdrawal-poster': {
    id: 'withdrawal-poster',
    title: 'Withdrawal Hold Poster',
    summary: 'Active withdrawal hold barn poster.',
    suite: 'src/domain/__tests__/withdrawalHoldPoster.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote: 'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route. Set `withdrawal-poster` ACTIVE.',
  },
  'scoped-cache-reset': {
    id: 'scoped-cache-reset',
    title: 'Scoped Cache Reset',
    summary:
      'A path-scoped preview and reset inside the Developer page cache recovery card that lists which browser caches and service workers belong to this deployment path, then clears only those and leaves sibling deployments and herd data alone.',
    suite: 'src/domain/__tests__/scopedCacheFilter.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route: while hidden the Developer page cache recovery card omits the Scoped Cache Reset preview and button, and the panel module is stubbed out of the keeper build. Clearing is path-scoped and never deletes IndexedDB, OPFS or localStorage herd data.',
  },
  'linebreeding-map': {
    id: 'linebreeding-map',
    title: 'Linebreeding Map',
    summary: 'Repeated-ancestor badges, exact Sire and Dam counts, and branch highlighting on the Pedigree canvas.',
    suite: 'src/domain/__tests__/linebreedingMap.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route. Set `linebreeding-map` ACTIVE in src/app/moduleHiderIds.ts. While hidden the Pedigree canvas omits the map controls and overlay, and the panel module is stubbed out of the keeper build.',
  },
  descendants: {
    id: 'descendants',
    title: 'Descendants',
    summary: 'Descendant chart poster.',
    suite: 'src/domain/__tests__/descendantTree.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote: 'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. Set `descendants` ACTIVE in src/app/moduleHiderIds.ts.',
  },
  ownership: {
    id: 'ownership',
    title: 'Ownership',
    summary: 'Lease and co-ownership.',
    suite: 'src/domain/__tests__/ownershipAttribution.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote: 'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. Set `ownership` ACTIVE in src/app/moduleHiderIds.ts.',
  },
  'vet-visit-packet': {
    id: 'vet-visit-packet',
    title: 'Veterinary Visit Packet',
    summary:
      'A one-page printable vet summary on the animal profile with signalment, recent weights, active withdrawal holds and the last 14 days of care notes.',
    suite: 'src/domain/__tests__/vetVisitPacket.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route. Set `vet-visit-packet` ACTIVE in src/app/moduleHiderIds.ts. While hidden the profile omits the Vet Visit Packet button and the panel module is stubbed out of the keeper build.',
  },
};

/** How each hide effect reads in the chart, and what it means. */
export const MODULE_HIDE_EFFECT_LABELS: Readonly<Record<ModuleHideEffect, string>> = Object.freeze({
  screen: 'Hides the screen',
  launcher: 'Hides its launchers',
  none: 'Is this even a thing?',
});

/** How each evidence class reads in the chart. */
export const MODULE_EVIDENCE_LABELS: Readonly<Record<ModuleEvidence, string>> = Object.freeze({
  tested: 'Tested as working',
  untested: 'Untested',
  nothing: 'No code found',
});

/** How a checker reads in the chart. */
export const MODULE_CHECK_LABELS: Readonly<Record<ModuleCheckAuthor, string>> = Object.freeze({
  ai: 'Checked by AI',
  human: 'Checked by a person',
});

/**
 * What hiding a module does, and what it deliberately leaves alone.
 *
 * The Admin chart renders both lists verbatim, so the answer to "does this also drop the code?"
 * lives in one place. Hiding is both a surface switch and a build switch: the runtime gate removes
 * the way in, and `scripts/vite-plugin-omit-hidden-screens.ts` stubs the screen's module so the
 * release bundle and its precache never contain it.
 */
export const MODULE_HIDER_BEHAVIOUR = Object.freeze({
  hides: Object.freeze([
    'The build: the next release build leaves a hidden screen’s module out of the bundle, so its chunk is neither served nor precached. `npm run dev` still serves it — the plugin is build-only.',
    'The crawl surface: a hidden screen’s prerendered page, its sitemap entry and the static nav link to it leave the build, so the site stops advertising a screen the app will not open.',
    'The install surface: a hidden screen’s app shortcut, and the file handler and share target while the import hub is off, leave the install manifest.',
    'The route: the screen never mounts, and its lazy chunk is never requested — the shell resolves a hidden route to All Species first.',
    'Navigation: desktop nav, mobile bar, footer hint and the keyboard shortcut, because they all read `isAppRouteEnabled`.',
    'Cards and hub blocks on the species dashboard, plus launcher buttons on Settings, the animal page and the home species panel.',
    'Reminders and prompts whose only job is to open that module — the memo pad alert is gated this way.',
  ]),
  keeps: Object.freeze([
    'Code another screen already uses: genetics inside breeding, the P2P protocol inside the scheduler, the import/export formats behind the hub. Those keep shipping, and `MODULE_SHARED_CODE` names the staying importer that needs each one.',
    'Storage, migrations and data paths: hiding never deletes, rewrites or migrates a record.',
    'A hidden module you switch back on returns with the next build — the setting cannot bring code back that the build already left out.',
    'An id that nothing reads: the chart marks those “Is this even a thing?”, and hiding them changes nothing at runtime.',
  ]),
});

/** The one-line legend the Admin screen prints under the chart. */
export const MODULE_CHART_LEGEND: readonly string[] = Object.freeze([
  'Hides the screen — the id is a route id, so the page, its navigation entry and its shortcut go away at once, and the next build leaves its module out of the bundle.',
  'Hides its launchers — the module has no route; the buttons that open it check the id and disappear.',
  'Is this even a thing? — the id is in the hide list but nothing reads it, so flipping it changes nothing at runtime.',
  'Tested as working — a suite in the repo drives that module; the chart names the file.',
  'Checked by AI — an agent exercised the module and recorded what it saw; it is a separate confirmation, not a substitute for the suite.',
  'Checked by a person — the owner walked the module and recorded the date. A module does not need both to be trusted.',
]);

/** Registry order the chart uses: framework first, then content, alphabetical by title. */
const MODULE_CATEGORY_ORDER: readonly ModuleCategory[] = Object.freeze(['framework', 'content']);

/**
 * Joins the registry to the copy above, sorted framework-then-content, alphabetical inside each
 * group. A module whose registration is missing is skipped rather than invented — the compiler
 * already guarantees the registry and this table agree on ids.
 *
 * @param modules Registrations to chart; defaults to the app's own registry.
 */
export function buildAdminModuleChart(
  modules: readonly AppModuleRegistration[] = APP_MODULES
): readonly AdminModuleRow[] {
  const registrationById = new Map(modules.map((module) => [module.id, module]));
  const rows: AdminModuleRow[] = [];

  const ids: readonly AppModuleId[] = [...FRAMEWORK_MODULE_IDS, ...CONTENT_MODULE_IDS];
  for (const category of MODULE_CATEGORY_ORDER) {
    const group = ids
      .map((id) => {
        const registration = registrationById.get(id);
        if (!registration || registration.category !== category) return null;
        const reference = ADMIN_MODULE_REFERENCE[id];
        return { ...reference, category, status: registration.status };
      })
      .filter((row): row is AdminModuleRow => row !== null)
      .sort((a, b) => a.title.localeCompare(b.title));
    rows.push(...group);
  }

  return Object.freeze(rows);
}

/** Counts the chart shows in its summary line. */
interface AdminModuleChartSummary {
  readonly framework: number;
  readonly content: number;
  readonly hidden: number;
  /** Registered modules whose hide switch does nothing. */
  readonly inert: number;
  /** Registered modules with at least one AI confirmation. */
  readonly aiChecked: number;
  /** Registered modules with at least one human confirmation. */
  readonly humanChecked: number;
}

/** Totals for the chart header: group sizes, how many are hidden, how many switches are inert. */
export function summarizeAdminModuleChart(
  rows: readonly AdminModuleRow[]
): AdminModuleChartSummary {
  return {
    framework: rows.filter((row) => row.category === 'framework').length,
    content: rows.filter((row) => row.category === 'content').length,
    hidden: rows.filter((row) => row.status === 'hidden').length,
    inert: rows.filter((row) => row.hideEffect === 'none').length,
    aiChecked: rows.filter((row) => row.checks?.some((check) => check.by === 'ai')).length,
    humanChecked: rows.filter((row) => row.checks?.some((check) => check.by === 'human')).length,
  };
}
