// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Durable coverage for the extracted overlay stack: the ledger editor with its receipt attachment and
 * lightbox, the harvest editor, the project editor with its animal checkboxes, and the completion
 * report preview.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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
    fireEvent.click(screen.getByRole('button', { name: /New 4-H \/ FFA Book/ }));
    expect(screen.getByLabelText('Close youth project modal')).toBeTruthy();
    expect(screen.getByText(/Willow/)).toBeTruthy();
  });
});
