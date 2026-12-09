// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  resetPreviewHiddenPanelsCache,
  setPreviewHiddenPanelsEnabled,
} from '../ModuleBadgeInspector';
import { ModuleOwned } from '../ModuleOwned';

describe('ModuleOwned', () => {
  afterEach(() => {
    setPreviewHiddenPanelsEnabled(false);
    resetPreviewHiddenPanelsCache();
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
});
