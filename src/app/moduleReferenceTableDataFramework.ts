/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * PART 1 — FOR HUMANS: Row types and the Admin module reference rows for the framework modules the shell ships.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row types shared by the split module reference table files, and the first group of
 * `ADMIN_MODULE_REFERENCE_TABLE`, split out of `moduleReferenceTableData.ts`: framework plumbing the
 * shell ships, plus the CSV, calendar, OCR, cloud sync and import/export integration rows.
 */

import type { AppModuleId } from './ModuleHider';

export type ModuleEvidence = 'tested' | 'untested' | 'nothing';

export type ModuleCheckAuthor = 'ai' | 'human';

export interface ModuleCheck {
  readonly by: ModuleCheckAuthor;
  readonly who: string;
  readonly on: string;
  readonly what: string;
}

export type ModuleHideEffect = 'screen' | 'launcher' | 'controls' | 'none';

export interface ModuleReference {
  readonly id: AppModuleId;
  readonly title: string;
  readonly summary: string;
  readonly suite: string | null;
  readonly evidence: ModuleEvidence;
  readonly hideEffect: ModuleHideEffect;
  readonly hideNote: string;
  readonly checks?: readonly ModuleCheck[];
}

export type ModuleReferenceTable = Readonly<Record<AppModuleId, ModuleReference>>;

export const ADMIN_MODULE_REFERENCE_FRAMEWORK_ROWS = {
  // ── Framework: plumbing the shell ships ────────────────────────────────────────────────
  admin: {
    id: 'admin',
    title: 'Admin',
    summary:
      'The owner\'s tools in one place. It is built as a framework module, so it shows in the hide list as well.',
    suite: 'src/components/__tests__/adminScreen.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden in the keeper build: Admin is the dev team’s tool and is meant to stay out of release builds; only the owner’s dev preview compiles it on. Route id — hiding removes the page, the Admin item in the header menu, its Settings launcher, and owned screens: Prompts Directory, Suggestion Backlog, Workflows and Hide Module Helper (holding the module chart). Lands next build.',
  },
  development: {
    id: 'development',
    title: 'Development console',
    summary: 'Storage, the app runtime, logs and the maintenance resets you can turn on.',
    suite: 'src/components/__tests__/developmentConsole.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote: 'Removes the console route; /development/ falls back to Home with no notice.',
  },
  'read-only-safe-mode': {
    id: 'read-only-safe-mode',
    title: 'Read-Only Safe Mode',
    summary:
      'Blocks every write to the workspace while browsing and exporting still work. A banner stays at the top, and you leave it on purpose.',
    suite: 'src/domain/__tests__/readOnlySafeMode.test.ts',
    evidence: 'untested',
    hideEffect: 'controls',
    hideNote:
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route: ships hidden by default, no build stub. While hidden the write guard is off and the shell banner leaves; the Developer page panel stays, and its toggle or the ?safe=1 link sets a browser-local override that turns safe mode and the banner on without a rebuild. Exiting clears the override.',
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
      'The read-only Admin helper for the hide-module system: the module reference chart and the live switch list, with the status block you can copy. Owned by Admin, so it leaves with it.',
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
      'The hiding engine, in four parts: a filter at run time that drops hidden modules, a build step that stubs out their screens and panels, a build step that prunes their payload, and the module changelog kept in step.',
    suite: 'src/app/__tests__/moduleHider.test.ts',
    evidence: 'untested',
    hideEffect: 'none',
    hideNote:
      'Not hideable: the switchboard itself; a dev override changes nothing. It stays active in every build, keeping admin (hider-helper) and other hidden modules off.',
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
    summary: 'Writes spreadsheet-safe herd, litter, task and registry/show CSV, a Handover Pack and one animal transfer file.',
    suite: 'src/domain/__tests__/csvExport.test.ts',
    evidence: 'untested',
    hideEffect: 'launcher',
    hideNote:
      'Six cards leave the hub: Herd, Litter Records Spreadsheet, Task List Spreadsheet, Handover Pack, Breed Registry & Show Worksheets and Animal Transfer File. Section stays; stubs once other formats hide.',
  },
  'backup-vault': {
    id: 'backup-vault',
    title: 'Backup vault',
    summary:
      'Backup files with a checksum that you can carry between devices, rolling snapshots, and the restore path behind Import/Export.',
    suite: 'src/domain/__tests__/backupVault.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'The hub loses the local vault panel and its telemetry tile; the panel stays in the hub chunk. The native JSON/ZIP/SQLite backup and restore stay, because that is the app\'s own disaster recovery.',
  },
  'ics-calendar': {
    id: 'ics-calendar',
    title: 'ICS calendar',
    summary:
      'Calendar output and import: .ics files and Google/Outlook links with alarms for task, breeding, kindling, weaning and show dates, plus Settings calendar integration and .ics import.',
    suite: 'src/domain/__tests__/calendarExport.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Import/Export loses its Tasks & Breeding Calendar card; Settings loses Calendar Integration & Task Alarms and its jump link; Home, Week Ahead and task rows lose the .ICS hand-off buttons; Google Calendar modal is stubbed in the next build. .ics builder stays for the store; Calendar File Import stays visible.',
  },
  'ocr-parser': {
    id: 'ocr-parser',
    title: 'OCR parser',
    summary:
      'Reads text off paper pedigree cards and PDF scans and turns it into animal fields for review before import.',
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
      'Two devices on one network pair with an offer code and an answer code, then swap only what changed; no server, and a passphrase is optional. Files and shared folders move the same way. QR opens records or links, never a herd.',
    suite: 'src/domain/__tests__/p2pSyncProtocol.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden: LAN device-to-device sync is not released. Sync / Multi-Device leaves the hub — stubbed out of the hub chunk next build once cloud-sync is hidden too — and Scheduler Gantt loses LAN P2P Outbox trigger and drawer. Settings drops Sync labels and peer/cloud preview notice. Delta outbox/protocol facades stay for store and scheduler.',
  },
  'cloud-sync': {
    id: 'cloud-sync',
    title: 'Cloud folder sync',
    summary:
      'Optional sync to the app\'s own folder in Google Drive or OneDrive: only what changed moves, backups roll, the sign-in token stays in memory, and a full or blocked drive pauses sync instead of failing it.',
    suite: 'src/domain/__tests__/cloudAppFolderSync.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden: cloud app-folder sync is not released. The cloud panel leaves the hub; with peer sync hidden too, Sync / Multi-Device is stubbed out of the hub chunk next build. Settings loses the cloud quota alert, Sync labels and peer/cloud preview notice; the App loses the global cloud pause banner. The folder adapter stays for store cloud actions.',
  },
  herdboss: {
    id: 'herdboss',
    title: 'HerdBoss transfer',
    summary:
      'HerdBoss round trip: multi-ZIP importer and the relational four-table transfer bundle that re-imports cleanly.',
    suite: 'src/domain/__tests__/herdBossImporter.test.ts',
    evidence: 'untested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden and stubbed out of the keeper build as an unproven import until a real export proves it; the 2026-12-21 Evans ruling names HerdBoss the same unproven-import case (EVANS-READER-1). The HerdBoss entry in the File type selector and the HerdBoss Transfer Tables card leave the hub together; the keeper build stubs its reader, taking its HerdBoss-only tables and passes, and the normalizer stays for the shared import engine. The transfer-table exporter descriptor stays in the shared exporters registry, but the hub drops its card.',
  },
  evans: {
    id: 'evans',
    title: 'Evans XML export',
    summary:
      'Reads an Evans XML export (ExportedData .XML file, not a .XPEDX file) into a review, installs animals with their sire and dam links, and writes an Animals-only file for one species, other eight sections empty.',
    suite: 'src/domain/__tests__/importerHelpers.test.ts',
    evidence: 'untested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden until a real export proves the import (Bea, 2026-12-21, Kim’s 2026-12-14-v3-gate-csv-in-and-out-imports-after-v3 rule). The Evans XML export option and card leave the File type selector and hub; the keeper build stubs the importer and writer, so reader and preview leave too, but the export descriptor stays in the shared registry. ',
  },
  'pedigree-print': {
    id: 'pedigree-print',
    title: 'Formal pedigree certificate',
    summary:
      'Writes the formal multi-generation .HTM pedigree certificate, previewed with Share HTML File, Save HTML File, Save PDF and Print; “Classic Full Tree” is only a layout preset, not a file format or another app’s file.',
    suite: 'src/domain/__tests__/exportersRegistry.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Only the Formal Pedigree card leaves the hub; the pedigree screen’s Export .HTM / Print PDF and herd profile’s Print or save PDF stay, calling the same builder. The exporter section is stubbed only once every format is hidden.',
  },
  'pedigree-cards': {
    id: 'pedigree-cards',
    title: 'Share cards & breeder showcase',
    summary:
      'The Shareable Pedigree Card and Zero-Server Breeder Showcase & For-Sale Catalog.',
    suite: 'src/domain/__tests__/exportersRegistry.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden because the sales/showcase documents were never proven on a device; the core promise is the ordinary pedigree. Two shareable cards leave the hub; the herd toolbar loses For-Sale Catalog, the animal page Showcase, the animal editor For Sale block, the pedigree screen Share Card and preview Shareable Card (.HTML). The Formal Certificate keeps Share HTML File, Save HTML File, Save PDF and Print. The exporter section is stubbed once every format is hidden.',
  },
  'cage-cards': {
    id: 'cage-cards',
    title: 'Cage & kennel cards',
    summary:
      '4×2 thermal cage card and the 8-up Cage / Kennel Cards sheet (2×4 grid) with cut guides.',
    suite: 'src/domain/__tests__/batchPrint.test.ts',
    evidence: 'untested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden for this tag because the printed card surface has not been verified against a real thermal printer or sheet cut. The animal page loses Cage Card, the facility pen board loses its plain card buttons, and batch print loses its Cage Cards (8-Up) layout; the pedigree layouts and the shared card builders stay. The QR card buttons belong to `qr-codes`, not to this module, and keep printing with QR codes still inside them.',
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
} as const satisfies Readonly<Record<string, ModuleReference>>;
