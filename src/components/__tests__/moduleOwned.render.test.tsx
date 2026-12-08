// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ModuleOwned } from '../ModuleOwned';

describe('ModuleOwned', () => {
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

  it('returns null when the owning module is hidden', () => {
    const { container } = render(
      <ModuleOwned moduleId="genetics" label="Coat sandbox">
        <span>Hidden genetics panel</span>
      </ModuleOwned>
    );

    expect(screen.queryByText('Hidden genetics panel')).toBeNull();
    expect(container.firstChild).toBeNull();
  });
});
