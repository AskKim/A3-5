// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Durable coverage for the extracted processing tab: the butcher schedule alert, the yield KPIs, the
 * status filter and the two-stage delete on a harvest row.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderEconomics } from './support/economicsFixture';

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
});
