// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shipped hidden state: `youth-4h-books` and `youth-ffa-books` are off in moduleHiderIds.ts, so
 * the economics header must not advertise 4-H / FFA books that have no tab or door on screen.
 */
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import { projectBook, renderEconomics } from './support/economicsFixture';

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.restoreAllMocks();
});

describe('Economics header with youth books hidden', () => {
  it('does not promise 4-H or FFA books when both youth modules are off', () => {
    renderEconomics();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Rabbit Economics & Yields'
    );
    expect(document.body.textContent).not.toMatch(/4-H|FFA/i);
    expect(screen.queryByRole('tab', { name: /4-H \/ FFA Project Books/ })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));
    expect(screen.queryByText(/Link .*Project Book/)).toBeNull();
    expect(document.body.textContent).not.toMatch(/4-H|FFA/i);
  });

  it('names only 4-H when only 4-H is active and gives the header button the action', () => {
    setSandboxModuleOverride('youth-4h-books', 'active');
    renderEconomics({ youthProjectBooks: [] });

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Rabbit Economics, Yields & 4-H Books'
    );
    expect(document.body.textContent).not.toMatch(/FFA/);
    const tab = screen.getByRole('tab', { name: '4-H Project Books (0)' });
    expect(tab).toBeTruthy();

    fireEvent.click(tab);
    expect(screen.getByRole('button', { name: 'New Project Book' })).toBeTruthy();
    expect(screen.getByText('No 4-H Project Record Books Yet')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Create 4-H Project Book' })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Expenses, Receipts/ }));
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));
    expect(screen.getByText('Link 4-H Project Book (optional)')).toBeTruthy();
    expect(screen.queryByText(/FFA/)).toBeNull();
  });

  it('offers only project books from the active youth organization', () => {
    setSandboxModuleOverride('youth-4h-books', 'active');
    renderEconomics({
      youthProjectBooks: [
        projectBook({ id: 'proj-4h', organization: '4-H', projectTitle: 'Rabbit SAE' }),
        projectBook({ id: 'proj-ffa', organization: 'FFA', projectTitle: 'FFA SAE' }),
      ],
    });

    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));
    expect(screen.getByRole('option', { name: '4-H — Rabbit SAE (2026)' })).toBeTruthy();
    expect(screen.queryByRole('option', { name: /FFA/ })).toBeNull();
    expect(screen.queryByText(/FFA/)).toBeNull();
  });
});
