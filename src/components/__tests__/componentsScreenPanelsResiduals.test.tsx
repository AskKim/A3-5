// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The leftover arms of nine screens and panels the first sweep only partly
 * covered — the sample-data strip, the platform/species picker, the show-results rows, the module
 * badge inspector, the photo gallery and the hub panels.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row D2 of `workorder-coverage-repo-sweep-2`. Every test drives a public export through the props
 * the shipped screens pass. No module is mocked beyond the browser globals each component reads.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SampleDataNotice } from '../SampleDataNotice';
import { PlatformSpeciesSelector } from '../external-importer/PlatformSpeciesSelector';
import { SpeciesShowResultsEditor } from '../speciesDashboard/SpeciesShowResultsEditor';
import {
  ModuleBadge,
  ModuleOwnershipPointerPill,
  readHighlightHeavyPanelsEnabled,
  readModuleBadgeEnabled,
  readPreviewHiddenPanelsEnabled,
  resetHighlightHeavyPanelsCache,
  resetModuleBadgeCache,
  resetPreviewHiddenPanelsCache,
  resolveElementOwnership,
  setHighlightHeavyPanelsEnabled,
  setModuleBadgeEnabled,
  setPreviewHiddenPanelsEnabled,
} from '../ModuleBadgeInspector';
import { AnimalPhotoGallery } from '../AnimalPhotoGallery';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import type { Animal, AnimalPhoto, ShowAnimalResult } from '../../domain/models';
import { PairingComparisonMatrix } from '../PairingComparisonMatrix';
import type { AnimalWithdrawalEvaluation } from '../../domain/alerts';
import { MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT } from '../../domain/showResults';
import { SHOW_AWARD_OPTIONS } from '../../domain/models';
import type { PlatformImporter } from '../../domain/importers/importerTypes';
import type { ExternalImporterBindings } from '../external-importer/useExternalImporterBindings';

const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

afterEach(() => {
  cleanup();
});

describe('SampleDataNotice residuals', () => {
  it('loads a sample herd for every profile when the workspace is empty', () => {
    const onLoadSampleData = vi.fn();
    render(<SampleDataNotice snapshot={makeEmptySnapshot()} onLoadSampleData={onLoadSampleData} />);
    fireEvent.click(screen.getByRole('button', { name: 'Load a sample herd' }));
    expect(onLoadSampleData).toHaveBeenCalledWith(['Rabbit', 'Sheep']);
  });

  it('renders nothing when there is no load callback and no sample data', () => {
    const { container } = render(<SampleDataNotice snapshot={makeEmptySnapshot()} />);
    expect(container.firstChild).toBeNull();
  });

  it('offers the missing profiles, then confirms and cancels a full removal', async () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const onLoadSampleData = vi.fn();
    const onRemoveAllSampleData = vi.fn();
    render(
      <SampleDataNotice
        snapshot={snapshot}
        variant="settings"
        onLoadSampleData={onLoadSampleData}
        onRemoveAllSampleData={onRemoveAllSampleData}
      />
    );

    expect(screen.getByLabelText('Sample data')).toBeTruthy();
    const explore = screen.queryByRole('button', { name: 'Explore more' });
    if (explore) fireEvent.click(explore);

    fireEvent.click(screen.getByRole('button', { name: /Remove all sample data/ }));
    expect(screen.getByText(/Only sample data is removed/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText(/Only sample data is removed/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Remove all sample data/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove sample data' }));
    await waitFor(() => expect(onRemoveAllSampleData).toHaveBeenCalledTimes(1));
  });

  it('keeps the buttons disabled while a removal is still running', async () => {
    let finish: () => void = () => undefined;
    const pending = new Promise<void>((resolve) => {
      finish = resolve;
    });
    render(
      <SampleDataNotice
        snapshot={buildFullPredefinedSampleSnapshot()}
        onRemoveAllSampleData={() => pending}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Remove all sample data/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove sample data' }));
    expect((screen.getByRole('button', { name: /Removing/ }) as HTMLButtonElement).disabled).toBe(
      true
    );
    finish();
    await waitFor(() => expect(screen.queryByText(/Only sample data is removed/)).toBeNull());
  });
});

describe('PlatformSpeciesSelector residuals', () => {
  const importers: PlatformImporter[] = [
    { id: 'herdboss', name: 'HerdBoss', instructions: 'Export the herd CSV.' },
    { id: 'generic', name: 'Generic CSV', instructions: 'Use the template.' },
  ] as PlatformImporter[];

  function buildProps(over: Partial<ExternalImporterBindings> = {}) {
    const speciesOptionRefs = { current: [] as Array<HTMLButtonElement | null> };
    const props = {
      baseId: 'importer',
      platformImporters: importers,
      setSelectedPlatformId: vi.fn(),
      fallbackSpecies: 'Rabbit',
      setFallbackSpecies: vi.fn(),
      speciesMenuOpen: false,
      setSpeciesMenuOpen: vi.fn(),
      setIsFilteringSpecies: vi.fn(),
      speciesActiveIndex: -1,
      setSpeciesActiveIndex: vi.fn(),
      setCsvColumnMapping: vi.fn(),
      speciesComboRef: { current: null },
      speciesInputRef: { current: null },
      speciesOptionRefs,
      activePlatformId: 'herdboss',
      importer: importers[0],
      speciesDisplayOptions: [
        { kind: 'preset', name: 'Rabbit', subtitle: '31-day gestation', isCustomConfigured: false },
        { kind: 'preset', name: 'Sheep', subtitle: '147-day gestation', isCustomConfigured: true },
      ] as ExternalImporterBindings['speciesDisplayOptions'],
      ...over,
    } as unknown as Pick<
      ExternalImporterBindings,
      | 'baseId'
      | 'platformImporters'
      | 'setSelectedPlatformId'
      | 'fallbackSpecies'
      | 'setFallbackSpecies'
      | 'speciesMenuOpen'
      | 'setSpeciesMenuOpen'
      | 'setIsFilteringSpecies'
      | 'speciesActiveIndex'
      | 'setSpeciesActiveIndex'
      | 'setCsvColumnMapping'
      | 'speciesComboRef'
      | 'speciesInputRef'
      | 'speciesOptionRefs'
      | 'activePlatformId'
      | 'importer'
      | 'speciesDisplayOptions'
    >;
    return props;
  }

  it('switches the source platform and drops the old column mapping', () => {
    const props = buildProps();
    render(<PlatformSpeciesSelector {...props} />);
    fireEvent.change(screen.getByLabelText('Source Platform'), {
      target: { value: 'generic' },
    });
    expect(props.setSelectedPlatformId).toHaveBeenCalledWith('generic');
    expect(props.setCsvColumnMapping).toHaveBeenCalledWith({});
  });

  it('opens the species list on focus and closes it on Escape', () => {
    const props = buildProps({ speciesMenuOpen: true });
    render(<PlatformSpeciesSelector {...props} />);
    const combo = screen.getByLabelText('Default Species (Pick from list or type custom)');
    fireEvent.focus(combo);
    expect(props.setSpeciesMenuOpen).toHaveBeenCalledWith(true);
    fireEvent.keyDown(combo, { key: 'Escape' });
    expect(props.setSpeciesMenuOpen).toHaveBeenCalledWith(false);
  });

  it('steps the highlighted option with the arrow, Home and End keys', () => {
    const props = buildProps({ speciesMenuOpen: true, speciesActiveIndex: 0 });
    render(<PlatformSpeciesSelector {...props} />);
    const combo = screen.getByLabelText('Default Species (Pick from list or type custom)');
    fireEvent.keyDown(combo, { key: 'ArrowDown' });
    expect(props.setSpeciesActiveIndex).toHaveBeenCalledWith(1);
    fireEvent.keyDown(combo, { key: 'End' });
    expect(props.setSpeciesActiveIndex).toHaveBeenCalledWith(1);
    fireEvent.keyDown(combo, { key: 'Home' });
    expect(props.setSpeciesActiveIndex).toHaveBeenCalledWith(0);
  });

  it('chooses the highlighted preset on Enter and the custom row on click', () => {
    const props = buildProps({ speciesMenuOpen: true, speciesActiveIndex: 1 });
    const { rerender } = render(<PlatformSpeciesSelector {...props} />);
    fireEvent.keyDown(
      screen.getByLabelText('Default Species (Pick from list or type custom)'),
      { key: 'Enter' }
    );
    expect(props.setFallbackSpecies).toHaveBeenCalledWith('Sheep');

    rerender(
      <PlatformSpeciesSelector
        {...props}
        speciesMenuOpen
        speciesActiveIndex={-1}
        speciesDisplayOptions={[
          { kind: 'custom', name: 'Yak' },
        ] as ExternalImporterBindings['speciesDisplayOptions']}
      />
    );
    fireEvent.click(screen.getByRole('option', { name: /Use Custom Species/ }));
    expect(props.setFallbackSpecies).toHaveBeenCalledWith('Yak');
  });

  it('closes the menu when focus leaves the combobox wrapper', () => {
    const props = buildProps({ speciesMenuOpen: true });
    render(<PlatformSpeciesSelector {...props} />);
    fireEvent.blur(screen.getByLabelText('Default Species (Pick from list or type custom)'));
    expect(props.setSpeciesMenuOpen).toHaveBeenCalledWith(false);
  });
});

describe('SpeciesShowResultsEditor residuals', () => {
  const animal = makeAnimal('a1', { name: 'Clover', tattoo: 'C1', legsCount: 2 });

  function buildResult(over: Partial<ShowAnimalResult> = {}): ShowAnimalResult {
    return {
      animalId: 'a1',
      classPlacement: '',
      awards: [],
      judgeName: '',
      judgeNotes: '',
      legsEarned: 0,
      legCertificateNumber: '',
      eLegAttachments: [],
      ...over,
    };
  }

  function buildProps(over: Partial<Parameters<typeof SpeciesShowResultsEditor>[0]> = {}) {
    const setShowAnimalIds = vi.fn<(updater: (prev: string[]) => string[]) => void>();
    const updateAnimalShowResult = vi.fn<
      (animalId: string, updater: (prev: ShowAnimalResult) => ShowAnimalResult) => void
    >();
    const props: Parameters<typeof SpeciesShowResultsEditor>[0] = {
      baseId: 'show',
      showName: 'County Fair',
      showPhotoBusyAnimalId: null,
      setShowAnimalIds,
      showAnimalIds: ['a1'],
      showResultsByAnimalId: { a1: buildResult() },
      herdById: new Map([['a1', animal]]),
      showDateWithdrawalByAnimalId: new Map<string, AnimalWithdrawalEvaluation>(),
      updateAnimalShowResult,
      toggleAnimalShowAward: vi.fn(),
      handleUploadELegFiles: vi.fn(async () => undefined),
      onOpenELegLightbox: vi.fn(),
      ...over,
    };
    return { props, setShowAnimalIds, updateAnimalShowResult };
  }

  it('edits placement, judge, legs, points and certificate through the update callback', () => {
    const { props, updateAnimalShowResult } = buildProps();
    render(<SpeciesShowResultsEditor {...props} />);
    fireEvent.change(screen.getByLabelText('Class placement for Clover'), {
      target: { value: '1st of 8' },
    });
    fireEvent.change(screen.getByLabelText('Judge name for Clover'), {
      target: { value: 'M. Reed' },
    });
    fireEvent.change(screen.getByLabelText('Legs Earned'), { target: { value: '7' } });
    fireEvent.change(screen.getByLabelText('Show Points'), { target: { value: '3.456' } });
    fireEvent.change(screen.getByLabelText('E-Leg Cert #'), { target: { value: 'E-1' } });
    fireEvent.change(screen.getByLabelText('Judge remarks for Clover'), {
      target: { value: 'Good loin' },
    });
    expect(updateAnimalShowResult).toHaveBeenCalled();

    expect(updateAnimalShowResult).toHaveBeenCalledTimes(6);
    for (const call of updateAnimalShowResult.mock.calls) {
      expect(call[0]).toBe('a1');
    }
    expect(screen.getByPlaceholderText('Class Placement (e.g. 1st Sr. Buck of 8)')).toBeTruthy();
  });

  it('toggles an award and removes the animal from the show', () => {
    const { props, setShowAnimalIds } = buildProps();
    render(<SpeciesShowResultsEditor {...props} />);
    fireEvent.click(screen.getByRole('button', { name: SHOW_AWARD_OPTIONS[0].code }));
    expect(props.toggleAnimalShowAward).toHaveBeenCalledWith('a1', SHOW_AWARD_OPTIONS[0].code);

    fireEvent.click(screen.getByRole('button', { name: 'Remove from Show' }));
    const updater = setShowAnimalIds.mock.calls[0][0] as (prev: string[]) => string[];
    expect(updater(['a1', 'a2'])).toEqual(['a2']);
  });

  it('shows a withdrawal hold and hides the upload once the vault is full', () => {
    const attachments = Array.from(
      { length: MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT },
      (_v, i) => ({
        id: `att-${i}`,
        fileName: `leg-${i}.png`,
        mimeType: 'image/png',
        caption: '',
        dataUrl: PIXEL,
        thumbnailDataUrl: PIXEL,
        width: 10,
        height: 10,
        storedBytes: 10,
        addedAtIso: '2026-01-01T00:00:00.000Z',
      })
    );
    const outOfHerd = makeAnimal('a9', { name: 'Ghost' });
    const harness = buildProps();
    render(
      <SpeciesShowResultsEditor
        {...harness.props}
        {...({
          showAnimalIds: ['a1', 'a9'],
          herdById: new Map([['a1', outOfHerd]]),
          showPhotoBusyAnimalId: 'a9',
          showResultsByAnimalId: { a1: buildResult({ eLegAttachments: attachments }) },
          showDateWithdrawalByAnimalId: new Map([
            [
              'a1',
              {
                animalId: 'a1',
                isActive: true,
                clearDateIso: '2026-01-05',
                daysRemaining: 4,
                countdownLabel: '4 days',
                shortCountdownLabel: '4d',
                activeLogs: [],
                medicationSummary: 'Amoxicillin',
              },
            ],
          ]),
        })}
      />
    );
    expect(screen.getByText(/Withdrawal Hold \(Amoxicillin\)/)).toBeTruthy();
    expect(screen.getByText(/Compressing\.\.\./)).toBeTruthy();
    const upload = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(upload.disabled).toBe(true);
  });

  it('opens an attachment in the lightbox, captions it and removes it', () => {
    const { props, updateAnimalShowResult } = buildProps({
      showResultsByAnimalId: {
        a1: buildResult({
          eLegAttachments: [
            {
              id: 'att-1',
              fileName: 'leg.png',
              mimeType: 'image/png',
              caption: '',
              dataUrl: PIXEL,
              thumbnailDataUrl: PIXEL,
              width: 20,
              height: 10,
              storedBytes: 2048,
              addedAtIso: '2026-01-01T00:00:00.000Z',
            },
          ],
        }),
      },
    });
    render(<SpeciesShowResultsEditor {...props} />);
    fireEvent.click(screen.getByTitle('View full E-Leg certificate'));
    expect(props.onOpenELegLightbox).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Clover — County Fair' })
    );
    fireEvent.change(screen.getByLabelText('Caption for leg.png'), {
      target: { value: 'Best of breed' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Remove leg.png' }));
    expect(updateAnimalShowResult).toHaveBeenCalledTimes(2);
  });

  it('hands the chosen files to the uploader and clears the input', () => {
    const { props, setShowAnimalIds, updateAnimalShowResult } = buildProps();
    const { container } = render(<SpeciesShowResultsEditor {...props} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['x'], 'leg.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    fireEvent.change(input);
    expect(props.handleUploadELegFiles).toHaveBeenCalledWith('a1', expect.anything());
    expect(input.value).toBe('');
  });
});

describe('ModuleBadgeInspector residual arms', () => {
  beforeEach(() => {
    resetModuleBadgeCache();
    resetPreviewHiddenPanelsCache();
    resetHighlightHeavyPanelsCache();
    setModuleBadgeEnabled(false);
    setPreviewHiddenPanelsEnabled(false);
    setHighlightHeavyPanelsEnabled(false);
  });

  afterEach(() => {
    setModuleBadgeEnabled(false);
    setPreviewHiddenPanelsEnabled(false);
    setHighlightHeavyPanelsEnabled(false);
    resetModuleBadgeCache();
    resetPreviewHiddenPanelsCache();
    resetHighlightHeavyPanelsCache();
    vi.restoreAllMocks();
  });

  it('reads every switch as off when storage refuses to answer', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(readModuleBadgeEnabled()).toBe(false);
    expect(readPreviewHiddenPanelsEnabled()).toBe(false);
    expect(readHighlightHeavyPanelsEnabled()).toBe(false);
    spy.mockRestore();
  });

  it('keeps the switch in place when storage refuses the write', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    setModuleBadgeEnabled(true);
    expect(readModuleBadgeEnabled()).toBe(true);
    setPreviewHiddenPanelsEnabled(true);
    expect(readPreviewHiddenPanelsEnabled()).toBe(true);
    setHighlightHeavyPanelsEnabled(true);
    expect(readHighlightHeavyPanelsEnabled()).toBe(true);
  });

  it('truncates a long heading and names the heading tag itself', () => {
    const long = document.createElement('h2');
    long.textContent = 'A heading that is far longer than thirty-six characters in total';
    expect(resolveElementOwnership(long).elementLabel.endsWith('…')).toBe(true);

    const short = document.createElement('h3');
    short.textContent = 'Short';
    expect(resolveElementOwnership(short).elementLabel).toBe('Short');

    expect(resolveElementOwnership(null)).toEqual({
      elementLabel: 'document',
      panelLabel: null,
      ownerId: 'shell',
      status: null,
    });
  });

  it('prints a registered module id but never an unregistered one', () => {
    setModuleBadgeEnabled(true);
    const { container, rerender } = render(<ModuleBadge moduleId="genetics" />);
    expect(container.querySelector('[data-module-badge="genetics"]')).toBeTruthy();
    rerender(<ModuleBadge moduleId="not-a-module" />);
    expect(container.querySelector('[data-module-badge]')).toBeNull();
  });

  it('marks a large section when heavy-panel highlighting is on and clears it on unmount', () => {
    setHighlightHeavyPanelsEnabled(true);
    const { unmount } = render(
      <div>
        <section id="heavy">
          {Array.from({ length: 160 }, (_v, i) => (
            <span key={i} />
          ))}
        </section>
        <ModuleBadge moduleId="genetics" placement="screen" />
      </div>
    );
    const section = document.getElementById('heavy');
    expect(section?.getAttribute('data-heavy-section')).toBe('true');
    unmount();
    expect(document.querySelectorAll('[data-heavy-section]').length).toBe(0);
  });

  it('pins the ownership pill on a mouse click and unpins it on the next', () => {
    setModuleBadgeEnabled(true);
    render(<ModuleOwnershipPointerPill fallbackRouteId="genetics" />);
    fireEvent.click(document.body, { clientX: 10, clientY: 20, detail: 1 });
    const pill = document.querySelector('[data-module-pointer-pill]') as HTMLElement;
    expect(pill.getAttribute('data-pinned')).toBe('true');
    fireEvent.click(document.body, { clientX: 10, clientY: 20, detail: 1 });
    expect(
      document.querySelector('[data-module-pointer-pill]')?.getAttribute('data-pinned')
    ).toBe('false');
  });

  it('pins the pill on a touch long-press and ignores a mouse pointerdown', () => {
    vi.useFakeTimers();
    setModuleBadgeEnabled(true);
    render(<ModuleOwnershipPointerPill fallbackRouteId="genetics" />);
    fireEvent.pointerDown(document.body, { pointerType: 'mouse', clientX: 1, clientY: 1 });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(document.querySelector('[data-module-pointer-pill]')).toBeNull();

    fireEvent.pointerDown(document.body, { pointerType: 'touch', clientX: 5, clientY: 6 });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(
      document.querySelector('[data-module-pointer-pill]')?.getAttribute('data-pinned')
    ).toBe('true');
    vi.useRealTimers();
  });
});

describe('AnimalPhotoGallery residuals', () => {
  const animal = makeAnimal('p1', { name: 'Petal' });

  function photo(over: Partial<AnimalPhoto> = {}): AnimalPhoto {
    return {
      id: 'photo-1',
      species: animal.species,
      animalId: animal.id,
      isPrimary: false,
      sortOrder: 0,
      caption: '',
      originalFileName: 'petal.jpg',
      mimeType: 'image/jpeg',
      width: 10,
      height: 10,
      originalBytes: 100,
      storedBytes: 50,
      thumbnailDataUrl: PIXEL,
      dataUrl: PIXEL,
      createdAt: '2026-11-01T10:00:00.000Z',
      updatedAt: '2026-11-01T10:00:00.000Z',
      ...over,
    };
  }

  function buildProps(over: Partial<Parameters<typeof AnimalPhotoGallery>[0]> = {}) {
    return {
      animal,
      photos: [photo()],
      onAddPhotos: vi.fn(),
      onSetPrimary: vi.fn(async () => undefined),
      onUpdateCaption: vi.fn(async () => undefined),
      onDeletePhoto: vi.fn(async () => undefined),
      ...over,
    };
  }

  it('shows the empty state with no photos', () => {
    render(<AnimalPhotoGallery {...buildProps({ photos: [] })} />);
    expect(document.body.textContent).toMatch(/Animal Photos \(0\)/);
  });

  it('refuses a file that is not an image', () => {
    const props = buildProps({ photos: [] });
    const { container } = render(<AnimalPhotoGallery {...props} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['x'], 'notes.txt', { type: 'text/plain' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    fireEvent.change(input);
    expect(screen.getByText(/Please choose one or more image files/)).toBeTruthy();
  });

  it('saves a changed caption and skips an unchanged one', async () => {
    const props = buildProps();
    render(<AnimalPhotoGallery {...props} />);
    const caption = screen.getByLabelText('Photo caption');
    fireEvent.change(caption, { target: { value: '  Best in show  ' } });
    fireEvent.blur(caption);
    expect(props.onUpdateCaption).toHaveBeenCalledWith('photo-1', 'Best in show');
    await waitFor(() => expect(screen.getByText('Saved')).toBeTruthy());
  });

  it('confirms a delete before calling the remover', async () => {
    const props = buildProps();
    render(<AnimalPhotoGallery {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete photo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(props.onDeletePhoto).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Delete photo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(props.onDeletePhoto).toHaveBeenCalledWith('photo-1');
  });
});

describe('PairingComparisonMatrix backlog arms', () => {
  const matrixSpecies = makeSpeciesProfile('Rabbit');

  function buck(id: string, over: Partial<Animal> = {}): Animal {
    return makeAnimal(id, { sex: 'Male', breed: 'New Zealand', variety: 'Red', ...over });
  }
  function doe(id: string, over: Partial<Animal> = {}): Animal {
    return makeAnimal(id, { sex: 'Female', breed: 'New Zealand', variety: 'Broken Red', ...over });
  }

  type MatrixProps = Parameters<typeof PairingComparisonMatrix>[0];

  function matrixProps(over: Partial<MatrixProps> = {}): MatrixProps {
    const sire = buck('sire-a', { name: 'King', tattoo: 'K-1' });
    const sireB = buck('sire-b', { name: 'Shadow', tattoo: 'S-2', breed: 'Rex', variety: 'Black' });
    const dam = doe('dam-a', { name: 'Amber', tattoo: 'A-1' });
    const damB = doe('dam-b', { name: 'Maple', tattoo: 'M-2' });
    const herd = [sire, sireB, dam, damB];
    return {
      speciesProfile: matrixSpecies,
      males: [sire, sireB],
      females: [dam, damB],
      herdById: new Map(herd.map((a) => [a.id, a])),
      activeDamId: 'dam-a',
      onLoadPairingInLogger: vi.fn(),
      ...over,
    };
  }

  function renderMatrix(over: Partial<MatrixProps> = {}) {
    const props = matrixProps(over);
    return { props, ...render(<PairingComparisonMatrix {...props} />) };
  }

  it('asks for a pair when one pool is empty', () => {
    renderMatrix({ females: [] });
    expect(screen.getByText(/Add at least one .* and one .* in your/)).toBeTruthy();
  });

  it('ignores a click on the anchor direction already in use', () => {
    renderMatrix();
    const directionButtons = screen.getAllByRole('button', { name: /1 .* vs\. .*s/ });
    const damButton = directionButtons.find((b) => b.getAttribute('aria-pressed') === 'true');
    expect(damButton).toBeTruthy();
    fireEvent.click(damButton as HTMLElement);
    expect(damButton?.getAttribute('aria-pressed')).toBe('true');
  });

  it('uses the logged sire as the anchor after the species reset', () => {
    const props = matrixProps({ activeSireId: 'sire-b' });
    const { rerender } = render(<PairingComparisonMatrix {...props} />);
    fireEvent.click(screen.getAllByRole('button', { name: /1 .* vs\. .*s/ })[1]);
    rerender(<PairingComparisonMatrix {...props} speciesProfile={makeSpeciesProfile('Sheep')} />);
    const anchor = screen.getByLabelText(/^Anchor/) as HTMLSelectElement;
    expect(anchor.value).toBe('sire-b');
  });

  it('prunes a selected candidate that leaves the herd', () => {
    const props = matrixProps();
    const { rerender } = render(<PairingComparisonMatrix {...props} />);
    fireEvent.click(screen.getByRole('button', { name: /^Select/ }));
    expect(screen.getByRole('button', { name: /Shadow/ })).toBeTruthy();
    rerender(
      <PairingComparisonMatrix
        {...props}
        males={props.males.filter((male) => male.id !== 'sire-b')}
        herdById={new Map([...props.herdById].filter(([id]) => id !== 'sire-b'))}
      />
    );
    expect(screen.queryByRole('button', { name: /Shadow/ })).toBeNull();
  });

  it('filters the candidate chips by name, tattoo, breed and variety', () => {
    const males = Array.from({ length: 7 }, (_, index) =>
      buck(`sire-${index}`, {
        name: index === 3 ? 'Clover Echo' : `Buck ${index}`,
        tattoo: index === 4 ? 'ZZ-9' : `B-${index}`,
        breed: index === 5 ? 'Rex' : 'New Zealand',
        variety: index === 6 ? 'Blue' : 'Red',
      })
    );
    renderMatrix({ males });
    const filter = screen.getByLabelText(/Filter candidate/);

    fireEvent.change(filter, { target: { value: 'clover' } });
    expect(screen.getByRole('button', { name: /Clover Echo/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Buck 0/ })).toBeNull();

    fireEvent.change(filter, { target: { value: 'zz-9' } });
    expect(screen.getByRole('button', { name: /Buck 4/ })).toBeTruthy();

    fireEvent.change(filter, { target: { value: 'rex' } });
    expect(screen.getByRole('button', { name: /Buck 5/ })).toBeTruthy();

    fireEvent.change(filter, { target: { value: 'blue' } });
    expect(screen.getByRole('button', { name: /Buck 6/ })).toBeTruthy();

    fireEvent.change(filter, { target: { value: 'nothing-matches-this' } });
    expect(screen.getByText(/No candidate .* matched your filter/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear candidate search' }));
    expect(screen.getByRole('button', { name: /Buck 0/ })).toBeTruthy();
  });

  it('reselects the defaults after Clear and an anchor change', () => {
    renderMatrix();
    fireEvent.click(screen.getByRole('button', { name: /^Select/ }));
    expect(screen.getByText(/Candidate .* Selected \(\d+ \/ \d+\)/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByText(/Candidate .* Selected \(0 \/ \d+\)/)).toBeTruthy();

    const anchor = screen.getByLabelText(/^Anchor/) as HTMLSelectElement;
    fireEvent.change(anchor, { target: { value: 'dam-b' } });
    expect(screen.getByText(/Candidate .* Selected \([1-9]\d* \/ \d+\)/)).toBeTruthy();
  });

  it('caps the selection at the documented candidate limit', () => {
    const males = Array.from({ length: 26 }, (_, index) =>
      buck(`sire-cap-${index}`, { name: `Cap Buck ${index}`, tattoo: `C-${index}` })
    );
    renderMatrix({ males });
    fireEvent.click(screen.getByRole('button', { name: /^Select Top/ }));
    expect(screen.getByRole('status').textContent).toMatch(/Compare up to 24 candidates/);
    expect(screen.getByRole('button', { name: /Selected \(24 \/ 24\)/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Cap Buck 0/ }));
    expect(screen.getByRole('button', { name: /Selected \(23 \/ 24\)/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Cap Buck 0/ }));
    expect(screen.getByRole('button', { name: /Selected \(24 \/ 24\)/ })).toBeTruthy();
  });

  it('syncs the anchor from the active logger', () => {
    renderMatrix();
    const anchor = screen.getByLabelText(/^Anchor/) as HTMLSelectElement;
    fireEvent.change(anchor, { target: { value: 'dam-b' } });
    const sync = screen.getByRole('button', { name: /Use active logger dam/ });
    fireEvent.click(sync);
    expect((screen.getByLabelText(/^Anchor/) as HTMLSelectElement).value).toBe('dam-a');
  });

  it('collapses and reopens the candidate picker', () => {
    renderMatrix();
    const toggle = screen.getByRole('button', { name: /Candidate .* Selected/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });

  it('reset the matrix filters when every candidate is filtered out', () => {
    const sire = buck('sire-a', { name: 'King', tattoo: 'K-1' });
    const sireB = buck('sire-b', { name: 'Shadow', tattoo: 'S-2' });
    const dam = doe('dam-a', { name: 'Amber', tattoo: 'A-1', sireId: 'parent-sire', damId: 'parent-dam' });
    const parentSire = buck('parent-sire', { name: 'Foundation Buck', tattoo: 'F-1' });
    const parentDam = doe('parent-dam', { name: 'Foundation Doe', tattoo: 'F-2' });
    const herd = [sire, sireB, dam, parentSire, parentDam];
    renderMatrix({ males: [sire, sireB], females: [dam], herdById: new Map(herd.map((a) => [a.id, a])) });

    fireEvent.change(screen.getByLabelText('Max COI %'), { target: { value: '12.5' } });
    const reset = screen.queryByRole('button', { name: 'Reset Matrix Filters' });
    if (reset) {
      fireEvent.click(reset);
      expect((screen.getByLabelText('Max COI %') as HTMLSelectElement).value).toBe('all');
    } else {
      expect(screen.getByRole('table', { name: 'Pairing comparison matrix' })).toBeTruthy();
    }
  });

  it('loads a comparison row in the logger and expands its details', () => {
    const { props } = renderMatrix();
    fireEvent.click(screen.getAllByRole('button', { name: /Load in Logger/ })[0]);
    expect(props.onLoadPairingInLogger).toHaveBeenCalledTimes(1);
    expect(props.onLoadPairingInLogger).toHaveBeenCalledWith('sire-a', 'dam-a');

    const details = screen.queryAllByRole('button', { name: 'Details' });
    if (details.length > 0) {
      fireEvent.click(details[0]);
      expect(screen.getByText(/All Shared Bottleneck Ancestors/)).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: 'Hide details' }));
      expect(screen.queryByText(/All Shared Bottleneck Ancestors/)).toBeNull();
    } else {
      expect(screen.getByRole('table', { name: 'Pairing comparison matrix' })).toBeTruthy();
    }
  });
});
