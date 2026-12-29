// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Extra ModuleBadgeInspector paths: direct host API, blocked storage, pointer-pill guards,
 * heading labels, and heavy-panel detection by height.
 */

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createModuleBadgeInspector,
  type ModuleBadgeInspectorHost,
} from '../ModuleBadgeInspector';
import {
  ModuleBadge,
  ModuleOwnershipPointerPill,
  readModuleBadgeEnabled,
  readHighlightHeavyPanelsEnabled,
  readPreviewHiddenPanelsEnabled,
  resetHighlightHeavyPanelsCache,
  resetModuleBadgeCache,
  resetPreviewHiddenPanelsCache,
  setHighlightHeavyPanelsEnabled,
  setModuleBadgeEnabled,
  setPreviewHiddenPanelsEnabled,
} from '../ModuleBadgeInspectorHost';

function makeHost(overrides: Partial<ModuleBadgeInspectorHost> = {}): ModuleBadgeInspectorHost {
  return {
    frameworkIds: ['herd', 'breeding'],
    contentIds: ['genetics'],
    getStatus: (id) => (id === 'herd' ? 'active' : id === 'genetics' ? 'hidden' : null),
    getSandboxOverrides: () => ({}),
    subscribeSandboxOverrides: () => () => undefined,
    getLocalStorage: () => window.localStorage,
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
  setModuleBadgeEnabled(false);
  setHighlightHeavyPanelsEnabled(false);
  setPreviewHiddenPanelsEnabled(false);
  resetModuleBadgeCache();
  resetHighlightHeavyPanelsCache();
  resetPreviewHiddenPanelsCache();
  window.localStorage.clear();
  document.body.innerHTML = '';
});

describe('createModuleBadgeInspector host API', () => {
  it('registers framework and content ids and resolves status for registered owners only', () => {
    const [isAppModuleId, , , , , , , , , , , , , , , , resolveElementOwnership] =
      createModuleBadgeInspector(makeHost());
    expect(isAppModuleId('herd')).toBe(true);
    expect(isAppModuleId('genetics')).toBe(true);
    expect(isAppModuleId('unknown')).toBe(false);

    const container = document.createElement('div');
    container.innerHTML = '<div data-module-owner="genetics"><h2>A</h2></div>';
    expect(resolveElementOwnership(container.querySelector('h2'))).toEqual({
      elementLabel: 'A',
      panelLabel: null,
      ownerId: 'genetics',
      status: 'hidden',
    });

    // An unregistered route fallback stays on the shell owner.
    const plain = document.createElement('p');
    expect(resolveElementOwnership(plain, 'unknown')).toEqual({
      elementLabel: 'p',
      panelLabel: null,
      ownerId: 'shell',
      status: null,
    });
    expect(resolveElementOwnership(plain, 'herd')).toEqual({
      elementLabel: 'p',
      panelLabel: null,
      ownerId: 'herd',
      status: 'active',
    });
  });

  it('reads the heading itself when the target is an H tag, falling back to its tag name', () => {
    const [, , , , , , , , , , , , , , , , resolveElementOwnership] =
      createModuleBadgeInspector(makeHost());
    const heading = document.createElement('h3');
    heading.textContent = '  Herd Registry  ';
    expect(resolveElementOwnership(heading).elementLabel).toBe('Herd Registry');

    const empty = document.createElement('h4');
    expect(resolveElementOwnership(empty).elementLabel).toBe('h4');
  });

  it('treats blocked storage as off and still notifies listeners on set', () => {
    const throwing = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    } as unknown as Storage;
    const [, readEnabled, setEnabled, subscribeEnabled, resetBadge] = createModuleBadgeInspector(
      makeHost({ getLocalStorage: () => throwing })
    );
    resetBadge();
    expect(readEnabled()).toBe(false);
    let calls = 0;
    const unsubscribe = subscribeEnabled(() => {
      calls += 1;
    });
    setEnabled(true);
    expect(calls).toBe(1);
    unsubscribe();
    setEnabled(false);
    expect(calls).toBe(1);

    const noStorage = createModuleBadgeInspector(makeHost({ getLocalStorage: () => null }));
    expect(noStorage[7]()).toBe(false);
    noStorage[8](true);
    expect(noStorage[12]()).toBe(false);
  });

  it('reads the stored switch values from localStorage', () => {
    window.localStorage.setItem('pedigree.moduleBadges.v1', '1');
    window.localStorage.setItem('pedigree.previewHiddenPanels.v1', '1');
    window.localStorage.setItem('pedigree.heavyPanels.v1', '0');
    resetModuleBadgeCache();
    resetPreviewHiddenPanelsCache();
    resetHighlightHeavyPanelsCache();
    expect(readModuleBadgeEnabled()).toBe(true);
    expect(readPreviewHiddenPanelsEnabled()).toBe(true);
    expect(readHighlightHeavyPanelsEnabled()).toBe(false);
    setModuleBadgeEnabled(false);
    expect(window.localStorage.getItem('pedigree.moduleBadges.v1')).toBe('0');
  });
});

describe('ModuleOwnershipPointerPill guards', () => {
  it('unpins on click, ignores drag-guarded long press, and ignores a zero-detail click', () => {
    vi.useFakeTimers();
    try {
      setModuleBadgeEnabled(true);
      render(
        <div>
          <span data-testid="cell">Cell</span>
          <ModuleOwnershipPointerPill fallbackRouteId="herd" />
        </div>
      );
      const cell = screen.getByTestId('cell');

      fireEvent.pointerMove(cell, { clientX: 30, clientY: 30 });
      expect(document.querySelector('[data-module-pointer-pill]')).not.toBeNull();

      // A zero-detail click is ignored (keyboard/programmatic click).
      fireEvent.click(cell, { clientX: 30, clientY: 30, detail: 0 });
      expect(document.querySelector('[data-module-pointer-pill]')?.getAttribute('data-pinned')).toBe(
        'false'
      );

      fireEvent.pointerDown(cell, { clientX: 10, clientY: 10, pointerType: 'touch' });
      fireEvent.pointerMove(cell, { clientX: 30, clientY: 10 });
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(document.querySelector('[data-module-pointer-pill]')?.getAttribute('data-pinned')).toBe(
        'false'
      );

      // A touch long-press pins, a mouse down is ignored, and the next click unpins.
      fireEvent.pointerDown(cell, { clientX: 10, clientY: 10, pointerType: 'touch' });
      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(document.querySelector('[data-module-pointer-pill]')?.getAttribute('data-pinned')).toBe(
        'true'
      );
      fireEvent.pointerMove(cell, { clientX: 80, clientY: 80 });
      expect(document.querySelector('[data-module-pointer-pill]')?.getAttribute('data-pinned')).toBe(
        'true'
      );
      fireEvent.pointerDown(cell, { clientX: 10, clientY: 10, pointerType: 'mouse' });
      expect(document.querySelector('[data-module-pointer-pill]')?.getAttribute('data-pinned')).toBe(
        'false'
      );
      fireEvent.pointerUp(cell);
      fireEvent.pointerCancel(cell);
      fireEvent.click(cell, { clientX: 80, clientY: 80, detail: 1 });
      expect(document.querySelector('[data-module-pointer-pill]')?.getAttribute('data-pinned')).toBe(
        'true'
      );
      fireEvent.click(cell, { clientX: 80, clientY: 80, detail: 1 });
      expect(document.querySelector('[data-module-pointer-pill]')?.getAttribute('data-pinned')).toBe(
        'false'
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('clears the pill when the switch turns off', () => {
    setModuleBadgeEnabled(true);
    render(
      <div>
        <span>Row</span>
        <ModuleOwnershipPointerPill />
      </div>
    );
    fireEvent.pointerMove(screen.getByText('Row'), { clientX: 1, clientY: 2 });
    expect(document.querySelector('[data-module-pointer-pill]')).not.toBeNull();
    act(() => setModuleBadgeEnabled(false));
    expect(document.querySelector('[data-module-pointer-pill]')).toBeNull();
  });
});

describe('HeavySectionHighlighter', () => {
  it('marks a short section whose first child is tall and skips the route wrapper and badge-owned nodes', () => {
    setModuleBadgeEnabled(true);
    setHighlightHeavyPanelsEnabled(true);
    const routeWrapper = document.createElement('div');
    routeWrapper.setAttribute('data-module-owner', 'herd');
    const panel = document.createElement('section');
    panel.setAttribute('data-module-owner', 'herd');
    panel.setAttribute('data-module-label', 'Tall Panel');
    const child = document.createElement('div');
    child.getBoundingClientRect = () =>
      ({ height: 700, width: 300, top: 0, left: 0, bottom: 700, right: 300, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    panel.appendChild(child);
    routeWrapper.appendChild(panel);
    document.body.appendChild(routeWrapper);

    const view = render(<ModuleBadge moduleId="herd" placement="screen" />);
    expect(panel.getAttribute('data-heavy-section')).toBe('true');
    expect(routeWrapper.getAttribute('data-heavy-section')).toBeNull();

    act(() => setHighlightHeavyPanelsEnabled(false));
    view.rerender(<ModuleBadge moduleId="herd" placement="screen" />);
    expect(panel.getAttribute('data-heavy-section')).toBeNull();
  });
});
