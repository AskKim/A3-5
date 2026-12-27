// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The E-Legs screen shows each animal's legs as the highest of the imported
 * count, show legs and logged legs; it lists judges and certificate numbers; logging a leg writes one
 * `Show / Leg` care entry; a certificate photo is stored on its show's result; and the module switch
 * hides the certificate viewing and adding controls.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/components/__tests__/eLegsScreen.render.test.tsx` — the `e-legs` screen's own suite. Fixtures
 * come from the shared sample snapshot, as `showsScreen.render.test.tsx` does, so the leg maths under
 * test is `computeAnimalShowSummary`'s own.
 */

import { cleanup, configure, fireEvent, render, screen, waitFor } from '@testing-library/react';

// R10: the certificate photo path awaits the image optimizer; give async queries room under load.
configure({ asyncUtilTimeout: 5000 });
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ELegsScreen, type ELegsScreenProps } from '../ELegsScreen';
import { setSandboxModuleOverride } from '../../app/moduleHiderIds';
import type { CareLog, ShowAnimalResult, ShowEvent } from '../../domain/models';
import { todayDateIso } from '../../domain/models';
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

function animalFixture(id: string, name: string, legsCount = 0): HerdAnimal {
  return {
    ...baseData.animals[0],
    id,
    name,
    legsCount,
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

function legLogFixture(animalId: string): CareLog {
  return {
    id: `care-leg-${animalId}`,
    species: species.name,
    animalId,
    dateIso: '2026-11-01',
    type: 'Show / Leg',
    title: 'Show leg',
    weightGrams: 0,
    showLegEarned: true,
    notes: '',
    ...timestamps,
  };
}

const PNG_1X1 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

function fakeOptimizer(): ImageOptimizerPort {
  return {
    optimizeImageFile: vi.fn(async (file: File) => ({
      originalFileName: file.name,
      mimeType: 'image/webp',
      width: 40,
      height: 40,
      storedBytes: 1200,
      thumbnailDataUrl: PNG_1X1,
      dataUrl: PNG_1X1,
    })),
    optimizeStagedImporterPhotos: vi.fn(async () => []),
  } as unknown as ImageOptimizerPort;
}

function renderELegs(options?: {
  animals?: HerdAnimal[];
  shows?: ShowEvent[];
  careLogs?: CareLog[];
}) {
  const animals = options?.animals ?? baseData.animals;
  const shows = options?.shows ?? [];
  const careLogs = options?.careLogs ?? [];
  const onSaveShow = vi.fn<ELegsScreenProps['onSaveShow']>(async () => true);
  const onLogCareEntry = vi.fn<ELegsScreenProps['onLogCareEntry']>(async () => true);
  const onOpenAnimal = vi.fn();
  const propsFor = (nextCareLogs: CareLog[]) => (
    <ELegsScreen
      animals={animals}
      shows={shows}
      careLogs={nextCareLogs}
      speciesProfile={species}
      settings={snapshot.settings}
      today={todayDateIso()}
      onBackToHub={vi.fn()}
      onOpenAnimal={onOpenAnimal}
      onSaveShow={onSaveShow}
      onLogCareEntry={onLogCareEntry}
    />
  );
  const view = render(propsFor(careLogs));
  return {
    onSaveShow,
    onLogCareEntry,
    onOpenAnimal,
    rerenderWithCareLogs: (nextCareLogs: CareLog[]) => view.rerender(propsFor(nextCareLogs)),
  };
}

afterEach(() => {
  cleanup();
  setSandboxModuleOverride('e-legs', null);
  resetImageOptimizerPort();
  vi.clearAllMocks();
});

describe('ELegsScreen leg ledger', () => {
  it('shows the effective legs as the highest of imported, show and care-log legs', () => {
    const animal = animalFixture('animal-legs-imported', 'Hazel', 2);
    renderELegs({
      animals: [animal],
      shows: [
        showFixture({
          id: 'show-legs-one',
          name: 'Spring Show',
          enteredAnimalIds: [animal.id],
          results: [resultFixture(animal.id, { legsEarned: 1 })],
        }),
      ],
      careLogs: [legLogFixture(animal.id), legLogFixture(animal.id)],
    });

    expect(screen.getByRole('heading', { name: `E-Legs — ${species.name}` })).toBeTruthy();
    expect(screen.getByText('2 legs')).toBeTruthy();
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('2');
  });

  it('lists the judges who gave legs and the certificate numbers', () => {
    const animal = animalFixture('animal-legs-names', 'Juniper');
    renderELegs({
      animals: [animal],
      shows: [
        showFixture({
          id: 'show-legs-named',
          name: 'County Fair',
          enteredAnimalIds: [animal.id],
          results: [
            resultFixture(animal.id, {
              legsEarned: 1,
              judgeName: 'Pat Rivera',
              legCertificateNumber: 'LC-4412',
            }),
          ],
        }),
      ],
    });

    expect(screen.getByText(/Judges: Pat Rivera/)).toBeTruthy();
    expect(screen.getByText(/Certificates: #LC-4412/)).toBeTruthy();
  });

  it('logs one Show / Leg care entry with the leg flag, and never rewrites Animal.legsCount', async () => {
    const animal = animalFixture('animal-legs-log', 'Clover', 1);
    const { onLogCareEntry } = renderELegs({ animals: [animal] });

    fireEvent.click(screen.getByRole('button', { name: 'Log a leg' }));
    fireEvent.change(screen.getByLabelText(/Judge, club or certificate number/), {
      target: { value: 'Judge Ann Lee' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save leg' }));

    await waitFor(() => expect(onLogCareEntry).toHaveBeenCalledTimes(1));
    const draft = onLogCareEntry.mock.calls[0][0];
    expect(draft).toMatchObject({
      species: species.name,
      animalId: animal.id,
      type: 'Show / Leg',
      showLegEarned: true,
      weightGrams: 0,
      notes: '',
    });
    expect(draft).not.toHaveProperty('legsCount');
  });

  it('shows the typed judge and certificate number on the row after saving a leg, with no care-log note', async () => {
    const animal = animalFixture('animal-legs-typed', 'Copper Creek Red Baron', 3);
    const { onLogCareEntry, rerenderWithCareLogs } = renderELegs({
      animals: [animal],
      shows: [],
      careLogs: [],
    });

    fireEvent.click(screen.getByRole('button', { name: 'Log a leg' }));
    fireEvent.change(screen.getByLabelText(/Judge, club or certificate number/), {
      target: { value: 'E-48219 Judge Rivera' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save leg' }));

    await waitFor(() => expect(onLogCareEntry).toHaveBeenCalledTimes(1));
    const draft = onLogCareEntry.mock.calls[0][0];
    expect(draft.notes).toBe('');
    expect(draft.title).toBe('E-48219 Judge Rivera');

    rerenderWithCareLogs([
      { ...draft, id: 'care-typed-leg', createdAt: timestamps.createdAt, updatedAt: timestamps.updatedAt },
    ]);
    expect(screen.getByText(/Judges: Judge Rivera/)).toBeTruthy();
    expect(screen.getByText(/Certificates: #E-48219/)).toBeTruthy();
  });

  it('stores a certificate photo on its show result and nothing on the animal', async () => {
    setImageOptimizerPort(fakeOptimizer());
    // `e-legs` ships `hidden` until the module-wiring row switches it on, so the browser-local
    // sandbox override is the sanctioned way to turn it on for this test (same switch the Hide
    // Module Helper page uses).
    setSandboxModuleOverride('e-legs', 'active');
    const animal = animalFixture('animal-legs-cert', 'Pip');
    const show = showFixture({
      id: 'show-legs-cert',
      name: 'State Show',
      enteredAnimalIds: [animal.id],
    });
    const { onSaveShow } = renderELegs({ animals: [animal], shows: [show] });

    fireEvent.click(screen.getByRole('button', { name: 'Add certificate' }));
    await waitFor(() =>
      expect(screen.getByRole('region', { name: 'Add an E-Leg certificate' })).toBeTruthy()
    );
    const file = new File(['cert'], 'cert.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText('Certificate photos'), { target: { files: [file] } });
    await screen.findByRole('button', { name: 'Remove' });

    fireEvent.click(screen.getByRole('button', { name: 'Save certificate' }));
    await waitFor(() => expect(onSaveShow).toHaveBeenCalledTimes(1));

    const draft = onSaveShow.mock.calls[0][0];
    expect(draft.id).toBe(show.id);
    expect(draft.enteredAnimalIds).toEqual([animal.id]);
    const result = draft.results?.[0];
    expect(result?.animalId).toBe(animal.id);
    expect(result?.legsEarned).toBe(0);
    expect(result?.eLegAttachments).toHaveLength(1);
    expect(result?.eLegAttachments[0].fileName).toBe('cert.png');
  });

  it('filters a non-image certificate before the optimizer', async () => {
    const optimizer = fakeOptimizer();
    setImageOptimizerPort(optimizer);
    setSandboxModuleOverride('e-legs', 'active');
    const animal = animalFixture('animal-legs-bad-file', 'Pip');
    const show = showFixture({ id: 'show-legs-bad-file', name: 'State Show', enteredAnimalIds: [animal.id] });
    renderELegs({ animals: [animal], shows: [show] });
    fireEvent.click(screen.getByRole('button', { name: 'Add certificate' }));
    await waitFor(() =>
      expect(screen.getByRole('region', { name: 'Add an E-Leg certificate' })).toBeTruthy()
    );
    fireEvent.change(screen.getByLabelText('Certificate photos'), {
      target: { files: [new File(['notes'], 'notes.txt', { type: 'text/plain' })] },
    });
    expect(
      await screen.findByText('Please choose a certificate image (JPG, PNG, or WebP).')
    ).toBeTruthy();
    expect(optimizer.optimizeImageFile).not.toHaveBeenCalled();
  });

  it('opens a stored certificate in the viewer', () => {
    const animal = animalFixture('animal-legs-view', 'Wren');
    renderELegs({
      animals: [animal],
      shows: [
        showFixture({
          id: 'show-legs-view',
          name: 'Autumn Show',
          enteredAnimalIds: [animal.id],
          results: [
            resultFixture(animal.id, {
              legsEarned: 1,
              eLegAttachments: [
                {
                  id: 'att-1',
                  fileName: 'cert.webp',
                  mimeType: 'image/webp',
                  width: 10,
                  height: 10,
                  storedBytes: 900,
                  thumbnailDataUrl: PNG_1X1,
                  dataUrl: PNG_1X1,
                  addedAtIso: '2026-12-01T00:00:00.000Z',
                },
              ],
            }),
          ],
        }),
      ],
    });

    // DEFECT "NO ALT": the certificate thumbnail was the one image in the app with no alt text.
    expect(
      screen.getByAltText('Wren E-Leg certificate, Autumn Show')
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'View E-Leg certificate for Wren at Autumn Show',
      })
    );
    const dialog = screen.getByRole('dialog', { name: 'Wren — Autumn Show' });
    expect(dialog.className).toContain('cert-lb');
    const title = dialog.querySelector('div.text-base.font-semibold');
    expect(title?.className).not.toContain('truncate');
    expect(title?.className).toContain('break-words');
    const header = dialog.querySelector('.flex.items-center.justify-between');
    expect(header?.className).toContain('flex-wrap');
    const close = screen.getByLabelText('Close certificate preview');
    expect(close.className).toContain('min-h-[44px]');
    expect(close.className).toContain('min-w-[44px]');
    expect(dialog.querySelector('img')?.className).toContain('max-w-full');
  });

  it('opens the animal it belongs to', () => {
    const animal = animalFixture('animal-legs-open', 'Bramble');
    const { onOpenAnimal } = renderELegs({ animals: [animal] });

    fireEvent.click(screen.getByRole('button', { name: 'Bramble' }));
    expect(onOpenAnimal).toHaveBeenCalledWith(animal.id);
  });

  it('says so when the species has no animals yet', () => {
    renderELegs({ animals: [] });
    expect(screen.getByText(new RegExp(`No animals yet for ${species.name}`))).toBeTruthy();
  });

  it('offers only shows the animal is entered in when adding a certificate', async () => {
    setImageOptimizerPort(fakeOptimizer());
    setSandboxModuleOverride('e-legs', 'active');
    const animal = animalFixture('animal-cert-entered', 'Pip');
    const enteredShow = showFixture({
      id: 'show-entered',
      name: 'Entered Show',
      enteredAnimalIds: [animal.id],
    });
    const otherShow = showFixture({
      id: 'show-other',
      name: 'Other Show',
      enteredAnimalIds: ['someone-else'],
    });
    const { onSaveShow } = renderELegs({ animals: [animal], shows: [enteredShow, otherShow] });

    fireEvent.click(screen.getByRole('button', { name: 'Add certificate' }));
    const select = screen.getByLabelText('Show') as HTMLSelectElement;
    expect(Array.from(select.querySelectorAll('option')).map((option) => option.value)).toEqual([
      'show-entered',
    ]);

    fireEvent.change(screen.getByLabelText('Certificate photos'), {
      target: { files: [new File(['cert'], 'cert.png', { type: 'image/png' })] },
    });
    await screen.findByRole('button', { name: 'Remove' });
    fireEvent.click(screen.getByRole('button', { name: 'Save certificate' }));

    await waitFor(() => expect(onSaveShow).toHaveBeenCalledTimes(1));
    const draft = onSaveShow.mock.calls[0][0];
    expect(draft.id).toBe('show-entered');
    expect(draft.enteredAnimalIds).toEqual([animal.id]);
  });

  it('brings the Add certificate panel into view, focuses its first field, and returns to the row after saving', async () => {
    const originalScrollIntoView = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      'scrollIntoView'
    );
    const scrollIntoView = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: scrollIntoView,
    });
    try {
      setImageOptimizerPort(fakeOptimizer());
      setSandboxModuleOverride('e-legs', 'active');
      const animal = animalFixture('animal-cert-view', 'Pip');
      const show = showFixture({
        id: 'show-cert-view',
        name: 'State Show',
        enteredAnimalIds: [animal.id],
      });
      const { onSaveShow } = renderELegs({ animals: [animal], shows: [show] });

      const addButton = screen.getByRole('button', { name: 'Add certificate' }) as HTMLButtonElement;
      fireEvent.click(addButton);
      const panel = await screen.findByRole('region', { name: 'Add an E-Leg certificate' });
      const showSelect = screen.getByLabelText('Show') as HTMLSelectElement;
      await waitFor(() => expect(document.activeElement).toBe(showSelect));
      await waitFor(() => expect(scrollIntoView.mock.contexts).toContain(panel));

      fireEvent.change(screen.getByLabelText('Certificate photos'), {
        target: { files: [new File(['cert'], 'cert.png', { type: 'image/png' })] },
      });
      await screen.findByRole('button', { name: 'Remove' });
      fireEvent.click(screen.getByRole('button', { name: 'Save certificate' }));

      await waitFor(() => expect(onSaveShow).toHaveBeenCalledTimes(1));
      await waitFor(() =>
        expect(screen.queryByRole('region', { name: 'Add an E-Leg certificate' })).toBeNull()
      );
      await waitFor(() => expect(document.activeElement).toBe(addButton));
      await waitFor(() => expect(scrollIntoView.mock.contexts).toContain(addButton));
    } finally {
      if (originalScrollIntoView) {
        Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', originalScrollIntoView);
      } else {
        Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
      }
    }
  }, 15_000);

  it('does not let an animal in no show add a certificate', () => {
    setSandboxModuleOverride('e-legs', 'active');
    const animal = animalFixture('animal-cert-none', 'Pip');
    const otherShow = showFixture({
      id: 'show-other',
      name: 'Other Show',
      enteredAnimalIds: ['someone-else'],
    });
    renderELegs({ animals: [animal], shows: [otherShow] });

    const button = screen.getByRole('button', { name: 'Add certificate' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(
      screen.getByText(
        'No certificate is in the vault yet. Add a certificate after you enter this animal in a show.'
      )
    ).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Add an E-Leg certificate' })).toBeNull();
  });

  it('counts the header certificates to match the certificate numbers on the rows', () => {
    const animal = animalFixture('animal-cert-header', 'Ferris');
    renderELegs({
      animals: [animal],
      shows: [
        showFixture({
          id: 'show-cert-header',
          name: 'Autumn Show',
          enteredAnimalIds: [animal.id],
          results: [
            resultFixture(animal.id, {
              eLegAttachments: [
                {
                  id: 'att-header-1',
                  fileName: 'cert.webp',
                  mimeType: 'image/webp',
                  width: 10,
                  height: 10,
                  storedBytes: 900,
                  thumbnailDataUrl: PNG_1X1,
                  dataUrl: PNG_1X1,
                  addedAtIso: '2026-12-01T00:00:00.000Z',
                },
              ],
            }),
          ],
        }),
      ],
    });

    expect(screen.getByText(/Certificates: none yet/)).toBeTruthy();
    expect(
      screen.getByText(/1 animal · 0 at 3 legs or more · 0 certificates in the vault/)
    ).toBeTruthy();
  });

  it('keeps the certificate file input in its panel and gives the file input and Remove a 44 px hit area', async () => {
    setImageOptimizerPort(fakeOptimizer());
    setSandboxModuleOverride('e-legs', 'active');
    const animal = animalFixture('animal-cert-targets', 'Pip');
    const show = showFixture({
      id: 'show-cert-targets',
      name: 'State Show',
      enteredAnimalIds: [animal.id],
    });
    renderELegs({ animals: [animal], shows: [show] });

    fireEvent.click(screen.getByRole('button', { name: 'Add certificate' }));
    await screen.findByRole('region', { name: 'Add an E-Leg certificate' });
    const fileInput = screen.getByLabelText('Certificate photos');
    expect(fileInput.className).toContain('w-full');
    expect(fileInput.className).toContain('max-w-full');
    expect(fileInput.className).toContain('min-w-0');
    expect(fileInput.className).toContain('min-h-[44px]');
    expect(fileInput.className).toContain('sm:w-auto');

    fireEvent.change(fileInput, {
      target: { files: [new File(['cert'], 'cert.png', { type: 'image/png' })] },
    });
    const remove = await screen.findByRole('button', { name: 'Remove' });
    expect(remove.className).toContain('min-h-[44px]');
    expect(remove.className).toContain('min-w-[44px]');
  });

  it('tells the keeper the next step when the certificate vault is empty', () => {
    setSandboxModuleOverride('e-legs', 'active');
    const animal = animalFixture('animal-cert-empty', 'Pip');
    renderELegs({ animals: [animal] });

    expect(screen.getByText('No E-Leg certificates stored.')).toBeTruthy();
    expect(
      screen.getByText(
        'No certificate is in the vault yet. Add a certificate after you enter this animal in a show.'
      )
    ).toBeTruthy();
  });
});
