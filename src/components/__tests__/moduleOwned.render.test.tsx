// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import {
  resetPreviewHiddenPanelsCache,
  setPreviewHiddenPanelsEnabled,
} from '../ModuleBadgeInspectorHost';
import { HEAVY_SECTION_NODE_THRESHOLD, summarizeHeavySections } from '../ModuleOwnershipInventory';
import { ModuleOwned } from '../ModuleOwned';

describe('ModuleOwned', () => {
  afterEach(() => {
    setPreviewHiddenPanelsEnabled(false);
    resetPreviewHiddenPanelsCache();
    clearSandboxModuleOverrides();
    resetSandboxModuleOverridesCache();
  });

  it('renders children inside a display:contents owner wrapper when the module is active', () => {
    const { container } = render(
      <ModuleOwned moduleId="breeding" label="Breeding logger">
        <span>Active panel</span>
      </ModuleOwned>
    );

    expect(screen.getByText('Active panel')).toBeTruthy();
    const wrapper = container.querySelector('[data-module-owner="breeding"]') as HTMLElement | null;
    expect(wrapper).not.toBeNull();
    expect(wrapper?.getAttribute('data-module-label')).toBe('Breeding logger');
    expect(wrapper?.style.display).toBe('contents');
  });

  it('returns null when the owning module is hidden, unless previewHiddenPanels is enabled', () => {
    const { container, rerender } = render(
      <ModuleOwned moduleId="genetics" label="Coat sandbox">
        <span>Hidden genetics panel</span>
      </ModuleOwned>
    );

    expect(screen.queryByText('Hidden genetics panel')).toBeNull();
    expect(container.firstChild).toBeNull();

    setPreviewHiddenPanelsEnabled(true);
    rerender(
      <ModuleOwned moduleId="genetics" label="Coat sandbox">
        <span>Hidden genetics panel</span>
      </ModuleOwned>
    );

    expect(screen.getByText('Hidden genetics panel')).toBeTruthy();
  });

  it('responds live to browser-local sandbox module overrides without touching MODULE_STATUS', () => {
    render(
      <>
        <ModuleOwned moduleId="genetics" label="Coat sandbox">
          <span>Sandbox genetics panel</span>
        </ModuleOwned>
        <ModuleOwned moduleId="breeding" label="Breeding logger">
          <span>Sandbox breeding panel</span>
        </ModuleOwned>
      </>
    );

    expect(screen.queryByText('Sandbox genetics panel')).toBeNull();
    expect(screen.getByText('Sandbox breeding panel')).toBeTruthy();

    act(() => {
      setSandboxModuleOverride('genetics', 'active');
      setSandboxModuleOverride('breeding', 'hidden');
    });

    expect(screen.getByText('Sandbox genetics panel')).toBeTruthy();
    expect(screen.queryByText('Sandbox breeding panel')).toBeNull();

    act(() => {
      clearSandboxModuleOverrides();
    });

    expect(screen.queryByText('Sandbox genetics panel')).toBeNull();
    expect(screen.getByText('Sandbox breeding panel')).toBeTruthy();
  });
});

describe('summarizeHeavySections', () => {
  it('flags sections whose descendant count reaches the heavy threshold and skips light ones', () => {
    const host = document.createElement('div');
    host.setAttribute('data-module-owner', 'herd');

    const light = document.createElement('section');
    light.innerHTML = '<h2>Compact Card</h2><span>One row</span>';
    host.appendChild(light);

    const heavy = document.createElement('section');
    const heading = document.createElement('h2');
    heading.textContent = 'Giant Herd Matrix';
    heavy.appendChild(heading);
    for (let i = 0; i < HEAVY_SECTION_NODE_THRESHOLD; i += 1) {
      heavy.appendChild(document.createElement('span'));
    }
    host.appendChild(heavy);

    const rows = summarizeHeavySections(host);
    expect(rows).toHaveLength(1);
    expect(rows[0].label).toBe('Giant Herd Matrix');
    expect(rows[0].ownerId).toBe('herd');
    expect(rows[0].nodeCount).toBeGreaterThanOrEqual(HEAVY_SECTION_NODE_THRESHOLD);
    expect(rows[0].reasons).toContain('high-nodes');
  });
});
