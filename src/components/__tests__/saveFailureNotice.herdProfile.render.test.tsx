// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When a save fails on the herd list or on an animal's page, the keeper sees a
 * short "Not saved." line at the control they used, not only the warning at the top of the page.
 * These cases prove the line appears at that action and clears when the failure is put right.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `recordSaveFailure` is the same call `useWorkspaceStore.reportPersistenceFailure` makes on every
 * failed save, so a forced failure here runs the real label -> area path. `clearSaveFailureNotice`
 * is what a later successful save and the banner's Dismiss both call.
 */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HerdScreen } from '../HerdScreen';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { analyzeWorkspaceAnimalConflicts } from '../../domain/animalConflicts';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { Animal, WorkspaceSnapshot } from '../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import {
  clearSaveFailureNotice,
  recordSaveFailure,
} from '../../app/saveFailureNoticeStore';

const willow = makeAnimal('a-doe', {
  name: 'Willow',
  sex: 'Female',
  status: 'Active',
  tattoo: 'A-9',
  cageLocation: 'R-1',
  birthDateIso: '2025-03-01',
});
const cedar = makeAnimal('a-buck', {
  name: 'Cedar',
  sex: 'Male',
  status: 'Active',
  tattoo: 'C-2',
  cageLocation: 'R-2',
  birthDateIso: '2024-06-01',
});
const roster: Animal[] = [willow, cedar];

function renderHerd(selectedAnimalId: string | null = null) {
  const settings = makeSettings({ preferredUnit: 'grams' });
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [speciesProfile],
    animals: roster,
  });
  const conflictsByAnimalId = analyzeWorkspaceAnimalConflicts(roster);
  const activeData: ActiveSpeciesData = activeDataFrom(snapshot, 'Rabbit', {
    animals: roster,
    activeAnimals: roster,
    archivedAnimals: [],
    herdById: new Map(roster.map((animal) => [animal.id, animal])),
    conflictsByAnimalId,
  });

  return render(
    <HerdScreen
      store={buildHerdStoreStub(snapshot, {
        selectedAnimalId,
        archiveAnimals: vi.fn(async () => undefined),
      })}
      snapshot={snapshot}
      activeData={activeData}
      onOpenPedigreeForAnimal={vi.fn()}
      onConsumeWithdrawalFocus={vi.fn()}
      onOpenBench={vi.fn()}
    />
  );
}

/** The short line only; other alerts on the page are not this one. */
function saveFailureLine(): HTMLElement | null {
  return (
    screen
      .queryAllByRole('alert')
      .find((element) => element.textContent?.includes('Not saved.')) ?? null
  );
}

afterEach(() => {
  act(() => clearSaveFailureNotice());
  cleanup();
  vi.restoreAllMocks();
});

describe('SaveFailureNotice on the herd list and the animal profile', () => {
  it('herd list: a failed bulk archive shows the short line in the bulk action bar and dismissing the banner clears it', () => {
    renderHerd();
    fireEvent.click(screen.getByLabelText(/Select All Shown/));
    const archiveButton = screen.getByRole('button', { name: /Move to Archived/ });
    const bar = archiveButton.closest('.rounded-2xl') as HTMLElement;
    expect(bar.textContent).toContain('2 Rabbits selected');

    act(() => recordSaveFailure('archive animal(s)'));

    const line = saveFailureLine();
    expect(line?.textContent).toContain('Open the warning');
    // Right below the bar it reports for, not at the top of the document.
    expect(line?.previousElementSibling).toBe(bar);

    // The archive action clears the ticked rows; the line stays where the keeper is looking.
    fireEvent.click(archiveButton);
    expect(screen.queryByText(/selected$/)).toBeNull();
    expect(saveFailureLine()).not.toBeNull();

    // Dismissing the banner runs the same clear.
    act(() => clearSaveFailureNotice());
    expect(saveFailureLine()).toBeNull();
  });

  it('animal profile: a failed care-log save shows the short line by the care log and a later save clears it', () => {
    renderHerd(willow.id);
    const journal = screen
      .getByText(/Weights, Show Legs & Care Journal/)
      .closest('div.space-y-3');
    expect(journal).not.toBeNull();

    act(() => recordSaveFailure('save Weight entry'));

    const line = saveFailureLine();
    expect(line?.textContent).toContain('Not saved.');
    expect(journal?.contains(line as Node)).toBe(true);
    // The profile is long: the line is in the care journal at the bottom, not the header.
    expect(within(journal as HTMLElement).getByRole('alert')).toBe(line);

    // Photos report in the photo gallery, which sits above the journal on a long profile.
    act(() => recordSaveFailure('save photo(s) for Willow'));
    const gallery = screen.getByText(/Animal Photos \(/).closest('div.space-y-3');
    expect(gallery).not.toBeNull();
    expect(gallery?.contains(saveFailureLine() as Node)).toBe(true);

    // A later save succeeds and clears it.
    act(() => clearSaveFailureNotice());
    expect(saveFailureLine()).toBeNull();
  });
});
