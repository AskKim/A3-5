// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The route table is the one spelling of every screen, and a wrong entry here is a blank page for a
 * breeder. This suite checks the three maps against each other for every route, then mounts three
 * representative entries: a plain admin screen, the module-switched helper page, and a screen behind
 * a module id with the real store behind it.
 *
 * A route whose renderer only calls `import()` cannot be entered by a unit test without pulling its
 * screen chunk; the descriptor metadata and the three mounts are the honest gain, and the loaders
 * that stay unreachable are written down in docs/agent/rules/COVERAGE.md.
 */

import 'fake-indexeddb/auto';
import { Suspense } from 'react';
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { ROUTES, ROUTE_LABELS, ROUTE_VIEWS } from '../routes';
import type { RouteRenderContext } from '../routes/types';
import { RouteHeading } from '../RouteHeading';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { useWorkspaceStore } from '../../hooks/useWorkspaceStore';
import { useDeviceCapability } from '../../storage/deviceCapabilityDetector';
import { createMemoryStorageAdapter } from '../../hooks/__tests__/support/memoryStorageAdapter';
import type { ActiveSpeciesData, WorkspaceStore } from '../../hooks/workspaceStore/storeFacades';
import type { WorkspaceSnapshot } from '../../domain/models';
import { activeDataFrom } from './activeSpeciesDataFixture';

afterEach(cleanup);

// The heading sweep mounts all 27 real route screens at once. Each screen is a lazy dynamic import,
// so Vite transforms its module on first use; start loading the screen modules at file evaluation
// so their imports overlap the sample snapshot build and the metadata tests, and all 27 suspense
// promises settle together instead of arriving in waves while the sweep waits.
const routeScreensPreloaded = Promise.all([
  import('../routeViews/AdminRouteView'),
  import('../BenchScreen'),
  import('../BreedingScreen'),
  import('../CalendarScreen'),
  import('../ClientCrmScreen'),
  import('../SpeciesDashboardScreen'),
  import('../routeViews/DevelopmentRouteView'),
  import('../EconomicsLedgerScreen'),
  import('../ELegsScreen'),
  import('../FeedLedgerScreen'),
  import('../GeneticsScreen'),
  import('../GrowthAndSurvivalScreen'),
  import('../HerdScreen'),
  import('../routeViews/HiderHelperRouteView'),
  import('../GettingStartedScreen'),
  import('../HomeSpeciesScreen'),
  import('../ImportExportHubScreen'),
  import('../JournalScreen'),
  import('../JudgeNotebookScreen'),
  import('../SpeciesMemoScreen'),
  import('../PedigreeScreen'),
  import('../routeViews/PromptsRouteView'),
  import('../ReportsScreen'),
  import('../routeViews/SettingsRouteView'),
  import('../ShowsScreen'),
  import('../routeViews/SuggestionsRouteView'),
  import('../TasksScreen'),
  import('../routeViews/WorkflowsRouteView'),
]);
function preloadRouteScreens(): Promise<unknown> {
  return routeScreensPreloaded;
}

// The route table suite checks wiring, headings, module owners and navigation, not sample-data
// volume. Build the shipped sample once, then keep a compact, consistent slice of the default
// species (Rabbit): 16 animals with their own records. The store, context and every screen stay
// real; the DOM no longer renders 3,440 animals and their records 27 times in the heading sweep.
const fullSampleSnapshot = buildFullPredefinedSampleSnapshot();
const sampleSpecies = fullSampleSnapshot.settings.defaultSpecies;
const sampleAnimals = fullSampleSnapshot.animals
  .filter((animal) => animal.species === sampleSpecies)
  .slice(0, 16);
const sampleAnimalIds = new Set(sampleAnimals.map((animal) => animal.id));
const sampleSnapshot: WorkspaceSnapshot = {
  ...fullSampleSnapshot,
  animals: sampleAnimals,
  cages: fullSampleSnapshot.cages.filter((cage) => cage.species === sampleSpecies),
  breedings: fullSampleSnapshot.breedings.filter((breeding) => breeding.species === sampleSpecies),
  tasks: fullSampleSnapshot.tasks.filter((task) => task.species === sampleSpecies),
  careLogs: fullSampleSnapshot.careLogs.filter(
    (log) => log.species === sampleSpecies && sampleAnimalIds.has(log.animalId)
  ),
  shows: fullSampleSnapshot.shows.filter((show) => show.species === sampleSpecies),
  animalPhotos: fullSampleSnapshot.animalPhotos.filter((photo) =>
    sampleAnimalIds.has(photo.animalId)
  ),
  woolHarvests: (fullSampleSnapshot.woolHarvests ?? []).filter((harvest) =>
    sampleAnimalIds.has(harvest.animalId)
  ),
};
const cloneSampleSnapshot = (): WorkspaceSnapshot => structuredClone(sampleSnapshot);

interface MountedWorkspace {
  store: WorkspaceStore;
  snapshot: WorkspaceSnapshot;
  activeSpeciesData: ActiveSpeciesData;
  context: RouteRenderContext;
  unmount: () => void;
}

/** Mounts the real store once so a route renders with the surface the shell hands it. */
async function mountWorkspace(): Promise<MountedWorkspace> {
  const view = renderHook(() =>
    useWorkspaceStore({
      storageAdapter: createMemoryStorageAdapter(cloneSampleSnapshot()),
    })
  );
  // Poll faster than Testing Library's 50 ms default so the wait ends when the adapter resolves
  // instead of on the next coarse tick; the timeout and the assertion are unchanged.
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), {
    timeout: 10_000,
    interval: 5,
  });
  const snapshot = view.result.current.snapshot;
  if (!snapshot) throw new Error('the workspace store did not expose a loaded snapshot');
  const deviceCapability = renderHook(() => useDeviceCapability()).result.current;
  const activeSpeciesData = activeDataFrom(snapshot);
  const navigate = vi.fn();
  const context: RouteRenderContext = {
    store: view.result.current,
    snapshot,
    activeSpeciesData,
    activeSpeciesName: activeSpeciesData.speciesProfile.name,
    deviceCapability,
    isPinned: false,
    calendarModuleEnabled: true,
    openHubDoor: undefined,
    openHealthReference: undefined,
    navigate,
    dismissedWithdrawalSpecies: [],
    onDismissWithdrawalSpecies: vi.fn(),
    requestedHerdWithdrawalNonce: 0,
    onConsumeWithdrawalFocus: vi.fn(),
    onRequestWithdrawalFocus: vi.fn(),
    importExportInitialSection: 'all',
    onConsumeImportExportSection: vi.fn(),
    openHelpDocs: vi.fn(),
  };
  return { store: view.result.current, snapshot, activeSpeciesData, context, unmount: view.unmount };
}

function renderRoute(route: keyof typeof ROUTES, context: RouteRenderContext) {
  return render(<Suspense fallback={<p>loading route</p>}>{ROUTE_VIEWS[route].render(context)}</Suspense>);
}

describe('the route table', () => {
  const routeIds = Object.keys(ROUTES) as Array<keyof typeof ROUTES>;

  it('spells every route the same way in all three maps', () => {
    expect(Object.keys(ROUTE_VIEWS)).toEqual(routeIds);
    expect(Object.keys(ROUTE_LABELS)).toEqual(routeIds);
    expect(routeIds).toHaveLength(27);
  });

  it.each(routeIds)('%s names itself and renders', (route) => {
    expect(ROUTES[route]).toBe(route);
    expect(ROUTE_VIEWS[route].id).toBe(route);
    expect(ROUTE_VIEWS[route].label.trim().length).toBeGreaterThan(0);
    expect(ROUTE_LABELS[route]).toBe(ROUTE_VIEWS[route].label);
    expect(typeof ROUTE_VIEWS[route].render).toBe('function');
  });

  it('keeps the route ids unique', () => {
    const ids = routeIds.map((route) => ROUTE_VIEWS[route].id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

const ROUTE_IDS = Object.keys(ROUTES) as Array<keyof typeof ROUTES>;

/**
 * One page heading per route, and it carries `id="page-title"`.
 *
 * The shell renders `RouteHeading` beside the screen and the two must add up to exactly one `<h1>`:
 * `SHELL_HEADING_ROUTES` are the five screens with no heading of their own, and every other screen
 * names itself. Two headings read as two page titles to a screen reader, and none leaves the page
 * unnamed; `useRouteChrome`'s focus move also looks for `main h1, #page-title`, so the count is a
 * keyboard fact as well as an outline one. The heading is looked up after the lazy screen mounts,
 * because a chunk that has not resolved yet renders nothing.
 */
describe('the page heading', () => {
  const lazyRouteWait = { timeout: 10_000 };

  it('gives every route exactly one <h1> and it is #page-title', async () => {
    // Load the screen modules while the workspace store is still opening.
    const [workspace] = await Promise.all([mountWorkspace(), preloadRouteScreens()]);
    const problems: string[] = [];

    // Mount every route first and wait for all lazy screens together. React holds a resolved
    // Suspense fallback for a 300 ms throttle before swapping in the screen; waiting route by
    // route paid that throttle 27 times. The act wrapper lets the preloaded lazy screens settle
    // in the same commit instead of one concurrent-root reveal per route. Each route still renders
    // its own heading and screen, and every route's problem lands in the same list instead of
    // stopping the sweep at the first one.
    let mounted: Array<{
      route: keyof typeof ROUTES;
      container: HTMLElement;
      unmount: () => void;
    }> = [];
    await act(async () => {
      mounted = ROUTE_IDS.map((route) => ({
        route,
        ...render(
          <>
            <RouteHeading route={route} />
            {/* The fallback marks the moment the lazy screen is still loading. Waiting for the text
                alone was a flake: `RouteHeading` prints a title at once, so the wait returned before
                the chunk resolved, and a fixed 100 ms sleep then read a page whose own <h1> had not
                mounted yet under a loaded full-suite run. */}
            <Suspense fallback={<span data-lazy-pending="" />}>
              {ROUTE_VIEWS[route].render(workspace.context)}
            </Suspense>
          </>
        ),
      }));
    });

    await waitFor(
      () => {
        for (const { container } of mounted) {
          expect(container.querySelector('[data-lazy-pending]')).toBeNull();
        }
      },
      lazyRouteWait
    ).catch(() => undefined);

    for (const { route, container, unmount } of mounted) {
      const headings = Array.from(container.querySelectorAll('h1'));
      if (headings.length !== 1) {
        problems.push(`${route}: ${headings.length} <h1> element(s)`);
      } else if (headings[0].id !== 'page-title') {
        problems.push(
          `${route}: the page <h1> is not #page-title (it reads "${headings[0].textContent?.trim()}")`
        );
      }

      unmount();
    }

    workspace.unmount();
    expect(problems).toEqual([]);
    // The sweep mounts every route and waits for each lazy chunk, so its own budget is the number of
    // routes times the widest wait. The 15 s default ran out under a loaded full-suite run and read as
    // a failure of the page rather than of the clock.
  }, 180_000);
});

describe('the route renders', () => {
  // A lazy screen chunk resolves through a dynamic import; under a loaded full-suite run that can
  // take longer than the default one-second wait, so every lazy mount gets the same wide budget.
  const lazyRouteWait = { timeout: 10_000 };

  // The real workspace is mounted once for all six mount tests; each test unmounts only its screen
  // (afterEach cleanup) and the store stays alive across them.
  let workspace!: MountedWorkspace;
  beforeAll(async () => {
    workspace = await mountWorkspace();
  });
  afterAll(() => {
    workspace?.unmount();
  });

  it('mounts the module-switched helper page with its owner and its way back', async () => {
    const { container } = renderRoute('hider-helper', workspace.context);

    expect(
      await screen.findByRole('heading', { name: 'Hide Module Helper' }, lazyRouteWait)
    ).toBeTruthy();
    const owner = container.querySelector('[data-module-owner]');
    expect(owner?.getAttribute('data-module-owner')).toBe('hider-helper');

    fireEvent.click(screen.getByRole('link', { name: /admin/i }));
    expect(workspace.context.navigate).toHaveBeenCalledWith('admin');
  });

  it('mounts the suggestions backlog with the real session and returns to Admin', async () => {
    const { container } = renderRoute('suggestions', workspace.context);

    expect(
      await screen.findByRole('heading', { name: 'Suggestion Backlog & Idea Capture' }, lazyRouteWait)
    ).toBeTruthy();
    const owner = container.querySelector('[data-module-owner]');
    expect(owner?.getAttribute('data-module-owner')).toBe('suggestions');

    fireEvent.click(screen.getByRole('button', { name: /Back to Admin/ }));
    expect(workspace.context.navigate).toHaveBeenCalledWith('admin');
  });

  it('mounts the prompts directory and returns to Admin', async () => {
    renderRoute('prompts', workspace.context);

    expect(
      await screen.findByRole('heading', { name: 'Repository Prompts Directory' }, lazyRouteWait)
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Back to Admin/ }));
    expect(workspace.context.navigate).toHaveBeenCalledWith('admin');
  });

  it('mounts the Calendar screen with the active species and its module owner', async () => {
    const { container } = renderRoute('calendar', workspace.context);

    expect(
      await screen.findByRole('heading', {
        name: `Calendar — ${workspace.activeSpeciesData.speciesProfile.name}`,
      }, lazyRouteWait)
    ).toBeTruthy();
    const owner = container.querySelector('[data-module-owner]');
    expect(owner?.getAttribute('data-module-owner')).toBe('calendar');
  });

  it('mounts the E-Legs screen with the active species and its module owner', async () => {
    const { container } = renderRoute('e-legs', workspace.context);

    expect(
      await screen.findByRole('heading', {
        name: `E-Legs — ${workspace.activeSpeciesData.speciesProfile.name}`,
      }, lazyRouteWait)
    ).toBeTruthy();
    const owner = container.querySelector('[data-module-owner]');
    expect(owner?.getAttribute('data-module-owner')).toBe('e-legs');
  });

  it('sends the E-Legs Back to Home control to Home, not the Species Hub', async () => {
    renderRoute('e-legs', workspace.context);

    const back = await screen.findByRole('button', { name: /Back to Home/ }, lazyRouteWait);
    vi.mocked(workspace.context.navigate).mockClear();
    fireEvent.click(back);
    expect(workspace.context.navigate).toHaveBeenCalledWith('home');
  });

  it('mounts the tasks screen with the active species and its module owner', async () => {
    const { container } = renderRoute('tasks', workspace.context);

    expect(
      await screen.findByRole('heading', {
        name: `Tasks — ${workspace.activeSpeciesData.speciesProfile.name}`,
      }, lazyRouteWait)
    ).toBeTruthy();
    const owner = container.querySelector('[data-module-owner]');
    expect(owner?.getAttribute('data-module-owner')).toBe('tasks');
  });
});
