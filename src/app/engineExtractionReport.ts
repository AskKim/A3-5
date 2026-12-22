/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: What an "Engine extraction readiness" panel reads out: which modules are
 * meant to leave with the reusable engine, which belong to this app, and the command that proves each
 * answer — so the question "can the engine move on its own yet?" is answered on the page instead of
 * in a terminal. Nothing here is measured: the panel repeats no file count, so a commit cannot make
 * it wrong.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Read-only data and pure functions. No `fs`, no storage adapter, no screen, and no import from
 * `src/storage/*` or `@components/*` — the Admin route may mount this, and a screen import here would
 * put a second door on the module chart.
 *
 * The split it reports, in one line: **content screens and the Admin toolkit stay with this app;
 * every other chart id is plumbing whose home is a package.** That rule is derived, not retyped —
 * `moduleExtractionTier` reads `CONTENT_MODULE_IDS` and the seven shell ids below, so a module added
 * to either list lands in the right column without an edit here, and `MODULE_STATUS` supplies the
 * on/off count the shell already reads.
 *
 * What is deliberately absent: any "ready / not ready" verdict computed at runtime. Whether the
 * extractable layers can stand without this app is a question about the tree — the rehearsal reads
 * the files, this module cannot — so it names the gate instead of guessing its result. A number that
 * says "14 reusable modules" is true today and stays true because it is counted, not written down.
 */

import {
  CONTENT_MODULE_IDS,
  MODULE_STATUS,
  type AppModuleId,
  type AppModuleStatus,
} from './moduleHiderIds';

/**
 * Where a chart id belongs when the engine moves out.
 *
 * - `reusable` — the code is generic plumbing (`@engine/*`) or a feature package (`@features/*`),
 *   so it leaves with the engine;
 * - `app-shell` — the Admin toolkit and the import/export hub: this app's own furniture, built on
 *   those packages but not wanted by another application;
 * - `content` — a livestock screen: this app's reason to exist, never extracted.
 */
export type ModuleExtractionTier = 'reusable' | 'app-shell' | 'content';

/**
 * The framework ids that are this app's shell rather than a package.
 *
 * Kept as a short explicit list on purpose: `FRAMEWORK_MODULE_IDS` mixes import/export formats with
 * Admin's own screens, and only these seven are UI this app authored for itself. An id listed here
 * that is not in the chart is dead weight the typecheck will not catch, so `verify:layers` and the
 * render suite are the guard — the list is short enough to read in one look.
 */
const APP_SHELL_MODULE_IDS: readonly AppModuleId[] = Object.freeze([
  'admin',
  'prompts',
  'suggestions',
  'hider-helper',
  'hide-module',
  'workflows',
  'importExport',
]);

/** Every content id, as a set, so the tier rule costs one lookup per module. */
const CONTENT_MODULE_ID_SET: ReadonlySet<AppModuleId> = new Set<AppModuleId>(CONTENT_MODULE_IDS);

/** Every shell id, as a set. */
const APP_SHELL_MODULE_ID_SET: ReadonlySet<AppModuleId> = new Set<AppModuleId>(
  APP_SHELL_MODULE_IDS,
);

/**
 * Which column a module sits in when the engine moves out.
 *
 * The order matters: a shell id wins over content (no id is both today, but the rule should not
 * depend on that staying true), and everything else is reusable plumbing.
 */
function moduleExtractionTier(id: AppModuleId): ModuleExtractionTier {
  if (APP_SHELL_MODULE_ID_SET.has(id)) return 'app-shell';
  if (CONTENT_MODULE_ID_SET.has(id)) return 'content';
  return 'reusable';
}

/** One package that is meant to leave, and the command that proves its boundary from disk. */
export interface ExtractionSurface {
  /** The import path as the rest of the code writes it, e.g. `@engine/storage`. */
  readonly path: string;
  /** One sentence: what moves with it. */
  readonly owns: string;
  /** The npm script that reads the tree and fails when the boundary breaks. */
  readonly provenBy: string;
}

/**
 * The surfaces at the edge of the extraction, mirroring the `@engine` and `@features` barrels.
 *
 * The package list is not typed here twice: `scripts/lib/extraction-packages.ts` derives it from the
 * same folders the rehearsal (`npm run verify:extraction`) copies and compiles, and
 * `__tests__/engineExtractionReport.test.ts` fails until a new folder has its row here.
 */
export const EXTRACTION_SURFACES: readonly ExtractionSurface[] = Object.freeze([
  {
    path: '@engine/primitives',
    owns: 'Sanitation limits, app-config contracts and the small value helpers every layer uses.',
    provenBy: 'npm run verify:engine',
  },
  {
    path: '@engine/bridge',
    owns: 'The one capability contract the browser, Android and Apple shells answer.',
    provenBy: 'npm run verify:engine',
  },
  {
    path: '@engine/storage',
    owns: 'The storage adapters and their routing, with no knowledge of what is stored.',
    provenBy: 'npm run verify:engine',
  },
  {
    path: '@engine/sync',
    owns: 'The P2P and LAN transports and the delta protocol they carry.',
    provenBy: 'npm run verify:engine',
  },
  {
    path: '@engine/codecs',
    owns: 'Archive, CSV and encoding utilities shared by the import and export families.',
    provenBy: 'npm run verify:engine',
  },
  {
    path: '@engine/binaryEncoding',
    owns: 'Base64 and byte helpers with no dependency at all.',
    provenBy: 'npm run verify:engine',
  },
  {
    path: '@engine/render',
    owns: 'The HTML page wrapper every printable or exported document writes once.',
    provenBy: 'npm run verify:engine',
  },
  {
    path: '@features/csv-importer',
    owns: 'A self-contained column-mapping importer; the app supplies the schema.',
    provenBy: 'npm run verify:extraction',
  },
  {
    path: '@features/csv-exporter',
    owns: 'The matching exporter, configured the same way.',
    provenBy: 'npm run verify:extraction',
  },
  {
    path: '@features/backup-vault',
    owns: 'The backup archive reader and writer.',
    provenBy: 'npm run verify:extraction',
  },
  {
    path: '@features/document-export',
    owns: 'PDF and printable-document plumbing, with no pedigree wording.',
    provenBy: 'npm run verify:extraction',
  },
  {
    path: '@features/featurePluginHost',
    owns: 'The capability-gated host that registers isolated feature modules.',
    provenBy: 'npm run verify:extraction',
  },
  {
    path: '@features/google-calendar',
    owns: 'Stateless Google Calendar PKCE and Calendar v3 REST transport; the app supplies client ID, session and keeper mapping.',
    provenBy: 'npm run verify:extraction',
  },
  {
    path: '@features/ics-calendar',
    owns: 'The iCalendar builder and parser, fed by the app.',
    provenBy: 'npm run verify:extraction',
  },
  {
    path: '@features/ocr-parser',
    owns: 'Text extraction from scans and photos, no domain fields.',
    provenBy: 'npm run verify:extraction',
  },
  {
    path: '@features/qr-scanner',
    owns: 'The reusable QR scanner contracts and browser adapter, with no pedigree fields.',
    provenBy: 'npm run verify:extraction',
  },
  {
    path: '@features/reminders',
    owns: 'The reminder schedule: what is due and when; delivery belongs to the host.',
    provenBy: 'npm run verify:extraction',
  },
  {
    path: '@features/viewport',
    owns: 'The zoom-around-a-point maths the tree viewport and the print preview share.',
    provenBy: 'npm run verify:extraction',
  },
]);

/**
 * The commands that decide extraction readiness.
 *
 * Three questions, three gates: does the engine typecheck without this app, is the import direction
 * still one-way, and does the app still build when the extractable layers are handed their own
 * tsconfig. Run together they are the answer the panel cannot compute.
 */
export const EXTRACTION_PROOF_GATES: readonly string[] = Object.freeze([
  'npm run verify:engine',
  'npm run verify:layers',
  'npm run verify:extraction',
]);

/** The counts the panel prints, every one of them derived at call time. */
export interface EngineExtractionReadiness {
  /** Chart ids that leave with a package, in chart order. */
  readonly reusableModules: readonly AppModuleId[];
  /** Chart ids that are this app's own shell, in chart order. */
  readonly appShellModules: readonly AppModuleId[];
  /** Livestock screens, in chart order. */
  readonly contentModules: readonly AppModuleId[];
  /** How many of the chart's modules are switched on right now. */
  readonly activeModules: number;
  /** How many are hidden — code the release build leaves out. */
  readonly hiddenModules: number;
  /** How many packages are meant to leave. */
  readonly surfaceCount: number;
  /** The gates that prove the boundary from disk. */
  readonly gates: readonly string[];
}

/**
 * Read the chart once and split it by tier, with the switch state beside it.
 *
 * Order follows `MODULE_STATUS`, which is the chart's own order (framework first, then content), so
 * the panel and the reference screen list modules the same way.
 */
export function summarizeEngineExtraction(
  statusOverrides: Partial<Record<AppModuleId, AppModuleStatus>> = {},
): EngineExtractionReadiness {
  const ids = Object.keys(MODULE_STATUS) as AppModuleId[];
  const reusableModules: AppModuleId[] = [];
  const appShellModules: AppModuleId[] = [];
  const contentModules: AppModuleId[] = [];
  let activeModules = 0;

  for (const id of ids) {
    const tier = moduleExtractionTier(id);
    if (tier === 'reusable') reusableModules.push(id);
    else if (tier === 'app-shell') appShellModules.push(id);
    else contentModules.push(id);
    if ((statusOverrides[id] ?? MODULE_STATUS[id]) === 'active') activeModules += 1;
  }

  return {
    reusableModules,
    appShellModules,
    contentModules,
    activeModules,
    hiddenModules: ids.length - activeModules,
    surfaceCount: EXTRACTION_SURFACES.length,
    gates: EXTRACTION_PROOF_GATES,
  };
}

/**
 * The panel's sentences, in reading order: what leaves, what stays, what hiding means and what
 * proves it. Pure text, so the render suite can assert it without a filesystem.
 */
export function describeEngineExtraction(
  statusOverrides: Partial<Record<AppModuleId, AppModuleStatus>> = {},
): readonly string[] {
  const summary = summarizeEngineExtraction(statusOverrides);
  return [
    `${summary.surfaceCount} packages are meant to leave: ${EXTRACTION_SURFACES.map(
      (surface) => surface.path,
    ).join(', ')}.`,
    `${summary.reusableModules.length} of the chart's modules are that plumbing `
      + `(${summary.reusableModules.join(', ')}).`,
    `${summary.appShellModules.length} are this app's own shell and stay `
      + `(${summary.appShellModules.join(', ')}).`,
    `${summary.contentModules.length} are livestock screens, which never extract.`,
    `${summary.activeModules} modules are on and ${summary.hiddenModules} hidden today; `
      + 'hiding changes what ships, not where a package lives.',
    `Readiness is decided by ${summary.gates.join(', ')}, not by this panel: `
      + 'those commands read the tree, and this page reads code.',
  ];
}
