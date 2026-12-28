// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Extra economics overlay paths: linking a project book on a ledger entry, the receipt photo
 * picker, processing weight-unit changes, and every remaining project-book field and animal
 * checkbox.
 */
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderEconomics } from './support/economicsFixture';

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  const forced = new Set(['youth-4h-books', 'youth-ffa-books']);
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      forced.has(id) ? true : actual.isModuleEnabled(config, id),
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('EconomicsModals extra paths', () => {
  it('links a project book on a ledger entry, opens the receipt picker and cancels', () => {
    const spies = renderEconomics();
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));

    const projectSelect = screen.getByLabelText(/Link .* Project Book \(optional\)/);
    fireEvent.change(projectSelect, { target: { value: 'proj-1' } });
    expect((projectSelect as HTMLSelectElement).value).toBe('proj-1');

    fireEvent.click(screen.getByRole('button', { name: /Attach Receipt Photo/ }));
    expect(screen.queryByRole('alert')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('Close ledger modal')).toBeNull();
    expect(spies.onSaveLedgerEntry).not.toHaveBeenCalled();
  });

  it('changes the live and dressed weight units and notes in the processing modal, then cancels', () => {
    renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Log Butcher \/ Harvest/ }));

    const units = screen.getAllByLabelText('Weight unit') as HTMLSelectElement[];
    expect(units.length).toBeGreaterThanOrEqual(2);
    fireEvent.change(units[0], { target: { value: 'kg' } });
    fireEvent.change(units[1], { target: { value: 'kg' } });
    expect((screen.getAllByLabelText('Weight unit')[0] as HTMLSelectElement).value).toBe('kg');

    const form = screen.getByLabelText('Close processing modal').closest('form')!;
    const notes = within(form).getByLabelText('Notes');
    fireEvent.change(notes, { target: { value: 'package weights' } });
    expect((notes as HTMLTextAreaElement).value).toBe('package weights');

    const cancel = Array.from(form.querySelectorAll('button')).find(
      (button) => button.textContent === 'Cancel'
    ) as HTMLButtonElement;
    fireEvent.click(cancel);
    expect(screen.queryByLabelText('Close processing modal')).toBeNull();
  });

  it('edits every project-book field, unenrolls an animal and cancels', async () => {
    renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /4-H \/ FFA Project Books/ }));
    fireEvent.click(screen.getByRole('button', { name: /New Project Book/ }));

    fireEvent.change(screen.getByLabelText('Youth Organization'), { target: { value: '4-H' } });
    fireEvent.change(screen.getByLabelText(/Project Year/), { target: { value: '2027' } });
    const statusSelect = screen.getByDisplayValue('Active') as HTMLSelectElement;
    fireEvent.change(statusSelect, { target: { value: 'Completed' } });
    expect((screen.getByDisplayValue('Completed') as HTMLSelectElement).value).toBe('Completed');

    fireEvent.change(screen.getByLabelText('End Date'), { target: { value: '2026-12-31' } });
    fireEvent.change(screen.getByLabelText(/Ending Inventory Value/), {
      target: { value: '12.50' },
    });
    // Enrolling then unenrolling covers both checkbox branches.
    const willow = screen.getByLabelText(/Willow/) as HTMLInputElement;
    fireEvent.click(willow);
    expect(willow.checked).toBe(true);
    fireEvent.click(willow);
    expect(willow.checked).toBe(false);

    fireEvent.change(screen.getByLabelText(/Fair, Showmanship & Service Notes/), {
      target: { value: 'County fair demo' },
    });
    expect(
      (screen.getByLabelText(/Fair, Showmanship & Service Notes/) as HTMLTextAreaElement).value
    ).toBe('County fair demo');

    const form = screen.getByLabelText('Close youth project modal').closest('form')!;
    const cancel = Array.from(form.querySelectorAll('button')).find(
      (button) => button.textContent === 'Cancel'
    ) as HTMLButtonElement;
    fireEvent.click(cancel);
    expect(screen.queryByLabelText('Close youth project modal')).toBeNull();
  });
});
