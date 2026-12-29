// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MODULE_BADGE_STORAGE_KEY,
  ModuleBadge,
  ModuleOwnershipPointerPill,
  getModuleBadgeEnabled,
  readHighlightHeavyPanelsEnabled,
  readModuleBadgeEnabled,
  readPreviewHiddenPanelsEnabled,
  resetHighlightHeavyPanelsCache,
  resetModuleBadgeCache,
  resetPreviewHiddenPanelsCache,
  resolveElementOwnership,
  setHighlightHeavyPanelsEnabled,
  setModuleBadgeEnabled,
  setPreviewHiddenPanelsEnabled,
  subscribeModuleBadgeEnabled,
} from '../ModuleBadgeInspectorHost';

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

describe('ModuleBadge render paths', () => {
  afterEach(() => {
    setModuleBadgeEnabled(false);
    setHighlightHeavyPanelsEnabled(false);
    setPreviewHiddenPanelsEnabled(false);
    resetModuleBadgeCache();
    resetHighlightHeavyPanelsCache();
    resetPreviewHiddenPanelsCache();
    document.body.innerHTML = '';
  });

  it('prints the module id when the inspector is on, and nothing for a shell route', () => {
    const { container, rerender } = render(<ModuleBadge moduleId="herd" placement="panel" />);
    expect(container.textContent).toBe('');

    act(() => setModuleBadgeEnabled(true));
    const badge = container.querySelector('[data-module-badge="herd"]') as HTMLElement;
    expect(badge.textContent).toBe('herd');
    expect(badge.className).toContain('absolute');

    rerender(<ModuleBadge moduleId="herd" placement="inline" />);
    const inlineBadge = container.querySelector('[data-module-badge="herd"]') as HTMLElement;
    expect(inlineBadge.className).not.toContain('absolute');

    rerender(<ModuleBadge moduleId="home" placement="panel" />);
    expect(container.querySelector('[data-module-badge]')).toBeNull();
  });

  it('mounts the pointer pill beside a screen badge and follows the pointer', () => {
    setModuleBadgeEnabled(true);
    render(
      <div>
        <div data-module-owner="herd" data-module-label="Roster">
          <span>Row</span>
        </div>
        <ModuleBadge moduleId="herd" placement="screen" />
      </div>
    );

    fireEvent.pointerMove(screen.getByText('Row'), { clientX: 10, clientY: 20 });

    const pill = document.querySelector('[data-module-pointer-pill="true"]');
    expect(pill?.textContent).toContain('Roster');
    expect(pill?.textContent).toMatch(/herd \(/);
  });

  it('shortens a long heading and reports an unregistered owner without a status', () => {
    const container = document.createElement('div');
    container.innerHTML = `<h2>${'Long heading '.repeat(4)}</h2>`;
    const heading = container.querySelector('h2') as Element;
    expect(resolveElementOwnership(heading).elementLabel.endsWith('…')).toBe(true);

    const tagged = document.createElement('div');
    tagged.setAttribute('data-module-owner', 'not-a-module');
    tagged.innerHTML = '<p>text</p>';
    expect(resolveElementOwnership(tagged.querySelector('p'))).toMatchObject({
      ownerId: 'not-a-module',
      status: null,
      elementLabel: 'p',
    });

    expect(resolveElementOwnership(null)).toEqual({
      elementLabel: 'document',
      panelLabel: null,
      ownerId: 'shell',
      status: null,
    });
  });

  it('pins the pill on a touch long-press and unpins on the next touch', () => {
    vi.useFakeTimers();
    try {
      setModuleBadgeEnabled(true);
      render(
        <div>
          <span>Cell</span>
          <ModuleOwnershipPointerPill fallbackRouteId="herd" />
        </div>
      );

      const cell = screen.getByText('Cell');
      fireEvent.pointerDown(cell, { clientX: 5, clientY: 5, pointerType: 'touch' });
      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(
        document
          .querySelector('[data-module-pointer-pill="true"]')
          ?.getAttribute('data-pinned')
      ).toBe('true');

      fireEvent.pointerDown(cell, { clientX: 5, clientY: 5, pointerType: 'touch' });
      expect(
        document
          .querySelector('[data-module-pointer-pill="true"]')
          ?.getAttribute('data-pinned')
      ).toBe('false');
    } finally {
      vi.useRealTimers();
    }
  });

  it('marks heavy sections only while the heavy-panel switch is on', () => {
    setModuleBadgeEnabled(true);
    setHighlightHeavyPanelsEnabled(true);
    const panel = document.createElement('section');
    panel.setAttribute('data-module-owner', 'herd');
    panel.setAttribute('data-module-label', 'Roster');
    for (let index = 0; index < 160; index += 1) panel.appendChild(document.createElement('span'));
    document.body.appendChild(panel);

    const view = render(<ModuleBadge moduleId="herd" placement="screen" />);
    expect(panel.getAttribute('data-heavy-section')).toBe('true');
    expect(document.querySelector('style')?.textContent).toContain('data-heavy-section');

    setHighlightHeavyPanelsEnabled(false);
    view.rerender(<ModuleBadge moduleId="herd" placement="screen" />);
    expect(panel.getAttribute('data-heavy-section')).toBeNull();
    expect(document.querySelector('style')).toBeNull();
  });

  it('remembers the badge switch and the two panel preferences in storage', () => {
    expect(readModuleBadgeEnabled()).toBe(false);
    const seen: boolean[] = [];
    const unsubscribe = subscribeModuleBadgeEnabled(() => seen.push(getModuleBadgeEnabled()));

    setModuleBadgeEnabled(true);
    expect(window.localStorage.getItem(MODULE_BADGE_STORAGE_KEY)).toBe('1');
    expect(seen).toEqual([true]);

    unsubscribe();
    setModuleBadgeEnabled(false);
    expect(seen).toEqual([true]);
    expect(window.localStorage.getItem(MODULE_BADGE_STORAGE_KEY)).toBe('0');

    setHighlightHeavyPanelsEnabled(true);
    expect(readHighlightHeavyPanelsEnabled()).toBe(true);
    setPreviewHiddenPanelsEnabled(true);
    expect(readPreviewHiddenPanelsEnabled()).toBe(true);
  });
});
