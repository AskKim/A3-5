/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one list of modules and the one word per module that says whether it is
 * on. `active` keeps a module; `hidden` takes its screens off the app and keeps its screen module out
 * of the release build — and, for a module that also owns files under `public/` for itself alone, drops
 * those files from `dist/` too (`MODULE_BUILD_PAYLOADS`).
 *
 * Two builds come out of this one tree. The keeper build — the live site, CI and a local build —
 * ships `MODULE_STATUS` unchanged, so Admin stays hidden there. The owner's dev preview build turns
 * `DEV_PREVIEW_MODULES` back on, because she needs the build stamp and the queue while she tests, and it does so through `moduleStatusForBuild`, not by editing a screen. The Storage Stress page lives in `src/components/StorageStressPage.tsx` and opens from the Admin room, so a build that keeps `admin` on (the dev preview and the audit build) carries it while a keeper build still omits it with the room. A module with no route of its own names the
 * panels or format readers only it owns in `MODULE_BUILD_STUBS`, so those leave the graph as well —
 * including from a Web Worker build. Code the rest of the app shares (`judgeNotebook`,
 * `carrierGenetics`, the exporter registry) still ships, because boot, storage or a staying screen
 * imports it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The leaf half of the Module Hider: module ids, their status word, the ownership map and the pure
 * visibility rule — with **no imports at all**.
 *
 * It is dependency-free on purpose. `vite.config.ts` and `scripts/vite-plugin-omit-hidden-screens.ts`
 * run in Node before the app's aliases exist, so a hidden route has to be readable from a plain
 * module resolution; importing `./ModuleHider` there would drag `@engine/*` into the build config.
 * `./ModuleHider` re-exports everything here, so no consumer had to change.
 *
 * Flipping one module to `hidden` is a one-word edit in `MODULE_STATUS` below:
 *
 *   judge: 'active',
 *
 * That removes the screen at runtime (route, nav, shortcut, cards — see `MODULE_HIDER_BEHAVIOUR`)
 * and, because the build plugin reads `HIDDEN_MODULE_IDS`, stops the screen's module being emitted
 * or precached. Hiding an id that is not a route (framework plumbing such as `ocr-parser`) removes its
 * launchers, its declared build payloads (`MODULE_BUILD_PAYLOADS`) and the panels it owns alone
 * (`MODULE_BUILD_STUBS`), so nothing it owns alone reaches the release: only the code a staying screen
 * imports for itself remains.
 *
 * The changelog follows the switch, in both directions: `verify:changelog-modules` fails a release
 * note that advertises a hidden module (or never says it is missing), and after flipping one word
 * here `npm run changelog:modules -- --write` strips the line and adds the "not in this build" note.
 * Terms for each hideable feature live in `./moduleChangelog.ts`.
 *
 * A hidden module stays auditable: its source, its suite and `npm run dev` all still include it, and
 * `npm run build:audit` builds the app with every hidden module shipped on purpose
 * (`hiddenModuleIdsForBuild`). The release build (`vite build`) keeps honoring the switch, so this is
 * an inspection path, not a second release path.
 */

import {
  CONTENT_PLUGIN_DEFAULT_STATUS,
  ROUTE_CONTENT_PLUGIN_IDS,
  ROUTELESS_CONTENT_PLUGIN_IDS,
} from './contentPluginManifest';

/**
 * Plumbing the shell ships: importers, exporters, sync transports and the export hub.
 *
 * Import and export formats are registered one logical family at a time, so a half-finished format
 * can be hidden without taking its neighbours with it. HerdBoss is deliberately a single module:
 * its importer and its transfer-table bundle are one round trip, so they switch together.
 */
export const FRAMEWORK_MODULE_IDS = [
  'herdboss',
  'evans',
  'csv-importer',
  'csv-exporter',
  'pedigree-print',
  'pedigree-cards',
  'cage-cards',
  'binder-export',
  'report-dto',
  'linebreeding-map',
  'descendants',
  'ownership',
  'vet-visit-packet',
  'backup-vault',
  'ics-calendar',
  'ocr-parser',
  'p2p-sync',
  'cloud-sync',
  'importExport',
  'admin',
  'prompts',
  'suggestions',
  'hider-helper',
  'hide-module',
  'workflows',
  'development',
  'read-only-safe-mode',
  'documentation',
] as const;

/** Screens and feature packs the owner can switch off; each screen id matches its route id. */
export const CONTENT_MODULE_IDS = [
  ...ROUTE_CONTENT_PLUGIN_IDS,
  ...ROUTELESS_CONTENT_PLUGIN_IDS,
] as const;

/**
 * Every id the registry can hold — framework first, then content.
 *
 * `@app/adminModuleReference` keys its copy by this union, so a module added to either list above
 * fails the typecheck until its row in the Admin chart exists as well.
 */
export type AppModuleId =
  | (typeof FRAMEWORK_MODULE_IDS)[number]
  | (typeof CONTENT_MODULE_IDS)[number];

/** The switch word: `active` ships the module, `hidden` takes it off the app and out of the build. */
export type AppModuleStatus = 'active' | 'hidden';

/**
 * The status of every registered module — the only place a module is switched off.
 *
 * This is the keeper word: the live site, CI and every local build ship it exactly. The one
 * exception is the owner's dev preview build, which compiles the `admin` word as `active` through
 * `vite.config.ts`; the keeper direction is never edited to make a dev symptom go away.
 *
 * Hiding is a one-word edit here. The record is `Record<AppModuleId, …>`, so a new id is a compile
 * error until it has a status, and a typo is a compile error too.
 *
 * A hidden module that must not quietly come back is on the keep-off list in
 * `docs/agent/state/MODULE_KEEP_OFF.md`, with its reason. `npm run verify:keep-off` reads that page and this
 * record, and fails when one of those modules is `active` in the keeper build — so switching one back
 * on takes a decision and a row removed, not one careless word.
 */
const HIDDEN: AppModuleStatus = 'hidden';
const ACTIVE: AppModuleStatus = 'active';

export const MODULE_STATUS: Readonly<Record<AppModuleId, AppModuleStatus>> = Object.freeze({
  ...CONTENT_PLUGIN_DEFAULT_STATUS,
  herdboss: HIDDEN,
  // Bea, 2026-12-21 10:28 CST (EVANS-READER-1 part 2 ruling): the Evans XML import and export ship
  // hidden until a real Evans XML export has been imported and proves the reader, under Kim's
  // 2026-12-14 rule that no Evans import is claimed on invented files. The keeper build stubs it
  // out (see MODULE_BUILD_STUBS), so the keeper precache carries none of its bytes. Unhiding is a
  // separate landing after the real-file proof; the keep-off list holds this word until then.
  evans: HIDDEN,
  'csv-importer': ACTIVE,
  'csv-exporter': ACTIVE,
  'pedigree-print': ACTIVE,
  'pedigree-cards': HIDDEN,
  'cage-cards': HIDDEN,
  'binder-export': HIDDEN,
  'report-dto': HIDDEN,
  // WO-67: Linebreeding Map gets its own module id and ships hidden by default.
  'linebreeding-map': HIDDEN,
  // WO-68: Descendant Poster gets its own module id and ships hidden by default.
  'descendants': HIDDEN,
  // WO-69: Co-Ownership / Lease Attribution gets its own module id and ships hidden by default.
  'ownership': HIDDEN,
  // WO-66: Veterinary Visit Packet gets its own module id and ships hidden by default.
  'vet-visit-packet': HIDDEN,
  'backup-vault': ACTIVE,
  'ics-calendar': ACTIVE,
  'ocr-parser': HIDDEN,
  'p2p-sync': HIDDEN,
  'cloud-sync': HIDDEN,
  importExport: ACTIVE,
  // The one word that is compiled per build. A keeper build (the live site, CI, `npm run dev`,
  // `tsx`) resolves `__PEDIGREE_ADMIN_STATUS__` to `hidden` — the Node default above — and the
  // owner's dev preview build resolves it to `active`. `vite.config.ts` writes the value from
  // `isDevPreviewRepo`, so the bundle and the build plugin answer one question the same way, at no
  // extra boot bytes: the minifier folds this to the one string each build ships.
  'admin': typeof __PEDIGREE_ADMIN_STATUS__ === 'string' ? __PEDIGREE_ADMIN_STATUS__ : HIDDEN,
  prompts: ACTIVE,
  suggestions: ACTIVE,
  'hider-helper': ACTIVE,
  'hide-module': ACTIVE,
  workflows: ACTIVE,
  development: ACTIVE,
  // Kim, 2026-12-27 (WO-58): Read-Only Safe Mode is a new feature, so it gets its own module id and
  // ships hidden by default. The Developer page toggle and the `?safe=1` recovery link turn it on
  // at runtime through a browser-local override, so no keeper build change is needed to rescue data.
  'read-only-safe-mode': HIDDEN,
  documentation: HIDDEN,
  // Active content modules kept explicit so scripts/hidden-build-flip.ts can flip them per scenario;
  // hidden content modules (including the 7 route-less panels) inherit from CONTENT_PLUGIN_DEFAULT_STATUS.
  dashboard: ACTIVE,
  herd: ACTIVE,
  bench: ACTIVE,
  breeding: ACTIVE,
  pedigree: ACTIVE,
  memo: ACTIVE,
  tasks: ACTIVE,
});

/** Every module the keeper build hides; what the build plugin reads to drop a screen. */
export const HIDDEN_MODULE_IDS: readonly AppModuleId[] = Object.freeze(
  (Object.keys(MODULE_STATUS) as AppModuleId[]).filter((id) => MODULE_STATUS[id] === 'hidden')
);

/**
 * The word `MODULE_STATUS.admin` takes in a build, as `vite.config.ts` compiles it.
 *
 * `vite.config.ts` defines it from the repository proof that also decides the robots policy
 * (`isDevPreviewRepo` in `scripts/siteIdentity.ts`): the repository names itself in `DEV_PAGES_REPO`
 * and is not the live repo. That proof is a repository setting, not a file, so it cannot travel to
 * the live repo when this tree is copied there. Everywhere else the name is undefined and the switch
 * keeps its keeper word, `hidden` — the live site, CI, a local `npm run dev`, the build plugins and
 * the gates. `typeof` is what makes those plain Node imports safe instead of throwing.
 */
declare const __PEDIGREE_ADMIN_STATUS__: AppModuleStatus;

/**
 * The status word every module has in one build, given whether this is the owner's dev preview.
 *
 * The running app does not call this: its `MODULE_STATUS` already carries the word that build
 * compiled in, which is why the dev preview build costs the keeper build no boot bytes. The Node
 * side does — both build plugins and the gates — because a Node import never sees the `define`, so
 * it asks with the flag instead. `devPreview: false` is `MODULE_STATUS` unchanged.
 *
 * @param devPreview True for the owner's dev preview build, false for a keeper build
 * @returns The status of every module that build ships
 */
export function moduleStatusForBuild(
  devPreview: boolean
): Readonly<Record<AppModuleId, AppModuleStatus>> {
  if (!devPreview) return MODULE_STATUS;
  return Object.freeze({ ...MODULE_STATUS, admin: ACTIVE });
}

/**
 * The ids a build should omit, given whether it is an audit build and whether it is the dev preview.
 *
 * An audit build asks for none, so every hidden module ships and can be exercised, read and printed
 * against — the reason an OCR module hidden for its payload size must not become un-auditable. The
 * release build passes `false`, and the dev preview build passes its own flag so a module it keeps
 * on is neither stubbed nor left out of the bundle. No app code calls this: both build plugins and
 * `verify:hidden-omission` do, through `PEDIGREE_HIDDEN_AUDIT=1`.
 */
export function hiddenModuleIdsForBuild(
  auditBuild: boolean,
  devPreview = false
): readonly AppModuleId[] {
  if (auditBuild) return Object.freeze([] as AppModuleId[]);
  const statuses = moduleStatusForBuild(devPreview);
  return Object.freeze(
    (Object.keys(statuses) as AppModuleId[]).filter((id) => statuses[id] === 'hidden')
  );
}

/**
 * Files under `public/` that exist only for one module.
 *
 * Vite copies `public/` verbatim, so a screen stub cannot reach them: a module that ships vendored
 * payloads (the tesseract engine for `ocr-parser`) names the `dist/`-relative folder or file here,
 * and the build deletes it once that module is hidden. Leaving an id out means it owns no payload —
 * everything it needs is imported code, which the screen stub already covers.
 *
 * Keep paths inside `dist/` and free of globs: `scripts/vite-plugin-omit-hidden-payloads.ts`
 * resolves them literally, so a typo shows up as "declared but absent" in `verify:hidden-omission`
 * instead of silently pruning the wrong folder.
 */
export const MODULE_BUILD_PAYLOADS: Readonly<Partial<Record<AppModuleId, readonly string[]>>> =
  Object.freeze({
    'ocr-parser': ['ocr'],
  });

/**
 * Panels a module owns alone, which the build replaces with an empty stand-in while it is hidden.
 *
 * `MODULE_BUILD_PAYLOADS` handles files; this handles code that a staying screen imports directly and
 * therefore keeps in its own chunk. `ocr-parser` is the measured case: the import hub mounts
 * `PedigreeOcrScannerPanel` at module scope, so with a payload-only switch the panel and its parser glue
 * stayed in the hub's 239 KiB chunk. Naming the module here redirects that import to `() => null` at
 * build time, which takes the panel's module — and anything only it imports — out of the graph.
 *
 * Paths are from the project root and may omit the extension (`.tsx`, `.ts`, `index.tsx` are tried); a
 * path that resolves to no file fails the build instead of quietly stubbing nothing. The redirect
 * works on any resolved module, so a route-less module whose reader is a whole file of its own — not
 * a panel — names that file here too. A panel shared
 * by a family of formats carries `whenAllHidden`, so the first id switched off cannot take the
 * siblings' UI with it, and a lazily imported modal is covered too — the redirect keys on the
 * resolved path, which a dynamic `import()` shares with a static one.
 */
export const MODULE_BUILD_STUBS: Readonly<
  Partial<Record<AppModuleId, readonly HiddenBuildStubSpec[]>>
> = Object.freeze({
  'ocr-parser': [
    {
      modulePath: 'src/components/PedigreeOcrScannerPanel',
      exportName: 'PedigreeOcrScannerPanel',
    },
  ],
  // The HerdBoss reader is a file of its own, imported only by the shared importer registry, so the
  // redirect takes the reader and everything that exists for it alone out of the graph. The shared
  // panel stays: the CSV importer is active and keeps mounting it.
  herdboss: [
    {
      modulePath: 'src/domain/importers/herdBossImporter',
      exportName: 'HerdBossImporter',
    },
  ],
  // The Evans XML entry, preview, keeper confirm and writer are one format family, hidden until a
  // real Evans XML export proves the import. The redirect replaces the entry with an empty
  // stand-in, so the registry drops it, the File type picker never lists it, and the reader and
  // preview leave the keeper graph with it. The writer has its own stand-in so the exporter
  // registry row leaves the keeper graph too; `buildEvansXml` returns null there and is never
  // called because the hidden `evans` module drops the Exporters card as well.
  evans: [
    {
      modulePath: 'src/domain/importers/evans/evansImporter',
      exportName: 'EvansXmlImporter',
    },
    {
      modulePath: 'src/domain/importers/evans/evansWriter',
      exportName: 'buildEvansXml',
    },
  ],
  // The importer panel is one mount for both remaining formats; it leaves only when no importer is
  // left, so hiding the spreadsheet reader alone does not take HerdBoss with it. The second row is
  // the spreadsheet/JSON reader itself, owned by this id alone.
  'csv-importer': [
    {
      modulePath: 'src/components/ExternalImporterPanel',
      exportName: 'ExternalImporterPanel',
      whenAllHidden: ['herdboss', 'evans'],
    },
    {
      modulePath: 'src/domain/importers/csvPedigreeImporter',
      exportName: 'UniversalPedigreeImporter',
    },
  ],
  // Likewise the exporters section renders every format from one shared registry.
  'csv-exporter': [
    {
      modulePath: 'src/components/importExport/ExportersSection',
      exportName: 'ExportersSection',
      whenAllHidden: ['pedigree-print', 'pedigree-cards', 'binder-export', 'report-dto', 'evans'],
    },
  ],
  // Lazy panels of a route-less module: `ShellModals` imports each of these dynamically, and a
  // `resolveId` redirect covers a dynamic specifier exactly as it covers a static one, so the
  // modal's chunk can leave even though its opener stays.
  healthReference: [
    {
      modulePath: 'src/components/HealthReferencePanel',
      exportName: 'HealthReferenceModal',
    },
  ],
  'ics-calendar': [
    {
      modulePath: 'src/components/CalendarIntegrationModals',
      exportName: 'CalendarSyncConfirmModal',
    },
  ],
  // The binder option bar is mounted by the shared print preview, so its own id takes the bar while
  // the binder HTML generator stays for the screens and the archive that print it. The binder divider
  // tab controls, Ink-Saver toggle and print helper (WO-62) belong to the same hidden `binder` module and are stubbed out with it.
  binder: [
    {
      modulePath: 'src/components/print-preview/BinderOptionsPanel',
      exportName: 'BinderOptionsPanel',
      extraExports: ['Tabs', 'Ink', 'ink'],
    },
  ],
  // The documentation and species guides are not written yet, so the section is a route-less module
  // that ships hidden: its modal file is stubbed out of the release, and the three doors that open it
  // check the id. The keyboard-shortcut dialog is a separate file on purpose — it stays.
  documentation: [
    {
      modulePath: 'src/components/HelpDocumentationModal',
      exportName: 'HelpDocumentationModal',
    },
  ],
  // The sync workspace is one panel for both transports, so it leaves only once peer delta and
  // cloud folder sync are both hidden — hiding one alone must not take the other's UI with it.
  'p2p-sync': [
    {
      modulePath: 'src/components/hub/HubSyncPanel',
      exportName: 'HubSyncPanel',
      whenAllHidden: ['cloud-sync'],
    },
  ],
});

/**
 * Panels a staying screen mounts that another module owns.
 *
 * Unlike `MODULE_BUILD_STUBS` (panels only a route-less module owns), these panels live inside a
 * screen that stays in the build (`BreedingScreen`, `AnimalEditorModal`, `PedigreeScreen`).
 * Hiding the owning module stubs each declared panel to `() => null` at build time and turns
 * `isModulePanelOn(moduleId)` to `false` at runtime.
 */
export const MODULE_MOUNTED_PANELS: Readonly<
  Partial<Record<AppModuleId, readonly HiddenBuildStubSpec[]>>
> = Object.freeze({
  // The lazy Admin screen is omitted separately; only its mounted panels are listed here.
  admin: [
    // Admin Quick Add lives in the staying Add Rabbit Record modal while the admin module owns it;
    // hidden, its host wrapper is replaced with `() => null` so its button, host props, generator
    // and pack code leave.
    {
      modulePath: 'src/components/AdminQuickAddPanelHost',
      exportName: 'AdminQuickAddPanelHost',
    },
  ],
  genetics: [
    {
      modulePath: 'src/components/CoatExplorerSandbox',
      exportName: 'CoatExplorerSandbox',
    },
    {
      modulePath: 'src/components/PairingComparisonMatrix',
      exportName: 'PairingComparisonMatrix',
    },
    {
      modulePath: 'src/components/breeding/GeneticsBreakdownSection',
      exportName: 'GeneticsBreakdownSection',
    },
    {
      modulePath: 'src/components/FounderAndHeritabilityPanel',
      exportName: 'FounderAndHeritabilityPanel',
    },
    {
      modulePath: 'src/components/animalEditor/AnimalEditorGeneticsSection',
      exportName: 'AnimalEditorGeneticsSection',
    },
    {
      modulePath: 'src/components/ColorGeneticsNotice',
      exportName: 'ColorGeneticsNotice',
    },
    {
      modulePath: 'src/components/herd/HerdCarrierFilter',
      exportName: 'HerdCarrierFilter',
    },
    {
      modulePath: 'src/components/ColoredGenotypeDisplay',
      exportName: 'ColoredGenotypeDisplay',
      extraExports: ['AlleleProvenanceLegend'],
    },
  ],
  // The herd screen's E-Legs button belongs to the `e-legs` module, the same switch that owns the
  // E-Legs screen. It sits inside a staying screen, so it is a mounted panel: hidden, the button
  // leaves the build; active again, it returns with the file and the screen.
  'e-legs': [
    {
      modulePath: 'src/components/herd/LegEntryButton',
      exportName: 'LegEntryButton',
    },
  ],
  // The Import / Export Hub's `Printable Reports` button is the `reports` module's door on a screen
  // that stays. Kim, 2026-12-14: a module owns its buttons, so the door leaves with the module — the
  // file is stubbed out of the keeper build, and `ModuleOwned` drops it at runtime in `npm run dev`.
  // A shared door would instead have to change its words when this module is off.
  reports: [
    {
      modulePath: 'src/components/hub/PrintableReportsButton',
      exportName: 'PrintableReportsButton',
    },
  ],
  // The Wool & Fiber harvest and IAGARB panel is mounted inside the staying animal profile.
  // Kim, 2026-12-15: WOOL-HIDE-1 makes it its own module, hidden; the build stubs this lazy
  // import out of the keeper build and `ModuleOwned` drops it at runtime.
  wool: [
    {
      modulePath: 'src/components/WoolHarvestPanel',
      exportName: 'WoolHarvestPanel',
    },
  ],
  // Kim, 2026-12-15: HIDE-CAGES-1 — the Cages module owns the hub's cage block panels, the
  // full-screen facility board and the animal editor's cage assignment field. Staying screens
  // mount them, so the build stubs each one and runtime gates drop them while hidden.
  // Kim, 2026-12-27: Storage Forecast is a new feature beyond a small quality-of-life item inside
  // the settings Storage section, so it gets its own module id, hidden by default. The build stubs
  // this card out of the keeper build and `isModulePanelOn` drops it at runtime.
  'storage-forecast': [
    {
      modulePath: 'src/components/settings-sync/StorageForecastCard',
      exportName: 'StorageForecastCard',
    },
  ],
  // Kim, 2026-12-27: Rescue Bundle is a new feature beyond a small quality-of-life item, mounted on
  // the Developer page and inside Backup Copies. It gets its own module id, hidden by default. The
  // build stubs both exports out of the keeper build and `isModulePanelOn` drops the panel at runtime.
  'rescue-bundle': [
    {
      modulePath: 'src/components/development/RescueBundlePanel',
      exportName: 'RescueBundlePanel',
      extraExports: ['RescueBundleLink'],
    },
  ],
  // Kim, 2026-12-27: the Withdrawal Hold wall poster is a new printable feature mounted on the
  // species dashboard, so it gets its own module id, hidden by default. The build stubs the strip
  // and poster code out of the keeper build and `isModulePanelOn` drops it at runtime.
  'withdrawal-poster': [
    {
      modulePath: 'src/components/WithdrawalPoster',
      exportName: 'WithdrawalPoster',
    },
  ],
  cages: [
    {
      modulePath: 'src/components/speciesDashboard/SpeciesCagesHeader',
      exportName: 'SpeciesCagesHeader',
    },
    {
      modulePath: 'src/components/speciesDashboard/SpeciesCagesList',
      exportName: 'SpeciesCagesList',
    },
    {
      modulePath: 'src/components/speciesDashboard/CageOccupantChips',
      exportName: 'CageOccupantChips',
    },
    {
      modulePath: 'src/components/speciesDashboard/CagesNewCageForm',
      exportName: 'CagesNewCageForm',
    },
    {
      modulePath: 'src/components/FacilityPenBoard',
      exportName: 'FacilityPenBoard',
    },
    {
      modulePath: 'src/components/animalEditor/AnimalEditorCageField',
      exportName: 'AnimalEditorCageField',
    },
  ],
  // Kim, 2026-12-27: Scoped Cache Reset is a new safety feature inside the Developer page's cache
  // recovery card, beyond a small quality-of-life item. It gets its own module id, hidden by
  // default. The build stubs this panel out of the keeper build and `isModulePanelOn` drops it.
  'scoped-cache-reset': [
    {
      modulePath: 'src/components/diagnostics/ScopedCacheResetPanel',
      exportName: 'ScopedCacheResetPanel',
    },
  ],
  // WO-66: the Veterinary Visit Packet button and its builder leave the keeper build with this
  // module's stub; `isModulePanelOn` drops the button at runtime while the module is hidden.
  'vet-visit-packet': [
    {
      modulePath: 'src/components/VetPacketButton',
      exportName: 'VetPacketButton',
    },
  ],
  // WO-67: the Linebreeding Map controls and overlay leave the keeper build with this stub;
  // `isModulePanelOn` drops them at runtime while the module is hidden.
  'linebreeding-map': [
    {
      modulePath: 'src/components/LinebreedingMap',
      exportName: 'LinebreedingMap',
    },
  ],
  // WO-68: the Descendant Poster button and printable chart leave the keeper build with this stub;
  // `isModulePanelOn` drops the control at runtime while the module is hidden.
  'descendants': [
    {
      modulePath: 'src/components/Descendants',
      exportName: 'Descendants',
    },
  ],
  // WO-69: the Co-Ownership / Lease fields leave the keeper build with this stub;
  // `isModulePanelOn` drops them at runtime while the module is hidden.
  'ownership': [
    {
      modulePath: 'src/components/animalEditor/Ownership',
      exportName: 'Ownership',
      extraExports: ['save'],
    },
    {
      modulePath: 'src/domain/ownershipAttribution',
      exportName: 'ownershipLine',
    },
  ],
  // WO-64: photo watermark controls and overlay helper belong to the hidden `pedigree-cards`
  // module that already owns the shareable pedigree card and breeder showcase.
  'pedigree-cards': [
    {
      modulePath: 'src/components/Watermark',
      exportName: 'Watermark',
    },
  ],
});

// `MODULE_SHARED_CODE` lives in `./moduleSharedCode.ts` so its prose stays out of the boot graph.

/** Shell screens that are not optional modules: home plus the settings and developer surfaces. */
export const SHELL_ROUTE_IDS: readonly string[] = Object.freeze(['home', 'settings']);

/**
 * Modules that follow another module's switch.
 *
 * The admin cluster is the owner's own toolkit — the Admin page, its Prompts Directory, its
 * Suggestion Backlog and its Module reference — and it leaves the app together. A child stays
 * reachable only while its owner is, whatever its own `status` says.
 */
export const MODULE_OWNERS: Readonly<Partial<Record<AppModuleId, AppModuleId>>> = Object.freeze({
  prompts: 'admin',
  suggestions: 'admin',
  'hider-helper': 'admin',
  workflows: 'admin',
  growth: 'breeding',
});

/** Every owner above `id`, nearest first, cycle-safe: a grandchild follows its grandparent too. */
export function ownerChainOf(id: string): readonly AppModuleId[] {
  const chain: AppModuleId[] = [];
  const seen = new Set<string>([id]);
  let current = MODULE_OWNERS[id as AppModuleId];
  while (current !== undefined && !seen.has(current)) {
    chain.push(current);
    seen.add(current);
    current = MODULE_OWNERS[current];
  }
  return Object.freeze(chain);
}

/**
 * The hidden ids plus every module that follows one of them.
 *
 * Runtime gating, route stubbing, prerender, the sitemap and payload pruning all read
 * `MODULE_OWNERS` through `isRouteVisibleWithHidden`, so a hidden owner already takes its children
 * out of the app and the build. The changelog gate read `HIDDEN_MODULE_IDS` alone, which let a
 * release note keep advertising the Prompts Directory after `admin` was switched off. This is that
 * one rule as a list, in `MODULE_STATUS` order (framework modules first, then content), with no
 * duplicates and no id that has no owner of its own — `hide-module` is permanent infrastructure and
 * never joins an expansion.
 *
 * Pure and dependency-free, like the rest of this leaf: `vite.config.ts` and the Node gates import
 * it directly.
 *
 * @param hiddenIds Module ids whose status word is `hidden`
 * @returns Those ids plus every id whose `MODULE_OWNERS` entry is in the result
 */
export function hiddenModuleIdsWithOwners(hiddenIds: readonly string[]): readonly AppModuleId[] {
  const hidden = new Set<string>(hiddenIds);
  let grew = true;
  while (grew) {
    grew = false;
    for (const [child, owner] of Object.entries(MODULE_OWNERS) as [AppModuleId, AppModuleId][]) {
      if (!hidden.has(child) && hidden.has(owner)) {
        hidden.add(child);
        grew = true;
      }
    }
  }
  return Object.freeze((Object.keys(MODULE_STATUS) as AppModuleId[]).filter((id) => hidden.has(id)));
}

/**
 * True for the Admin room and every screen that follows it.
 *
 * Admin ownership is declared once, in `MODULE_OWNERS`, so a screen added under Admin is
 * suppressed alongside it without a second list to keep in step — the species switcher and the
 * Admin cards both read this instead of naming the sub-pages themselves.
 */
export function isAdminOwnedRoute(routeId: string): boolean {
  if (routeId === 'admin') return true;
  return ownerChainOf(routeId).includes('admin');
}

/** One panel a hidden module owns alone: the module and the named export its importer uses. */
interface HiddenBuildStubSpec {
  /** Path from the project root, e.g. `src/components/PedigreeOcrScannerPanel.tsx`; extension optional. */
  readonly modulePath: string;
  /** Named export the importing screen uses, e.g. `PedigreeOcrScannerPanel`. */
  readonly exportName: string;
  /** Additional named component exports from the same file to stub as `() => null`. */
  readonly extraExports?: readonly string[];
  /**
   * Other module ids that must all be hidden before this stub applies.
   *
   * A panel shared by a family of formats (the importer panel, the exporters section) cannot leave
   * with the first id switched off — that would break the formats that stayed. The owning id is
   * already required to be hidden; list the rest of the family here.
   */
  readonly whenAllHidden?: readonly AppModuleId[];
}

/** A `MODULE_BUILD_STUBS` row together with the module that owns it. */
interface HiddenBuildStub extends HiddenBuildStubSpec {
  /** Module id whose switch removed the panel, e.g. `ocr-parser`. */
  readonly moduleId: AppModuleId;
}

/** One `public/` payload the build must leave out, with the module that owns it. */
interface HiddenBuildPayload {
  /** Module id whose switch removed the payload, e.g. `ocr-parser`. */
  readonly moduleId: AppModuleId;
  /** `dist/`-relative folder or file, e.g. `ocr`. */
  readonly path: string;
}

/**
 * Whether a screen is open, given the ids that are hidden.
 *
 * The one rule the runtime gate and the build plugin share: a route is open when it is a shell
 * screen, or when it is not hidden and no module that owns it is hidden. Pass `activeIds` (the ids
 * the caller's overrides turned on) to read an overridden status without touching the frozen list.
 *
 * @param hiddenIds Module ids whose status word is `hidden`
 * @param activeIds Module ids an override turned on, or the route id in the two-argument form
 * @param routeId Workspace route id (`bench`, `settings`, ...) in the three-argument form
 * @returns `true` when the screen may be opened
 */
export function isRouteVisibleWithHidden(
  hiddenIds: readonly string[],
  routeIdOrActiveIds: string | readonly string[],
  maybeRouteId?: string
): boolean {
  const activeIds = maybeRouteId === undefined ? [] : (routeIdOrActiveIds as readonly string[]);
  const routeId = maybeRouteId === undefined ? (routeIdOrActiveIds as string) : maybeRouteId;
  const isHidden = (id: string) => hiddenIds.includes(id) && !activeIds.includes(id);
  if (ownerChainOf(routeId).some((owner) => isHidden(owner))) return false;
  return SHELL_ROUTE_IDS.includes(routeId) || !isHidden(routeId);
}

export const SANDBOX_MODULE_OVERRIDES_STORAGE_KEY = 'pedigree.dev.moduleStatusOverrides.v1';

type SandboxOverrideListener = () => void;
const sandboxOverrideListeners = new Set<SandboxOverrideListener>();
let cachedSandboxOverrides: Partial<Record<AppModuleId, AppModuleStatus>> | null = null;
let sandboxStorageListenerInstalled = false;

/** Another tab changed the overrides: drop the cache and tell subscribers. */
function ensureSandboxStorageListener(): void {
  if (sandboxStorageListenerInstalled || typeof window === 'undefined') return;
  if (typeof window.addEventListener !== 'function') return;
  sandboxStorageListenerInstalled = true;
  window.addEventListener('storage', (event: StorageEvent) => {
    if (event.key !== null && event.key !== SANDBOX_MODULE_OVERRIDES_STORAGE_KEY) return;
    cachedSandboxOverrides = null;
    for (const listener of sandboxOverrideListeners) listener();
  });
}
const EMPTY_SANDBOX_OVERRIDES: Readonly<Partial<Record<AppModuleId, AppModuleStatus>>> = Object.freeze({});

function isValidAppModuleId(id: string): id is AppModuleId {
  return Object.prototype.hasOwnProperty.call(MODULE_STATUS, id);
}

function readSandboxOverridesFromStorage(): Partial<Record<AppModuleId, AppModuleStatus>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SANDBOX_MODULE_OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const next: Partial<Record<AppModuleId, AppModuleStatus>> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (isValidAppModuleId(key) && (value === 'active' || value === 'hidden')) {
        next[key] = value;
      }
    }
    return next;
  } catch {
    // Ignore malformed or unavailable localStorage in sandbox preview.
    return {};
  }
}

/** Current browser-local module status overrides (empty in Node/SSR or when unset). */
export function getSandboxModuleOverrides(): Readonly<Partial<Record<AppModuleId, AppModuleStatus>>> {
  if (typeof window === 'undefined') return EMPTY_SANDBOX_OVERRIDES;
  ensureSandboxStorageListener();
  if (cachedSandboxOverrides === null) {
    cachedSandboxOverrides = Object.freeze(readSandboxOverridesFromStorage());
  }
  return cachedSandboxOverrides;
}

/** Resets the in-memory sandbox override cache (used by tests). */
export function resetSandboxModuleOverridesCache(): void {
  cachedSandboxOverrides = null;
}

/** Subscribes to live sandbox module override changes in the current browser. */
export function subscribeSandboxModuleOverrides(listener: SandboxOverrideListener): () => void {
  sandboxOverrideListeners.add(listener);
  return () => {
    sandboxOverrideListeners.delete(listener);
  };
}

function writeSandboxOverrides(next: Partial<Record<AppModuleId, AppModuleStatus>>): void {
  const frozen = Object.freeze({ ...next });
  cachedSandboxOverrides = frozen;
  if (typeof window !== 'undefined') {
    try {
      if (Object.keys(frozen).length === 0) {
        window.localStorage.removeItem(SANDBOX_MODULE_OVERRIDES_STORAGE_KEY);
      } else {
        window.localStorage.setItem(SANDBOX_MODULE_OVERRIDES_STORAGE_KEY, JSON.stringify(frozen));
      }
    } catch {
      // Ignore storage write failures (private browsing / quota).
    }
  }
  for (const listener of sandboxOverrideListeners) {
    listener();
  }
}

/** Sets or clears a browser-local sandbox status override for one module. */
export function setSandboxModuleOverride(
  moduleId: AppModuleId,
  status: AppModuleStatus | null
): void {
  const current = { ...getSandboxModuleOverrides() };
  if (status === null || status === MODULE_STATUS[moduleId]) {
    delete current[moduleId];
  } else {
    current[moduleId] = status;
  }
  writeSandboxOverrides(current);
}

/** Clears all browser-local sandbox module status overrides. */
export function clearSandboxModuleOverrides(): void {
  writeSandboxOverrides({});
}

/**
 * Effective module status in this browser: the sandbox override if set, else this build's word
 * (`MODULE_STATUS`, which the dev preview build compiles `admin` into as `active`).
 */
export function getEffectiveModuleStatus(moduleId: AppModuleId): AppModuleStatus {
  const overrides = getSandboxModuleOverrides();
  return overrides[moduleId] ?? MODULE_STATUS[moduleId];
}

/**
 * Whether a mounted panel owned by `moduleId` is active.
 *
 * Staying screens gate `MODULE_MOUNTED_PANELS` panels on this helper so `npm run dev` and tests
 * match the production build, where hidden panels are stubbed to `() => null`.
 *
 * @param moduleId Module id that owns the mounted panel
 * @returns `true` when the owning module is `'active'` (and any parent owner is `'active'`)
 */
export function isModulePanelOn(moduleId: AppModuleId): boolean {
  if (ownerChainOf(moduleId).some((owner) => getEffectiveModuleStatus(owner) !== 'active')) {
    return false;
  }
  return getEffectiveModuleStatus(moduleId) === 'active';
}

/**
 * The `public/` payloads a build must delete, given the ids that are hidden.
 *
 * Uses the same visibility rule as the runtime gate, so a payload follows its owner's switch too: an
 * id stays out whenever `isRouteVisibleWithHidden` says its screen is closed.
 *
 * @param hiddenIds Module ids whose status word is `hidden`
 * @returns Payloads to remove, in module-id order
 */
export function hiddenBuildPayloads(
  hiddenIds: readonly string[]
): readonly HiddenBuildPayload[] {
  return Object.freeze(
    (Object.keys(MODULE_BUILD_PAYLOADS) as AppModuleId[]).flatMap((moduleId) => {
      if (isRouteVisibleWithHidden(hiddenIds, moduleId)) return [];
      return (MODULE_BUILD_PAYLOADS[moduleId] ?? []).map((payloadPath) => ({
        moduleId,
        path: payloadPath,
      }));
    })
  );
}

/**
 * The module stubs a build must apply, given the ids that are hidden.
 *
 * Combines `MODULE_BUILD_STUBS` and `MODULE_MOUNTED_PANELS` under the same visibility rule, so
 * both exclusive panels and panels mounted inside staying screens leave the build when their
 * owner is hidden.
 *
 * @param hiddenIds Module ids whose status word is `hidden`
 * @returns Stubs to apply, in module-id order
 */
export function hiddenBuildStubs(hiddenIds: readonly string[]): readonly HiddenBuildStub[] {
  const collectFrom = (
    table: Readonly<Partial<Record<AppModuleId, readonly HiddenBuildStubSpec[]>>>
  ): HiddenBuildStub[] =>
    (Object.keys(table) as AppModuleId[]).flatMap((moduleId) => {
      if (isRouteVisibleWithHidden(hiddenIds, moduleId)) return [];
      return (table[moduleId] ?? [])
        .filter((stub) =>
          (stub.whenAllHidden ?? []).every((id) => !isRouteVisibleWithHidden(hiddenIds, id))
        )
        .map((stub) => ({ moduleId, ...stub }));
    });

  return Object.freeze([
    ...collectFrom(MODULE_BUILD_STUBS),
    ...collectFrom(MODULE_MOUNTED_PANELS),
  ]);
}
