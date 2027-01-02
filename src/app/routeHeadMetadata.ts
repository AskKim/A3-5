/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one description sentence each screen puts in the page head. The tab
 * name already follows the screen; this keeps the description, the canonical and the social
 * preview naming the same screen after a navigation.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Route head metadata (`src/app/routeHeadMetadata.ts`).
 *
 * `scripts/prerender.ts` writes a title and one description sentence into every `dist/<route>/`
 * page, and `useRouteChrome` keeps the tab name in step after a navigation. This map is the app's
 * own copy of those sentences, so a client-side route change can rewrite canonical, Open Graph and
 * Twitter without asking the build. It is app-level (`src/app/`) because it names screens; the
 * `WorkspaceRoute` import is type-only, so the layer rule "app must not import hooks" still holds,
 * and the tab title is composed where `ROUTE_TITLES` already lives, in `src/hooks/useRouteChrome.ts`.
 *
 * The sentences are deliberately the same strings `PRERENDERED_PAGE_COPY` and
 * `LANDING_PAGE_COPY` carry: a head that changed its wording after hydration would be two answers
 * to one question. `src/app/__tests__/routeHeadMetadata.test.ts` imports both sides and fails on
 * drift, which is why the duplication is safe.
 *
 * A route opens at an address only when the build emitted a page for it: `home` is the landing page
 * and the deep-linkable names have `dist/<name>/`. A screen with no page of its own (Genetics and
 * the rest) keeps the landing address as its canonical, because the site root is where that screen
 * really lives.
 */

import { DEEP_LINKABLE_ROUTE_NAMES } from '../domain/deepLinkRoutes';

/**
 * A route id. A plain string, not `WorkspaceRoute`: that type lives in `src/hooks/`, and the layer
 * rule refuses any app → hooks edge, type-only imports included. `useRouteChrome` passes its own
 * route through here, so the union is checked at the one call site that has it.
 */
type RouteHeadRoute = string;

/** The landing page's sentence, reused by every screen the build does not emit. */
const LANDING_DESCRIPTION =
  'Free, open-source, offline-first livestock registry and pedigree generator with Wright COI genetics. Works 100% offline.';

/** One sentence per prerendered route, identical to `PRERENDERED_PAGE_COPY[route].description`. */
const ROUTE_DESCRIPTIONS: Readonly<Record<(typeof DEEP_LINKABLE_ROUTE_NAMES)[number], string>> =
  Object.freeze({
    dashboard:
      'Open one species workspace: its dashboard, herd, tasks and breeding dates, all read from the local database on this device.',
    herd: 'Animal records with the identifier you gave each animal, sex, color, weights, photos and parentage, searchable offline.',
    bench: 'Weigh, treat and record animals one after another without leaving the working screen.',
    breeding:
      'Record matings and work out due dates, pregnancy checks and weaning from species gestation lengths and local records.',
    growth:
      'Weigh-in trends, average daily gain, target weight curves and litter survival, computed offline from the records on this device.',
    tasks:
      'The task list for the herd: add a task, tick it off, see what is due, and open the animal it belongs to.',
    shows:
      'Track show entries, placements, awards, judge notes and E-Leg certificates for every animal in the herd, offline.',
    'e-legs':
      'Follow each animal’s show legs toward a Grand Championship, with judges, certificate numbers and certificate photos in one ledger.',
    calendar:
      'Shows, chores and breedings on one month, read by date and species, with no record changed from this screen.',
    pedigree:
      'Build three- to six-generation pedigree trees and calculate the Wright coefficient of inbreeding from recorded parentage.',
    economics:
      'Track what a herd costs and earns: feed, purchases, sales and a detailed ledger by animal and by year.',
    'youth-4h-books':
      'Keep a 4-H youth project record book beside the herd: enrolled animals, feed and costs, goals and a printable completion report.',
    'youth-ffa-books':
      'Keep an FFA supervised agricultural experience record book beside the herd: enrolled animals, feed and costs, goals and a printable completion report.',
    reports:
      'Print or save herd inventories, breeding schedules, task sheets and pedigree certificates from the records on this device.',
    memo: 'Notes attached to the herd: reminders, decisions and observations that do not belong in an animal record.',
    journal:
      'A dated personal journal for the barn, kept offline beside the herd and breeding records.',
    importExport:
      'Import records from another system or export a full backup, photos included, with no server involved.',
    settings:
      'Set up the workspace for your barn: species, units, identifier formats, storage, diagnostics and privacy.',
    development: 'Developer tools.',
  });

export interface RouteHeadMetadata {
  /** The tab name this route carries, from `ROUTE_TITLES` plus the shared suffix. */
  readonly title: string;
  /** The one sentence the page head states for this screen. */
  readonly description: string;
}

function isDeepLinkable(
  route: RouteHeadRoute
): route is (typeof DEEP_LINKABLE_ROUTE_NAMES)[number] {
  return (DEEP_LINKABLE_ROUTE_NAMES as readonly string[]).includes(route);
}

/**
 * The route whose address the page should carry: itself when the build emitted a page for it,
 * otherwise `home`, because a screen with no page of its own is served by the landing page.
 */
export function canonicalRouteFor(route: RouteHeadRoute): RouteHeadRoute {
  return route === 'home' || isDeepLinkable(route) ? route : 'home';
}

/** The head a screen carries: the tab name the caller already composed, and its own sentence. */
export function routeHeadMetadata(route: RouteHeadRoute, title: string): RouteHeadMetadata {
  return {
    title,
    description: isDeepLinkable(route) ? ROUTE_DESCRIPTIONS[route] : LANDING_DESCRIPTION,
  };
}
