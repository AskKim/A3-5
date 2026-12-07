// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Admin page is a list of doors, so the suite checks the doors: every tool card opens the
 * screen that owns the work, and the back button returns to Settings. The module chart has its own
 * suite (`moduleReferenceScreen.render.test.tsx`).
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdminScreen } from '../AdminScreen';

afterEach(cleanup);

function renderAdmin() {
  const props = {
    onBackToSettings: vi.fn(),
    onOpenPrompts: vi.fn(),
    onOpenSuggestions: vi.fn(),
    onOpenModules: vi.fn(),
    onOpenWorkflows: vi.fn(),
  };
  render(<AdminScreen {...props} />);
  return props;
}

describe('AdminScreen', () => {
  it('renders the page title and every admin tool launcher', () => {
    renderAdmin();

    expect(screen.getByRole('heading', { level: 1, name: 'Admin' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Prompts directory/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Suggestion backlog/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Module reference/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Workflows/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Human attention/i })).toBeTruthy();
  });

  it('keeps the header copy minimal enough to survive engine extraction', () => {
    renderAdmin();

    const intro = screen.getByText(/Nothing here changes your records/i);
    expect(intro.textContent).toBe(
      "The owner's tools in one room. Nothing here changes your records, and nothing here switches a module off."
    );
    expect(screen.queryByText(/live here now/i)).toBeNull();
    expect(screen.queryByText(/ModuleHider\.ts/)).toBeNull();
  });

  it('opens each existing screen from its card', () => {
    const props = renderAdmin();

    fireEvent.click(screen.getByRole('button', { name: /Prompts directory/i }));
    expect(props.onOpenPrompts).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Suggestion backlog/i }));
    expect(props.onOpenSuggestions).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Module reference/i }));
    expect(props.onOpenModules).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Workflows/i }));
    expect(props.onOpenWorkflows).toHaveBeenCalledTimes(1);
  });

  it('returns to Settings from the back button', () => {
    const props = renderAdmin();

    fireEvent.click(screen.getByRole('button', { name: /Back to Settings/i }));
    expect(props.onBackToSettings).toHaveBeenCalledTimes(1);
  });

  it('hosts the Hide Module Helper without taking over the module reference chart', () => {
    renderAdmin();

    // The maintenance table is the live registry; the chart's prose and its two grouped tables
    // still belong to the reference screen, so this page does not grow a second copy of them.
    expect(
      screen.getByRole('heading', { level: 2, name: 'Hide Module Helper' })
    ).toBeTruthy();
    expect(screen.getByRole('table')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: /Framework modules/i })).toBeNull();
    expect(screen.queryByRole('heading', { name: /Hiding removes/i })).toBeNull();
  });

  it('opens the pre-release sweep as a formatted page and closes it again', () => {
    renderAdmin();

    fireEvent.click(screen.getByRole('button', { name: /Pre-release verification/i }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading', { level: 1, name: /Pre-Release Browser & Device Verification/i })).toBeTruthy();
    expect(within(dialog).getByText(/TARGET LEGACY MATRIX/i)).toBeTruthy();
    expect(dialog.textContent).not.toContain('**');

    fireEvent.click(within(dialog).getByRole('button', { name: /Close/i }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens the human attention register in place and returns to Admin', () => {
    renderAdmin();

    fireEvent.click(screen.getByRole('button', { name: /Human attention/i }));
    expect(screen.getByRole('heading', { level: 1, name: /Human attention/i })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: /Exercise the 34 module surfaces/i })).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 1, name: 'Admin' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Back to Admin/i }));
    expect(screen.getByRole('heading', { level: 1, name: 'Admin' })).toBeTruthy();
  });

  it('opens the agent expectations page with its code block', () => {
    renderAdmin();

    fireEvent.click(screen.getByRole('button', { name: /Agent expectations/i }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading', { level: 1, name: /Agent expectations/i })).toBeTruthy();
    expect(dialog.querySelector('pre code')?.textContent).toContain('Verified: PASS');
  });
});
