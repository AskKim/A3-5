// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Admin Workflows page is a read-only list of the repo's workflows, so the suite checks that it
 * groups them, opens a file's own human summary, and says plainly when a file has no summary yet.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_WORKFLOWS, ADMIN_WORKFLOW_SECTIONS } from '../../app/adminWorkflows';
import { buildAdminWorkflowsData } from '../../app/adminViewHost';
import { AdminWorkflowsScreen } from '../AdminWorkflowsScreen';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.history.replaceState(null, '', window.location.pathname);
});

describe('AdminWorkflowsScreen', () => {
  it('lists every workflow under its utility group', () => {
    render(<AdminWorkflowsScreen onBackToAdmin={vi.fn()} {...buildAdminWorkflowsData()} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Workflows' })).toBeTruthy();
    for (const section of ADMIN_WORKFLOW_SECTIONS) {
      expect(screen.getByRole('heading', { level: 2, name: section.group })).toBeTruthy();
    }
    expect(screen.getAllByRole('listitem')).toHaveLength(ADMIN_WORKFLOWS.length);
  });

  it('opens a workflow summary from its info button and closes it again', () => {
    const withSummary = ADMIN_WORKFLOWS.find((entry) => entry.humans.length > 0);
    expect(withSummary).toBeTruthy();
    render(<AdminWorkflowsScreen onBackToAdmin={vi.fn()} {...buildAdminWorkflowsData()} />);

    fireEvent.click(
      screen.getByRole('button', {
        name: `Read the human summary for ${withSummary!.name}`,
      })
    );

    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { level: 2, name: withSummary!.name })
    ).toBeTruthy();
    expect(dialog.textContent).toContain(withSummary!.humans);
    expect(dialog.textContent).not.toContain('PART 2');

    fireEvent.click(within(dialog).getByRole('button', { name: /Close/i }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('admits when a workflow has no human summary yet', () => {
    const withoutSummary = ADMIN_WORKFLOWS.find((entry) => entry.humans.length === 0);
    expect(withoutSummary).toBeTruthy();
    render(<AdminWorkflowsScreen onBackToAdmin={vi.fn()} {...buildAdminWorkflowsData()} />);

    fireEvent.click(
      screen.getByRole('button', {
        name: `Read the human summary for ${withoutSummary!.name}`,
      })
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('has no');
    expect(dialog.textContent).toContain(withoutSummary!.file);
  });

  it('opens the workflow an address hash names, and names an unknown one', () => {
    const withSummary = ADMIN_WORKFLOWS.find((entry) => entry.humans.length > 0)!;
    const bareName = withSummary.file.split('/').pop()!;
    window.history.replaceState(null, '', `#${bareName}`);
    const { unmount } = render(<AdminWorkflowsScreen onBackToAdmin={vi.fn()} {...buildAdminWorkflowsData()} />);

    expect(
      within(screen.getByRole('dialog')).getByRole('heading', { level: 2, name: withSummary.name })
    ).toBeTruthy();
    unmount();

    window.history.replaceState(null, '', '#not-a-real-workflow');
    render(<AdminWorkflowsScreen onBackToAdmin={vi.fn()} {...buildAdminWorkflowsData()} />);
    const notice = screen.getByRole('status');
    expect(notice.textContent).toContain('No workflow named');
    expect(notice.textContent).toContain('not-a-real-workflow');
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(within(notice).getByRole('button', { name: /Show all workflows/i }));
    expect(screen.queryByRole('status')).toBeNull();
    window.history.replaceState(null, '', window.location.pathname);
  });

  it('opens and closes the summary without adding a history entry', () => {
    const withSummary = ADMIN_WORKFLOWS.find((entry) => entry.humans.length > 0)!;
    const pushState = vi.spyOn(window.history, 'pushState');
    const replaceState = vi.spyOn(window.history, 'replaceState');
    window.history.replaceState(null, '', window.location.pathname);
    replaceState.mockClear();
    render(<AdminWorkflowsScreen onBackToAdmin={vi.fn()} {...buildAdminWorkflowsData()} />);

    fireEvent.click(
      screen.getByRole('button', { name: `Read the human summary for ${withSummary.name}` })
    );
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(pushState).not.toHaveBeenCalled();
    expect(window.location.hash).toBe('');

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Close/i }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(replaceState).not.toHaveBeenCalled();
  });

  it('closes a hash-opened summary when the address hash moves away', () => {
    const withSummary = ADMIN_WORKFLOWS.find((entry) => entry.humans.length > 0)!;
    const bareName = withSummary.file.split('/').pop()!;
    window.history.replaceState(null, '', `#${bareName}`);
    render(<AdminWorkflowsScreen onBackToAdmin={vi.fn()} {...buildAdminWorkflowsData()} />);
    expect(screen.getByRole('dialog')).toBeTruthy();

    window.history.replaceState(null, '', window.location.pathname);
    fireEvent(window, new HashChangeEvent('hashchange'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes the open summary with Escape through the shared accessible dialog', () => {
    const withSummary = ADMIN_WORKFLOWS.find((entry) => entry.humans.length > 0)!;
    render(<AdminWorkflowsScreen onBackToAdmin={vi.fn()} {...buildAdminWorkflowsData()} />);

    fireEvent.click(
      screen.getByRole('button', { name: `Read the human summary for ${withSummary.name}` })
    );
    expect(screen.getByRole('dialog')).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('AdminWorkflowsScreen returns to Admin from the back button', () => {
    const onBackToAdmin = vi.fn();
    render(<AdminWorkflowsScreen onBackToAdmin={onBackToAdmin} {...buildAdminWorkflowsData()} />);

    fireEvent.click(screen.getByRole('button', { name: /Back to Admin/i }));
    expect(onBackToAdmin).toHaveBeenCalledTimes(1);
  });
});
