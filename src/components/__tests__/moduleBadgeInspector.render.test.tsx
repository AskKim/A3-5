// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  ModuleOwnershipPointerPill,
  resetModuleBadgeCache,
  resolveElementOwnership,
  setModuleBadgeEnabled,
} from '../ModuleBadgeInspector';

describe('ModuleBadgeInspector pointer pill', () => {
  afterEach(() => {
    setModuleBadgeEnabled(false);
    resetModuleBadgeCache();
  });

  it('resolves element heading, panel label, and hidden status from [data-module-owner]', () => {
    const container = document.createElement('div');
    container.innerHTML = `
      <div data-module-owner="genetics" data-module-label="Coat Explorer">
        <h3>Coat Sandbox</h3>
        <button type="button">Run</button>
      </div>
    `;
    const heading = container.querySelector('h3');
    const info = resolveElementOwnership(heading, 'breeding');

    expect(info).toEqual({
      elementLabel: 'Coat Sandbox',
      panelLabel: 'Coat Explorer',
      ownerId: 'genetics',
      status: 'hidden',
    });
  });

  it('falls back to route module id or shell when no [data-module-owner] ancestor exists', () => {
    const button = document.createElement('button');
    expect(resolveElementOwnership(button, 'breeding')).toEqual({
      elementLabel: 'button',
      panelLabel: null,
      ownerId: 'breeding',
      status: 'active',
    });
    expect(resolveElementOwnership(button, 'home')).toEqual({
      elementLabel: 'button',
      panelLabel: null,
      ownerId: 'shell',
      status: null,
    });
  });

  it('renders a pointer-events-none pill on pointermove and pins on click when enabled', () => {
    setModuleBadgeEnabled(true);
    const { container } = render(
      <div>
        <div data-module-owner="genetics" data-module-label="Pairing Matrix">
          <span>Matrix cell</span>
        </div>
        <ModuleOwnershipPointerPill fallbackRouteId="breeding" />
      </div>
    );

    const cell = screen.getByText('Matrix cell');
    fireEvent.pointerMove(cell, { clientX: 40, clientY: 60 });

    const pill = container.querySelector('[data-module-pointer-pill="true"]') as HTMLElement | null;
    expect(pill).not.toBeNull();
    expect(pill?.className).toContain('pointer-events-none');
    expect(pill?.textContent).toContain('span');
    expect(pill?.textContent).toContain('Pairing Matrix');
    expect(pill?.textContent).toContain('genetics (hidden)');

    fireEvent.click(cell, { clientX: 40, clientY: 60, detail: 1 });
    const pinnedPill = container.querySelector('[data-module-pointer-pill="true"]');
    expect(pinnedPill?.getAttribute('data-pinned')).toBe('true');
    expect(pinnedPill?.textContent).toContain('[pinned]');
  });
});
