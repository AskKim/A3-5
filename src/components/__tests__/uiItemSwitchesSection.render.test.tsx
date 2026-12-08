// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UiItemSwitchesSection } from '../UiItemSwitchesSection';
import type { UiItemSwitchSpec } from '../../app/uiItemSwitches';

afterEach(cleanup);

const SAMPLE_SWITCHES: Readonly<Record<string, UiItemSwitchSpec>> = {
  'dev-reset-banner': {
    where: 'Development',
    description: 'Banner for resetting local cache.',
    status: 'hidden',
  },
  'settings-export-hint': {
    where: 'Settings',
    description: 'Inline export reminder.',
    status: 'active',
  },
};

describe('UiItemSwitchesSection', () => {
  it('renders an honest empty state when no one-off switches are registered', () => {
    render(<UiItemSwitchesSection switches={{}} />);

    expect(screen.getByText(/0 items · 0 active · 0 hidden/)).toBeTruthy();
    expect(screen.getByText(/No one-off UI item switches registered yet/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Copy UI_ITEM_SWITCHES/i })).toBeTruthy();
  });

  it('filters tracked items by status and copies the snippet', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    render(<UiItemSwitchesSection switches={SAMPLE_SWITCHES} />);

    expect(screen.getByText(/2 items · 1 active · 1 hidden/)).toBeTruthy();
    const table = screen.getByRole('table', { name: /One-off UI item switches in this build/i });
    expect(within(table).getByText('dev-reset-banner')).toBeTruthy();
    expect(within(table).getByText('settings-export-hint')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Hidden 1' }));
    expect(within(table).getByText('dev-reset-banner')).toBeTruthy();
    expect(within(table).queryByText('settings-export-hint')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Active 1' }));
    expect(within(table).getByText('settings-export-hint')).toBeTruthy();
    expect(within(table).queryByText('dev-reset-banner')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Copy UI_ITEM_SWITCHES/i }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/Copied — paste over UI_ITEM_SWITCHES/i)).toBeTruthy();
  });
});
