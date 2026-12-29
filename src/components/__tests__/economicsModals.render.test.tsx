// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Durable coverage for the extracted overlay stack: the ledger editor with its receipt attachment and
 * lightbox, the harvest editor, the project editor with its animal checkboxes, and the completion
 * report preview.
 */
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderEconomics } from './support/economicsFixture';

// 4-H and FFA books are separate switches, both off in the shipped build; this suite exercises the
// editors themselves, so both are forced on here.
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

describe('EconomicsModals', () => {
  it('opens and closes the ledger editor', () => {
    renderEconomics();
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));
    expect(screen.getByLabelText('Close ledger modal')).toBeTruthy();
    expect(screen.getByText(/Attach receipt photo/i)).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Close ledger modal'));
    expect(screen.queryByLabelText('Close ledger modal')).toBeNull();
  });

  it('opens the ledger editor on an existing entry', () => {
    renderEconomics();
    fireEvent.click(screen.getAllByRole('button', { name: /Edit/ })[0]);
    expect(screen.getByLabelText('Close ledger modal')).toBeTruthy();
  });

  it('opens the harvest editor and closes it', () => {
    renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Log Butcher \/ Harvest/ }));
    expect(screen.getByLabelText('Close processing modal')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Close processing modal'));
    expect(screen.queryByLabelText('Close processing modal')).toBeNull();
  });

  it('opens the project editor with its enrolled-animal checkboxes', () => {
    renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /4-H \/ FFA Project Books/ }));
    fireEvent.click(screen.getByRole('button', { name: /New Project Book/ }));
    expect(screen.getByLabelText('Close youth project modal')).toBeTruthy();
    expect(screen.getByText(/Willow/)).toBeTruthy();
  });

  it('refuses a ledger entry with no title, then with no amount', async () => {
    const spies = renderEconomics();
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));
    const form = screen.getByLabelText('Close ledger modal').closest('form')!;

    fireEvent.submit(form);
    expect(screen.getByRole('alert').textContent).toContain(
      'Please enter a description or item title.'
    );

    fireEvent.change(screen.getByLabelText(/Title \/ Description/), {
      target: { value: 'Nest box hay' },
    });
    fireEvent.submit(form);
    expect(screen.getByRole('alert').textContent).toContain(
      'Please enter an amount greater than 0.'
    );
    expect(spies.onSaveLedgerEntry).not.toHaveBeenCalled();
  });

  it('refuses exponent and hex money text and still accepts a leading dollar sign', async () => {
    const spies = renderEconomics();
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));
    const form = screen.getByLabelText('Close ledger modal').closest('form')!;
    fireEvent.change(screen.getByLabelText(/Title \/ Description/), {
      target: { value: 'Nest box hay' },
    });

    for (const bad of ['1e5', '0x10']) {
      fireEvent.change(screen.getByLabelText(/Amount \(/), { target: { value: bad } });
      fireEvent.submit(form);
      expect(screen.getByRole('alert').textContent).toContain(
        'Please enter an amount like 15.00.'
      );
      expect(spies.onSaveLedgerEntry).not.toHaveBeenCalled();
    }

    fireEvent.change(screen.getByLabelText(/Amount \(/), { target: { value: '$15.00' } });
    fireEvent.submit(form);
    await waitFor(() => expect(spies.onSaveLedgerEntry).toHaveBeenCalledTimes(1));
    expect(spies.onSaveLedgerEntry).toHaveBeenCalledWith(
      expect.objectContaining({ amountCents: 1500 })
    );
  });

  it('warns when dressed weight exceeds live weight, swaps in one step, and still saves', async () => {
    const spies = renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Log Butcher \/ Harvest/ }));
    fireEvent.change(screen.getByLabelText(/Batch or Animal Title/), {
      target: { value: 'Heavy Dressed Batch' },
    });
    fireEvent.change(screen.getByLabelText(/Live Weight/), { target: { value: '4000' } });
    fireEvent.change(screen.getByLabelText(/Dressed Carcass Weight/), {
      target: { value: '4500' },
    });

    expect(screen.getByRole('alert').textContent).toContain(
      'Dressed weight is greater than live weight.'
    );
    fireEvent.click(screen.getByRole('button', { name: /Swap live and dressed weights/ }));
    expect(screen.queryByText(/Dressed weight is greater than live weight/)).toBeNull();
    expect((screen.getByLabelText(/Live Weight/) as HTMLInputElement).value).toBe('4500');
    expect((screen.getByLabelText(/Dressed Carcass Weight/) as HTMLInputElement).value).toBe(
      '4000'
    );

    fireEvent.change(screen.getByLabelText(/Live Weight/), { target: { value: '4000' } });
    fireEvent.change(screen.getByLabelText(/Dressed Carcass Weight/), {
      target: { value: '4500' },
    });
    fireEvent.submit(screen.getByLabelText('Close processing modal').closest('form')!);
    await waitFor(() => expect(spies.onSaveProcessingLog).toHaveBeenCalledTimes(1));
    expect(spies.onSaveProcessingLog).toHaveBeenCalledWith(
      expect.objectContaining({ liveWeightGrams: 4000, dressedWeightGrams: 4500 })
    );
  });

  it('saves a ledger entry with every edited field and closes', async () => {
    const spies = renderEconomics();
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));

    fireEvent.change(screen.getByLabelText('Entry Type'), { target: { value: 'income' } });
    fireEvent.change(screen.getByLabelText('Category'), {
      target: { value: 'animal_sale' },
    });
    fireEvent.change(screen.getByLabelText(/Title \/ Description/), {
      target: { value: 'Sale of Clover' },
    });
    fireEvent.change(screen.getByLabelText(/Amount \(/), { target: { value: '75.00' } });
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-11-20' } });
    fireEvent.change(screen.getByLabelText(/Vendor \/ Buyer \/ Payee/), {
      target: { value: 'Buyer' },
    });
    fireEvent.change(screen.getByLabelText(/Link to Animal/), { target: { value: 'a-doe' } });
    fireEvent.change(screen.getByLabelText(/Notes$/), { target: { value: 'picked up' } });
    fireEvent.submit(screen.getByLabelText('Close ledger modal').closest('form')!);

    await waitFor(() => expect(spies.onSaveLedgerEntry).toHaveBeenCalledTimes(1));
    expect(spies.onSaveLedgerEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        species: 'Rabbit',
        entryType: 'income',
        category: 'animal_sale',
        amountCents: 7500,
        title: 'Sale of Clover',
        vendorOrParty: 'Buyer',
        linkedAnimalId: 'a-doe',
        dateIso: '2026-11-20',
        notes: 'picked up',
      })
    );
    await waitFor(() => expect(screen.queryByLabelText('Close ledger modal')).toBeNull());
  });

  it('saves a processed harvest with weights, yield, pelts and costs', async () => {
    const spies = renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Log Butcher \/ Harvest/ }));

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'Processed' } });
    fireEvent.change(screen.getByLabelText(/Batch or Animal Title/), {
      target: { value: 'November Fryers' },
    });
    fireEvent.change(screen.getByLabelText('Animal Count'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('Scheduled Butcher Date'), {
      target: { value: '2026-11-01' },
    });
    fireEvent.change(screen.getByLabelText('Actual Harvest Date'), {
      target: { value: '2026-11-10' },
    });
    fireEvent.change(screen.getByLabelText(/Live Weight/), { target: { value: '9000' } });
    fireEvent.change(screen.getByLabelText(/Dressed Carcass Weight/), {
      target: { value: '4500' },
    });
    expect(screen.getByText(/\(50\.0% yield\)/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Pelts Saved Count/), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Pelt Grade'), { target: { value: 'Prime' } });
    fireEvent.change(screen.getByLabelText(/Pelt Color/), {
      target: { value: 'prime winter coat' },
    });
    fireEvent.change(screen.getByLabelText(/Link Animal/), { target: { value: 'a-doe' } });
    fireEvent.change(screen.getByLabelText(/Processing Cost/), { target: { value: '15.00' } });
    fireEvent.change(screen.getByLabelText(/Meat Value/), { target: { value: '90.00' } });
    fireEvent.change(screen.getByLabelText(/Pelt Value/), { target: { value: '20.00' } });
    fireEvent.submit(screen.getByLabelText('Close processing modal').closest('form')!);

    await waitFor(() => expect(spies.onSaveProcessingLog).toHaveBeenCalledTimes(1));
    expect(spies.onSaveProcessingLog).toHaveBeenCalledWith(
      expect.objectContaining({
        species: 'Rabbit',
        title: 'November Fryers',
        status: 'Processed',
        animalCount: 3,
        scheduledDateIso: '2026-11-01',
        harvestDateIso: '2026-11-10',
        liveWeightGrams: 9000,
        dressedWeightGrams: 4500,
        dressOutPercent: 50,
        peltCount: 2,
        peltGrade: 'Prime',
        processingCostCents: 1500,
        meatValueCents: 9000,
        peltValueCents: 2000,
      })
    );
    await waitFor(() => expect(screen.queryByLabelText('Close processing modal')).toBeNull());
  });

  it('refuses a titleless harvest and a scheduled one without a butcher date', () => {
    const spies = renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Log Butcher \/ Harvest/ }));
    const form = screen.getByLabelText('Close processing modal').closest('form')!;

    fireEvent.submit(form);
    expect(screen.getByRole('alert').textContent).toContain(
      'Please enter a batch or animal processing title.'
    );

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'Scheduled' } });
    fireEvent.change(screen.getByLabelText(/Batch or Animal Title/), {
      target: { value: 'December Fryers' },
    });
    fireEvent.change(screen.getByLabelText('Scheduled Butcher Date'), {
      target: { value: '' },
    });
    fireEvent.submit(form);
    expect(screen.getByRole('alert').textContent).toContain(
      'Scheduled processing entries require a scheduled butcher date.'
    );
    expect(spies.onSaveProcessingLog).not.toHaveBeenCalled();
  });

  it('refuses a titleless project book, then saves every edited field', async () => {
    const spies = renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /4-H \/ FFA Project Books/ }));
    fireEvent.click(screen.getByRole('button', { name: /New Project Book/ }));
    const form = screen.getByLabelText('Close youth project modal').closest('form')!;

    fireEvent.submit(form);
    expect(screen.getByRole('alert').textContent).toContain('Please enter a project title.');
    expect(spies.onSaveYouthProjectBook).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Project Title/), {
      target: { value: 'Rabbit SAE' },
    });
    fireEvent.change(screen.getByLabelText(/Youth Member Name/), {
      target: { value: 'Ada Reed' },
    });
    fireEvent.change(screen.getByLabelText(/Club \/ FFA Chapter/), {
      target: { value: 'Clover Kids' },
    });
    fireEvent.change(screen.getByLabelText(/Leader \/ Advisor/), {
      target: { value: 'Ms. Reed' },
    });
    fireEvent.change(screen.getByLabelText(/Project Year/), { target: { value: '2026' } });
    fireEvent.change(screen.getByLabelText('Start Date'), { target: { value: '2026-01-10' } });
    fireEvent.change(screen.getByLabelText(/Starting Inventory Value/), {
      target: { value: '25.00' },
    });
    fireEvent.change(screen.getByLabelText(/Project Goals/), {
      target: { value: 'Learn husbandry' },
    });
    fireEvent.click(screen.getByLabelText(/Willow/));
    fireEvent.submit(form);

    await waitFor(() => expect(spies.onSaveYouthProjectBook).toHaveBeenCalledTimes(1));
    expect(spies.onSaveYouthProjectBook).toHaveBeenCalledWith(
      expect.objectContaining({
        species: 'Rabbit',
        organization: '4-H',
        projectTitle: 'Rabbit SAE',
        memberName: 'Ada Reed',
        clubOrChapter: 'Clover Kids',
        leaderOrAdvisor: 'Ms. Reed',
        projectYear: '2026',
        startDateIso: '2026-01-10',
        startingInventoryValueCents: 2500,
        linkedAnimalIds: ['a-doe'],
        goalsAndReflection: 'Learn husbandry',
      })
    );
    await waitFor(() => expect(screen.queryByLabelText('Close youth project modal')).toBeNull());
  });
});
