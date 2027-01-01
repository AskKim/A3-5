// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One test that keeps every shipped screen reachable. If a screen ships but no
 * control in the app opens it, this test goes red and names the screen.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Route-door gate (`routeDoors.test.ts`).
 *
 * Two facts are checked against each other:
 * - the route folder `src/components/routes/` — one file per route, so the folder listing is the route
 *   list the build writes pages for;
 * - `MODULE_STATUS` in `src/app/moduleHiderIds.ts` — the one switch word per module.
 *
 * A route whose word is `active` (or a shell page) must have a door row here. A door row names the
 * file that carries the control and a needle that must appear in that file, so deleting the control
 * fails the gate just as plainly as adding a screen with no door. Hidden routes need no door: the
 * build drops their screen module, so nothing can open them.
 *
 * Most rows read source text, which is cheap, stable and names the file that broke the rule. The
 * Bench row renders the Herd route instead: its old `onOpenBench` needle stayed in the props even
 * when the Bench button was removed.
 */

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { createElement, Suspense } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HIDDEN_MODULE_IDS, SHELL_ROUTE_IDS, isRouteVisibleWithHidden } from '../../app/moduleHiderIds';
import { herdRoute } from '../../components/routes/herd';
import { PrimaryNav } from '../../components/PrimaryNav';
import type { RouteRenderContext } from '../../components/routes/types';
import { buildHerdStoreStub } from '../../components/__tests__/support/herdStoreStub';
import { activeDataFrom } from '../../components/__tests__/activeSpeciesDataFixture';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from './testFixtures';

const ROOT = process.cwd();
const ROUTES_DIR = path.join(ROOT, 'src/components/routes');

/** Files in the route folder that are not routes themselves. */
const NOT_ROUTES = new Set(['index.tsx', 'index.ts', 'types.ts']);

/** Every route id, read from the folder, which is the route table. */
function routeIds(): string[] {
  return readdirSync(ROUTES_DIR)
    .filter((file) => /\.tsx?$/.test(file) && !NOT_ROUTES.has(file) && !file.includes('.test.'))
    .map((file) => file.replace(/\.tsx?$/, ''))
    .sort();
}

interface Door {
  /** What the keeper presses, in plain words, for the failure message and the survey table. */
  readonly control: string;
  /** File that carries the control, repo-relative. */
  readonly file: string;
  /** Text that must appear in that file, when the door has no rendered check. */
  readonly needle?: string;
  /**
   * The module that owns the control. When that module is hidden the control does not render, so a
   * hidden screen may keep its row: the build drops the module, and the door with it.
   */
  readonly gatedBy?: string;
}

/**
 * The door for each shipped screen, and where it lives.
 *
 * Add a row when a screen ships. Remove a route from the route folder at the same time as its row —
 * a row for a route that no longer exists is also a failure.
 */
const ROUTE_DOORS: Readonly<Record<string, Door>> = {
  home: { control: 'All Species nav item', file: 'src/app/activeNavParent.ts', needle: "navDestination('home'" },
  dashboard: {
    control: 'Dashboard nav item',
    file: 'src/app/activeNavParent.ts',
    needle: "navDestination('dashboard'",
  },
  // Rendered check below: `ROUTES.herd` stays in the item list even if the Herd link is hidden.
  herd: { control: 'Herd nav item', file: 'src/components/PrimaryNav.tsx' },
  breeding: {
    control: 'Breeding nav item',
    file: 'src/app/activeNavParent.ts',
    needle: "navDestination('breeding'",
  },
  pedigree: {
    control: 'Pedigree nav item',
    file: 'src/app/activeNavParent.ts',
    needle: "navDestination('pedigree'",
  },
  settings: { control: 'Settings button in the header', file: 'src/App.tsx', needle: 'ROUTES.settings' },
  // Rendered check below: `onOpenBench` survives in the props even if the Bench button is gone.
  bench: { control: 'Bench button on the Herd page', file: 'src/components/HerdScreen.tsx' },
  growth: {
    control: 'Compare growth in the Herd bulk-action bar, owned by the `growth` module',
    file: 'src/components/herd/HerdBulkActionBar.tsx',
    needle: 'openGrowthCompareForAnimals',
    gatedBy: 'growth',
  },
  memo: {
    control: 'Memo Pad card on the species hub',
    file: 'src/components/speciesDashboard/SpeciesDashboardEmptyState.tsx',
    needle: "onNavigate('memo')",
  },
  tasks: {
    control: 'Open Chores chip in the species pulse strip',
    file: 'src/components/speciesDashboard/SpeciesPulseStrip.tsx',
    needle: "onNavigate('tasks')",
  },
  shows: {
    control: 'Cages / Shows chip in the species pulse strip',
    file: 'src/components/speciesDashboard/SpeciesPulseStrip.tsx',
    needle: "onNavigate('shows')",
    gatedBy: 'shows',
  },
  'e-legs': {
    control: 'E-Legs button on the Herd page, owned by the `e-legs` module',
    file: 'src/components/routes/herd.tsx',
    needle: "navigate('e-legs')",
    gatedBy: 'e-legs',
  },
  importExport: {
    control: 'Open Backup Hub in Settings',
    file: 'src/components/settings-sync/SettingsOverviewPanel.tsx',
    needle: 'onOpenImportExportHub',
  },
  development: {
    control: 'Developer button in Settings',
    file: 'src/components/settings-sync/SettingsOverviewPanel.tsx',
    needle: 'onOpenDevelopment',
  },
  prompts: {
    control: 'Prompts directory card on the Admin page',
    file: 'src/components/AdminScreen.tsx',
    needle: 'onOpenPrompts',
    gatedBy: 'admin',
  },
  suggestions: {
    control: 'Suggestion backlog card on the Admin page',
    file: 'src/components/AdminScreen.tsx',
    needle: 'onOpenSuggestions',
    gatedBy: 'admin',
  },
  workflows: {
    control: 'Workflows card on the Admin page',
    file: 'src/components/AdminScreen.tsx',
    needle: 'onOpenWorkflows',
    gatedBy: 'admin',
  },
  'hider-helper': {
    control: 'Hide Module Helper card on the Admin page',
    file: 'src/components/AdminScreen.tsx',
    needle: 'Hide Module Helper',
    gatedBy: 'admin',
  },
};

/** True when this route must be reachable: the real pure visibility rule, including MODULE_OWNERS. */
function isShipped(id: string): boolean {
  return isRouteVisibleWithHidden(HIDDEN_MODULE_IDS, id);
}

/** True when the control itself is hidden with a module, so no door renders at all. */
function isDoorHiddenWithModule(door: Door): boolean {
  return door.gatedBy !== undefined && !isShipped(door.gatedBy);
}

afterEach(cleanup);

describe('route doors', () => {
  const routes = routeIds();

  it('counts an Admin-owned route as hidden while admin is hidden', () => {
    for (const id of ['prompts', 'suggestions', 'workflows', 'hider-helper']) {
      expect(isShipped(id), `${id} follows admin`).toBe(false);
    }
    expect(isRouteVisibleWithHidden(HIDDEN_MODULE_IDS, 'prompts')).toBe(false);
  });

  it('finds every route in the folder', () => {
    expect(routes.length).toBeGreaterThan(20);
    expect(routes).toContain('home');
    expect(routes).toContain('settings');
  });

  it('gives every shipped route a door', () => {
    const missing = routes.filter((id) => isShipped(id) && !ROUTE_DOORS[id]);
    expect(
      missing,
      `Shipped screens with no door: ${missing.join(', ')}. Add a real control and a row in ROUTE_DOORS, or set the module word to 'hidden' in src/app/moduleHiderIds.ts.`
    ).toEqual([]);
  });

  it('keeps every door on a real file with the control still in it', () => {
    const broken: string[] = [];
    for (const [id, door] of Object.entries(ROUTE_DOORS)) {
      const file = path.join(ROOT, door.file);
      let text = '';
      try {
        text = readFileSync(file, 'utf8');
      } catch {
        broken.push(`${id}: ${door.file} is gone`);
        continue;
      }
      if (door.needle !== undefined && !text.includes(door.needle)) {
        broken.push(`${id}: "${door.needle}" is gone from ${door.file}`);
      }
    }
    expect(broken, `Doors that no longer exist:\n${broken.join('\n')}`).toEqual([]);
  });

  it('has no door row for a route that left the folder', () => {
    const stale = Object.keys(ROUTE_DOORS).filter((id) => !routes.includes(id));
    expect(stale, `Door rows for routes that no longer exist: ${stale.join(', ')}`).toEqual([]);
  });

  it('leaves hidden routes without a door on purpose', () => {
    const hiddenWithDoor = routes.filter(
      (id) =>
        !isShipped(id) &&
        !SHELL_ROUTE_IDS.includes(id) &&
        ROUTE_DOORS[id] &&
        !isDoorHiddenWithModule(ROUTE_DOORS[id])
    );
    expect(
      hiddenWithDoor,
      `Hidden routes still claim a door: ${hiddenWithDoor.join(', ')}. A hidden screen cannot be opened, so drop the row or make the module active.`
    ).toEqual([]);
  });

  it('opens Bench from the rendered Bench button on the Herd screen', async () => {
    const snapshot = makeEmptySnapshot({
      settings: makeSettings({ preferredUnit: 'grams' }),
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [makeAnimal('a-doe', { name: 'Willow', sex: 'Female', breed: 'New Zealand' })],
    });
    const activeSpeciesData = activeDataFrom(snapshot, 'Rabbit');
    const navigate = vi.fn();
    const context = {
      store: buildHerdStoreStub(snapshot, { selectedAnimalId: null }),
      snapshot,
      activeSpeciesData,
      activeSpeciesName: 'Rabbit',
      deviceCapability: { assessment: { shouldApplyLowMemoryHandling: false } },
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
    } as unknown as RouteRenderContext;
    render(
      createElement(
        Suspense,
        { fallback: createElement('p', null, 'loading') },
        herdRoute.render(context)
      )
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Clipboard' }, { timeout: 10_000 }));
    expect(navigate).toHaveBeenCalledWith('bench');
  });

  it('opens Herd from the rendered Herd link in the primary navigation', () => {
    const onNavigate = vi.fn();
    render(createElement(PrimaryNav, { route: 'home', onNavigate }));
    const nav = screen.getByRole('navigation', { name: 'Primary Navigation' });
    fireEvent.click(within(nav).getByRole('link', { name: 'Herd' }));
    expect(onNavigate).toHaveBeenCalledWith('herd');
  });
});
