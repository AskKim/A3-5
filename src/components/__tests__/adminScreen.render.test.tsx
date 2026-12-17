// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Admin page is a list of doors, so the suite checks the doors: every tool card opens the
 * screen that owns the work, and the back button returns to Settings. "Hide Module Helper" is one
 * door to the Hide Module Helper page, which carries the module chart and the live switch list.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdminScreen } from '../AdminScreen';
import { ADMIN_PLAN_RUN_SUMMARY } from '../../app/adminPlanRunSummary';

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
    expect(screen.getByRole('button', { name: /Workflows/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Human attention/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Installer builds/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Run page/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Hide Module Helper/i })).toBeTruthy();
  });

  it('reads the project state from the generated queue snapshot, not from its own numbers', () => {
    renderAdmin();

    // The four counts the owner asked for, each labelled where a reader looks for it.
    for (const label of ['Free', 'Claimed', 'Gated', 'Done today']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(
      screen.getByText(new RegExp(`${ADMIN_PLAN_RUN_SUMMARY.totalPlans} open plan file`))
    ).toBeTruthy();
    // The rules card names the files that hold the full wording rather than restating it.
    expect(screen.getByRole('link', { name: 'WORK_ORDER_PROTOCOL.md' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'LANDING.md' })).toBeTruthy();
    // The owner list comes from the register itself.
    expect(screen.getByText(/Needs the owner \(\d+\)/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'All owner rows' })).toBeTruthy();
  });

  it('opens each existing screen from its card', () => {
    const props = renderAdmin();

    fireEvent.click(screen.getByRole('button', { name: /Prompts directory/i }));
    expect(props.onOpenPrompts).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Suggestion backlog/i }));
    expect(props.onOpenSuggestions).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Workflows/i }));
    expect(props.onOpenWorkflows).toHaveBeenCalledTimes(1);
  });

  it('opens the installer builds page in place and comes back', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 503 }))
    );
    renderAdmin();

    fireEvent.click(screen.getByRole('button', { name: /Installer builds/i }));
    expect(screen.getByRole('heading', { level: 1, name: 'Installer builds' })).toBeTruthy();
    expect(await screen.findByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Back to Admin/i }));
    expect(screen.getByRole('heading', { level: 1, name: 'Admin' })).toBeTruthy();
    vi.unstubAllGlobals();
  });

  it('opens the run page in place and comes back', () => {
    renderAdmin();

    fireEvent.click(screen.getByRole('button', { name: /Run page/i }));
    expect(screen.getByRole('heading', { level: 1, name: 'Run page' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /The queue, plan by plan/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Back to Admin/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Back to Admin/i }));
    expect(screen.getByRole('heading', { level: 1, name: 'Admin' })).toBeTruthy();
  });

  it('returns to Settings from the back button', () => {
    const props = renderAdmin();

    fireEvent.click(screen.getByRole('button', { name: /Back to Settings/i }));
    expect(props.onBackToSettings).toHaveBeenCalledTimes(1);
  });

  it('opens the Hide Module Helper page from the admin door', () => {
    const props = renderAdmin();

    fireEvent.click(screen.getByRole('button', { name: /Hide Module Helper/i }));
    expect(props.onOpenModules).toHaveBeenCalledTimes(1);
  });

  it('keeps no module control of its own on the admin page', () => {
    renderAdmin();

    // The chart and the maintenance list both live on the other page, so nothing is duplicated.
    expect(screen.queryByRole('table', { name: /every module in this build/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Copy MODULE_STATUS/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Show Module Badges/i })).toBeNull();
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
    expect(screen.getByRole('checkbox', { name: /Exercise the \d+ module surfaces/i })).toBeTruthy();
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
