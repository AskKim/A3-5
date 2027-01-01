// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * WO-82 Bench Table Mode: Cards / Table toggle, Enter advance across rows, inline invalid flag,
 * one Save N Weights action through the existing Bench handler, and preserved drafts on switch.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import { BenchScreen } from '../BenchScreen';
import { activeDataFrom } from './activeSpeciesDataFixture';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import type { CageLocation, WorkspaceSnapshot } from '../../domain/models';

const TS = '2026-01-10T09:00:00.000Z';

function cage(id: string, label: string): CageLocation {
  return {
    id,
    species: 'Rabbit',
    label,
    section: 'Row A',
    capacity: 2,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

function renderBench(animalsOverride?: ReturnType<typeof makeAnimal>[]) {
  const animals = animalsOverride ?? [
    makeAnimal('a1', { name: 'Maple', cageLocation: 'R-1' }),
    makeAnimal('a2', { name: 'Juniper', cageLocation: 'R-2' }),
    makeAnimal('a3', { name: 'Willow', cageLocation: 'R-3' }),
  ];
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals,
    cages: [cage('c1', 'R-1'), cage('c2', 'R-2'), cage('c3', 'R-3')],
    settings: makeSettings({ preferredUnit: 'lbs_oz_hash' }),
  });
  const onCommitEntry = vi.fn(async (draft: { animalId: string }) => ({
    ok: true,
    animalId: draft.animalId,
    summary: ['Weight'],
  }));
  const view = render(
    <BenchScreen
      activeData={activeDataFrom(snapshot, 'Rabbit')}
      settings={snapshot.settings}
      onCommitEntry={onCommitEntry}
      onOpenAnimal={vi.fn()}
      onBackToHub={vi.fn()}
    />
  );
  return { ...view, onCommitEntry };
}

beforeEach(() => {
  setSandboxModuleOverride('cages', 'active');
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.restoreAllMocks();
});

describe('BenchScreen WO-82 Table Mode', () => {
  it('switches to Table Mode, advances with Enter, saves 3 weights and preserves drafts on switch', async () => {
    const { onCommitEntry } = renderBench();
    const toggle = screen.getByRole('group', { name: 'Clipboard view' });
    fireEvent.click(within(toggle).getByRole('button', { name: 'Table' }));

    const table = await screen.findByRole('region', { name: 'Clipboard batch weight table' });
    expect(within(table).getByText('Batch Weight Table')).toBeTruthy();

    const w1 = within(table).getByLabelText('New weight for Maple') as HTMLInputElement;
    const w2 = within(table).getByLabelText('New weight for Juniper') as HTMLInputElement;
    const w3 = within(table).getByLabelText('New weight for Willow') as HTMLInputElement;

    fireEvent.change(w1, { target: { value: '9.5' } });
    fireEvent.keyDown(w1, { key: 'Enter' });
    expect(document.activeElement).toBe(w2);
    fireEvent.change(w2, { target: { value: '9#5' } });
    fireEvent.keyDown(w2, { key: 'Enter' });
    expect(document.activeElement).toBe(w3);
    fireEvent.change(w3, { target: { value: '450 g' } });

    const saveButton = within(table).getByRole('button', { name: 'Save 3 Weights' });
    fireEvent.click(saveButton);

    await waitFor(() => expect(onCommitEntry).toHaveBeenCalledTimes(3));
    expect(onCommitEntry.mock.calls.map((call) => (call[0] as { weightGrams?: number }).weightGrams)).toEqual([
      4309, 4224, 450,
    ]);
    const status = within(table).getByRole('status');
    expect(status.textContent).toContain('Saved 3 weights.');

    // A draft with a blank New Wt is skipped, and its edit survives a switch to Cards and back.
    fireEvent.change(within(table).getByLabelText('New weight for Maple'), {
      target: { value: '2.2' },
    });
    fireEvent.click(within(screen.getByRole('group', { name: 'Clipboard view' })).getByRole('button', { name: 'Cards' }));
    expect(screen.getByRole('region', { name: 'Entry for Maple' })).toBeTruthy();
    fireEvent.click(within(screen.getByRole('group', { name: 'Clipboard view' })).getByRole('button', { name: 'Table' }));
    const tableAgain = await screen.findByRole('region', { name: 'Clipboard batch weight table' });
    expect(
      (within(tableAgain).getByLabelText('New weight for Maple') as HTMLInputElement).value
    ).toBe('2.2');
  });

  it('flags an invalid weight inline with aria-invalid and disables a blank-only save', async () => {
    renderBench();
    fireEvent.click(within(screen.getByRole('group', { name: 'Clipboard view' })).getByRole('button', { name: 'Table' }));
    const table = await screen.findByRole('region', { name: 'Clipboard batch weight table' });

    const saveBlank = within(table).getByRole('button', { name: 'Save 0 Weights' }) as HTMLButtonElement;
    expect(saveBlank.disabled).toBe(true);

    const bad = within(table).getByLabelText('New weight for Maple');
    fireEvent.change(bad, { target: { value: '10#20' } });
    expect(bad.getAttribute('aria-invalid')).toBe('true');
    expect(within(table).getByText(/15 or less/i)).toBeTruthy();
    expect(within(table).getByText(/need a fix before saving/)).toBeTruthy();
    expect(
      (within(table).getByRole('button', { name: 'Save 0 Weights' }) as HTMLButtonElement).disabled
    ).toBe(true);
  });
});
