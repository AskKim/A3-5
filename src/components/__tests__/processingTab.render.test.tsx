// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Durable coverage for the extracted processing tab: the butcher schedule alert, the yield KPIs, the
 * status filter, the empty state, the schedule chip, the linked animal, the edit form, both delete
 * stages, and a harvest saved with a blank cost field.
 */
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { addDaysIso, todayDateIso } from '../../domain/models';
import { renderEconomics } from './support/economicsFixture';
import { processingLog } from './support/economicsFixture';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('ProcessingTab', () => {
  it('lists both harvests and the overdue schedule alert', () => {
    renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    expect(screen.getByText('November Fryers')).toBeTruthy();
    expect(screen.getByText('December Fryers')).toBeTruthy();
    expect(screen.getByLabelText('Scheduled butcher dates')).toBeTruthy();
  });

  it('filters the harvest list by status', () => {
    renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.change(screen.getByLabelText('Filter processing status'), { target: { value: 'Scheduled' } });
    expect(screen.queryByText('November Fryers')).toBeNull();
    expect(screen.getByText('December Fryers')).toBeTruthy();
  });

  it('opens the harvest form from the action cluster', () => {
    renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Log Butcher \/ Harvest/ }));
    expect(screen.getByLabelText('Close processing modal')).toBeTruthy();
  });

  it('asks before deleting a harvest row', () => {
    const spy = renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Delete November Fryers/ }));
    expect(spy.onDeleteProcessingLog).not.toHaveBeenCalled();
  });

  it('shows the empty state and opens the form from Schedule or Log Harvest', () => {
    renderEconomics({ processingLogs: [] });
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));

    expect(screen.getByText(/No meat or pelt processing logs recorded for Rabbit yet/)).toBeTruthy();
    expect(screen.getByText('Across 0 harvested batches')).toBeTruthy();
    expect(screen.getByText('N/A')).toBeTruthy();
    expect(screen.getByText('Log live & dressed weights')).toBeTruthy();
    expect(screen.getByText('No pelt grades yet')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Schedule or Log Harvest/ }));
    expect(screen.getByLabelText('Close processing modal')).toBeTruthy();
  });

  it('opens the edit form from an upcoming schedule chip and shows the upcoming style', () => {
    renderEconomics({
      processingLogs: [
        processingLog({
          id: 'proc-up',
          title: 'Spring Fryers',
          status: 'Scheduled',
          scheduledDateIso: addDaysIso(todayDateIso(), 5),
          liveWeightGrams: 0,
          dressedWeightGrams: 0,
          peltCount: 0,
          peltGrade: '',
        }),
      ],
    });
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));

    expect(screen.getByText(/Butcher Schedule: 0 overdue · 1 upcoming/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Spring Fryers —/ }));
    expect(screen.getByLabelText('Close processing modal')).toBeTruthy();
    expect((screen.getByLabelText(/Batch or Animal Title/) as HTMLInputElement).value).toBe(
      'Spring Fryers'
    );
  });

  it('shows a linked animal, notes and a cancelled row, and opens the animal profile', () => {
    const spy = renderEconomics({
      processingLogs: [
        processingLog({
          id: 'proc-linked',
          title: 'Fair Harvest',
          status: 'Cancelled',
          linkedAnimalId: 'a-doe',
          notes: 'Butchered at the county fair',
          meatValueCents: 500,
        }),
        processingLog({
          id: 'proc-pelt',
          title: 'Pelt Only',
          status: 'Processed',
          peltValueCents: 300,
          peltCount: 1,
          peltGrade: 'Prime',
        }),
      ],
    });
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));

    expect(screen.getByText('Butchered at the county fair')).toBeTruthy();
    expect(screen.getByText('Cancelled · 4 head')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Willow' }));
    expect(spy.onOpenAnimal).toHaveBeenCalledWith('a-doe');
  });

  it('opens the edit form with the row values prefilled', () => {
    renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.click(screen.getAllByRole('button', { name: /Edit/ })[0]);
    expect(screen.getByLabelText('Close processing modal')).toBeTruthy();
    expect((screen.getByLabelText(/Batch or Animal Title/) as HTMLInputElement).value).toBe(
      'November Fryers'
    );
  });

  it('cancels the delete prompt with Keep', () => {
    const spy = renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Delete November Fryers/ }));
    expect(screen.getByRole('button', { name: 'Yes, delete' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(screen.queryByRole('button', { name: 'Yes, delete' })).toBeNull();
    expect(spy.onDeleteProcessingLog).not.toHaveBeenCalled();
  });

  it('confirms the delete prompt and calls the delete handler', async () => {
    const spy = renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Delete November Fryers/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(spy.onDeleteProcessingLog).toHaveBeenCalledWith('proc-1'));
  });

  it('saves a harvest whose processing cost field is blank without a cost field', async () => {
    const spy = renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Log Butcher \/ Harvest/ }));
    fireEvent.change(screen.getByLabelText(/Batch or Animal Title/), {
      target: { value: 'Blank Cost Harvest' },
    });
    expect((screen.getByLabelText(/Processing Cost/) as HTMLInputElement).value).toBe('');

    fireEvent.click(screen.getByRole('button', { name: 'Save Processing Log' }));
    await waitFor(() => expect(spy.onSaveProcessingLog).toHaveBeenCalledTimes(1));
    const payload = (spy.onSaveProcessingLog.mock.calls[0] as unknown as [Record<string, unknown>])[0];
    expect(payload.title).toBe('Blank Cost Harvest');
    expect(payload).not.toHaveProperty('processingCostCents');
    await waitFor(() => expect(screen.queryByLabelText('Close processing modal')).toBeNull());
  });
});
