// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Additional HerdScreen paths: the conflict and withdrawal focus nonces, clearing the herd search,
 * the breed menu outside-press close with its No breed and All breeds choices, and the breed view
 * switch.
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HerdScreen } from '../HerdScreen';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { activeDataFrom } from './activeSpeciesDataFixture';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';

const willow = makeAnimal('a-doe', {
  name: 'Willow',
  sex: 'Female',
  status: 'Active',
  tattoo: 'A-9',
  breed: 'New Zealand',
  birthDateIso: '2025-03-01',
});
const nora = makeAnimal('a-nora', {
  name: 'Nora',
  sex: 'Female',
  status: 'Active',
  tattoo: 'N-1',
  breed: '',
  birthDateIso: '2025-04-01',
});

function renderHerd(
  options: {
    settings?: Partial<ReturnType<typeof makeSettings>>;
    conflictNonce?: number;
    withdrawalNonce?: number;
    roster?: WorkspaceSnapshot['animals'];
  } = {}
) {
  const settings = makeSettings({ preferredUnit: 'grams', ...options.settings });
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const snapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [speciesProfile],
    animals: options.roster ?? [willow, nora],
  });
  const activeData: ActiveSpeciesData = activeDataFrom(snapshot, speciesProfile.name);
  const onConsumeWithdrawalFocus = vi.fn();
  const onUpdateSettings = vi.fn(async () => true);
  render(
    <HerdScreen
      store={buildHerdStoreStub(snapshot, {
        requestedHerdConflictNonce: options.conflictNonce ?? 0,
        selectedAnimalId: null,
        updateSettings: onUpdateSettings,
      })}
      snapshot={snapshot}
      activeData={activeData}
      onOpenPedigreeForAnimal={vi.fn()}
      requestedWithdrawalFocusNonce={options.withdrawalNonce ?? 0}
      onConsumeWithdrawalFocus={onConsumeWithdrawalFocus}
      onOpenBench={vi.fn()}
      onOpenHealthReference={vi.fn()}
    />
  );
  return { onConsumeWithdrawalFocus, onUpdateSettings };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('HerdScreen extra paths', () => {
  it('applies a requested conflict focus and consumes a requested withdrawal focus', () => {
    const { onConsumeWithdrawalFocus } = renderHerd({ conflictNonce: 1, withdrawalNonce: 2 });
    expect(onConsumeWithdrawalFocus).toHaveBeenCalledTimes(1);
    expect((screen.getByLabelText('Sort herd list') as HTMLSelectElement).value).toBe(
      'withdrawal_soonest'
    );
    expect(screen.getByRole('button', { name: /Withdrawal|Conflicts/ })).toBeTruthy();
  });

  it('applies the conflict focus sort when only the conflict nonce is set', () => {
    renderHerd({ conflictNonce: 1 });
    expect((screen.getByLabelText('Sort herd list') as HTMLSelectElement).value).toBe(
      'conflicts_first'
    );
  });

  it('clears the herd search through its clear button', () => {
    renderHerd();
    const search = screen.getByRole('textbox', { name: /Search Rabbit by name/ });
    fireEvent.change(search, { target: { value: 'Willow' } });
    expect((search as HTMLInputElement).value).toBe('Willow');
    fireEvent.click(screen.getByRole('button', { name: 'Clear herd search' }));
    expect((search as HTMLInputElement).value).toBe('');
    expect(screen.queryByRole('button', { name: 'Clear herd search' })).toBeNull();
  });

  it('closes the breed menu on an outside press and filters by No breed and All breeds', () => {
    renderHerd({ settings: { speciesHerdView: { Rabbit: 'by-breed' } } });

    const trigger = screen.getByRole('button', { name: /All breeds/ });
    fireEvent.click(trigger);
    expect(screen.getByRole('listbox', { name: 'Breed filter' })).toBeTruthy();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('listbox', { name: 'Breed filter' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /All breeds/ }));
    const opened = screen.getByRole('listbox', { name: 'Breed filter' });
    fireEvent.click(within(opened).getByRole('option', { name: /No breed/ }));
    expect(screen.queryByRole('listbox', { name: 'Breed filter' })).toBeNull();
    expect(screen.getByRole('button', { name: /No breed/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /No breed/ }));
    const reopened = screen.getByRole('listbox', { name: 'Breed filter' });
    fireEvent.click(within(reopened).getByRole('option', { name: /All breeds/ }));
    expect(screen.getByRole('button', { name: /All breeds/ })).toBeTruthy();
  });

  it('switches the breed view setting back to all breeds together', async () => {
    const { onUpdateSettings } = renderHerd({
      settings: { speciesHerdView: { Rabbit: 'by-breed' } },
    });
    const view = screen.getByLabelText('Herd breed view') as HTMLSelectElement;
    fireEvent.change(view, { target: { value: 'together' } });
    await vi.waitFor(() =>
      expect(onUpdateSettings).toHaveBeenCalledWith(
        { speciesHerdView: { Rabbit: 'together' } },
        { silent: true }
      )
    );
  });
});
