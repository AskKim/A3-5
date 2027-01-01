// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Shows & Events screen keeps the promises the hub used to keep — a show
 * saves with only the animals actually entered, a medication withdrawal is caught before an entry
 * goes out, a stored show reopens with its results, an E-Leg certificate is capped and stored, and
 * the entry form and remark cards can be filled in and printed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/components/__tests__/showsScreen.render.test.tsx` — the `shows` screen's own suite, moved out
 * of `speciesDashboardCageAndShow.render.test.tsx` and `speciesDashboardScreenFlows.render.test.tsx`
 * when the show editor left the hub. The fixtures and assertions are the dashboard's own, so a
 * behaviour that regresses here regresses exactly as it did before the move.
 */

import fs from 'node:fs';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';
import { ShowsScreen, type ShowsScreenProps } from '../ShowsScreen';
import type { CareLog, ShowAnimalResult, ShowEvent } from '../../domain/models';
import { addDaysIso, todayDateIso } from '../../domain/models';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';
import {
  resetImageOptimizerPort,
  setImageOptimizerPort,
  type ImageOptimizerPort,
} from '../../app/ports/imageOptimizer';

const snapshot = makeCompactSampleSnapshot();
const species = snapshot.speciesProfiles[0];
const baseData = activeDataFrom(snapshot, species.name);
const timestamps = { createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };

type HerdAnimal = ReturnType<typeof activeDataFrom>['animals'][number];

function animalFixture(id: string, name: string): HerdAnimal {
  return {
    ...baseData.animals[0],
    id,
    name,
    cageLocation: '',
    tattoo: id.toUpperCase(),
    status: 'Active',
    archived: false,
    offloadedColdKey: undefined,
  };
}

function showFixture(overrides: Partial<ShowEvent> & Pick<ShowEvent, 'id' | 'name'>): ShowEvent {
  return {
    species: species.name,
    location: 'Fairgrounds',
    sanctioningBody: 'ARBA',
    eventDateIso: '2026-12-05',
    entryDeadlineIso: '',
    enteredAnimalIds: [],
    notes: '',
    ...timestamps,
    ...overrides,
  };
}

function resultFixture(animalId: string, overrides?: Partial<ShowAnimalResult>): ShowAnimalResult {
  return {
    animalId,
    classPlacement: '',
    awards: [],
    judgeName: '',
    judgeNotes: '',
    legsEarned: 0,
    legCertificateNumber: '',
    eLegAttachments: [],
    ...overrides,
  };
}

function withdrawLog(animalId: string): CareLog {
  return {
    id: `care-withdrawal-${animalId}`,
    species: species.name,
    animalId,
    dateIso: todayDateIso(),
    type: 'Health / Vet',
    title: 'Antibiotic course',
    weightGrams: 0,
    showLegEarned: false,
    medicationName: 'Baytril',
    withdrawalDays: 30,
    notes: '',
    ...timestamps,
  };
}

function deferAnswer<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((nextResolve, nextReject) => {
    resolve = nextResolve;
    reject = nextReject;
  });
  return { promise, resolve, reject };
}

function renderShows(options?: {
  animals?: HerdAnimal[];
  careLogs?: CareLog[];
  shows?: ShowEvent[];
  onSaveShow?: Mock<ShowsScreenProps['onSaveShow']>;
}) {
  const animals = options?.animals ?? baseData.animals;
  const onSaveShow =
    options?.onSaveShow ?? vi.fn<ShowsScreenProps['onSaveShow']>(async () => true);
  const onDeleteShow = vi.fn<ShowsScreenProps['onDeleteShow']>();
  render(
    <ShowsScreen
      shows={options?.shows ?? []}
      animals={animals}
      careLogs={options?.careLogs ?? []}
      speciesProfile={species}
      settings={snapshot.settings}
      herdById={new Map(animals.map((a) => [a.id, a]))}
      today={todayDateIso()}
      onBackToHub={vi.fn()}
      onOpenAnimal={vi.fn()}
      onSaveShow={onSaveShow}
      onDeleteShow={onDeleteShow}
    />
  );
  return { onSaveShow, onDeleteShow };
}

function tickAnimalCheckbox(animalName: string): void {
  const label = screen.getByText(animalName).closest('label');
  if (!label) throw new Error(`No checkbox label for ${animalName}`);
  fireEvent.click(within(label).getByRole('checkbox'));
}

afterEach(() => {
  cleanup();
  resetImageOptimizerPort();
  vi.clearAllMocks();
});

describe('ShowsScreen high zoom rows', () => {
  it.each([195, 98])(
    'wraps show card actions and Add Show without clipping at %i px',
    (width) => {
      const originalInnerWidth = window.innerWidth;
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
      try {
        renderShows({ shows: baseData.shows });

        const card = document.querySelector('section.shw');
        expect(card).not.toBeNull();
        const rows = document.querySelectorAll('.shw-r');
        expect(rows.length).toBe(baseData.shows.length);
        const columns = document.querySelectorAll('.shw-a');
        expect(columns.length).toBe(baseData.shows.length);
        for (const column of columns) {
          const buttons = within(column as HTMLElement).getAllByRole('button');
          expect(buttons.length).toBe(4);
          for (const button of buttons) {
            expect(button.className).toContain('flex-wrap');
            expect(button.className).not.toContain('whitespace-nowrap');
            expect(button.className).not.toContain('truncate');
            expect(button.querySelector('span')?.textContent?.trim().length).toBeGreaterThan(0);
          }
        }

        const addShow = screen.getByRole('button', { name: 'Add Show' });
        expect(addShow.className).toContain('flex-wrap');
        expect(addShow.className).not.toContain('whitespace-nowrap');

        const css = fs.readFileSync('src/index.css', 'utf8');
        expect(css).toContain('.shw {');
        expect(css).toMatch(/\.shw-r[^{]*\{[^}]*flex-wrap:\s*wrap/);
        expect(css).toContain('.shw-a {');
      } finally {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
      }
    }
  );
});

describe('ShowsScreen high zoom entry buttons', () => {
  it.each([195, 98])(
    'wraps every entered-animal button inside its card at %i px',
    (width) => {
      const originalInnerWidth = window.innerWidth;
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
      try {
        const entered = baseData.animals[0];
        const show = showFixture({
          id: 'show-entry-buttons',
          name: 'Spring Classic',
          enteredAnimalIds: [entered.id],
        });
        renderShows({ shows: [show], animals: baseData.animals });
        const card = document.querySelector('section.shw');
        expect(card).not.toBeNull();
        const entry = within(card as HTMLElement).getByRole('button', {
          name: new RegExp(entered.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
        });
        expect(entry.className).toContain('shw-e');

        const css = fs.readFileSync('src/index.css', 'utf8');
        expect(css).toMatch(/\.shw-e\s*\{[^}]*display:\s*block/);
        expect(css).toMatch(/\.pbtn,\s*\.ped-k,\s*\.shw-e\s*\{[^}]*overflow-wrap:\s*anywhere/);
      } finally {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
      }
    }
  );
});

describe('ShowsScreen high zoom show editor modal', () => {
  it.each([195, 98])(
    'lets the whole editor sheet scroll as one body at %i px',
    (width) => {
      const originalInnerWidth = window.innerWidth;
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
      try {
        renderShows({ shows: baseData.shows });
        fireEvent.click(screen.getByRole('button', { name: 'Add Show' }));

        const dialog = screen.getByRole('dialog', { name: 'Add Show & Results' });
        const panel = dialog.querySelector('form');
        expect(dialog.className).toContain('aad-ov');
        expect(panel?.className).toContain('aad-p');
        expect(panel?.className).toContain('aad-f');
        expect(panel?.querySelector('.aad-h')).not.toBeNull();
        expect(panel?.querySelector('.aad-t')).not.toBeNull();
        expect(panel?.querySelector('.aad-b')).not.toBeNull();
        const footer = panel?.querySelector('[data-dialog-footer]');
        expect(footer?.className).toContain('aad-foot');
        expect(footer?.querySelector('.ml-auto')?.className).toContain('flex-wrap');
        expect(panel?.contains(screen.getByRole('button', { name: 'Cancel' }))).toBe(true);
        expect(panel?.contains(screen.getByRole('button', { name: 'Save Show' }))).toBe(true);

        const css = fs.readFileSync('src/index.css', 'utf8');
        expect(css).toMatch(/\.aad-p \.aad-h\s*\{[^}]*flex-wrap:\s*wrap/);
        expect(css).toMatch(/\.aad-p \.aad-h h3,[\s\S]*?\.aad-p \.aad-h p\s*\{[^}]*overflow-wrap:\s*anywhere/);
        expect(css).toMatch(/\.aad-p input:not\(\[class\*='min-w-'\]\),[\s\S]*?\.aad-p select:not\(\[class\*='min-w-'\]\),[\s\S]*?\.aad-p textarea:not\(\[class\*='min-w-'\]\)\s*\{[^}]*min-width:\s*0/);
      } finally {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
      }
    }
  );

  it.each([195, 98])(
    'stacks edited show result fields and footer actions at %i px',
    (width) => {
      const originalInnerWidth = window.innerWidth;
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
      try {
        renderShows({ shows: baseData.shows });
        fireEvent.click(screen.getAllByRole('button', { name: 'Results' })[0]);

        const dialog = screen.getByRole('dialog', { name: 'Edit Show & Results' });
        const cards = dialog.querySelectorAll('.shw-rc');
        expect(cards.length).toBeGreaterThan(0);
        expect(cards[0].querySelector('.shw-r3')).not.toBeNull();
        expect(dialog.querySelector('[data-dialog-footer] .ml-auto')?.className).toContain('flex-wrap');

        const css = fs.readFileSync('src/index.css', 'utf8');
        expect(css).toMatch(/\.shw-rc\s*\{[^}]*padding:/);
        expect(css).toMatch(/\.shw-r3\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
      } finally {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
      }
    }
  );
});

describe('ShowsScreen show editor', () => {
  it('saves a new show with one entered animal and no empty result rows', async () => {
    const animal = animalFixture('animal-show-one', 'Rosie');
    const saveAnswer = deferAnswer<boolean>();
    const savePort = vi.fn<ShowsScreenProps['onSaveShow']>(() => saveAnswer.promise);
    const { onSaveShow } = renderShows({ animals: [animal], onSaveShow: savePort });

    fireEvent.click(screen.getByRole('button', { name: 'Add Show' }));
    const dialog = screen.getByRole('dialog', { name: 'Add Show & Results' });
    fireEvent.change(within(dialog).getByLabelText('Show Name *'), {
      target: { value: '  Spring Classic  ' },
    });
    fireEvent.change(within(dialog).getByLabelText('Location / Fairgrounds *'), {
      target: { value: 'Anytown, ST' },
    });
    tickAnimalCheckbox('Rosie');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Show' }));

    // The save port's recorded entry and settled promise are the write signal; the closed dialog is
    // read only after that saved entry settles.
    await waitFor(() => expect(onSaveShow).toHaveBeenCalledTimes(1));
    const savePortAnswer = onSaveShow.mock.results[0]?.value;
    expect(savePortAnswer).toBe(saveAnswer.promise);
    const payload = onSaveShow.mock.calls[0][0] as {
      name: string;
      species: string;
      enteredAnimalIds: string[];
      results?: ShowAnimalResult[];
    };
    expect(payload.name).toBe('Spring Classic');
    expect(payload.species).toBe(species.name);
    expect(payload.enteredAnimalIds).toEqual([animal.id]);
    expect(payload.results).toBeUndefined();
    expect(screen.queryByRole('dialog')).toBeTruthy();
    await act(async () => {
      saveAnswer.resolve(true);
      await savePortAnswer;
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('says to add a show name when the name is only spaces, instead of saving silently', async () => {
    const animal = animalFixture('animal-whitespace-name', 'Rosie');
    const { onSaveShow } = renderShows({ animals: [animal] });

    fireEvent.click(screen.getByRole('button', { name: 'Add Show' }));
    const dialog = screen.getByRole('dialog', { name: 'Add Show & Results' });
    fireEvent.change(within(dialog).getByLabelText('Show Name *'), {
      target: { value: '   ' },
    });
    fireEvent.change(within(dialog).getByLabelText('Location / Fairgrounds *'), {
      target: { value: 'Anytown, ST' },
    });
    tickAnimalCheckbox('Rosie');
    fireEvent.click(within(dialog).getByRole('button', { name: 'BOB' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Show' }));

    const alert = await within(dialog).findByRole('alert');
    expect(alert.textContent).toContain('Add a show name to save.');
    expect(onSaveShow).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Add Show & Results' })).toBeTruthy();
  });

  it('refuses a show with no animals and says to add one', async () => {
    const animal = animalFixture('animal-empty-show', 'Rosie');
    const { onSaveShow } = renderShows({ animals: [animal] });

    fireEvent.click(screen.getByRole('button', { name: 'Add Show' }));
    const dialog = screen.getByRole('dialog', { name: 'Add Show & Results' });
    fireEvent.change(within(dialog).getByLabelText('Show Name *'), {
      target: { value: 'County Fair Empty' },
    });
    fireEvent.change(within(dialog).getByLabelText('Location / Fairgrounds *'), {
      target: { value: 'Sampleton, ST' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Show' }));

    const alert = await within(dialog).findByRole('alert');
    expect(alert.textContent).toContain('Add at least one animal to the show string to save.');
    expect(onSaveShow).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Add Show & Results' })).toBeTruthy();
  });

  it('refuses a blank location and says so instead of dropping it', async () => {
    const animal = animalFixture('animal-blank-location', 'Rosie');
    const { onSaveShow } = renderShows({ animals: [animal] });

    fireEvent.click(screen.getByRole('button', { name: 'Add Show' }));
    const dialog = screen.getByRole('dialog', { name: 'Add Show & Results' });
    const location = within(dialog).getByLabelText('Location / Fairgrounds *') as HTMLInputElement;
    expect(location.required).toBe(true);
    fireEvent.change(within(dialog).getByLabelText('Show Name *'), {
      target: { value: 'Heartland Classic' },
    });
    fireEvent.change(location, { target: { value: '   ' } });
    tickAnimalCheckbox('Rosie');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Show' }));

    const alert = await within(dialog).findByRole('alert');
    expect(alert.textContent).toContain('Add a show location to save.');
    expect(onSaveShow).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Add Show & Results' })).toBeTruthy();
  });

  it('marks the required show-form fields with an asterisk', () => {
    renderShows({ animals: [animalFixture('animal-labels', 'Rosie')] });
    fireEvent.click(screen.getByRole('button', { name: 'Add Show' }));
    const dialog = screen.getByRole('dialog', { name: 'Add Show & Results' });

    expect(within(dialog).getByText('Show Name *')).toBeTruthy();
    expect(within(dialog).getByText('Location / Fairgrounds *')).toBeTruthy();
    expect(within(dialog).getByText('Sanctioning Body *')).toBeTruthy();
    expect(within(dialog).getByText('Event Date *')).toBeTruthy();
    expect(within(dialog).getByText('Show String * (0 entered)')).toBeTruthy();
    expect(within(dialog).getByText('Entry Deadline')).toBeTruthy();
    expect(within(dialog).getByText('General Show Notes')).toBeTruthy();
  });

  it('keeps archived animals out of the active show string until archived stock is included', () => {
    const active = animalFixture('animal-active-show', 'Rosie');
    const archived: HerdAnimal = {
      ...animalFixture('animal-archived-show', 'Hazel'),
      status: 'Archived',
      archived: true,
    };
    renderShows({ animals: [active, archived] });
    fireEvent.click(screen.getByRole('button', { name: 'Add Show' }));
    const dialog = screen.getByRole('dialog', { name: 'Add Show & Results' });

    expect(within(dialog).getByText('Rosie')).toBeTruthy();
    expect(within(dialog).queryByText(/Hazel/)).toBeNull();
    const includeArchived = within(dialog).getByRole('checkbox', {
      name: /Include Sold \/ Deceased \/ Archived stock/,
    });
    fireEvent.click(includeArchived);
    expect(within(dialog).getByText(/Hazel/)).toBeTruthy();
  });

  it('warns when a withdrawal hold overlaps the show date and saves anyway on confirmation', async () => {
    const animal = animalFixture('animal-withdrawal', 'Hazel');
    const { onSaveShow } = renderShows({
      animals: [animal],
      careLogs: [withdrawLog(animal.id)],
    });

    fireEvent.click(screen.getByRole('button', { name: 'Add Show' }));
    const dialog = screen.getByRole('dialog', { name: 'Add Show & Results' });
    fireEvent.change(within(dialog).getByLabelText('Show Name *'), {
      target: { value: 'Fall Double Open' },
    });
    fireEvent.change(within(dialog).getByLabelText('Location / Fairgrounds *'), {
      target: { value: 'Anytown, ST' },
    });
    tickAnimalCheckbox('Hazel');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Show' }));

    const warning = await screen.findByRole('alert');
    expect(warning.textContent).toContain('Medication Withdrawal Overlaps Show Date');
    expect(warning.textContent).toContain('Baytril');
    expect(onSaveShow).not.toHaveBeenCalled();

    fireEvent.click(within(warning).getByRole('button', { name: 'Adjust Selection' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(onSaveShow).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Show' }));
    fireEvent.click(
      within(await screen.findByRole('alert')).getByRole('button', { name: 'Save Show Anyway' })
    );
    await waitFor(() => expect(onSaveShow).toHaveBeenCalledTimes(1));
    const savePortAnswer = onSaveShow.mock.results[0]?.value;
    await expect(savePortAnswer).resolves.toBe(true);
  });

  it('opens the stored show for editing with its results and saves a toggled award', async () => {
    const animal = animalFixture('animal-results', 'Willow');
    const storedShow = showFixture({
      id: 'show-results',
      name: 'Heartland Classic',
      enteredAnimalIds: [animal.id],
      results: [resultFixture(animal.id, { classPlacement: '1st Sr. Doe', awards: ['BOB'] })],
    });
    const { onSaveShow } = renderShows({ animals: [animal], shows: [storedShow] });

    fireEvent.click(screen.getByRole('button', { name: 'Results' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit Show & Results' });
    expect((within(dialog).getByLabelText('Show Name *') as HTMLInputElement).value).toBe(
      'Heartland Classic'
    );
    expect(
      (within(dialog).getByLabelText(`Class placement for ${animal.name}`) as HTMLInputElement)
        .value
    ).toBe('1st Sr. Doe');
    expect(within(dialog).getByRole('button', { name: 'BOB' }).getAttribute('aria-pressed')).toBe(
      'true'
    );

    fireEvent.click(within(dialog).getByRole('button', { name: 'BOS' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Show & Results' }));

    await waitFor(() => expect(onSaveShow).toHaveBeenCalledTimes(1));
    const savePortAnswer = onSaveShow.mock.results[0]?.value;
    await expect(savePortAnswer).resolves.toBe(true);
    const payload = onSaveShow.mock.calls[0][0] as {
      id?: string;
      results?: ShowAnimalResult[];
    };
    expect(payload.id).toBe('show-results');
    expect(payload.results?.[0].awards).toEqual(['BOB', 'BOS']);
    expect(payload.results?.[0].classPlacement).toBe('1st Sr. Doe');
  });
});

const ELEG_DATA_URL = 'data:image/png;base64,eleg';

function optimizedFixture(fileName: string) {
  return {
    originalFileName: fileName,
    mimeType: 'image/png',
    width: 640,
    height: 480,
    originalBytes: 2048,
    storedBytes: 1024,
    savingsPercent: 50,
    thumbnailDataUrl: ELEG_DATA_URL,
    dataUrl: ELEG_DATA_URL,
  };
}

function installOptimizer(
  impl: ImageOptimizerPort['optimizeImageFile']
): Mock<ImageOptimizerPort['optimizeImageFile']> {
  const spy = vi.fn(impl);
  setImageOptimizerPort({
    optimizeImageFile: spy as unknown as ImageOptimizerPort['optimizeImageFile'],
    optimizeStagedImporterPhotos:
      vi.fn() as unknown as ImageOptimizerPort['optimizeStagedImporterPhotos'],
  });
  return spy;
}

function certificateFiles(count: number): File[] {
  return Array.from(
    { length: count },
    (_, index) => new File(['cert'], `cert-${index + 1}.png`, { type: 'image/png' })
  );
}

function openShowEditorFor(animalName: string): HTMLElement {
  fireEvent.click(screen.getByRole('button', { name: 'Add Show' }));
  const dialog = screen.getByRole('dialog', { name: 'Add Show & Results' });
  fireEvent.change(within(dialog).getByLabelText('Show Name *'), {
    target: { value: 'E-Leg Classic' },
  });
  fireEvent.change(within(dialog).getByLabelText('Location / Fairgrounds *'), {
    target: { value: 'Anytown, ST' },
  });
  tickAnimalCheckbox(animalName);
  return dialog;
}

function eLegFileInput(): HTMLInputElement {
  const input = document.querySelector('input[type="file"]');
  if (!input) throw new Error('No E-Leg file input rendered');
  return input as HTMLInputElement;
}

function attachCertificateFiles(files: File[]): void {
  fireEvent.change(eLegFileInput(), { target: { files } });
}

function vaultLabel(): string {
  return screen.getByText(/E-Leg Certificate Vault \(/).textContent ?? '';
}

describe('ShowsScreen E-Leg certificate vault', () => {
  const animal = animalFixture('animal-eleg', 'Juniper');

  it('attaches an optimized certificate, keeps its caption and saves it with the result', async () => {
    const optimize = installOptimizer(async () => optimizedFixture('optimized.png'));
    const { onSaveShow } = renderShows({ animals: [animal] });
    const dialog = openShowEditorFor('Juniper');

    attachCertificateFiles(certificateFiles(1));

    await waitFor(() => expect(vaultLabel()).toContain('(1/6)'));
    expect(optimize).toHaveBeenCalledTimes(1);
    expect(optimize.mock.calls[0][1]).toBe('balanced');
    expect(screen.getByAltText('optimized.png').getAttribute('src')).toBe(ELEG_DATA_URL);

    fireEvent.change(within(dialog).getByLabelText('Caption for optimized.png'), {
      target: { value: 'Sr. Doe e-leg' },
    });
    fireEvent.change(within(dialog).getByLabelText('Class placement for Juniper'), {
      target: { value: '1st Sr. Doe' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Show' }));

    await waitFor(() => expect(onSaveShow).toHaveBeenCalledTimes(1));
    const savePortAnswer = onSaveShow.mock.results[0]?.value;
    await expect(savePortAnswer).resolves.toBe(true);
    const payload = onSaveShow.mock.calls[0][0] as { results?: ShowAnimalResult[] };
    const attachment = payload.results?.[0].eLegAttachments[0];
    expect(attachment?.fileName).toBe('optimized.png');
    expect(attachment?.caption).toBe('Sr. Doe e-leg');
    expect(attachment?.storedBytes).toBe(1024);
  });

  it('filters a non-image certificate before the optimizer', async () => {
    const optimize = installOptimizer(async () => optimizedFixture('optimized.png'));
    renderShows({ animals: [animal] });
    openShowEditorFor('Juniper');

    attachCertificateFiles([new File(['notes'], 'notes.txt', { type: 'text/plain' })]);

    expect(
      await screen.findByText('Please choose a certificate image (JPG, PNG, or WebP).')
    ).toBeTruthy();
    expect(optimize).not.toHaveBeenCalled();
  });

  it('stops the selection at the six-certificate cap and says why', async () => {
    const optimize = installOptimizer(async () => optimizedFixture('optimized.png'));
    renderShows({ animals: [animal] });
    openShowEditorFor('Juniper');

    attachCertificateFiles(certificateFiles(7));

    await waitFor(() => expect(vaultLabel()).toContain('(6/6)'));
    expect(optimize).toHaveBeenCalledTimes(6);
    expect(eLegFileInput().disabled).toBe(true);

    attachCertificateFiles(certificateFiles(1));
    expect(screen.getByRole('alert').textContent).toContain(
      'Maximum 6 e-leg certificates per animal per show reached.'
    );
    expect(optimize).toHaveBeenCalledTimes(6);
  });

  it('reports an optimizer failure, attaches nothing and clears the busy state', async () => {
    installOptimizer(async () => {
      throw new Error('Canvas unavailable');
    });
    renderShows({ animals: [animal] });
    openShowEditorFor('Juniper');

    attachCertificateFiles(certificateFiles(1));

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('Photo could not be prepared on this browser. Try a smaller JPG/PNG.')
    );
    expect(vaultLabel()).toContain('(0/6)');
    expect(screen.getByText('Attach E-Leg Photo')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Save Show' }) as HTMLButtonElement).disabled).toBe(
      false
    );
  });

  it('holds the busy state across an in-flight upload instead of accepting a second one', async () => {
    let resolveUpload: (value: ReturnType<typeof optimizedFixture>) => void = () => undefined;
    installOptimizer(
      () =>
        new Promise((resolve) => {
          resolveUpload = resolve;
        }) as unknown as ReturnType<ImageOptimizerPort['optimizeImageFile']>
    );
    renderShows({ animals: [animal] });
    openShowEditorFor('Juniper');

    attachCertificateFiles(certificateFiles(1));

    await waitFor(() => expect(screen.getByText('Compressing...')).toBeTruthy());
    expect((screen.getByRole('button', { name: 'Save Show' }) as HTMLButtonElement).disabled).toBe(
      true
    );
    expect(eLegFileInput().disabled).toBe(true);

    resolveUpload(optimizedFixture('cert-1.png'));

    await waitFor(() => expect(vaultLabel()).toContain('(1/6)'));
    expect((screen.getByRole('button', { name: 'Save Show' }) as HTMLButtonElement).disabled).toBe(
      false
    );
  });
});

describe('ShowsScreen documents and hub door', () => {
  it('opens the entry form and fills in the exhibitor details', async () => {
    renderShows({ shows: baseData.shows });
    fireEvent.click(await screen.findByRole('button', { name: /Entry Form/ }));

    expect(
      await screen.findByRole('heading', { name: /Show Entry Form —/ })
    ).toBeTruthy();

    const documentKind = screen.getByLabelText('Document');
    fireEvent.change(documentKind, { target: { value: 'remark_cards' } });
    expect(
      await screen.findByRole('heading', { name: /Show Remark Cards —/ })
    ).toBeTruthy();
    expect(screen.getByLabelText('Card Layout')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Card Layout'), { target: { value: '1up' } });
    fireEvent.change(screen.getByLabelText('Division'), { target: { value: 'Youth' } });
    fireEvent.change(screen.getByLabelText('Exhibitor'), { target: { value: 'Ada Lovelace' } });
    expect((screen.getByLabelText('Exhibitor') as HTMLInputElement).value).toBe('Ada Lovelace');

    fireEvent.change(documentKind, { target: { value: 'entry_form' } });
    expect(await screen.findByRole('heading', { name: /Show Entry Form —/ })).toBeTruthy();

    const secretary = screen.getByLabelText('Secretary Email');
    fireEvent.change(secretary, { target: { value: 'secretary@example.org' } });
    expect((secretary as HTMLInputElement).value).toBe('secretary@example.org');

    fireEvent.click(screen.getAllByLabelText('Close preview')[0]);
    await waitFor(() => expect(screen.queryByRole('heading', { name: /Show Entry Form/ })).toBeNull());
  });

  it('returns to the hub when its back control is used', () => {
    const onBackToHub = vi.fn();
    render(
      <ShowsScreen
        shows={baseData.shows}
        animals={baseData.animals}
        careLogs={baseData.careLogs}
        speciesProfile={species}
        settings={snapshot.settings}
        herdById={baseData.herdById}
        today={todayDateIso()}
        onBackToHub={onBackToHub}
        onOpenAnimal={vi.fn()}
        onSaveShow={vi.fn()}
        onDeleteShow={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`Back to .* Hub`) }));
    expect(onBackToHub).toHaveBeenCalledTimes(1);
  });
});

describe('ShowsScreen deleting a show', () => {
  it('refuses to delete a show that holds results and names what would be lost', () => {
    const animal = animalFixture('animal-delete-loss', 'Rosie');
    const storedShow = showFixture({
      id: 'show-delete-loss',
      name: 'Heartland Fall Classic',
      enteredAnimalIds: [animal.id],
      results: [
        resultFixture(animal.id, {
          classPlacement: '1st Sr. Doe of 6',
          awards: ['BOB'],
          judgeName: 'M. Rivera',
          judgeNotes: 'Nice crown',
          legsEarned: 1,
          eLegAttachments: [
            {
              id: 'att-delete-loss',
              fileName: 'cert.png',
              mimeType: 'image/png',
              width: 10,
              height: 10,
              storedBytes: 120,
              thumbnailDataUrl: ELEG_DATA_URL,
              dataUrl: ELEG_DATA_URL,
              addedAtIso: timestamps.createdAt,
            },
          ],
        }),
      ],
    });
    const { onDeleteShow } = renderShows({ animals: [animal], shows: [storedShow] });

    const removeButton = screen.getByRole('button', { name: 'Remove Heartland Fall Classic' });
    expect(removeButton.textContent).toContain('Remove');
    fireEvent.click(removeButton);

    expect(onDeleteShow).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toBe(
      'Deleting Heartland Fall Classic would lose 1 placement, 1 award, 1 judge, 1 judge note, 1 leg and 1 certificate; keep the show instead.'
    );
  });

  it('removes a show with no results in one press', () => {
    const storedShow = showFixture({ id: 'show-delete-empty', name: 'County Fair Empty' });
    const { onDeleteShow } = renderShows({ shows: [storedShow] });

    expect(
      screen.getByText('No animals are entered in this show yet. Press Results to add them.')
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove County Fair Empty' }));

    expect(onDeleteShow).toHaveBeenCalledWith('show-delete-empty');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('moves focus to Add Show after a show is removed', () => {
    const storedShow = showFixture({ id: 'show-delete-focus', name: 'County Fair Empty' });
    const { onDeleteShow } = renderShows({ shows: [storedShow] });

    const removeButton = screen.getByRole('button', { name: 'Remove County Fair Empty' });
    removeButton.focus();
    fireEvent.click(removeButton);

    expect(onDeleteShow).toHaveBeenCalledWith('show-delete-focus');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Add Show' }));
  });
});

describe('ShowsScreen document preview over the show editor', () => {
  it('paints the entry form preview above the show editor and closes only the preview on Escape', async () => {
    const animal = animalFixture('animal-preview-layer', 'Rosie');
    renderShows({ animals: [animal] });
    fireEvent.click(screen.getByRole('button', { name: 'Add Show' }));
    const editor = screen.getByRole('dialog', { name: 'Add Show & Results' });
    fireEvent.change(within(editor).getByLabelText('Show Name *'), {
      target: { value: 'Layer Classic' },
    });
    fireEvent.change(within(editor).getByLabelText('Location / Fairgrounds *'), {
      target: { value: 'Anytown, ST' },
    });
    tickAnimalCheckbox('Rosie');
    fireEvent.click(within(editor).getByRole('button', { name: 'Entry Form' }));
    const preview = await screen.findByRole('dialog', { name: /Show Entry Form — Layer Classic/ });

    expect(editor.compareDocumentPosition(preview) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(preview.closest('[inert]')).toBeNull();

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /Show Entry Form/ })).toBeNull());
    expect(screen.getByRole('dialog', { name: 'Add Show & Results' })).toBeTruthy();
  });
});

describe('ShowsScreen preview field widths', () => {
  it('keeps the Secretary Email and Fee / Animal placeholders inside their fields', async () => {
    renderShows({ shows: baseData.shows });
    fireEvent.click(screen.getAllByRole('button', { name: /Entry Form/ })[0]);

    const secretary = (await screen.findByLabelText('Secretary Email')) as HTMLInputElement;
    const fee = screen.getByLabelText('Fee / Animal ($)') as HTMLInputElement;
    expect(secretary.className).toContain('w-44');
    expect(fee.className).toContain('w-24');
  });
});

describe('ShowsScreen future show dates', () => {
  it('refuses to save results for a show dated after today and says so beside the date', async () => {
    const animal = animalFixture('animal-future-show', 'Rosie');
    const { onSaveShow } = renderShows({ animals: [animal] });

    fireEvent.click(screen.getByRole('button', { name: 'Add Show' }));
    const dialog = screen.getByRole('dialog', { name: 'Add Show & Results' });
    fireEvent.change(within(dialog).getByLabelText('Show Name *'), {
      target: { value: 'Future Classic' },
    });
    fireEvent.change(within(dialog).getByLabelText('Location / Fairgrounds *'), {
      target: { value: 'Anytown, ST' },
    });
    fireEvent.change(within(dialog).getByLabelText('Event Date *'), {
      target: { value: addDaysIso(todayDateIso(), 5) },
    });
    tickAnimalCheckbox('Rosie');
    fireEvent.click(within(dialog).getByRole('button', { name: 'BOB' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Show' }));

    const alert = await within(dialog).findByRole('alert');
    expect(alert.textContent).toBe('Results cannot be saved for a show dated after today.');
    expect(onSaveShow).not.toHaveBeenCalled();
  });

  it('still saves an upcoming show with no results', async () => {
    const animal = animalFixture('animal-upcoming-show', 'Rosie');
    const { onSaveShow } = renderShows({ animals: [animal] });

    fireEvent.click(screen.getByRole('button', { name: 'Add Show' }));
    const dialog = screen.getByRole('dialog', { name: 'Add Show & Results' });
    fireEvent.change(within(dialog).getByLabelText('Show Name *'), {
      target: { value: 'Spring Preview' },
    });
    fireEvent.change(within(dialog).getByLabelText('Location / Fairgrounds *'), {
      target: { value: 'Anytown, ST' },
    });
    fireEvent.change(within(dialog).getByLabelText('Event Date *'), {
      target: { value: addDaysIso(todayDateIso(), 30) },
    });
    tickAnimalCheckbox('Rosie');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Show' }));

    await waitFor(() => expect(onSaveShow).toHaveBeenCalledTimes(1));
    const savePortAnswer = onSaveShow.mock.results[0]?.value;
    await expect(savePortAnswer).resolves.toBe(true);
  });
});

describe('ShowsScreen show hold, mileage and Show-Table Mode', () => {
  it('validates and saves a show hold, then labels the status with the animal', () => {
    const animal = animalFixture('animal-hold', 'Rosie');
    const show = showFixture({ id: 'show-hold', name: 'Spring Classic' });
    renderShows({ animals: [animal], shows: [show] });

    fireEvent.click(screen.getByRole('button', { name: 'Set Show Hold' }));
    expect(screen.getByText('Choose an animal for the show hold.')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Animal'), { target: { value: animal.id } });
    fireEvent.click(screen.getByRole('button', { name: 'Set Show Hold' }));
    expect(screen.getByText('Type a show name for the show hold.')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Show name'), { target: { value: 'Spring Classic' } });
    fireEvent.click(screen.getByRole('button', { name: 'Set Show Hold' }));
    expect(screen.getByText('Choose a show date for the show hold.')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Show date'), { target: { value: '2026-04-12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Set Show Hold' }));
    expect(
      screen.getByText(/Show hold set for Rosie: Spring Classic on 04\/12\./)
    ).toBeTruthy();
  });

  it('builds a mileage draft for the selected show and asks for one when none is selected', () => {
    const show = showFixture({
      id: 'show-mileage',
      name: 'Heartland Classic',
      location: 'Anytown, ST',
      eventDateIso: '2026-04-12',
    });
    renderShows({ shows: [show] });

    fireEvent.click(screen.getByRole('button', { name: 'Log Mileage for This Show' }));
    expect(screen.getByText(/Mileage draft ready for Heartland Classic: Anytown, ST on 2026-04-12/)).toBeTruthy();

    fireEvent.change(document.getElementById('shows-log-mileage-select') as HTMLElement, {
      target: { value: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Log Mileage for This Show' }));
    expect(screen.getByText('Choose a show to log mileage for.')).toBeTruthy();
  });

  it('opens Show-Table Mode, marks a placement, reports a failed save and closes on Escape', async () => {
    const animal = animalFixture('animal-table', 'Rosie');
    const placed = showFixture({
      id: 'show-table',
      name: 'Heartland Classic',
      enteredAnimalIds: [animal.id],
    });
    const onSaveShow = vi
      .fn<ShowsScreenProps['onSaveShow']>()
      .mockResolvedValueOnce(true)
      .mockRejectedValueOnce(new Error('disk full'));
    renderShows({ animals: [animal], shows: [placed], onSaveShow });

    expect(
      screen.getByText(/The app counts only what is on record in the herd/).textContent
    ).toContain('ARBA rules for GC, 6/8 and leg eligibility');
    expect(
      screen.getAllByRole('button').filter((button) => (button as HTMLButtonElement).disabled)
    ).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Show-Table Mode' }));
    expect(screen.getByText('Show-Table Mode is on.')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Rosie' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '1st' }));
    await waitFor(() => expect(onSaveShow).toHaveBeenCalledTimes(1));
    expect(screen.getByText('Rosie: 1st place marked ✓')).toBeTruthy();
    const payload = onSaveShow.mock.calls[0][0] as { results?: ShowAnimalResult[] };
    expect(payload.results?.[0].classPlacement).toBe('1st');

    fireEvent.click(screen.getByRole('button', { name: 'BOB' }));
    await waitFor(() => expect(screen.getByText('Could not save that change. Try again.')).toBeTruthy());

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByText('Show-Table Mode closed.')).toBeTruthy();
  });

  it('explains the empty Show-Table states and exposes the E-Legs shortcut', () => {
    const onOpenELegs = vi.fn();
    render(
      <ShowsScreen
        shows={[]}
        animals={baseData.animals}
        careLogs={[]}
        speciesProfile={species}
        settings={snapshot.settings}
        herdById={baseData.herdById}
        today={todayDateIso()}
        onBackToHub={vi.fn()}
        onOpenAnimal={vi.fn()}
        onOpenELegs={onOpenELegs}
        onSaveShow={vi.fn()}
        onDeleteShow={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open E-Legs' }));
    expect(onOpenELegs).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Show-Table Mode' }));
    expect(screen.getByText('Choose a show to see its entered animals.')).toBeTruthy();

    cleanup();
    const emptyShow = showFixture({ id: 'show-empty-table', name: 'County Fair Empty' });
    renderShows({ shows: [emptyShow] });
    fireEvent.click(screen.getByRole('button', { name: 'Show-Table Mode' }));
    expect(
      screen.getByText('No animals are entered in County Fair Empty yet. Press Results to add them.')
    ).toBeTruthy();
  });
});
