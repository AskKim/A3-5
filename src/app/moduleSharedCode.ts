/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The list of modules whose code legitimately stays beside a screen that
 * remains. Reading it answers "I hid this module — why is its code still here?" with a file and a
 * sentence instead of a shrug.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `MODULE_SHARED_CODE` is the fourth way out of the build, beside a route's screen stub,
 * `MODULE_BUILD_PAYLOADS` and `MODULE_BUILD_STUBS`. It sits in its own module because
 * `moduleHiderIds.ts` is in the boot graph (the shell reads `MODULE_STATUS`) and this prose is not:
 * only `scripts/verify-module-hidability.ts` reads it at build time.
 *
 * A new module must declare one of the four. `npm run verify:module-hidability` fails the build
 * until it does, which is what stops the next module from being added unhidable.
 */

import type { AppModuleId } from './moduleHiderIds';

/**
 * Code a module shares with a screen that stays, and the reason it cannot leave alone.
 *
 * Every registered id must say how its code leaves the build: a route id leaves through its screen
 * stub, and a route-less id leaves through `MODULE_BUILD_PAYLOADS` or `MODULE_BUILD_STUBS`. An id
 *   that legitimately keeps code beside a staying screen — the delta outbox under a stubbed sync
 * panel, the genetics engine inside breeding, an importer panel shared by several formats — names that code
 * here instead, with the files that keep importing it. The point is that silence is not an answer:
 * `npm run verify:module-hidability` fails an id that has none of the four, which is what stops a
 * new module from being added unhidable.
 *
 * `keptBy` paths are repo-relative and must exist; the gate checks them rather than trusting a
 * sentence. A path listed here is a *staying* importer — naming a file the module itself owns would
 * defeat the entry.
 */
export interface SharedModuleCode {
  /** One sentence: why this code cannot leave with the module. */
  readonly reason: string;
  /** Repo-relative files that import it and stay in the build, e.g. `src/App.tsx`. */
  readonly keptBy: readonly string[];
}

/**
 * The route-less modules whose code is shared with a staying screen, and with whom.
 *
 * Filling this is not an excuse to skip a stub: when the panel *is* owned alone it belongs in
 * `MODULE_BUILD_STUBS`. This is for code that is genuinely mounted by a screen that stays.
 */
export const MODULE_SHARED_CODE: Readonly<Partial<Record<AppModuleId, SharedModuleCode>>> =
  Object.freeze({
    'backup-vault': {
      reason:
        'The vault reader/writer is the app’s own backup and restore path, so the hub panel can be stubbed but the format code stays for disaster recovery.',
      keptBy: ['src/domain/backupVault.ts', 'src/domain/backupArchive.ts'],
    },
    'cloud-sync': {
      reason:
        'The cloud folder reader is also driven by the Settings store actions outside the hub panel, so its domain adapter stays.',
      keptBy: [
        'src/components/SettingsAndSyncScreen.tsx',
        'src/hooks/workspaceStore/useCloudSyncActions.ts',
      ],
    },
    'p2p-sync': {
      reason:
        'The hub panel is stubbed out of the release, but the delta outbox and the All Species Gantt keep driving the protocol facades, so that code stays for the store and the scheduler.',
      keptBy: ['src/components/SchedulerGantt.tsx', 'src/domain/syncOutbox.ts'],
    },
    'ics-calendar': {
      reason:
        'The boot wiring imports the .ics builder for its task-to-feed adapter (`buildPedigreeTasksIcsFeed` in `pedigreeAppWiring.ts`), so the code stays when the calendar card is hidden; the feed breeding and the scheduler ship comes from `calendarExport.ts`, not from this module. The confirmation modal is the only owned surface.',
      keptBy: ['src/app/pedigreeAppWiring.ts'],
    },
    healthReference: {
      reason:
        'The reminder and wiki-source engine is read by the shell’s vet-document banner, so only the modal can leave.',
      keptBy: ['src/App.tsx'],
    },
    binder: {
      reason:
        'The binder HTML generator is shared with the archive worker and the shared print modal six staying screens import; nothing here is owned alone.',
      keptBy: ['src/components/PrintPreviewModal.tsx', 'src/domain/backupArchive.ts'],
    },
    'youth-4h-books': {
      reason:
        '4-H books are a slice of the economics ledger, not a file: the tab, the cards, the create/edit modal and the completion report are drawn by the economics screen, which owns the one switch that leaves with its own route.',
      keptBy: ['src/components/EconomicsLedgerScreen.tsx', 'src/domain/economicsLedger.ts'],
    },
    'youth-ffa-books': {
      reason:
        'FFA books are a slice of the economics ledger, not a file: the tab, the cards, the create/edit modal and the completion report are drawn by the economics screen, which owns the one switch that leaves with its own route.',
      keptBy: ['src/components/EconomicsLedgerScreen.tsx', 'src/domain/economicsLedger.ts'],
    },
    'csv-importer': {
      reason:
        'The spreadsheet/JSON reader is one branch of the shared importer panel and the off-thread import worker, beside herdboss and evans-importer.',
      keptBy: ['src/components/ExternalImporterPanel.tsx', 'src/storage/offThreadWorkerClient.ts'],
    },
    'evans-importer': {
      reason:
        'The Evans chart reader is one branch of the shared importer panel and the off-thread import worker, beside herdboss and csv-importer.',
      keptBy: ['src/components/ExternalImporterPanel.tsx', 'src/storage/offThreadWorkerClient.ts'],
    },
    'csv-exporter': {
      reason:
        'Every export format is one descriptor in the shared exporters registry rendered by the hub’s exporter section.',
      keptBy: ['src/domain/exporters/registry.ts', 'src/components/importExport/ExportersSection.tsx'],
    },
    'pedigree-print': {
      reason:
        'Every export format is one descriptor in the shared exporters registry rendered by the hub’s exporter section.',
      keptBy: ['src/domain/exporters/registry.ts', 'src/components/importExport/ExportersSection.tsx'],
    },
    'pedigree-cards': {
      reason:
        'Every export format is one descriptor in the shared exporters registry rendered by the hub’s exporter section.',
      keptBy: ['src/domain/exporters/registry.ts', 'src/components/importExport/ExportersSection.tsx'],
    },
    'qr-codes': {
      reason:
        'The QR matrix and the animal deep-link payload are rendered inside the cage-card, pedigree and binder documents, so the QR launchers leave while the shared codec and payload stay.',
      keptBy: ['src/domain/batchPrint.ts', 'src/domain/syncAndExports/thermalCageCard.ts'],
    },
    'cage-cards': {
      reason:
        'The cage, hutch and pen card builders are the batch-print and print-preview document code the pedigree sheets also use — and the QR card buttons keep printing through them on `qr-codes` — so the plain launchers leave while the builders stay.',
      keptBy: [
        'src/domain/batchPrint.ts',
        'src/domain/syncAndExports/thermalCageCard.ts',
        'src/components/print-preview/BatchPrintPanel.tsx',
      ],
    },
    'binder-export': {
      reason:
        'Every export format is one descriptor in the shared exporters registry rendered by the hub’s exporter section.',
      keptBy: ['src/domain/exporters/registry.ts', 'src/components/importExport/ExportersSection.tsx'],
    },
    'report-dto': {
      reason:
        'Every export format is one descriptor in the shared exporters registry rendered by the hub’s exporter section.',
      keptBy: ['src/domain/exporters/registry.ts', 'src/components/importExport/ExportersSection.tsx'],
    },
    'hide-module': {
      reason:
        'The Module Hider itself (MODULE_STATUS, runtime route filter, Vite omission plugins, and changelog sync) is permanent boot and build infrastructure; it stays active so it can keep admin and other hidden modules turned off.',
      keptBy: ['src/App.tsx', 'src/components/routes/index.tsx', 'vite.config.ts'],
    },
  });
