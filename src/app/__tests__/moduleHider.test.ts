/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Module Hider's ownership rule: the owner's toolkit is one cluster (IMP-296). These tests
 * read a hand-built configuration instead of the live one so a hidden `admin` can be exercised —
 * the shipped registry is all `active`, which would otherwise make the rule untestable.
 */

import { describe, expect, it } from 'vitest';
import type { AppModuleRegistration } from '@engine/primitives/appConfig';
import { MODULE_OWNERS, MODULE_STATUS, isRouteVisibleIn, PEDIGREE_APP_CONFIG } from '../ModuleHider';
import {
  hiddenModuleIdsForBuild,
  hiddenModuleIdsWithOwners,
  moduleStatusForBuild,
} from '../moduleHiderIds';
import type { IPedigreeAppConfiguration } from '../appConfig.interface';

function configWithHidden(...hiddenIds: readonly string[]): IPedigreeAppConfiguration {
  const modules: AppModuleRegistration[] = PEDIGREE_APP_CONFIG.modules.map((module) =>
    hiddenIds.includes(module.id) ? Object.freeze({ ...module, status: 'hidden' as const }) : module
  );
  return { ...PEDIGREE_APP_CONFIG, modules };
}

/**
 * The shipped registry hides `admin`, so a rule about an open owner needs a configuration that says
 * so. Only the named modules change; every other word stays as it ships.
 */
function configWithStatus(
  statuses: Readonly<Record<string, 'active' | 'hidden'>>
): IPedigreeAppConfiguration {
  const modules: AppModuleRegistration[] = PEDIGREE_APP_CONFIG.modules.map((module) =>
    statuses[module.id] ? Object.freeze({ ...module, status: statuses[module.id] }) : module
  );
  return { ...PEDIGREE_APP_CONFIG, modules };
}

describe('Module Hider ownership', () => {
  it('ships the owner toolkit switched off, and opens all of it when admin is active', () => {
    expect(MODULE_OWNERS).toEqual({
      prompts: 'admin',
      suggestions: 'admin',
      'hider-helper': 'admin',
      workflows: 'admin',
      growth: 'breeding',
    });
    // The shipped word is `hidden` for admin, and the ownership rule takes its children with it.
    // `MODULE_STATUS` in `src/app/moduleHiderIds.ts` is the one switch word per module.
    expect(MODULE_STATUS.admin).toBe('hidden');
    expect(isRouteVisibleIn(PEDIGREE_APP_CONFIG, 'admin')).toBe(false);
    expect(isRouteVisibleIn(PEDIGREE_APP_CONFIG, 'prompts')).toBe(false);
    expect(isRouteVisibleIn(PEDIGREE_APP_CONFIG, 'suggestions')).toBe(false);
    expect(isRouteVisibleIn(PEDIGREE_APP_CONFIG, 'hider-helper')).toBe(false);
    expect(isRouteVisibleIn(PEDIGREE_APP_CONFIG, 'workflows')).toBe(false);

    const open = configWithStatus({ admin: 'active' });
    expect(isRouteVisibleIn(open, 'admin')).toBe(true);
    expect(isRouteVisibleIn(open, 'prompts')).toBe(true);
    expect(isRouteVisibleIn(open, 'suggestions')).toBe(true);
    expect(isRouteVisibleIn(open, 'hider-helper')).toBe(true);
    expect(isRouteVisibleIn(open, 'hide-module')).toBe(true);
    expect(isRouteVisibleIn(open, 'workflows')).toBe(true);
  });

  it('takes prompts, suggestions, hider-helper and workflows with admin, while hide-module stays active', () => {
    const config = configWithHidden('admin');

    expect(isRouteVisibleIn(config, 'admin')).toBe(false);
    expect(isRouteVisibleIn(config, 'prompts')).toBe(false);
    expect(isRouteVisibleIn(config, 'suggestions')).toBe(false);
    expect(isRouteVisibleIn(config, 'hider-helper')).toBe(false);
    expect(isRouteVisibleIn(config, 'workflows')).toBe(false);
    expect(isRouteVisibleIn(config, 'hide-module')).toBe(true);
  });

  it('still hides a child on its own, and never hides a sibling of the owner', () => {
    const promptsHidden = configWithStatus({ admin: 'active', prompts: 'hidden' });
    expect(isRouteVisibleIn(promptsHidden, 'prompts')).toBe(false);
    expect(isRouteVisibleIn(promptsHidden, 'suggestions')).toBe(true);
    expect(isRouteVisibleIn(promptsHidden, 'admin')).toBe(true);

    const herdHidden = configWithStatus({ admin: 'active', herd: 'hidden' });
    expect(isRouteVisibleIn(herdHidden, 'herd')).toBe(false);
    expect(isRouteVisibleIn(herdHidden, 'prompts')).toBe(true);
  });

  it('expands a hidden owner into its children for the changelog, and never into hide-module', () => {
    const adminCluster = hiddenModuleIdsWithOwners(['admin']);
    expect(adminCluster).toContain('admin');
    expect(adminCluster).toContain('prompts');
    expect(adminCluster).toContain('suggestions');
    expect(adminCluster).toContain('hider-helper');
    expect(adminCluster).toContain('workflows');
    expect(adminCluster).not.toContain('hide-module');
    expect(adminCluster).toHaveLength(5);

    // `growth` follows `breeding`, so the same rule has to carry that pair too.
    const breedingPair = hiddenModuleIdsWithOwners(['breeding']);
    expect(breedingPair).toContain('breeding');
    expect(breedingPair).toContain('growth');
    expect(breedingPair).toHaveLength(2);
  });

  it('never duplicates an id that is both hidden and owned, and keeps registry order', () => {
    const both = hiddenModuleIdsWithOwners(['prompts', 'admin']);
    expect(both.filter((id) => id === 'prompts')).toHaveLength(1);
    expect(both.filter((id) => id === 'admin')).toHaveLength(1);
    expect(both).toHaveLength(5);
    expect(hiddenModuleIdsWithOwners([])).toEqual([]);
  });

  it('compiles the owner toolkit on in the dev preview build and hides it in the keeper build', () => {
    // The keeper build is the live site, CI, `npm run dev` and this suite: `MODULE_STATUS` unchanged.
    expect(moduleStatusForBuild(false)).toBe(MODULE_STATUS);
    expect(moduleStatusForBuild(false).admin).toBe('hidden');
    expect(hiddenModuleIdsForBuild(false)).toContain('admin');

    // The dev preview build compiles the one word `vite.config.ts` defines; nothing else moves.
    const dev = moduleStatusForBuild(true);
    expect(dev.admin).toBe('active');
    expect(dev.bench).toBe(MODULE_STATUS.bench);
    expect(Object.isFrozen(dev)).toBe(true);
    expect(moduleStatusForBuild(true)).not.toBe(MODULE_STATUS);

    // The build plugin asks the same question, so the chunk is neither stubbed nor dropped.
    const devHidden = hiddenModuleIdsForBuild(false, true);
    for (const routeId of ['admin', 'prompts', 'suggestions', 'hider-helper', 'workflows']) {
      expect(devHidden).not.toContain(routeId);
    }
    // An audit build still ships everything, in either direction.
    expect(hiddenModuleIdsForBuild(true, false)).toEqual([]);
    expect(hiddenModuleIdsForBuild(true, true)).toEqual([]);
  });

  it('keeps the shell screens open regardless of any module', () => {
    const config = configWithHidden('admin', 'prompts', 'suggestions');
    for (const routeId of ['home', 'settings', 'development']) {
      expect(isRouteVisibleIn(config, routeId)).toBe(true);
    }
    expect(isRouteVisibleIn(config, 'bench')).toBe(true);
  });
});
