/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The engine extraction readiness chart — every area of the reusable framework
 * this app carries, the module switch that takes each one off the build, and whether that switch is
 * live right now. Read-only: nothing here hides, moves or extracts anything.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Engine extraction report (`@app/engineExtractionReport.ts`).
 *
 * The data behind the "Engine extraction readiness" disclosure on the Hide Module Helper page. It is
 * a pure join, not a second switchboard: `FRAMEWORK_AREAS` is the static inventory of the framework
 * areas this repo carries today (`@engine/*` folders and `@features/*` packs), and each area names
 * the Module Hider ids whose switch owns its surface. `MODULE_STATUS` then supplies the live word,
 * so the chart cannot claim an area is switchable while its module is hidden.
 *
 * - **No filesystem.** Readiness is derived from the inventory above and `MODULE_STATUS`; nothing
 *   here reads a directory, a plan file or a generated ledger at run time.
 * - **No domain terms leave this layer.** The area copy is deliberately content-agnostic, because
 *   the same sentences describe the standalone framework once it is extracted; keep livestock
 *   vocabulary in `@domain/*` and `@app/adminModuleReference`.
 * - **Read-only.** There is no writer, no setter and no copyable block: the one-word switch stays in
 *   `./moduleHiderIds`, and extraction itself is a repo operation, not something this page can do.
 * - **The switch match is editorial, and says so.** The tree never records which Module Hider id owns
 *   which framework folder — the ids are read at the route, launcher and composition layer, not
 *   inside `@engine/*` or `@features/*` — so `switchModules` is a hand reading of the code.
 *   `AREA_SWITCH_MAPPING_BASIS` labels it and the page prints that label, because a chart that
 *   looked measured would overclaim coupling the repo cannot show.
 * - **`always-on` is the absence of a match, not proof nothing could switch it.** An area with no
 *   matched module reads as permanent plumbing (storage, bridge, primitives); a missing match looks
 *   identical, which is why the match is labelled editorial rather than fact.
 */

import { MODULE_STATUS, type AppModuleId, type AppModuleStatus } from './moduleHiderIds';

/** The two extracted layers this repo carries: the engine and its reusable feature packs. */
export type FrameworkLayer = 'engine' | 'features';

/**
 * What the folder-to-switch pairing rests on.
 *
 * Only one basis exists today: `editorial`. No `@engine/*` or `@features/*` file calls
 * `isAppRouteEnabled` / `isModuleEnabled`, so nothing in the tree ties an id to a folder — the
 * pairing is judgement. Deriving it would mean inventing a mapping, so the chart labels it instead.
 * The drift guard pins this value: changing it here without actually deriving the match turns the
 * suite red rather than letting the page upgrade its own claim.
 */
export const AREA_SWITCH_MAPPING_BASIS = 'editorial' as const;

/** The basis every charted switch match carries. */
export type AreaSwitchBasis = typeof AREA_SWITCH_MAPPING_BASIS;

/** The sentence the chart prints wherever the switch match appears, so the caveat cannot be dropped. */
export const AREA_SWITCH_MAPPING_NOTE =
  'Which module an area is matched to is editorial: a hand reading of the code, not something the tree records. The guard checks only that each id is a registered module matched to one area, so treat the match — and the readiness under it — as a claim to re-check, not a measurement.';

/** One area of the reusable framework, as this repo carries it. */
export interface FrameworkArea {
  /** Folder name under the layer, e.g. `storage` or `ics-calendar`. */
  readonly id: string;
  readonly layer: FrameworkLayer;
  /** Short human name for the chart. */
  readonly title: string;
  /** One sentence: what the area owns, in framework terms rather than app terms. */
  readonly summary: string;
  /**
   * Module Hider ids this chart matches to the area — an editorial reading of the code, not a
   * property the tree records (see `AREA_SWITCH_MAPPING_BASIS`). Empty means no module is matched,
   * which the chart reads as permanent plumbing with no switch of its own.
   */
  readonly switchModules: readonly AppModuleId[];
}

/**
 * How an area leaves the build today.
 *
 * - `switchable` — every module that backs it is active, so the switch removes its surface.
 * - `partly-hidden` — at least one backing module is already hidden in this build.
 * - `always-on` — no switch backs it; extraction is the only way it leaves the app.
 */
export type AreaReadiness = 'switchable' | 'partly-hidden' | 'always-on';

/** One live Module Hider row behind an area. */
export interface AreaSwitch {
  readonly id: AppModuleId;
  readonly status: AppModuleStatus;
}

/** An area joined to its live switch state, ready for rendering. */
export interface EngineExtractionRow {
  readonly area: FrameworkArea;
  readonly switches: readonly AreaSwitch[];
  /** Carried on every row so a rendered row cannot imply a measured match. */
  readonly switchBasis: AreaSwitchBasis;
  readonly readiness: AreaReadiness;
  /** One sentence describing what `readiness` means for this area. */
  readonly note: string;
}

/** Totals the disclosure prints above the table. */
export interface EngineExtractionSummary {
  readonly areas: number;
  readonly engine: number;
  readonly features: number;
  readonly switchable: number;
  readonly partlyHidden: number;
  readonly alwaysOn: number;
  /** Backing modules currently set to `hidden`. */
  readonly hiddenSwitches: number;
}

/** How each layer reads in the chart. */
export const FRAMEWORK_LAYER_LABELS: Readonly<Record<FrameworkLayer, string>> = Object.freeze({
  engine: 'Engine',
  features: 'Feature pack',
});

/** How each readiness class reads in the chart. */
export const AREA_READINESS_LABELS: Readonly<Record<AreaReadiness, string>> = Object.freeze({
  switchable: 'Leaves with its switch',
  'partly-hidden': 'Partly off already',
  'always-on': 'Always on',
});

/**
 * What each readiness class means, kept beside the labels so the chart cannot drift from them.
 *
 * Each note is conditional on the editorial match holding, because the chart knows the module's
 * status but not whether the hand-made match is right.
 */
export const AREA_READINESS_NOTES: Readonly<Record<AreaReadiness, string>> = Object.freeze({
  switchable:
    'Its matched module is active, so hiding it takes this area’s surface off the next build — if the hand-made match holds.',
  'partly-hidden':
    'At least one matched module is already hidden in this build; the rest of the area leaves only while the match holds.',
  'always-on':
    'No module is matched to this area, so nothing here switches it off — extraction is the only road out. A missing match would read the same.',
});

/**
 * The framework areas this repo carries, in extraction order: engine folders first, then the
 * reusable feature packs. Keep this list to areas that actually exist on disk — the chart is a
 * statement about this tree, and a row for a folder that is gone would be a lie the gates cannot
 * catch. The `switchModules` entries are the editorial half of that statement: see
 * `AREA_SWITCH_MAPPING_BASIS`.
 */
export const FRAMEWORK_AREAS: readonly FrameworkArea[] = Object.freeze([
  {
    id: 'primitives',
    layer: 'engine',
    title: 'Primitives',
    summary:
      'The contracts and pure helpers every layer shares: module registrations, configuration, hashing and small maths.',
    switchModules: [],
  },
  {
    id: 'bridge',
    layer: 'engine',
    title: 'Platform bridge',
    summary:
      'The bridge contract and its web and native implementations, so a shell is a drop-in without a feature sniffing the platform.',
    switchModules: [],
  },
  {
    id: 'storage',
    layer: 'engine',
    title: 'Storage adapters',
    summary:
      'The storage adapter contract with its SQLite/WASM, OPFS and IndexedDB implementations, plus the persistence helpers around them.',
    switchModules: [],
  },
  {
    id: 'sync',
    layer: 'engine',
    title: 'Sync transport',
    summary:
      'The content-agnostic delta outbox, conflict types and the LAN/WebRTC exchange behind device pairing.',
    switchModules: ['p2p-sync'],
  },
  {
    id: 'codecs',
    layer: 'engine',
    title: 'Codecs',
    summary:
      'Generic encoders and archive helpers: CSV cell handling, ZIP reading and the byte-level writers export paths share.',
    switchModules: [],
  },
  {
    id: 'render',
    layer: 'engine',
    title: 'Document rendering',
    summary:
      'The shared document scaffolding and the PDF writer the export builders render through.',
    switchModules: [],
  },
  {
    id: 'backup-vault',
    layer: 'features',
    title: 'Backup vault',
    summary:
      'Portable encrypted backup envelopes, rolling snapshots and the restore path, kept free of any one app’s record shape.',
    switchModules: ['backup-vault'],
  },
  {
    id: 'csv-importer',
    layer: 'features',
    title: 'CSV importer',
    summary:
      'Reads exported record files from other tools and maps their columns onto records before anything is written.',
    switchModules: ['csv-importer'],
  },
  {
    id: 'csv-exporter',
    layer: 'features',
    title: 'CSV exporter',
    summary: 'Writes records out as spreadsheet-safe CSV.',
    switchModules: ['csv-exporter'],
  },
  {
    id: 'document-export',
    layer: 'features',
    title: 'Document export',
    summary:
      'Print and PDF document building for the app’s export formats, shared by the hub cards and the batch-print preview.',
    switchModules: [
      'pedigree-print',
      'pedigree-cards',
      'cage-cards',
      'binder-export',
      'report-dto',
    ],
  },
  {
    id: 'ics-calendar',
    layer: 'features',
    title: 'ICS calendar',
    summary: 'Builds .ics files and calendar links for dated work, without knowing what the work is.',
    switchModules: ['ics-calendar'],
  },
  {
    id: 'ocr-parser',
    layer: 'features',
    title: 'OCR parser',
    summary: 'Reads text off images and documents into reviewable fields.',
    switchModules: ['ocr-parser'],
  },
  {
    id: 'reminders',
    layer: 'features',
    title: 'Reminders',
    summary: 'Schedules reminders and acknowledges them, leaving the rule that decides when to the app.',
    switchModules: [],
  },
  {
    id: 'viewport',
    layer: 'features',
    title: 'Viewport',
    summary: 'Viewport and zoom helpers for narrow, thumb-driven screens.',
    switchModules: [],
  },
]);

/**
 * Joins each area to the live status of its backing modules.
 *
 * @param areas Areas to chart; defaults to this repo's inventory.
 */
export function buildEngineExtractionRows(
  areas: readonly FrameworkArea[] = FRAMEWORK_AREAS
): readonly EngineExtractionRow[] {
  return Object.freeze(
    areas.map((area) => {
      const switches = Object.freeze(
        area.switchModules.map((id) => Object.freeze({ id, status: MODULE_STATUS[id] }))
      );
      const hiddenSwitches = switches.filter((entry) => entry.status === 'hidden').length;
      const readiness: AreaReadiness =
        switches.length === 0 ? 'always-on' : hiddenSwitches > 0 ? 'partly-hidden' : 'switchable';
      return Object.freeze({
        area,
        switches,
        switchBasis: AREA_SWITCH_MAPPING_BASIS,
        readiness,
        note: AREA_READINESS_NOTES[readiness],
      });
    })
  );
}

/** Totals for the disclosure header: layer sizes, how each area leaves, and live hidden switches. */
export function summarizeEngineExtraction(
  rows: readonly EngineExtractionRow[]
): EngineExtractionSummary {
  return {
    areas: rows.length,
    engine: rows.filter((row) => row.area.layer === 'engine').length,
    features: rows.filter((row) => row.area.layer === 'features').length,
    switchable: rows.filter((row) => row.readiness === 'switchable').length,
    partlyHidden: rows.filter((row) => row.readiness === 'partly-hidden').length,
    alwaysOn: rows.filter((row) => row.readiness === 'always-on').length,
    hiddenSwitches: rows.reduce(
      (count, row) => count + row.switches.filter((entry) => entry.status === 'hidden').length,
      0
    ),
  };
}
