/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The words behind the Admin module chart — what each module does, what hiding it actually changes, and which test drives it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin Module Reference (`@app/adminModuleReference.ts`).
 *
 * The chart the Hide Module Helper renders is the app's own module registry (`APP_MODULES` in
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

import {
  ADMIN_MODULE_REFERENCE_TABLE,
  type ModuleCheckAuthor,
  type ModuleEvidence,
  type ModuleHideEffect,
  type ModuleReference,
  type ModuleReferenceTable,
} from './moduleReferenceTable';

/** A registered module joined to its copy, ready for rendering. */
interface AdminModuleRow extends ModuleReference {
  readonly category: ModuleCategory;
  readonly status: ModuleStatus;
}

/** The copy for every registered module, kept in its data module beside this one. */
export const ADMIN_MODULE_REFERENCE: ModuleReferenceTable = ADMIN_MODULE_REFERENCE_TABLE;

/** How each hide effect reads in the chart, and what it means. */
export const MODULE_HIDE_EFFECT_LABELS: Readonly<Record<ModuleHideEffect, string>> = Object.freeze({
  screen: 'Hides the screen',
  launcher: 'Hides its launchers',
  controls: 'Hides its controls',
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
  'Hides its controls — the module has no route; in-canvas controls and the overlay they own check the id and disappear.',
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
