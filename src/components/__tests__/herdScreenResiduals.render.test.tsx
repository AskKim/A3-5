// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd workbench's remaining arms — a deep link that lands on the conflict
 * or withdrawal tab, the cage-side care log that turns a typed weight and withdrawal window into a
 * dated entry, and the E-Leg certificate viewer.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `HerdScreen` (`src/components/HerdScreen.tsx`) — the residual surfaces the bulk/filter, print and
 * modal suites leave dark: the two request-focus effects (filter tab plus sort order plus the
 * consumed callback), the care-log submit down both the Health/Vet branch (withdrawal clear date)
 * and the plain weight branch (a negative or non-numeric entry clamps to zero), and the show-honors
 * E-Leg lightbox. Every assertion is a row, a tab state, a store call or a dialog the breeder sees.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HerdScreen } from '../HerdScreen';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { analyzeWorkspaceAnimalConflicts } from '../../domain/animalConflicts';
import { addDaysIso } from '../../domain/models';
import { clearSandboxModuleOverrides, setSandboxModuleOverride } from '../../app/moduleHiderIds';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { Animal, ShowEvent, WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const TS = '2026-01-15T12:00:00.000Z';
const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

const willow = makeAnimal('a-willow', {
  name: 'Willow',
  sex: 'Female',
  status: 'Active',
  tattoo: 'W-1',
  birthDateIso: '2025-03-01',
});
const cedar = makeAnimal('a-cedar', {
  name: 'Cedar',
  sex: 'Male',
  status: 'Active',
  tattoo: 'C-2',
  birthDateIso: '2024-06-01',
});
/** Shares Willow's tattoo so the conflict tab has a real pair to show. */
const sage = makeAnimal('a-sage', {
  name: 'Sage',
  sex: 'Female',
  status: 'Active',
  tattoo: 'W-1',
  birthDateIso: '2025-05-01',
});

const show: ShowEvent = {
  id: 'show-1',
  species: 'Rabbit',
  name: 'Spring Classic',
  location: 'Hall B',
  sanctioningBody: 'ARBA',
  eventDateIso: '2026-04-11',
  entryDeadlineIso: '',
  enteredAnimalIds: [willow.id],
  results: [
    {
      animalId: willow.id,
      classPlacement: '1st of 6',
      awards: ['BOB'],
      judgeName: 'M. Okafor',
      judgeNotes: '',
      legsEarned: 2,
      pointsEarned: 12,
      legCertificateNumber: 'LC-0912',
      eLegAttachments: [
        {
          id: 'eleg-1',
          fileName: 'leg-0912.png',
          mimeType: 'image/png',
          width: 1,
          height: 1,
          storedBytes: 68,
          thumbnailDataUrl: PIXEL,
          dataUrl: PIXEL,
          caption: 'Leg 2 of 3',
          addedAtIso: TS,
        },
      ],
    },
  ],
  notes: '',
  createdAt: TS,
  updatedAt: TS,
};

interface HarnessOptions {
  selectedAnimalId?: string | null;
  animals?: Animal[];
  shows?: ShowEvent[];
  requestedConflictFocusNonce?: number;
  requestedWithdrawalFocusNonce?: number;
}

function renderHerd(options: HarnessOptions = {}) {
  const settings = makeSettings({ preferredUnit: 'grams' });
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const animals = options.animals ?? [willow, cedar, sage];
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [speciesProfile],
    animals,
    shows: options.shows ?? [],
  });

  const conflictsByAnimalId = analyzeWorkspaceAnimalConflicts(animals);
  let conflicted = 0;
  let activeConflicts = 0;
  for (const summary of conflictsByAnimalId.values()) {
    if (summary.hasAnyConflict) conflicted++;
    if (summary.hasActiveConflict) activeConflicts++;
  }
  const activeData: ActiveSpeciesData = activeDataFrom(snapshot, 'Rabbit', {
    animals,
    activeAnimals: animals.filter((animal) => animal.status !== 'Archived'),
    archivedAnimals: animals.filter((animal) => animal.status === 'Archived'),
    herdById: new Map(animals.map((animal) => [animal.id, animal])),
    conflictsByAnimalId,
    conflictedAnimalCount: conflicted,
    activeConflictAnimalCount: activeConflicts,
  });

  const spies = {
    addCareLog: vi.fn(async () => true),
    onConsumeWithdrawalFocus: vi.fn(),
  };
  const view = render(
    <HerdScreen
      store={buildHerdStoreStub(snapshot, {
        selectedAnimalId: options.selectedAnimalId ?? null,
        addCareLog: spies.addCareLog,
        requestedHerdConflictNonce: options.requestedConflictFocusNonce ?? 0,
      })}
      snapshot={snapshot}
      activeData={activeData}
      onOpenPedigreeForAnimal={vi.fn()}
      requestedWithdrawalFocusNonce={options.requestedWithdrawalFocusNonce ?? 0}
      onConsumeWithdrawalFocus={spies.onConsumeWithdrawalFocus}
      onOpenBench={vi.fn()}
    />
  );
  return { ...view, ...spies, snapshot };
}

/** Names of the rendered herd rows, in document order. */
function rowNames(): string[] {
  return screen
    .getAllByRole('button')
    .filter((element) => element.classList.contains('text-left') && element.classList.contains('flex-1'))
    .map((element) => element.querySelector('span.font-medium')?.textContent?.trim() ?? '');
}

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  vi.restoreAllMocks();
});

describe('HerdScreen — focus requests', () => {
  it('lands on the Conflicts tab and conflicts-first order when a conflict deep link arrives', async () => {
    renderHerd({ requestedConflictFocusNonce: 1 });

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Conflicts (2)' }).getAttribute('aria-pressed')).toBe(
        'true'
      )
    );
    expect((screen.getByLabelText('Sort herd list') as HTMLSelectElement).value).toBe(
      'conflicts_first'
    );
    expect(rowNames()).toEqual(['Sage', 'Willow']);
  });

  it('lands on the Withdrawal tab, sorts by clear date and consumes the request', async () => {
    const harness = renderHerd({ requestedWithdrawalFocusNonce: 3 });

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Withdrawal (0)' }).getAttribute('aria-pressed')
      ).toBe('true')
    );
    expect((screen.getByLabelText('Sort herd list') as HTMLSelectElement).value).toBe(
      'withdrawal_soonest'
    );
    expect(harness.onConsumeWithdrawalFocus).toHaveBeenCalledTimes(1);
  });
});

describe('HerdScreen — cage-side care log', () => {
  it('dates a Health/Vet entry from its withdrawal window and saves the typed weight', async () => {
    const harness = renderHerd({ selectedAnimalId: willow.id });

    fireEvent.click(screen.getByRole('button', { name: /Log weight or care/ }));
    fireEvent.change(screen.getByLabelText('Care or weight log entry type'), {
      target: { value: 'Health / Vet' },
    });
    fireEvent.change(screen.getByLabelText('Entry date'), { target: { value: '2026-03-01' } });
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '1200' } });
    fireEvent.change(screen.getByLabelText('Short note (optional)'), {
      target: { value: 'Deworming' },
    });
    fireEvent.change(screen.getByLabelText('Withdrawal days'), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    await waitFor(() => expect(harness.addCareLog).toHaveBeenCalledTimes(1));
    expect(harness.addCareLog).toHaveBeenCalledWith(
      expect.objectContaining({
        animalId: willow.id,
        type: 'Health / Vet',
        title: 'Deworming',
        weightGrams: 1200,
        withdrawalDays: 5,
        withdrawalClearDateIso: addDaysIso('2026-03-01', 5),
      })
    );
  });

  it('refuses a weigh-in with no readable weight and keeps every typed entry', async () => {
    const harness = renderHerd({ selectedAnimalId: willow.id });

    fireEvent.click(screen.getByRole('button', { name: /Log weight or care/ }));
    fireEvent.change(screen.getByLabelText('Entry date'), { target: { value: '2026-03-02' } });
    fireEvent.change(screen.getByLabelText('Short note (optional)'), { target: { value: 'Weigh-in' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    // Nothing is written, the form stays open, and the keeper is told what to type.
    expect(harness.addCareLog).not.toHaveBeenCalled();
    expect(document.getElementById('care-log-weight-error')?.textContent).toBe(
      'Type a weight in g (for example 450 or 450 g). Nothing saved.'
    );
    expect(screen.getByLabelText('Weight').getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByLabelText('Weight').getAttribute('aria-describedby')).toBe(
      'care-log-weight-error'
    );
    expect((screen.getByLabelText('Short note (optional)') as HTMLInputElement).value).toBe('Weigh-in');
    expect((screen.getByLabelText('Entry date') as HTMLInputElement).value).toBe('2026-03-02');

    // A weight it can read clears the sentence and saves.
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '1200' } });
    expect(document.getElementById('care-log-weight-error')).toBeNull();
    expect(screen.getByLabelText('Weight').getAttribute('aria-describedby')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));
    await waitFor(() => expect(harness.addCareLog).toHaveBeenCalledTimes(1));
    expect(harness.addCareLog).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'Weight Check', weightGrams: 1200 })
    );
  });

  it('WEIGHT-UNITS-ENTRY-1: accepts # in the care journal weight box and saves 10#8', async () => {
    const harness = renderHerd({ selectedAnimalId: willow.id });
    fireEvent.click(screen.getByRole('button', { name: /Log weight or care/ }));
    const input = screen.getByLabelText('Weight') as HTMLInputElement;
    expect(input.getAttribute('inputmode')).toBe('decimal');
    fireEvent.change(input, { target: { value: '10#8' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));
    await waitFor(() => expect(harness.addCareLog).toHaveBeenCalledTimes(1));
    expect(harness.addCareLog).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'Weight Check', weightGrams: 4763 })
    );
  });

  it('reads compound 4 lb 8 oz in the care journal and saves 2,041 g', async () => {
    const harness = renderHerd({ selectedAnimalId: willow.id });
    fireEvent.click(screen.getByRole('button', { name: /Log weight or care/ }));
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '4 lb 8 oz' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));
    await waitFor(() => expect(harness.addCareLog).toHaveBeenCalledTimes(1));
    expect(harness.addCareLog).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'Weight Check', weightGrams: 2041 })
    );
  });

  it('reads "7lb" as seven pounds, shows what it understood, and refuses "-1"', async () => {
    const harness = renderHerd({ selectedAnimalId: willow.id });

    fireEvent.click(screen.getByRole('button', { name: /Log weight or care/ }));
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '7lb' } });
    // The line under the box says what the save will store before it happens.
    expect(screen.getByText(/7lb = 3,175 g/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));
    await waitFor(() => expect(harness.addCareLog).toHaveBeenCalledTimes(1));
    expect(harness.addCareLog).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'Weight Check', weightGrams: 3175 })
    );

    // A number at or below zero is not a weight: it is refused with the plain sentence.
    fireEvent.click(screen.getByRole('button', { name: /Log weight or care/ }));
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '-1' } });
    expect(document.getElementById('care-log-weight-error')).toBeNull();
    fireEvent.submit(screen.getByLabelText('Weight').closest('form')!);
    expect(document.getElementById('care-log-weight-error')?.textContent).toContain(
      'Nothing saved.'
    );
    await waitFor(() => expect(harness.addCareLog).toHaveBeenCalledTimes(1));
  });

  it('refuses a bypassed pre-birth or future Entry date with a plain sentence and keeps the weight and date (PRE-BIRTH-DATE-CARE-1)', async () => {
    const early = makeAnimal('a-early', {
      name: 'Early',
      sex: 'Female',
      status: 'Active',
      tattoo: 'E-1',
      birthDateIso: '2026-06-01',
    });
    const harness = renderHerd({ selectedAnimalId: early.id, animals: [early] });

    fireEvent.click(screen.getByRole('button', { name: /Log weight or care/ }));
    fireEvent.change(screen.getByLabelText('Entry date'), { target: { value: '2026-05-01' } });
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '1200' } });
    const form = screen.getByRole('button', { name: 'Save Entry' }).closest('form')!;
    fireEvent.submit(form);

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      "That date is before this animal's birth date of 2026-06-01. Pick a later date."
    );
    expect(harness.addCareLog).not.toHaveBeenCalled();
    expect((screen.getByLabelText('Entry date') as HTMLInputElement).value).toBe('2026-05-01');
    expect((screen.getByLabelText('Weight') as HTMLInputElement).value).toBe('1200');

    fireEvent.change(screen.getByLabelText('Entry date'), { target: { value: '2099-01-01' } });
    fireEvent.submit(form);

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'That date is after today. Pick today or earlier.'
    );
    expect(harness.addCareLog).not.toHaveBeenCalled();
    expect((screen.getByLabelText('Entry date') as HTMLInputElement).value).toBe('2099-01-01');
    expect((screen.getByLabelText('Weight') as HTMLInputElement).value).toBe('1200');
  });

  it('puts the caret on Weight when Save Entry is pressed on an empty form, with one announced sentence', async () => {
    const harness = renderHerd({ selectedAnimalId: willow.id });

    fireEvent.click(screen.getByRole('button', { name: /Log weight or care/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    expect(harness.addCareLog).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByLabelText('Weight'));
    const form = screen.getByRole('button', { name: 'Save Entry' }).closest('form')!;
    const alerts = within(form).getAllByRole('alert');
    expect(alerts).toHaveLength(1);
    expect(alerts[0].textContent).toBe(
      'Type a weight in g (for example 450 or 450 g). Nothing saved.'
    );
  });

  it('puts the caret on Weight and says why when the weight is 0', async () => {
    const harness = renderHerd({ selectedAnimalId: willow.id });

    fireEvent.click(screen.getByRole('button', { name: /Log weight or care/ }));
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    expect(harness.addCareLog).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByLabelText('Weight'));
    const form = screen.getByRole('button', { name: 'Save Entry' }).closest('form')!;
    const alerts = within(form).getAllByRole('alert');
    expect(alerts).toHaveLength(1);
    expect(alerts[0].textContent).toBe(
      'Type a weight in g (for example 450 or 450 g). Nothing saved.'
    );
  });

  it('shows a pre-birth date refusal beside Entry date and puts the caret there, not on Weight', async () => {
    const early = makeAnimal('a-early', {
      name: 'Early',
      sex: 'Female',
      status: 'Active',
      tattoo: 'E-1',
      birthDateIso: '2026-06-01',
    });
    const harness = renderHerd({ selectedAnimalId: early.id, animals: [early] });

    fireEvent.click(screen.getByRole('button', { name: /Log weight or care/ }));
    const dateInput = screen.getByLabelText('Entry date') as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: '1970-01-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    expect(harness.addCareLog).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(dateInput);
    const form = screen.getByRole('button', { name: 'Save Entry' }).closest('form')!;
    const alerts = within(form).getAllByRole('alert');
    expect(alerts).toHaveLength(1);
    expect(alerts[0].textContent).toBe(
      "That date is before this animal's birth date of 2026-06-01. Pick a later date."
    );
    expect(dateInput.getAttribute('aria-invalid')).toBe('true');
    expect(dateInput.getAttribute('aria-describedby')).toBe('care-log-date-error');
    expect(screen.getByLabelText('Weight').getAttribute('aria-invalid')).toBeNull();
    expect(screen.getByLabelText('Weight').getAttribute('aria-describedby')).toBeNull();
  });

  it('saves one weigh-in when the save is fired twice in the same frame', async () => {
    const harness = renderHerd({ selectedAnimalId: willow.id });

    fireEvent.click(screen.getByRole('button', { name: /Log weight or care/ }));
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '1300' } });
    fireEvent.change(screen.getByLabelText('Short note (optional)'), { target: { value: 'Double tap weigh-in' } });
    const form = screen.getByLabelText('Short note (optional)').closest('form')!;
    fireEvent.submit(form);
    fireEvent.submit(form);

    await waitFor(() => expect(harness.addCareLog).toHaveBeenCalled());
    expect(harness.addCareLog).toHaveBeenCalledTimes(1);
  });

  it('closes the form untouched when the breeder cancels', () => {
    const harness = renderHerd({ selectedAnimalId: willow.id });

    fireEvent.click(screen.getByRole('button', { name: /Log weight or care/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('button', { name: 'Save Entry' })).toBeNull();
    expect(harness.addCareLog).not.toHaveBeenCalled();
  });
});

describe('HerdScreen — E-Leg certificate viewer', () => {
  it('opens the earned leg certificate on its thumbnail and closes it', async () => {
    // The full-screen viewer belongs to the `e-legs` module, which ships hidden until the
    // `module-wiring` row switches it on.
    setSandboxModuleOverride('e-legs', 'active');
    renderHerd({ selectedAnimalId: willow.id, shows: [show] });

    fireEvent.click(screen.getByRole('img', { name: 'Leg 2 of 3' }).closest('button') as HTMLElement);

    const dialog = await screen.findByRole('dialog', { name: 'Willow — Spring Classic' });
    expect(dialog.textContent).toContain('Leg 2 of 3');
    expect(dialog.textContent).toContain('Cert #LC-0912');
    expect(dialog.className).toContain('cert-lb');
    const title = dialog.querySelector('div.text-sm.font-semibold');
    expect(title?.className).not.toContain('truncate');
    expect(title?.className).toContain('break-words');
    const header = dialog.querySelector('.flex.items-center.justify-between');
    expect(header?.className).toContain('flex-wrap');
    const close = screen.getByLabelText('Close certificate preview');
    expect(close.className).toContain('min-h-[44px]');
    expect(close.className).toContain('min-w-[44px]');
    expect(dialog.querySelector('img')?.className).toContain('max-w-full');

    fireEvent.click(close);
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Willow — Spring Classic' })).toBeNull()
    );
  });
});
