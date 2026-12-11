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
import { MODULE_OWNERS, isRouteVisibleIn, PEDIGREE_APP_CONFIG } from '../ModuleHider';
import { hiddenModuleIdsWithOwners } from '../moduleHiderIds';
import type { IPedigreeAppConfiguration } from '../appConfig.interface';

function configWithHidden(...hiddenIds: readonly string[]): IPedigreeAppConfiguration {
  const modules: AppModuleRegistration[] = PEDIGREE_APP_CONFIG.modules.map((module) =>
    hiddenIds.includes(module.id) ? Object.freeze({ ...module, status: 'hidden' as const }) : module
  );
  return { ...PEDIGREE_APP_CONFIG, modules };
}

describe('Module Hider ownership', () => {
  it('ships the owner toolkit open: admin, prompts, suggestions, hider-helper and workflows all reachable', () => {
    expect(MODULE_OWNERS).toEqual({
      prompts: 'admin',
      suggestions: 'admin',
      'hider-helper': 'admin',
      workflows: 'admin',
      growth: 'breeding',
    });
    expect(isRouteVisibleIn(PEDIGREE_APP_CONFIG, 'admin')).toBe(true);
    expect(isRouteVisibleIn(PEDIGREE_APP_CONFIG, 'prompts')).toBe(true);
    expect(isRouteVisibleIn(PEDIGREE_APP_CONFIG, 'suggestions')).toBe(true);
    expect(isRouteVisibleIn(PEDIGREE_APP_CONFIG, 'hider-helper')).toBe(true);
    expect(isRouteVisibleIn(PEDIGREE_APP_CONFIG, 'hide-module')).toBe(true);
    expect(isRouteVisibleIn(PEDIGREE_APP_CONFIG, 'workflows')).toBe(true);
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
    const promptsHidden = configWithHidden('prompts');
    expect(isRouteVisibleIn(promptsHidden, 'prompts')).toBe(false);
    expect(isRouteVisibleIn(promptsHidden, 'suggestions')).toBe(true);
    expect(isRouteVisibleIn(promptsHidden, 'admin')).toBe(true);

    const herdHidden = configWithHidden('herd');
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

  it('keeps the shell screens open regardless of any module', () => {
    const config = configWithHidden('admin', 'prompts', 'suggestions');
    for (const routeId of ['home', 'settings', 'development']) {
      expect(isRouteVisibleIn(config, routeId)).toBe(true);
    }
    expect(isRouteVisibleIn(config, 'bench')).toBe(true);
  });
});
