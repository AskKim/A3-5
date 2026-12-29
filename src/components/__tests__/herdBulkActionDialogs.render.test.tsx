// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The three herd bulk dialogs as a keeper uses them — Assign Cage, Set Status
 * and Log Group Care — showing the count preview before saving, refusing a blank cage or weight,
 * changing only the chosen fields, announcing the exact updated count, and closing on Escape with
 * focus back on the button that opened it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Wire-level render suite for `HerdBulkActionBar` + `HerdBulkActionDialogs` through `HerdScreen`.
 * It drives the real checkboxes, buttons, labels and form submits and asserts the store calls and
 * the `role="status"` confirmation a keeper reads.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HerdScreen } from '../HerdScreen';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { activeDataFrom } from './activeSpeciesDataFixture';
import type { HerdScreenStore } from '../herdScreenStoreProps';
import type { Animal, WorkspaceSnapshot } from '../../domain/models';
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
  cageLocation: 'R-1',
  notes: 'Keep for breeding',
  forSale: true,
});
const cedar = makeAnimal('a-buck', {
  name: 'Cedar',
  sex: 'Male',
  status: 'Junior',
  cageLocation: 'R-2',
  notes: 'Second note',
  forSale: false,
});

const roster: Animal[] = [willow, cedar];

function renderHerd() {
  const settings = makeSettings({ preferredUnit: 'lbs_oz' });
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [speciesProfile],
    animals: roster,
  });
  const activeData = activeDataFrom(snapshot, 'Rabbit', {
    animals: roster,
    activeAnimals: roster,
    archivedAnimals: [],
    herdById: new Map(roster.map((animal) => [animal.id, animal])),
  });
  const onSaveAnimal = vi.fn<
    (draft: Parameters<HerdScreenStore['saveAnimal']>[0]) => Promise<string | null>
  >(async () => 'saved');
  const onAddCareLog = vi.fn<
    (draft: Parameters<HerdScreenStore['addCareLog']>[0]) => Promise<boolean>
  >(async () => true);
  render(
    <HerdScreen
      store={buildHerdStoreStub(snapshot, {
        selectedAnimalId: null,
        saveAnimal: onSaveAnimal,
        addCareLog: onAddCareLog,
      })}
      snapshot={snapshot}
      activeData={activeData}
      onOpenPedigreeForAnimal={vi.fn()}
      onConsumeWithdrawalFocus={vi.fn()}
      onOpenBench={vi.fn()}
    />
  );
  return { onSaveAnimal, onAddCareLog };
}

afterEach(cleanup);

describe('Herd bulk Assign Cage dialog', () => {
  it('previews the count, refuses a blank cage, changes only cageLocation and announces the count', async () => {
    const harness = renderHerd();

    fireEvent.click(screen.getByLabelText(/^Select Willow, ear number /));
    fireEvent.click(screen.getByLabelText(/^Select Cedar, ear number /));
    fireEvent.click(screen.getByRole('button', { name: 'Assign Cage' }));

    const dialog = await screen.findByRole('dialog', { name: 'Assign Cage' });
    const inside = within(dialog);
    expect(dialog.textContent).toContain('Update 2 selected animals');

    fireEvent.click(inside.getByRole('button', { name: 'Save cage update' }));
    expect(inside.getByRole('alert').textContent).toBe('Enter a cage location.');
    expect(harness.onSaveAnimal).not.toHaveBeenCalled();

    fireEvent.change(inside.getByLabelText('Cage / Pen Location'), {
      target: { value: '  R-9  ' },
    });
    fireEvent.click(inside.getByRole('button', { name: 'Save cage update' }));

    await waitFor(() => expect(harness.onSaveAnimal).toHaveBeenCalledTimes(2));
    const saved = harness.onSaveAnimal.mock.calls.map(([animal]) => animal);
    expect(saved.find((animal) => animal.id === 'a-doe')).toEqual({
      ...willow,
      cageLocation: 'R-9',
    });
    expect(saved.find((animal) => animal.id === 'a-buck')).toEqual({
      ...cedar,
      cageLocation: 'R-9',
    });

    const status = await screen.findByRole('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toBe('Updated 2 selected animals: cage set to “R-9”.');
    expect(screen.getByRole('button', { name: 'Undo' })).toBeTruthy();
    expect(screen.queryByText('2 Rabbits selected')).toBeNull();
  });

  it('closes on Escape and returns focus to the button that opened it', async () => {
    renderHerd();

    fireEvent.click(screen.getByLabelText(/^Select Willow, ear number /));
    const opener = screen.getByRole('button', { name: 'Assign Cage' });
    opener.focus();
    fireEvent.click(opener);
    expect(await screen.findByRole('dialog', { name: 'Assign Cage' })).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });
});

describe('Herd bulk Set Status dialog', () => {
  it('changes only status and the chosen For Sale flag and leaves cage and notes alone', async () => {
    const harness = renderHerd();

    fireEvent.click(screen.getByLabelText(/^Select Willow, ear number /));
    fireEvent.click(screen.getByRole('button', { name: 'Set Status' }));

    const dialog = await screen.findByRole('dialog', { name: 'Set Status' });
    const inside = within(dialog);
    expect(dialog.textContent).toContain('Update 1 selected animal');

    fireEvent.change(inside.getByLabelText('Herd Status'), { target: { value: 'Retired' } });
    fireEvent.change(inside.getByLabelText('For Sale listing'), { target: { value: 'on' } });
    fireEvent.click(inside.getByRole('button', { name: 'Save status update' }));

    await waitFor(() => expect(harness.onSaveAnimal).toHaveBeenCalledTimes(1));
    expect(harness.onSaveAnimal.mock.calls[0]?.[0]).toEqual({
      ...willow,
      status: 'Retired',
      forSale: true,
    });
    const status = await screen.findByRole('status');
    expect(status.textContent).toBe(
      'Updated 1 selected animal: status set to Retired, marked For Sale.'
    );
  });
});

describe('Herd bulk Log Group Care dialog', () => {
  it('refuses a bad weight inline, then logs a parsed weight for every selected animal', async () => {
    const harness = renderHerd();

    fireEvent.click(screen.getByLabelText(/^Select Willow, ear number /));
    fireEvent.click(screen.getByLabelText(/^Select Cedar, ear number /));
    fireEvent.click(screen.getByRole('button', { name: 'Log Group Care' }));

    const dialog = await screen.findByRole('dialog', { name: 'Log Group Care' });
    const inside = within(dialog);
    expect(dialog.textContent).toContain('Update 2 selected animals');

    fireEvent.click(inside.getByRole('button', { name: 'Log group care' }));
    expect(inside.getByRole('alert').textContent).toBe('Type a weight for a Weight Check.');
    expect(harness.onAddCareLog).not.toHaveBeenCalled();

    fireEvent.change(inside.getByLabelText('Weight (pounds and ounces)'), {
      target: { value: 'abc' },
    });
    expect(inside.getByRole('alert').textContent).toContain('That weight could not be read.');

    fireEvent.change(inside.getByLabelText('Weight (pounds and ounces)'), {
      target: { value: '9#5' },
    });
    fireEvent.click(inside.getByRole('button', { name: 'Log group care' }));

    await waitFor(() => expect(harness.onAddCareLog).toHaveBeenCalledTimes(2));
    const drafts = harness.onAddCareLog.mock.calls.map(([draft]) => draft);
    expect(drafts.map((draft) => draft.animalId)).toEqual(['a-doe', 'a-buck']);
    for (const draft of drafts) {
      expect(draft.type).toBe('Weight Check');
      expect(draft.weightGrams).toBeGreaterThan(0);
    }
    const status = await screen.findByRole('status');
    expect(status.textContent).toBe(
      'Logged group care for 2 selected animals: Weight Check added to each care journal. Each entry can be edited or removed in the animal’s care journal.'
    );
  });
});
