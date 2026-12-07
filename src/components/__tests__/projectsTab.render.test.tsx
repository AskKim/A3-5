// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Durable coverage for the extracted projects tab: the project book card with its financial strip,
 * the inline feed-log drawer, the completion-report button and the two-stage delete.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderEconomics } from './support/economicsFixture';

// 4-H and FFA books are separate switches, both off in the shipped build; this suite exercises the
// tab itself, so both are forced on here.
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

describe('ProjectsTab', () => {
  it('renders the project book and its feed log count', () => {
    renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /4-H \/ FFA Project Books/ }));
    expect(screen.getByText('Rabbit SAE')).toBeTruthy();
    expect(screen.getByText(/Ada/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Feed Log \(1\)/ })).toBeTruthy();
  });

  it('opens the inline feed-log drawer with its fields', () => {
    renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /4-H \/ FFA Project Books/ }));
    fireEvent.click(screen.getByRole('button', { name: /Feed Log \(1\)/ }));
    expect(screen.getByLabelText('Feed unit')).toBeTruthy();
  });

  it('opens the project editor', () => {
    renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /4-H \/ FFA Project Books/ }));
    fireEvent.click(screen.getByRole('button', { name: /New 4-H \/ FFA Book/ }));
    expect(screen.getByLabelText('Close youth project modal')).toBeTruthy();
  });

  it('asks before deleting a project book', () => {
    const spy = renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /4-H \/ FFA Project Books/ }));
    fireEvent.click(screen.getByRole('button', { name: /Delete Rabbit SAE/ }));
    expect(spy.onDeleteYouthProjectBook).not.toHaveBeenCalled();
  });
});
