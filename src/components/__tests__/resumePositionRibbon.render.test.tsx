// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd screen's welcome-back ribbon. It shows when a saved session
 * position exists, names the last animal (or just the place), and pressing the resume button
 * opens that animal at the saved scroll and clears the saved position.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Render tests for `ResumePositionRibbon` through `HerdScreen`, using the same store stub and
 * lazy-modal seam as the other herd-screen suites. The editor modal is stubbed so the test
 * asserts the animal and scroll the ribbon hands back, not the editor's form.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HerdScreen } from '../HerdScreen';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { activeDataFrom } from './activeSpeciesDataFixture';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import {
  readSessionPosition,
  writeSessionPosition,
} from '../../domain/models/helpers/sessionPosition';
import type { Animal } from '../../domain/models';

vi.mock('../AnimalEditorModal', () => ({
  AnimalEditorModal: (props: { initialAnimal?: Animal | null }) => (
    <div role="dialog" aria-label="Animal Editor Stub">
      {props.initialAnimal?.name ?? 'new animal'}
    </div>
  ),
}));

const willow = makeAnimal('a-doe', {
  name: 'Willow',
  sex: 'Female',
  status: 'Active',
  breed: 'New Zealand',
  birthDateIso: '2025-03-01',
});
const clover = makeAnimal('a-lop', {
  name: 'Clover',
  sex: 'Female',
  status: 'Active',
  breed: 'Holland Lop',
  birthDateIso: '2025-02-01',
});

function renderHerd() {
  const snapshot = makeEmptySnapshot({
    settings: makeSettings({ preferredUnit: 'grams' }),
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals: [willow, clover],
  });
  const store = buildHerdStoreStub(snapshot, { selectedAnimalId: null });
  return render(
    <HerdScreen
      store={store}
      snapshot={snapshot}
      activeData={activeDataFrom(snapshot, 'Rabbit')}
      onOpenPedigreeForAnimal={vi.fn()}
      onOpenBench={vi.fn()}
    />
  );
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe('ResumePositionRibbon on the herd screen', () => {
  it('names the saved animal and opens it at the saved scroll when resume is pressed', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    writeSessionPosition({ route: 'herd', animalId: 'a-doe', scrollTop: 320 });

    renderHerd();

    expect(
      await screen.findByText('Welcome back — we saved where you were on Willow.')
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Pick Up Where I Left Off' }));

    const dialog = await screen.findByRole('dialog', { name: 'Animal Editor Stub' });
    expect(dialog.textContent).toContain('Willow');
    expect(scrollTo).toHaveBeenCalledWith({ top: 320, behavior: 'auto' });
    expect(readSessionPosition()).toBeNull();
    expect(screen.queryByText(/Welcome back — we saved where you were/)).toBeNull();
  });

  it('names the saved place when no animal was open and still restores the scroll', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    writeSessionPosition({ route: 'herd', scrollTop: 180 });

    renderHerd();

    expect(await screen.findByText('Welcome back — we saved where you were.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Pick Up Where I Left Off' }));

    expect(scrollTo).toHaveBeenCalledWith({ top: 180, behavior: 'auto' });
    expect(screen.queryByRole('dialog', { name: 'Animal Editor Stub' })).toBeNull();
    expect(readSessionPosition()).toBeNull();
  });

  it('stays hidden when there is no saved session position', () => {
    renderHerd();

    expect(screen.queryByText(/Welcome back — we saved where you were/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Pick Up Where I Left Off' })).toBeNull();
  });
});
