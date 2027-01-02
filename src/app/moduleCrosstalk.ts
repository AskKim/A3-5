/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Which modules each module actually talks to, so the Admin module chart can
 * say it on the row instead of leaving the reader to guess from titles.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `MODULE_TALKS_TO` is the reference chart's crosstalk column.
 *
 * "Talks to" means one module mounts another module's panel, reads the records that module owns, or
 * hands it data — a neighbour you could trace to a symbol, an import or a gating constant in the code.
 * It deliberately excludes the shared engine, domain utilities and the record store itself: nearly
 * every screen reads `domain/models`, and a list of "talks to models" would say nothing.
 *
 * The edges were read from the code, not guessed:
 *   - `src/components/ImportExportHubScreen.tsx` mounts the importer panel, the OCR scanner, the
 *     backup panel and the sync panel, and its `EXPORTER_MODULE_IDS` / `IMPORTER_MODULE_FLAGS`
 *     constants name the format modules whose cards it renders (`isAppRouteEnabled` calls beside them);
 *   - `src/components/speciesHubBlocks/tasksBlock.tsx` passes `isAppRouteEnabled('p2p-sync')` into its sync
 *     control, and the dashboard's launchers read `isAppRouteEnabled` for genetics, journal, judge,
 *     economics and healthReference;
 *   - `src/components/HerdScreen.tsx` and `src/components/pedigree/usePedigreeScreenBindings.tsx`
 *     both call `generateFormalPedigreeHtml`, the pedigree-print module's builder, so herd and pedigree
 *     talk to `pedigree-print`;
 *   - `src/components/breeding/useBreedingBindings.tsx` reads the carrier/genotype engine, so breeding
 *     talks to `genetics`; `GeneticsScreen` reads herd animals and hands a pairing to breeding;
 *   - `src/domain/calendarExport.ts` reads tasks and breeding records, which `ics-calendar` hands to
 *     the export;
 *   - `src/components/herd/AnimalProfileView.tsx` takes `onOpenHealthReference`, so the profile (a
 *     herd surface) talks to `healthReference`;
 *   - `MODULE_OWNERS` in `./moduleHiderIds` says the Admin screens travel with `admin`.
 *
 * A module with an empty row is self-contained: `judge` keeps its own assignments, bids, contracts,
 * clubs, expenses and mileage, and reads no show records (checked: no `ShowEvent` import or prop in
 * `JudgeNotebookScreen`). Nothing here is a claim about architecture worth preserving — it is a map
 * of the wiring as it stands, so a row changes when the import does.
 *
 * Invariants, asserted in `src/components/__tests__/moduleReferenceScreen.render.test.tsx`: every
 * registered id has a row, no row names itself, and every named neighbour is a registered id.
 */

import type { AppModuleId } from './moduleHiderIds';

export const MODULE_TALKS_TO: Readonly<Record<AppModuleId, readonly AppModuleId[]>> = Object.freeze({
  // ── Framework: the import / export hub and its format families ──────────────────────────────
  herdboss: ['importExport'],
  evans: ['importExport'],
  'csv-importer': ['importExport'],
  'csv-exporter': ['importExport', 'herd'],
  'pedigree-print': ['importExport', 'pedigree', 'herd'],
  'pedigree-cards': ['importExport', 'pedigree'],
  'cage-cards': ['herd', 'dashboard'],
  'qr-codes': ['herd', 'dashboard'],
  'backup-vault': ['importExport'],
  'ics-calendar': ['importExport', 'breeding', 'dashboard', 'tasks'],
  'ocr-parser': ['importExport', 'csv-importer'],
  // The guides are a modal with no route: Settings, the About window and the shortcuts dialog open it,
  // and it mounts nothing of another module's.
  documentation: [],
  'p2p-sync': ['importExport', 'dashboard'],
  'cloud-sync': ['importExport'],
  importExport: [
    'herdboss',
    'evans',
    'csv-importer',
    'csv-exporter',
    'pedigree-print',
    'pedigree-cards',
    'binder',
    'reports',
    'backup-vault',
    'ics-calendar',
    'ocr-parser',
    'p2p-sync',
    'cloud-sync',
  ],

  // ── Framework: the Admin cluster ────────────────────────────────────────────────────────────
  admin: ['prompts', 'suggestions', 'hider-helper', 'workflows'],
  prompts: ['admin'],
  suggestions: ['admin'],
  'hider-helper': ['admin', 'hide-module'],
  'hide-module': ['hider-helper'],
  workflows: ['admin'],
  development: [],
  'read-only-safe-mode': ['development'],

  // ── Content: screens ────────────────────────────────────────────────────────────────────────
  dashboard: [
    'herd',
    'breeding',
    'genetics',
    'economics',
    'journal',
    'judge',
    'healthReference',
    'p2p-sync',
    'ics-calendar',
    'cage-cards',
    'tasks',
  ],
  herd: ['pedigree', 'pedigree-print', 'cage-cards', 'genetics', 'healthReference'],
  bench: ['herd'],
  breeding: ['herd', 'genetics', 'tasks', 'growth'],
  growth: ['herd', 'breeding'],
  tasks: ['breeding', 'ics-calendar', 'dashboard'],
  shows: ['dashboard', 'herd', 'ics-calendar'],
  'e-legs': ['shows', 'herd'],
  // The stub module owns one button inside the herd screen; it reads nothing of its own yet.
  calendar: ['shows', 'tasks', 'breeding'],
  pedigree: ['herd', 'pedigree-print'],
  feed: ['herd', 'economics'],
  economics: ['herd', 'youth-4h-books', 'youth-ffa-books'],
  crm: ['herd'],
  reports: ['herd', 'breeding'],
  memo: ['herd'],
  journal: ['herd'],
  judge: [],
  genetics: ['herd', 'breeding', 'dashboard'],
  healthReference: ['herd'],
  binder: ['herd', 'pedigree'],

  // ── Content: the youth book feature packs, slices of the economics screen ───────────────────
  'youth-4h-books': ['economics', 'herd'],
  'youth-ffa-books': ['economics', 'herd'],
  // The wool panel is mounted by the herd screen and its harvest lines feed pedigree and show
  // documents; while hidden those surfaces omit it.
  wool: ['herd', 'pedigree', 'shows'],
  // The storage forecast card is mounted inside the Settings Storage section and reads only props
  // that screen already passes; it names no other module's panel.
  'storage-forecast': [],
  // The Rescue Bundle panel is mounted on the Developer page and its quiet link inside Backup Copies.
  'rescue-bundle': ['development', 'importExport'],
  // The Withdrawal Hold wall poster strip is mounted on the species dashboard and reads its care logs.
  'withdrawal-poster': ['dashboard'],
  // The Veterinary Visit Packet button is mounted on the animal profile and reads its care logs.
  'vet-visit-packet': ['herd'],
  // The Linebreeding Map layer is mounted on the Pedigree canvas and reads its tree slots.
  'linebreeding-map': ['pedigree'],
  // The Descendant Poster button is mounted on the Pedigree offspring strip and reads herd records.
  descendants: ['pedigree'],
  // The Co-Ownership / Lease fields are mounted in the animal editor, and the pedigree card
  // carries the attribution line.
  ownership: ['herd', 'pedigree'],
  // The cages module owns the species hub's cage block, the animal profile/editor cage fields and
  // the Bench cage walkthrough; while hidden those surfaces omit cages and stored data stays.
  cages: ['dashboard', 'herd', 'bench', 'breeding'],
  // The Scoped Cache Reset panel is mounted inside the Developer page's cache recovery card.
  'scoped-cache-reset': ['development'],
  // The buyer showcase reads for-sale herd stock, the species hub's breed and variety names and
  // the animal photos; the show-day booth reads show records, the hang-tags read cages and feed,
  // and the pedigree preview, welcome booklet and reserve handoff read pedigree, economics and
  // the CRM buyer records.
  'for-sale': ['herd', 'pedigree', 'crm', 'shows', 'bench', 'qr-codes', 'feed', 'economics'],
});
