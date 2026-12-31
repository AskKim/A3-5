// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Additional ELegsScreen branches: date edits, failed leg saves, upload limits, existing-result
 * updates, save failures, removal of pending certificates and upload panel close.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const animal: ELegsScreenProps['animals'][number] = {
  ...baseData.animals[0],
  id: 'animal-path',
  name: 'Pip',
  legsCount: 0,
  cageLocation: '',
  tattoo: 'PIP',
  status: 'Active',
  archived: false,
  offloadedColdKey: undefined,
};

function show(overrides: Partial<ShowEvent> & Pick<ShowEvent, 'id' | 'name'>): ShowEvent {
  return {
    species: species.name,
    location: 'Fair',
    sanctioningBody: 'ARBA',
    eventDateIso: '2026-12-05',
    entryDeadlineIso: '',
    enteredAnimalIds: [animal.id],
    notes: '',
    ...timestamps,
    ...overrides,
  };
}

function fakeOptimizer(
  result?: Partial<Awaited<ReturnType<ImageOptimizerPort['optimizeImageFile']>>>
): ImageOptimizerPort {
  return {
    optimizeImageFile: vi.fn(async (file: File) => ({
      originalFileName: file.name,
      mimeType: 'image/webp',
      width: 40,
      height: 40,
      storedBytes: 1200,
      thumbnailDataUrl: PNG,
      dataUrl: PNG,
      ...result,
    })),
    optimizeStagedImporterPhotos: vi.fn(async () => []),
  } as unknown as ImageOptimizerPort;
}

function renderScreen(overrides: Partial<ELegsScreenProps> = {}) {
  const onSaveShow = overrides.onSaveShow ?? vi.fn<ELegsScreenProps['onSaveShow']>(async () => true);
  const onLogCareEntry =
    overrides.onLogCareEntry ?? vi.fn<ELegsScreenProps['onLogCareEntry']>(async () => false);
  const props: ELegsScreenProps = {
    animals: [animal],
    shows: [],
    careLogs: [],
    speciesProfile: species,
    settings: snapshot.settings,
    today: todayDateIso(),
    onBackToHub: vi.fn(),
    onOpenAnimal: vi.fn(),
    onSaveShow,
    onLogCareEntry,
    ...overrides,
  };
  const view = render(<ELegsScreen {...props} />);
  return { ...view, onSaveShow, onLogCareEntry, props };
}

afterEach(() => {
  cleanup();
  setSandboxModuleOverride('e-legs', null);
  resetImageOptimizerPort();
  vi.clearAllMocks();
});

describe('ELegsScreen branches', () => {
  it('edits the show date, cancels the form and reports a failed leg save', async () => {
    const harness = renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Log a leg' }));
    fireEvent.change(screen.getByLabelText(/Show date/), { target: { value: '2026-11-20' } });
    expect(screen.getByLabelText(/Show date/)).toHaveProperty('value', '2026-11-20');

    fireEvent.click(screen.getByRole('button', { name: 'Save leg' }));
    await waitFor(() =>
      expect(harness.onLogCareEntry).toHaveBeenCalledWith(
        expect.objectContaining({ dateIso: '2026-11-20' })
      )
    );
    fireEvent.click(screen.getByRole('button', { name: 'Log a leg' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: 'Save leg' })).toBeNull();
  });

  it('reports a missing date when today is blank and ignores blank cancel actions', async () => {
    renderScreen({ today: '' });
    fireEvent.click(screen.getByRole('button', { name: 'Log a leg' }));
    fireEvent.change(screen.getByLabelText(/Show date/), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save leg' }));
    expect(await screen.findByText('Pick the show date first.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  });

  it('handles empty file picks and save failure, then removes pending certificates', async () => {
    setSandboxModuleOverride('e-legs', 'active');
    setImageOptimizerPort(fakeOptimizer());
    const first = show({ id: 'show-1', name: 'First Show' });
    const second = show({ id: 'show-2', name: 'Second Show', eventDateIso: '2026-10-01' });
    const harness = renderScreen({
      shows: [first, second],
      onSaveShow: vi.fn<ELegsScreenProps['onSaveShow']>(async () => false),
    });

    fireEvent.click(screen.getByRole('button', { name: 'Add certificate' }));
    await screen.findByRole('region', { name: 'Add an E-Leg certificate' });
    const input = screen.getByLabelText('Certificate photos');
    fireEvent.change(input, { target: { files: [] } });
    fireEvent.change(screen.getByLabelText('Show'), { target: { value: 'show-2' } });
    expect((screen.getByLabelText('Show') as HTMLSelectElement).value).toBe('show-2');

    fireEvent.change(input, {
      target: { files: [new File(['a'], 'a.png', { type: 'image/png' })] },
    });
    await screen.findByRole('button', { name: 'Remove' });
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(screen.getByText(/slots? left for this animal at this show/).textContent).toMatch(/6/);

    fireEvent.change(input, {
      target: { files: [new File(['b'], 'b.png', { type: 'image/png' })] },
    });
    await screen.findByRole('button', { name: 'Remove' });
    fireEvent.click(screen.getByRole('button', { name: 'Save certificate' }));
    expect(await screen.findByText('The certificate was not saved. Try again.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('region', { name: 'Add an E-Leg certificate' })).toBeNull();
    expect(harness.onSaveShow).toHaveBeenCalled();
  });

  it('updates an existing show result and reports max certificate limits', async () => {
    setSandboxModuleOverride('e-legs', 'active');
    setImageOptimizerPort(fakeOptimizer());
    const existingResult: ShowAnimalResult = {
      animalId: animal.id,
      classPlacement: '1st',
      awards: [],
      judgeName: 'Judge',
      judgeNotes: '',
      legsEarned: 1,
      legCertificateNumber: 'E-1',
      eLegAttachments: Array.from({ length: 2 }, (_, index) => ({
        id: `att-${index}`,
        fileName: `cert-${index}.png`,
        mimeType: 'image/png',
        width: 1,
        height: 1,
        storedBytes: 10,
        thumbnailDataUrl: PNG,
        dataUrl: PNG,
        addedAtIso: timestamps.createdAt,
      })),
    };
    const target = show({
      id: 'show-full',
      name: 'Full Show',
      enteredAnimalIds: [],
      results: [existingResult],
    });
    const harness = renderScreen({ shows: [target] });
    // Entered only through a result, so the row can open the upload panel.
    expect(screen.getByRole('button', { name: 'Add certificate' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add certificate' }));
    await screen.findByRole('region', { name: 'Add an E-Leg certificate' });
    expect(screen.getByText(/slots? left for this animal at this show/).textContent).toMatch(/4/);
    fireEvent.change(screen.getByLabelText('Certificate photos'), {
      target: { files: [new File(['x'], 'x.png', { type: 'image/png' })] },
    });
    await screen.findByRole('button', { name: 'Remove' });
    fireEvent.click(screen.getByRole('button', { name: 'Save certificate' }));
    await waitFor(() => expect(harness.onSaveShow).toHaveBeenCalledTimes(1));
    const draft = vi.mocked(harness.onSaveShow).mock.calls[0][0];
    expect(draft.id).toBe('show-full');
    expect(draft.results?.[0].classPlacement).toBe('1st');
    expect(draft.results?.[0].eLegAttachments).toHaveLength(3);
  });

  it('handles optimizer errors and non-Error rejections with messages', async () => {
    setSandboxModuleOverride('e-legs', 'active');
    const target = show({ id: 'show-err', name: 'Error Show' });
    const optimizer = fakeOptimizer();
    vi.mocked(optimizer.optimizeImageFile).mockRejectedValueOnce('raw failure');
    setImageOptimizerPort(optimizer);
    renderScreen({ shows: [target] });
    fireEvent.click(screen.getByRole('button', { name: 'Add certificate' }));
    await screen.findByRole('region', { name: 'Add an E-Leg certificate' });
    fireEvent.change(screen.getByLabelText('Certificate photos'), {
      target: { files: [new File(['x'], 'x.png', { type: 'image/png' })] },
    });
    expect(
      await screen.findByText(
        'This photo could not be prepared on this browser. Choose a JPG or PNG photo, or try a smaller one.'
      )
    ).toBeTruthy();
  });

  it('orders judges and certificates from multiple care logs and shows', () => {
    const secondAnimal: ELegsScreenProps['animals'][number] = { ...animal, id: 'animal-two', name: 'Wren', legsCount: 1 };
    const careLogs: CareLog[] = [
      {
        id: 'l1',
        species: species.name,
        animalId: animal.id,
        dateIso: '2026-01-01',
        type: 'Show / Leg',
        title: 'Judge Rivera E-1',
        weightGrams: 0,
        showLegEarned: true,
        notes: '',
        ...timestamps,
      },
      {
        id: 'l2',
        species: species.name,
        animalId: animal.id,
        dateIso: '2026-01-02',
        type: 'Show / Leg',
        title: 'judge rivera E-2',
        weightGrams: 0,
        showLegEarned: true,
        notes: '',
        ...timestamps,
      },
    ];
    renderScreen({
      animals: [animal, secondAnimal],
      careLogs,
      shows: [
        show({ id: 's1', name: 'First', eventDateIso: '' }),
        show({
          id: 's2',
          name: 'Second',
          enteredAnimalIds: [],
          results: [
            {
              animalId: animal.id,
              classPlacement: '',
              awards: [],
              judgeName: 'Other Judge',
              judgeNotes: '',
              legsEarned: 0,
              legCertificateNumber: 'E-3',
              eLegAttachments: [
                {
                  id: 'v1',
                  fileName: 'cert.png',
                  mimeType: 'image/png',
                  width: 10,
                  height: 10,
                  storedBytes: 100,
                  thumbnailDataUrl: PNG,
                  dataUrl: PNG,
                  addedAtIso: timestamps.createdAt,
                },
              ],
            },
          ],
        }),
      ],
    });
    expect(screen.getByText(/Judges: Other Judge, Judge Rivera/)).toBeTruthy();
    expect(screen.getByText(/Certificates: #E-3, #E-1, #E-2/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /View E-Leg certificate for Pip at Second/ })).toBeTruthy();
  });
});
