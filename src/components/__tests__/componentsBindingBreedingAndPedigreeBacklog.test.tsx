// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import 'fake-indexeddb/auto';
import { makeBreedingProps, setupBindingTestHooks } from './componentsBindingBacklogResiduals.helper';
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GeneticsBreakdownSection } from '../breeding/GeneticsBreakdownSection';
import { makeAnimal, makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { activeDataFrom, makePedigreeProps } from './activeSpeciesDataFixture';
import { useBreedingBindings } from '../breeding/useBreedingBindings';
import type { BreedingScreenProps } from '../breeding/useBreedingBindings';
import { todayDateIso } from '../../domain/models';
import { usePedigreeScreenBindings } from '../pedigree/usePedigreeScreenBindings';
import { LitterOutcomeModal } from '../breeding/LitterOutcomeModal';
import type { PedigreeScreenProps } from '../pedigree/pedigreeTypes';
import { setSandboxModuleOverride } from '../../app/moduleHiderIds';

setupBindingTestHooks();

describe('usePedigreeScreenBindings backlog arms', () => {
  function mountPedigree(over: Partial<PedigreeScreenProps> = {}) {
    const props = makePedigreeProps(over);
    return { props, ...renderHook(() => usePedigreeScreenBindings(props)) };
  }

  it('opens the blank template and fits the tree with no viewport attached', () => {
    const { result } = mountPedigree();
    act(() => result.current.handleOpenBlankTemplateModal());
    expect(() => result.current.handleFitTreeWidth()).not.toThrow();
    act(() => result.current.handleJumpToHistoryIndex(0));
    expect(result.current.historyIds).toEqual([]);
  });

  it('opens the print modal for the selected subject', async () => {
    const snapshot = makeCompactSampleSnapshot();
    const subject = snapshot.animals[0];
    const { result } = mountPedigree({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      allAnimals: snapshot.animals,
      selectedSubjectId: subject.id,
    });
    await act(async () => {
      await result.current.handleOpenPrintModal();
    });
    expect(result.current.showPrintModal).toBe(true);
  });

  it('expands a branch batch and merges ancestors through the neighbourhood port', async () => {
    const snapshot = makeCompactSampleSnapshot();
    const subject = snapshot.animals[0];
    const onLoadPedigreeNeighborhood = vi.fn(async () => []);
    const { result } = mountPedigree({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      allAnimals: snapshot.animals,
      selectedSubjectId: subject.id,
      generations: 4,
      onLoadPedigreeNeighborhood,
    });
    act(() => result.current.handleExpandBranchesBatch([0, 1]));
    await act(async () => {
      await result.current.fetchAndMergeBranchAncestors([0, 1]);
    });
    expect(result.current.hasSubject).toBe(true);
  });
});

describe('useBreedingBindings backlog arms', () => {
  function mountBreeding(over: Partial<BreedingScreenProps> = {}) {
    const props = makeBreedingProps(over);
    return { props, ...renderHook(() => useBreedingBindings(props)) };
  }

  it('loads a pairing from the matrix into the form', () => {
    const snapshot = makeCompactSampleSnapshot();
    const sire = snapshot.animals.find((a) => a.sex === 'Male');
    const dam = snapshot.animals.find((a) => a.sex === 'Female');
    const { result } = mountBreeding({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      settings: snapshot.settings,
    });
    act(() => result.current.handleLoadPairingFromMatrix(sire?.id ?? '', dam?.id ?? ''));
    expect(result.current.sireId).toBe(sire?.id);
    expect(result.current.damId).toBe(dam?.id);
  });

  it('refuses to log a breeding until the pair is chosen', async () => {
    const { props, result } = mountBreeding();
    await act(async () => {
      await result.current.handleLogSubmit({ preventDefault: vi.fn() } as never);
    });
    expect(result.current.canSubmitBreeding).toBe(false);
    expect(props.onLogBreeding).not.toHaveBeenCalled();
  });
});
describe('breeding outcome finished arms', () => {
  function mountBreedingFull() {
    const snapshot = makeCompactSampleSnapshot();
    const props = makeBreedingProps({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      settings: snapshot.settings,
    });
    const record = snapshot.breedings.find((b) => b.species === 'Rabbit');
    return { props, record, ...renderHook(() => useBreedingBindings(props)) };
  }

  it('rebuilds and then clears the offspring drafts as the register count changes', () => {
    const { result, record } = mountBreedingFull();
    expect(record).toBeTruthy();
    act(() => result.current.openOutcomeModal(record!));
    act(() => result.current.syncOffspringDraftCount('3'));
    expect(result.current.outOffspringDrafts).toHaveLength(3);
    act(() => result.current.syncOffspringDraftCount('3'));
    expect(result.current.outOffspringDrafts).toHaveLength(3);
    act(() => result.current.syncOffspringDraftCount('0'));
    expect(result.current.outOffspringDrafts).toEqual([]);
    expect(result.current.outOverrideInput).toBe('');
  });

  it('ignores an outcome submit with no record open', async () => {
    const { props, result } = mountBreedingFull();
    await act(async () => {
      await result.current.submitOutcome({ preventDefault: vi.fn() } as never);
    });
    expect(props.onUpdateOutcome).not.toHaveBeenCalled();
  });

  it('saves one litter when the outcome submit is fired twice in the same frame', async () => {
    const { props, result, record } = mountBreedingFull();
    act(() => result.current.openOutcomeModal(record!));
    act(() => result.current.setOutBirthIso('2026-12-10'));
    await act(async () => {
      void result.current.submitOutcome({ preventDefault: vi.fn() } as never);
      void result.current.submitOutcome({ preventDefault: vi.fn() } as never);
    });
    expect(props.onUpdateOutcome).toHaveBeenCalledTimes(1);
  });

  it('drops a weigh-in row whose weight is blank', async () => {
    const { props, result, record } = mountBreedingFull();
    act(() => result.current.openOutcomeModal(record!));
    // A Born/Weaned outcome now needs an actual date, so give the record one before saving.
    act(() => result.current.setOutBirthIso('2026-12-10'));
    act(() =>
      result.current.setOutMilestones([
        { id: 'm1', ageDaysInput: '7', label: '', liveCountInput: '', weightInput: '', weightUnit: 'lbs_oz', entryMode: 'total' },
      ])
    );
    await act(async () => {
      await result.current.submitOutcome({ preventDefault: vi.fn() } as never);
    });
    expect(props.onUpdateOutcome).toHaveBeenCalled();
    expect(vi.mocked(props.onUpdateOutcome).mock.calls[0][1].litterWeightMilestones).toEqual([]);
  });

  it('rounds a non-numeric service fee to zero and skips the scroll on a missing element', async () => {
    const { props, result } = mountBreedingFull();
    act(() => {
      result.current.handleLoadPairingFromMatrix('', '');
      result.current.setQuickAddSire(true);
      result.current.setQuickSireName('Buck');
      result.current.setQuickAddDam(true);
      result.current.setQuickDamName('Doe');
      result.current.setBredDateIso('2026-01-01');
      result.current.setServiceFeeDirection('paid');
      result.current.setServiceFeeInput('n/a');
    });
    await act(async () => {
      await result.current.handleLogSubmit({ preventDefault: vi.fn() } as never);
    });
    expect(props.onLogBreeding).toHaveBeenCalledWith(
      expect.objectContaining({ serviceFeeCents: 0 })
    );
  });

  it('renders the COI and Punnett projections for a real pair', () => {
    const snapshot = makeCompactSampleSnapshot();
    const sire = snapshot.animals.find((a) => a.sex === 'Male');
    const dam = snapshot.animals.find((a) => a.sex === 'Female');
    const props = makeBreedingProps({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      settings: snapshot.settings,
    });
    const { result } = renderHook(() => useBreedingBindings(props));
    act(() => result.current.handleLoadPairingFromMatrix(sire?.id ?? '', dam?.id ?? ''));
    render(
      <GeneticsBreakdownSection
        coiAnalysis={result.current.coiAnalysis}
        damProvenance={result.current.damProvenance}
        geneticsPreview={result.current.geneticsPreview}
        pairingCarrierRisks={result.current.pairingCarrierRisks}
        selectedDam={result.current.selectedDam}
        selectedSire={result.current.selectedSire}
        sireProvenance={result.current.sireProvenance}
        speciesProfile={result.current.speciesProfile}
        usingQuickDam={result.current.usingQuickDam}
        usingQuickSire={result.current.usingQuickSire}
      />
    );
    expect(screen.getByText(/Projected Kinship/)).toBeTruthy();
  });
});
describe('litter outcome modal finished arms', () => {
  // New contract: a blank date fills with today on Born/Weaned, never the expected due date.
  it('fills the birth date with today when a status that needs one is chosen on a blank date', () => {
    const snapshot = makeCompactSampleSnapshot();
    const props = makeBreedingProps({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      settings: snapshot.settings,
    });
    const record = snapshot.breedings.find((b) => b.species === 'Rabbit');
    const harness = renderHook(() => useBreedingBindings(props));
    act(() => harness.result.current.openOutcomeModal(record!));
    const { rerender } = render(<LitterOutcomeModal {...harness.result.current} />);
    const birth = screen.getByLabelText(/Kindling date/) as HTMLInputElement;
    fireEvent.change(birth, { target: { value: '' } });
    rerender(<LitterOutcomeModal {...harness.result.current} />);
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'Weaned' } });
    rerender(<LitterOutcomeModal {...harness.result.current} />);
    expect((screen.getByLabelText(/Kindling date/) as HTMLInputElement).value).toBe(
      todayDateIso()
    );
  });

  it('lists a duplicate tattoo inside the litter before it can be saved', () => {
    const snapshot = makeCompactSampleSnapshot();
    const props = makeBreedingProps({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      settings: snapshot.settings,
    });
    const record = snapshot.breedings.find((b) => b.species === 'Rabbit');
    const harness = renderHook(() => useBreedingBindings(props));
    act(() => harness.result.current.openOutcomeModal(record!));
    act(() =>
      harness.result.current.setOutOffspringDrafts([
        { index: 0, name: 'Kit A', tattoo: 'AB1', sex: 'Female' },
        { index: 1, name: 'Kit B', tattoo: 'AB1', sex: 'Female' },
      ])
    );
    render(<LitterOutcomeModal {...harness.result.current} />);
    expect(screen.getByText(/Duplicate .* detected for same sex/i)).toBeTruthy();
    expect(screen.getAllByText(/duplicates litter row/i).length).toBeGreaterThan(0);
  });

  it('says what a Junior Kit is under the offspring list', () => {
    const snapshot = makeCompactSampleSnapshot();
    const props = makeBreedingProps({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      settings: snapshot.settings,
    });
    const record = snapshot.breedings.find((b) => b.species === 'Rabbit');
    const harness = renderHook(() => useBreedingBindings(props));
    act(() => harness.result.current.openOutcomeModal(record!));
    act(() =>
      harness.result.current.setOutOffspringDrafts([
        { index: 0, name: 'Kit A', tattoo: 'AB1', sex: 'Female' },
      ])
    );
    render(<LitterOutcomeModal {...harness.result.current} />);

    // While Cages is hidden the sentence drops the cage clause; the stored assignment still applies.
    let line = screen.getByText(/joins the Herd as/i);
    expect(line.textContent).toContain('Kit');
    expect(line.textContent).toContain('Junior');
    expect(line.textContent).toContain('birth date');
    expect(line.textContent).not.toMatch(/cage/i);
    expect(line.textContent).not.toMatch(/hutch/i);

    cleanup();
    setSandboxModuleOverride('cages', 'active');
    render(<LitterOutcomeModal {...harness.result.current} />);

    line = screen.getByText(/joins the Herd as/i);
    expect(line.textContent).toContain('dam');
    // A kit takes the dam's cage or pen only when the dam has one, and a goat or sheep has no
    // hutch: the line must not promise a hutch the app never writes.
    expect(line.textContent).toContain('when one is recorded');
    expect(line.textContent).not.toMatch(/hutch/i);
  });
});
describe('litter outcome stored-animal tattoo arms', () => {
  it('lists the stored animal that already carries the litter tattoo', () => {
    const snapshot = makeCompactSampleSnapshot();
    const stored = makeAnimal('stored-tattoo-1', {
      species: 'Rabbit',
      sex: 'Female',
      tattoo: 'AB1',
      name: 'Stored Doe',
    });
    const withStored = { ...snapshot, animals: [...snapshot.animals, stored] };
    const props = makeBreedingProps({
      activeData: activeDataFrom(withStored, 'Rabbit'),
      settings: snapshot.settings,
    });
    const record = snapshot.breedings.find((b) => b.species === 'Rabbit');
    const harness = renderHook(() => useBreedingBindings(props));
    act(() => harness.result.current.openOutcomeModal(record!));
    act(() =>
      harness.result.current.setOutOffspringDrafts([
        { index: 0, name: 'Kit A', tattoo: 'AB1', sex: 'Female' },
      ])
    );
    render(<LitterOutcomeModal {...harness.result.current} />);
    expect(screen.getByText(/Stored Doe/)).toBeTruthy();
  });
});
describe('pedigree viewport zoom arms', () => {
  it('zooms in and resets through the viewport keyboard handler', () => {
    const snapshot = makeCompactSampleSnapshot();
    const subject = snapshot.animals[0];
    const props = makePedigreeProps({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      allAnimals: snapshot.animals,
      selectedSubjectId: subject.id,
    });
    const harness = renderHook(() => usePedigreeScreenBindings(props));

    function Viewport() {
      return (
        <div
          data-testid="pedigree-viewport"
          ref={harness.result.current.viewportRef}
          onKeyDown={harness.result.current.handleViewportKeyDown}
        />
      );
    }
    render(<Viewport />);
    const viewport = screen.getByTestId('pedigree-viewport');
    Object.defineProperty(viewport, 'clientWidth', { value: 800, configurable: true });
    Object.defineProperty(viewport, 'clientHeight', { value: 600, configurable: true });
    viewport.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      right: 800,
      bottom: 600,
      width: 800,
      height: 600,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    const before = harness.result.current.zoom;
    fireEvent.keyDown(viewport, { key: '+' });
    expect(harness.result.current.zoom).toBeGreaterThan(before);
    fireEvent.keyDown(viewport, { key: '0' });
    expect(harness.result.current.zoom).toBe(1);
  });
});
describe('pedigree loaded-neighbourhood arms', () => {
  it('asks the neighbourhood port for the subject at depth three and merges the rows', async () => {
    const snapshot = makeCompactSampleSnapshot();
    const subject = snapshot.animals[0];
    const ancestor = makeAnimal('lazy-anc-1', {
      species: 'Rabbit',
      name: 'Lazy Ancestor',
      tattoo: 'LA1',
    });
    const onLoadPedigreeNeighborhood = vi.fn(async () => [ancestor]);
    const { result } = renderHook(() =>
      usePedigreeScreenBindings(
        makePedigreeProps({
          activeData: activeDataFrom(snapshot, 'Rabbit'),
          allAnimals: snapshot.animals,
          selectedSubjectId: subject.id,
          onLoadPedigreeNeighborhood,
        })
      )
    );
    await waitFor(() =>
      expect(onLoadPedigreeNeighborhood).toHaveBeenCalledWith([subject.id], 3)
    );
    expect(result.current.hasSubject).toBe(true);
  });

  it('loads the deeper neighbourhood when the print modal opens at four generations', async () => {
    const snapshot = makeCompactSampleSnapshot();
    const subject = snapshot.animals[0];
    const onLoadPedigreeNeighborhood = vi.fn(async () => []);
    const { result } = renderHook(() =>
      usePedigreeScreenBindings(
        makePedigreeProps({
          activeData: activeDataFrom(snapshot, 'Rabbit'),
          allAnimals: snapshot.animals,
          selectedSubjectId: subject.id,
          generations: 4,
          onLoadPedigreeNeighborhood,
        })
      )
    );
    act(() => {
      void result.current.handleOpenPrintModal();
    });
    await waitFor(() =>
      expect(onLoadPedigreeNeighborhood).toHaveBeenCalledWith([subject.id], 4)
    );
    await waitFor(() => expect(result.current.printHydrating).toBe(false));
  });
});
describe('pedigree family-portrait hydration and viewport resets', () => {
  const snapshot = makeCompactSampleSnapshot();
  const subject = snapshot.animals[0];
  const otherSubject = snapshot.animals[1];

  function photo(photoId: string, animalId: string, dataUrl: string, thumbnailDataUrl: string) {
    return {
      id: photoId,
      species: 'Rabbit',
      animalId,
      isPrimary: true,
      sortOrder: 0,
      caption: '',
      originalFileName: `${photoId}.png`,
      mimeType: 'image/png',
      width: 64,
      height: 64,
      originalBytes: 128,
      storedBytes: 128,
      thumbnailDataUrl,
      dataUrl,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
  }

  function mount(over: Partial<PedigreeScreenProps> = {}) {
    const props = makePedigreeProps({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      allAnimals: snapshot.animals,
      selectedSubjectId: subject.id,
      ...over,
    });
    return renderHook((p: PedigreeScreenProps) => usePedigreeScreenBindings(p), {
      initialProps: props,
    });
  }

  it('merges lazy ancestors and swaps in the full family-portrait photos', async () => {
    const lazyAncestor = makeAnimal('lazy-portrait-anc', {
      species: 'Rabbit',
      name: 'Portrait Ancestor',
      tattoo: 'PA1',
    });
    const onLoadFullPhotosBatch = vi.fn(async (photoIds: string[]) => {
      const loaded: Record<string, string> = {};
      for (const id of photoIds) loaded[id] = `data:image/png;base64,FULL-${id}`;
      return loaded;
    });
    const { result } = mount({
      activeData: activeDataFrom(snapshot, 'Rabbit', {
        primaryPhotoByAnimalId: new Map([
          [subject.id, photo('photo-subj', subject.id, '', 'data:image/png;base64,THUMB-SUBJ')],
        ]),
      }),
      onLoadFullPhotosBatch,
    });

    act(() => {
      result.current.setLazyAncestorsById(new Map([[lazyAncestor.id, lazyAncestor]]));
      result.current.setPedigreePrintOptions((prev) => ({ ...prev, layoutPreset: 'family_portrait' }));
      result.current.setShowPrintModal(true);
    });

    await waitFor(() =>
      expect(result.current.familyPortraitPhotosByAnimalId[subject.id]).toBe(
        'data:image/png;base64,FULL-photo-subj'
      )
    );
    expect(onLoadFullPhotosBatch).toHaveBeenCalledWith(['photo-subj']);
    expect(result.current.lazyAncestorsById.get(lazyAncestor.id)?.name).toBe('Portrait Ancestor');
  });

  it('keeps an inline family photo and asks for no batch', () => {
    const onLoadFullPhotosBatch = vi.fn(async () => ({}));
    const { result } = mount({
      activeData: activeDataFrom(snapshot, 'Rabbit', {
        primaryPhotoByAnimalId: new Map([
          [subject.id, photo('photo-inline', subject.id, 'data:image/png;base64,INLINE', '')],
        ]),
      }),
      onLoadFullPhotosBatch,
    });

    act(() => {
      result.current.setPedigreePrintOptions((prev) => ({ ...prev, layoutPreset: 'family_portrait' }));
      result.current.setShowPrintModal(true);
    });

    expect(result.current.familyPortraitPhotosByAnimalId[subject.id]).toBe(
      'data:image/png;base64,INLINE'
    );
    expect(onLoadFullPhotosBatch).not.toHaveBeenCalled();
  });

  it('drops a batch that resolves after the print modal closes', async () => {
    let resolveBatch: (loaded: Record<string, string>) => void = () => undefined;
    const onLoadFullPhotosBatch = vi.fn(
      () =>
        new Promise<Record<string, string>>((resolve) => {
          resolveBatch = resolve;
        })
    );
    const { result } = mount({
      activeData: activeDataFrom(snapshot, 'Rabbit', {
        primaryPhotoByAnimalId: new Map([
          [subject.id, photo('photo-late', subject.id, '', 'data:image/png;base64,THUMB-LATE')],
        ]),
      }),
      onLoadFullPhotosBatch,
    });

    act(() => {
      result.current.setPedigreePrintOptions((prev) => ({ ...prev, layoutPreset: 'family_portrait' }));
      result.current.setShowPrintModal(true);
    });
    expect(onLoadFullPhotosBatch).toHaveBeenCalledWith(['photo-late']);

    act(() => result.current.setShowPrintModal(false));
    await act(async () => {
      resolveBatch({ 'photo-late': 'data:image/png;base64,FULL-LATE' });
      await Promise.resolve();
    });

    expect(result.current.familyPortraitPhotosByAnimalId).toEqual({});
  });

  it('keeps history when the subject was reached through the internal dropdown', () => {
    const { result, rerender } = mount();
    act(() => result.current.handleSelectRootFromDropdown(otherSubject.id));
    expect(result.current.internalNavIdRef.current).toBe(otherSubject.id);

    rerender(
      makePedigreeProps({
        activeData: activeDataFrom(snapshot, 'Rabbit'),
        allAnimals: snapshot.animals,
        selectedSubjectId: otherSubject.id,
      })
    );

    expect(result.current.internalNavIdRef.current).toBeNull();
    // The guard returns early, so the trail the dropdown already set is kept.
    expect(result.current.historyIds).toEqual([otherSubject.id]);
  });

  it('resets the zoom to one when the subject changes with no viewport attached', () => {
    const { result, rerender } = mount();
    act(() => result.current.setZoom(1.6));

    rerender(
      makePedigreeProps({
        activeData: activeDataFrom(snapshot, 'Rabbit'),
        allAnimals: snapshot.animals,
        selectedSubjectId: otherSubject.id,
      })
    );

    expect(result.current.zoom).toBe(1);
    expect(result.current.subject?.id).toBe(otherSubject.id);
  });

  it('falls back to the herd map when no neighbourhood port is supplied', () => {
    const { result } = mount({
      allAnimals: snapshot.animals,
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      onLoadPedigreeNeighborhood: undefined,
    });

    expect(result.current.gen0To3BaseMap.get(subject.id)?.id).toBe(subject.id);
  });
});