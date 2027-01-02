// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * SampleDataNotice, PlatformSpeciesSelector, show-results editor and module badge inspector residual arms.
 */

import {
  PIXEL,
  deferred,
  freshCompactSampleSnapshot,
  freshEmptySnapshot,
  setupComponentsScreenPanelsTestHooks,
} from './componentsScreenPanelsResiduals.helper';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
} from '../ModuleBadgeInspectorHost';
import { makeAnimal } from '../../domain/__tests__/testFixtures';
import type { AnimalWithdrawalEvaluation } from '../../domain/alerts';
import { MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT } from '@askkim/pedigree-shows/showResults';
import { SHOW_AWARD_OPTIONS } from '../../domain/models';
import type { ShowAnimalResult } from '../../domain/models';
import type { PlatformImporter } from '../../domain/importers/importerTypes';
import type { ExternalImporterBindings } from '../external-importer/useExternalImporterBindings';

// Decorative icon stub (tests assert text, roles and classes only). Kept in each split file so the
// runner keeps this suite in the isolated jsdom project, as the single original file was.
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

setupComponentsScreenPanelsTestHooks();

describe('SampleDataNotice residuals', () => {
  it('asks which species to load when the workspace is empty', () => {
    const onLoadSampleData = vi.fn();
    render(<SampleDataNotice snapshot={freshEmptySnapshot()} onLoadSampleData={onLoadSampleData} />);
    fireEvent.click(screen.getByRole('button', { name: 'Load a sample herd' }));
    expect(onLoadSampleData).not.toHaveBeenCalled();
    const chooser = screen.getByRole('group', { name: 'Choose a species to load sample data' });
    fireEvent.click(within(chooser).getByRole('button', { name: 'Sheep' }));
    expect(onLoadSampleData).toHaveBeenCalledWith(['Sheep']);
  });

  it('renders nothing when there is no load callback and no sample data', () => {
    const { container } = render(<SampleDataNotice snapshot={freshEmptySnapshot()} />);
    expect(container.firstChild).toBeNull();
  });

  it('offers the missing profiles, then confirms and cancels a full removal', async () => {
    const snapshot = freshCompactSampleSnapshot();
    const onLoadSampleData = vi.fn();
    const onRemoveAllSampleData = vi.fn();
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onLoadSampleData={onLoadSampleData}
        onRemoveAllSampleData={onRemoveAllSampleData}
      />
    );

    expect(screen.getByLabelText('Sample data')).toBeTruthy();
    const explore = screen.queryByRole('button', { name: 'Explore more' });
    if (explore) fireEvent.click(explore);

    const openRemovalMenu = () =>
      fireEvent.click(screen.getByRole('button', { name: /choose a species or all/i }));
    const chooseRemoveAll = () =>
      fireEvent.click(screen.getByRole('menuitem', { name: /Remove all sample data/ }));

    openRemovalMenu();
    chooseRemoveAll();
    expect(screen.getByText(/Only sample data is removed/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText(/Only sample data is removed/)).toBeNull();

    openRemovalMenu();
    chooseRemoveAll();
    fireEvent.click(screen.getByRole('button', { name: 'Remove sample data' }));
    await waitFor(() => expect(onRemoveAllSampleData).toHaveBeenCalledTimes(1));
  });

  it('keeps the buttons disabled while a removal is still running', async () => {
    const pending = deferred<void>();
    const onRemoveAllSampleData = vi.fn(() => pending.promise);
    render(
      <SampleDataNotice
        snapshot={freshCompactSampleSnapshot()}
        onRemoveAllSampleData={onRemoveAllSampleData}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /choose a species or all/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Remove all sample data/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove sample data' }));
    expect((screen.getByRole('button', { name: /Removing/ }) as HTMLButtonElement).disabled).toBe(
      true
    );
    // The removal port's promise is the write; the confirmation closes only after it settles.
    await waitFor(() => expect(onRemoveAllSampleData).toHaveBeenCalledTimes(1));
    await act(async () => {
      pending.resolve();
      await pending.promise;
    });
    expect(screen.queryByText(/Only sample data is removed/)).toBeNull();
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
    fireEvent.change(screen.getByLabelText('File type'), {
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

