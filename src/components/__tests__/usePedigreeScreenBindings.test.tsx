// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The pedigree screen's one bindings hook, driven directly through `renderHook`. The screen suites
 * mount `PedigreeScreen`, which means every handler they do not click and every guard they cannot
 * reach stays dark; this suite calls the hook's own handlers, so the subject fallback, the drill-down
 * history, the keyboard pan/zoom, the print-modal hydration, the family-portrait photo map, the link
 * candidate filter and the blank-template clamp are asserted where they are written.
 *
 * The herd is an explicit chain (Kit <- Atlas / Clover, Cedar behind Atlas) plus a calf, an archived
 * male for the filtered link list, an ineligible sibling and an unrelated male.
 */

import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BlankTemplatePrintPreview } from '../pedigree/BlankTemplatePrintPreview';
import type { PedigreePrintOptions } from '../../domain/syncAndExports';
import {
  usePedigreeScreenBindings,
  type PedigreeScreenBindings,
} from '../pedigree/usePedigreeScreenBindings';
import { MIN_FIT_TREE_ZOOM, resolveOpeningTreeZoom } from '../pedigree/pedigreeTypes';
import type { PedigreeScreenProps } from '../pedigree/pedigreeTypes';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { Animal, AnimalPhoto, PedigreeGenerationDepth } from '../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';

// The preview frame owns its own suite; this one only needs the toolbar the blank modal injects.
vi.mock('../PrintPreviewModal', () => ({
  PrintPreviewModal: (props: { extraToolbarContent?: React.ReactNode }) => (
    <div>{props.extraToolbarContent}</div>
  ),
}));

const kit = makeAnimal('hook-kit', {
  name: 'Kit',
  sex: 'Female',
  sireId: 'hook-sire',
  damId: 'hook-dam',
});
const sire = makeAnimal('hook-sire', {
  name: 'Atlas',
  sex: 'Male',
  sireId: 'hook-grandsire',
});
const dam = makeAnimal('hook-dam', { name: 'Clover', sex: 'Female' });
const grandSire = makeAnimal('hook-grandsire', { name: 'Cedar', sex: 'Male' });
const calf = makeAnimal('hook-calf', { name: 'Pip', sex: 'Female', damId: kit.id });
const archivedSire = makeAnimal('hook-birch', {
  name: 'Old Birch',
  sex: 'Male',
  status: 'Archived',
});
const unrelated = makeAnimal('hook-other', { name: 'Willow', sex: 'Male' });

const herd: Animal[] = [kit, sire, dam, grandSire, calf, archivedSire, unrelated];
const snapshot = makeEmptySnapshot({ animals: herd });
const speciesName = 'Rabbit';

function photoFor(animalId: string, dataUrl: string, thumbnailDataUrl = ''): AnimalPhoto {
  return {
    id: `photo-${animalId}`,
    species: speciesName,
    animalId,
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: 'photo.png',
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

function activeData(overrides: Partial<ActiveSpeciesData> = {}): ActiveSpeciesData {
  return activeDataFrom(snapshot, speciesName, overrides);
}

function buildProps(overrides: Partial<PedigreeScreenProps> = {}): PedigreeScreenProps {
  return {
    activeData: activeData(),
    allAnimals: herd,
    speciesProfiles: snapshot.speciesProfiles,
    settings: snapshot.settings,
    selectedSubjectId: kit.id,
    generations: 3,
    onSelectSubject: vi.fn(),
    onChangeGenerations: vi.fn(),
    onOpenAnimalInHerd: vi.fn(),
    onToggleIncludePhotoOnPedigree: vi.fn(),
    onSaveAnimal: vi.fn(),
    onIgnoreConflicts: vi.fn(),
    onRestoreConflictAlert: vi.fn(),
    onLoadFullPhoto: vi.fn(async () => null),
    onLoadFullPhotosBatch: vi.fn(async () => ({})),
    onLoadPedigreeNeighborhood: vi.fn(async () => [] as Animal[]),
    onCheckPedigreeBranchesHaveAncestors: vi.fn(async () => ({})),
    onUpdateBreederLogo: vi.fn(),
    ...overrides,
  };
}

function mount(overrides: Partial<PedigreeScreenProps> = {}) {
  const props = buildProps(overrides);
  return { props, ...renderHook(() => usePedigreeScreenBindings(props)) };
}

function attachViewport(current: PedigreeScreenBindings, width = 480): HTMLDivElement {
  const viewport = document.createElement('div');
  Object.defineProperty(viewport, 'clientWidth', { configurable: true, value: width });
  Object.defineProperty(viewport, 'clientHeight', { configurable: true, value: 320 });
  current.viewportRef.current = viewport;
  return viewport;
}

/**
 * Mounts the hook with a viewport already attached, so the mount-time auto-fit effect — not a later
 * handler — decides the opening zoom. A ref callback runs during commit, before any effect reads it.
 */
function mountWithViewportWidth(
  width: number,
  overrides: Partial<PedigreeScreenProps> = {},
  height = 844
) {
  const holder: { current: PedigreeScreenBindings | null } = { current: null };
  let viewportNode: HTMLDivElement | null = null;
  function Harness(props: PedigreeScreenProps) {
    const current = usePedigreeScreenBindings(props);
    holder.current = current;
    return (
      <div
        data-testid={`pedigree-viewport-${width}`}
        ref={(node) => {
          current.viewportRef.current = node;
          viewportNode = node;
          if (node) {
            Object.defineProperty(node, 'clientWidth', { configurable: true, value: width });
            Object.defineProperty(node, 'clientHeight', { configurable: true, value: height });
          }
        }}
      />
    );
  }
  const rendered = render(<Harness {...buildProps(overrides)} />);
  return {
    bindings: holder.current as PedigreeScreenBindings,
    unmount: rendered.unmount,
    viewport: () => viewportNode,
  };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('usePedigreeScreenBindings — subject and navigation', () => {
  it('resolves the selected subject, falls back to the first animal, and reports none', () => {
    const selected = mount();
    expect(selected.result.current.subject?.id).toBe(kit.id);
    expect(selected.result.current.hasSubject).toBe(true);
    selected.result.current.handleSelectRootFromDropdown(dam.id);
    expect(selected.props.onSelectSubject).toHaveBeenCalledWith(dam.id);
    selected.unmount();

    const fallback = mount({ selectedSubjectId: 'hook-missing' });
    expect(fallback.result.current.subject?.id).toBe(herd[0].id);
    fallback.unmount();

    const empty = mount({ activeData: activeData({ animals: [], herdById: new Map() }), allAnimals: [] });
    expect(empty.result.current.subject).toBeNull();
    expect(empty.result.current.hasSubject).toBe(false);
    expect(empty.result.current.slots).toEqual([]);
    expect(empty.result.current.treeAnalysis).toBeNull();
    expect(empty.result.current.offspring).toEqual([]);
    expect(empty.result.current.coi).toBeNull();
  });

  it('opens on the first live animal and keeps a stored archived selection', () => {
    const archivedFirst = makeAnimal('hook-archived-first', {
      name: 'Old Maple',
      status: 'Archived',
    });
    const live = makeAnimal('hook-live', { name: 'Fern' });
    const mixedHerd = [archivedFirst, live];
    const mixedHerdById = new Map(mixedHerd.map((animal) => [animal.id, animal]));
    const props = {
      activeData: activeData({ animals: mixedHerd, herdById: mixedHerdById }),
      allAnimals: mixedHerd,
    };

    const fallback = mount({ ...props, selectedSubjectId: null });
    expect(fallback.result.current.subject?.id).toBe(live.id);
    fallback.unmount();

    const stored = mount({ ...props, selectedSubjectId: archivedFirst.id });
    expect(stored.result.current.subject?.id).toBe(archivedFirst.id);
  });

  it('resets the viewport scroll when a root is picked and records the trail', () => {
    const { result, props } = mount();
    const viewport = attachViewport(result.current);
    viewport.scrollLeft = 120;

    act(() => result.current.handleSelectRootFromDropdown(sire.id));

    expect(props.onSelectSubject).toHaveBeenCalledWith(sire.id);
    expect(result.current.historyIds).toEqual([sire.id]);
    expect(viewport.scrollLeft).toBe(0);
  });

  it('refuses to drill into the current subject and pushes a different one', () => {
    const { result, props } = mount();
    attachViewport(result.current);

    act(() => result.current.handleDrillToAnimal(kit.id));
    expect(props.onSelectSubject).not.toHaveBeenCalled();

    act(() => result.current.handleDrillToAnimal(dam.id));
    expect(props.onSelectSubject).toHaveBeenCalledWith(dam.id);
    expect(result.current.historyIds).toEqual([kit.id, dam.id]);
  });

  it('jumps to a valid history index and ignores one out of range', () => {
    const { result, props } = mount();
    attachViewport(result.current);
    act(() => result.current.handleSelectRootFromDropdown(sire.id));

    act(() => result.current.handleJumpToHistoryIndex(5));
    expect(props.onSelectSubject).toHaveBeenCalledTimes(1);

    act(() => result.current.handleJumpToHistoryIndex(0));
    expect(props.onSelectSubject).toHaveBeenLastCalledWith(sire.id);
  });

  it('lists the offspring of the subject and the resolved COI', () => {
    const coi = {
      coiFraction: 0.125,
      coiPercent: 12.5,
      risk: { code: 'MODERATE' as const, label: 'Moderate', guidance: '' },
      sharedAncestors: [],
      knownAncestorsIn3Gen: 6,
      knownAncestorsIn4Gen: 6,
      hasPedigreeCycle: false,
    };
    const { result } = mount({ activeData: activeData({ coiByAnimalId: new Map([[kit.id, coi]]) }) });

    expect(result.current.offspring.map((animal) => animal.id)).toEqual([calf.id]);
    expect(result.current.coi?.coiPercent).toBe(12.5);
    expect(result.current.subjectShowSummary).toBeTruthy();
  });
});

describe('usePedigreeScreenBindings — zoom and keyboard panning', () => {
  it('clamps the visual zoom frame and writes the sizer, stage and label', () => {
    const { result } = mount();
    const sizer = document.createElement('div');
    const stage = document.createElement('div');
    const label = document.createElement('button');
    result.current.sizerRef.current = sizer;
    result.current.stageRef.current = stage;
    result.current.zoomLabelRef.current = label;
    const viewport = attachViewport(result.current);

    let applied = 0;
    act(() => {
      applied = result.current.applyVisualZoomFrame(9, -40, -40);
    });

    expect(applied).toBe(2);
    expect(sizer.style.width).toBe(`${result.current.canvasWidth * 2}px`);
    expect(stage.style.transform).toBe('scale(2)');
    expect(label.textContent).toBe('200%');
    expect(viewport.scrollLeft).toBe(0);
    expect(viewport.scrollTop).toBe(0);
  });

  it('fits the tree width from the viewport and no-ops without one', () => {
    const { result } = mount();
    expect(result.current.handleFitTreeWidth()).toBeUndefined();

    attachViewport(result.current, 0);
    act(() => result.current.handleFitTreeWidth());
    expect(result.current.zoom).toBeCloseTo(MIN_FIT_TREE_ZOOM, 3);

    act(() => result.current.applyZoomCentered(1));
    expect(result.current.zoom).toBe(1);
  });

  it('opens a phone-width tree at the drawn size instead of shrinking it to fit', () => {
    const phone = mountWithViewportWidth(390);
    const fittedToWidth = Math.min(1, (390 - 24) / phone.bindings.canvasWidth);
    // Today's opening for this width is the fitted scale, about a third of the drawn card.
    expect(fittedToWidth).toBeLessThan(0.5);
    // The change under test: a keeper at 390 px can read a box without zooming first.
    expect(phone.bindings.zoom).toBe(1);
    phone.unmount();
  });

  it('opens a phone-width tree with the subject card in view instead of empty canvas', () => {
    // The chart viewport at 390 × 844 is 473 px tall (56dvh).
    const phone = mountWithViewportWidth(390, {}, 473);
    const { bindings } = phone;
    const subjectNode = bindings.nodeCoords.get('0:0');
    if (!subjectNode) throw new Error('expected the subject card');
    const viewport = phone.viewport();
    if (!viewport) throw new Error('expected the chart viewport');

    // The old opening left scrollTop at 0, so the subject sat off the visible part of the window.
    expect(viewport.scrollTop).toBeGreaterThan(0);
    const subjectCenterY = subjectNode.y + bindings.cardHeight / 2;
    expect(Math.abs(subjectCenterY - (viewport.scrollTop + 473 / 2))).toBeLessThanOrEqual(16);
    expect(subjectNode.y).toBeGreaterThanOrEqual(viewport.scrollTop);
    expect(subjectNode.y + bindings.cardHeight).toBeLessThanOrEqual(viewport.scrollTop + 473);
    expect(viewport.scrollLeft).toBe(0);
    phone.unmount();
  });

  it('opens a tablet-width tree at the drawn size too', () => {
    const tablet = mountWithViewportWidth(768);
    // Fitted to 768 px the same chart would draw its box words at about 8 px.
    expect(Math.min(1, (768 - 24) / tablet.bindings.canvasWidth)).toBeLessThan(0.9);
    expect(tablet.bindings.zoom).toBe(1);
    tablet.unmount();
  });

  it('keeps the fitted view at desktop widths', () => {
    const desktop = mountWithViewportWidth(1280);
    expect(desktop.bindings.zoom).toBeCloseTo(
      Math.min(1, (1280 - 24) / desktop.bindings.canvasWidth),
      3
    );
    desktop.unmount();
  });

  it('switches from the drawn size to the fitted view at 1024 px', () => {
    // A canvas wider than any desktop viewport, so the fitted scale is below 1 on both sides of the line.
    expect(resolveOpeningTreeZoom(1023, 1600)).toBe(1);
    expect(resolveOpeningTreeZoom(1024, 1600)).toBeCloseTo((1024 - 24) / 1600, 6);
  });

  it('pans and zooms with the keyboard while ignoring modifiers and editable targets', () => {
    let bindings: PedigreeScreenBindings | null = null;
    function Harness(props: PedigreeScreenProps) {
      const current = usePedigreeScreenBindings(props);
      bindings = current;
      useEffect(() => {
        const node = document.createElement('div');
        Object.defineProperty(node, 'clientWidth', { configurable: true, value: 480 });
        Object.defineProperty(node, 'clientHeight', { configurable: true, value: 320 });
        current.viewportRef.current = node;
      }, [current]);
      return (
        <div
          data-testid="viewport-keyboard"
          tabIndex={0}
          onKeyDown={current.handleViewportKeyDown}
        >
          <input data-testid="editable-field" />
        </div>
      );
    }
    render(<Harness {...buildProps()} />);
    const viewport = bindings!.viewportRef.current!;
    const target = screen.getByTestId('viewport-keyboard');

    fireEvent.keyDown(target, { key: 'ArrowRight' });
    expect(viewport.scrollLeft).toBe(64);
    fireEvent.keyDown(target, { key: 'ArrowLeft' });
    expect(viewport.scrollLeft).toBe(0);
    fireEvent.keyDown(target, { key: 'ArrowDown' });
    expect(viewport.scrollTop).toBe(64);
    fireEvent.keyDown(target, { key: 'ArrowUp' });
    expect(viewport.scrollTop).toBe(0);

    fireEvent.keyDown(target, { key: '+' });
    expect(bindings!.zoom).toBeGreaterThan(1);
    fireEvent.keyDown(target, { key: '0' });
    expect(bindings!.zoom).toBe(1);

    const guardedScroll = viewport.scrollLeft;
    fireEvent.keyDown(screen.getByTestId('editable-field'), { key: 'ArrowRight' });
    expect(viewport.scrollLeft).toBe(guardedScroll);

    fireEvent.keyDown(target, { key: 'ArrowRight', ctrlKey: true });
    expect(viewport.scrollLeft).toBe(guardedScroll);
  });

  it('zooms on a ctrl-wheel and commits the deferred zoom after the settle window', () => {
    vi.useFakeTimers();
    let bindings: PedigreeScreenBindings | null = null;
    function Harness(props: PedigreeScreenProps) {
      const current = usePedigreeScreenBindings(props);
      bindings = current;
      return (
        <div
          data-testid="viewport-wheel"
          ref={(node) => {
            current.viewportRef.current = node;
            if (node) {
              Object.defineProperty(node, 'clientWidth', { configurable: true, value: 480 });
              Object.defineProperty(node, 'clientHeight', { configurable: true, value: 320 });
            }
          }}
        />
      );
    }
    const { unmount } = render(<Harness {...buildProps()} />);
    const clearSpy = vi.spyOn(window, 'clearTimeout');

    const beforeWheel = bindings!.zoom;
    fireEvent.wheel(screen.getByTestId('viewport-wheel'), { deltaY: -40, ctrlKey: true });
    expect(bindings!.zoom).toBe(beforeWheel);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(bindings!.zoom).toBeGreaterThan(beforeWheel);

    act(() => {
      bindings!.applyZoomCentered(bindings!.zoom * 1.1, 10, 10, true);
    });
    unmount();
    expect(clearSpy).toHaveBeenCalled();
  });
});

describe('usePedigreeScreenBindings — generations, branches and print', () => {
  it('opens the blank write-in form at three on a five- or eight-generation screen', () => {
    const five = mount({ generations: 5 });
    act(() => five.result.current.handleOpenBlankTemplateModal());
    expect(five.result.current.blankTemplateOptions.generations).toBe(3);
    expect(five.result.current.showBlankTemplateModal).toBe(true);
    five.unmount();

    const eight = mount({ generations: 8 });
    act(() => eight.result.current.handleOpenBlankTemplateModal());
    expect(eight.result.current.blankTemplateOptions.generations).toBe(3);
    eight.unmount();
  });

  it('still lets the keeper pick four, five or six generations in the blank modal', () => {
    type BlankOptions = { generations: 3 | 4 | 5 | 6; includeFarmHeader: boolean };
    let options: BlankOptions = { generations: 3, includeFarmHeader: true };
    const setBlankTemplateOptions = (update: BlankOptions | ((prev: BlankOptions) => BlankOptions)) => {
      options = typeof update === 'function' ? update(options) : update;
    };
    const printOptions: PedigreePrintOptions = {
      orientation: 'landscape',
      showWeights: true,
      arbaLbsOzDotNotation: false,
      showGenotypes: false,
      showBreederFooter: true,
      breederContactLine: '',
      showBreederLogo: true,
      colorPreset: 'classic_sage',
      borderStyle: 'classic_rule',
      layoutPreset: 'classic_standard',
    };

    render(
      <BlankTemplatePrintPreview
        blankTemplateOptions={options}
        generations={8}
        onUpdateBreederLogo={() => {}}
        pedigreePrintOptions={printOptions}
        setBlankTemplateOptions={setBlankTemplateOptions}
        setPedigreePrintOptions={() => {}}
        setShowBlankTemplateModal={() => {}}
        settings={makeSettings()}
        showBlankTemplateModal={true}
        speciesProfile={makeSpeciesProfile('Rabbit')}
      />
    );

    expect(screen.getByText(/ARBA registration/)).toBeTruthy();
    for (const depth of [4, 5, 6] as const) {
      fireEvent.click(screen.getByRole('button', { name: `${depth}G` }));
      expect(options.generations).toBe(depth);
    }
  });

  it('opens the print modal in the requested document mode and hydrates five generations', async () => {
    const onLoadPedigreeNeighborhood = vi.fn(async () => [grandSire]);
    const { result } = mount({
      generations: 5,
      onLoadPedigreeNeighborhood,
      settings: makeSettings({ includePhotoOnPedigree: true }),
    });

    await act(async () => {
      await result.current.handleOpenPrintModal('shareable_card');
    });

    expect(result.current.showPrintModal).toBe(true);
    expect(result.current.pedigreeDocMode).toBe('shareable_card');
    expect(result.current.printIncludePhoto).toBe(true);
    expect(result.current.printHydrating).toBe(false);
    expect(onLoadPedigreeNeighborhood).toHaveBeenCalledWith([kit.id], 5);
    expect(result.current.lazyAncestorsById.has(grandSire.id)).toBe(true);
  });

  it('does not open the print modal without a subject', async () => {
    const { result } = mount({
      activeData: activeData({ animals: [], herdById: new Map() }),
      allAnimals: [],
    });

    await act(async () => {
      await result.current.handleOpenPrintModal();
    });

    expect(result.current.showPrintModal).toBe(false);
  });

  it('expands a generation-3 branch, merges its ancestors and clears the spinner', async () => {
    const extra = makeAnimal('hook-extra', { name: 'Juniper', sex: 'Male' });
    const onLoadPedigreeNeighborhood = vi.fn(async () => [extra]);
    const { result } = mount({ generations: 5, onLoadPedigreeNeighborhood });

    await act(async () => {
      result.current.toggleGen3Branch(0);
    });

    expect(result.current.expandedGen3Branches.has(0)).toBe(true);
    expect(onLoadPedigreeNeighborhood).toHaveBeenCalled();
    expect(result.current.loadingGen3Branches.size).toBe(0);

    await act(async () => {
      result.current.toggleGen3Branch(0);
    });
    expect(result.current.expandedGen3Branches.has(0)).toBe(false);
  });

  it('never fetches a branch below four generations', async () => {
    const onLoadPedigreeNeighborhood = vi.fn(async () => [] as Animal[]);
    const { result } = mount({ generations: 3, onLoadPedigreeNeighborhood });

    await act(async () => {
      result.current.handleExpandBranchesBatch([1, 2]);
    });

    expect(Array.from(result.current.expandedGen3Branches).sort()).toEqual([1, 2]);
    // Only the mount-time 0..3 hydration runs; no branch fetch goes deeper.
    expect(onLoadPedigreeNeighborhood).toHaveBeenCalledTimes(1);
    expect(onLoadPedigreeNeighborhood).toHaveBeenCalledWith([kit.id], 3);
  });

  it('hydrates the print photo only while the print modal is open', async () => {
    const photo = photoFor(kit.id, '', 'data:thumb');
    const onLoadFullPhoto = vi.fn(async () => 'data:full');
    const { result } = mount({
      settings: makeSettings({ includePhotoOnPedigree: true }),
      activeData: activeData({ primaryPhotoByAnimalId: new Map([[kit.id, photo]]) }),
      onLoadFullPhoto,
    });

    await act(async () => {
      await result.current.handleOpenPrintModal();
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(onLoadFullPhoto).toHaveBeenCalledWith(photo.id);
    expect(result.current.hydratedSubjectPhoto?.dataUrl).toBe('data:full');

    act(() => result.current.setShowPrintModal(false));
    expect(result.current.hydratedSubjectPhoto).toBeNull();
  });

  it('builds the family-portrait photo map from thumbnails and the batch loader', async () => {
    const kitPhoto = photoFor(kit.id, '', 'data:kit-thumb');
    const sirePhoto = photoFor(sire.id, 'data:sire-full');
    const onLoadFullPhotosBatch = vi.fn(async () => ({ [kitPhoto.id]: 'data:kit-full' }));
    const { result } = mount({
      activeData: activeData({
        primaryPhotoByAnimalId: new Map([
          [kit.id, kitPhoto],
          [sire.id, sirePhoto],
        ]),
      }),
      onLoadFullPhotosBatch,
    });

    await act(async () => {
      result.current.setShowPrintModal(true);
      result.current.setPedigreePrintOptions((prev) => ({
        ...prev,
        layoutPreset: 'family_portrait',
      }));
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(onLoadFullPhotosBatch).toHaveBeenCalledWith([kitPhoto.id]);
    expect(result.current.familyPortraitPhotosByAnimalId[sire.id]).toBe('data:sire-full');
    expect(result.current.familyPortraitPhotosByAnimalId[kit.id]).toBe('data:kit-full');

    act(() => {
      result.current.setPedigreePrintOptions((prev) => ({ ...prev, layoutPreset: 'classic_standard' }));
    });
    expect(result.current.familyPortraitPhotosByAnimalId).toEqual({});
  });

  it('filters the link candidates by sex, archive state and search text', () => {
    const { result } = mount();

    act(() => {
      result.current.setLinkingSlot({
        generation: 1,
        slotIndex: 0,
        animal: null,
        roleLabel: 'Sire',
        occurrenceCount: 1,
        childAnimalId: kit.id,
        expectedSex: 'Male',
      });
    });

    expect(result.current.allSafeLinkCandidates.map((animal) => animal.id)).not.toContain(kit.id);
    expect(result.current.visibleLinkCandidates.map((animal) => animal.id)).not.toContain(
      archivedSire.id
    );
    expect(result.current.archivedLinkCount).toBeGreaterThan(0);

    act(() => result.current.setIncludeArchivedInLink(true));
    expect(result.current.visibleLinkCandidates.map((animal) => animal.id)).toContain(
      archivedSire.id
    );

    act(() => result.current.setLinkSearchQuery('birch'));
    expect(result.current.visibleLinkCandidates.map((animal) => animal.id)).toEqual([
      archivedSire.id,
    ]);

    act(() => result.current.closeLinkingDialog());
    expect(result.current.linkingSlot).toBeNull();
    expect(result.current.visibleLinkCandidates).toEqual([]);
  });

  it('clamps the layout to each generation depth, three at the floor', () => {
    const shallow = mount({ generations: 3 });
    expect(shallow.result.current.drawnGenerations).toBe(3);
    expect(shallow.result.current.compact).toBe(false);
    expect(shallow.result.current.colWidth).toBe(265);
    expect(shallow.result.current.branchToggleGutter).toBe(0);
    shallow.unmount();

    const middle = mount({ generations: 4 });
    expect(middle.result.current.drawnGenerations).toBe(4);
    expect(middle.result.current.compact).toBe(false);
    expect(middle.result.current.colWidth).toBe(235);
    expect(middle.result.current.branchToggleGutter).toBe(78);
    middle.unmount();

    const deep = mount({ generations: 6 });
    expect(deep.result.current.drawnGenerations).toBe(6);
    expect(deep.result.current.compact).toBe(true);
    expect(deep.result.current.colWidth).toBe(174);
    expect(deep.result.current.branchToggleGutter).toBe(78);
    expect(deep.result.current.canvasWidth).toBeGreaterThan(0);
  });

  it('returns the generations prop untouched', () => {
    const generations: PedigreeGenerationDepth = 4;
    const { result } = mount({ generations });
    expect(result.current.generations).toBe(4);
    expect(result.current.speciesProfile.name).toBe(speciesName);
    expect(result.current.herdById.size).toBe(herd.length);
  });
});
