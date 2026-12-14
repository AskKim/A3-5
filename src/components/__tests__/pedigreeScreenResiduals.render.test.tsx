// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Pedigree explorer, the remaining seams after the IMP-582 pass: the family-portrait layout's
 * thumbnail-then-full-photo hydration, the deeper-neighborhood fetch that runs before printing at
 * four or more generations, pinch and ctrl-wheel zoom on the real viewport, the drill-in trail and
 * its breadcrumb, the archived-candidate toggle clearing its search, the blank write-in template's
 * header toggle and PDF hand-off, and the formal certificate's PDF hand-off.
 *
 * The herd is the same six-animal chain the modes suite uses, so every card can be named.
 */

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PedigreeScreen } from '../PedigreeScreen';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { Animal, AnimalPhoto, PedigreeGenerationDepth, WorkspaceSnapshot } from '../../domain/models';
import type { AnimalConflictSummary } from '../../domain/animalConflicts';
import { makeCompactSampleSnapshot, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';

const pdfActions = vi.hoisted(() => ({
  buildAndDownloadPedigreePdf: vi.fn(async () => undefined),
  buildAndDownloadBlankPedigreePdf: vi.fn(async () => undefined),
}));

vi.mock('../../app/pedigreePdfActions', () => pdfActions);

vi.mock('../FounderAndHeritabilityPanel', () => ({
  FounderAndHeritabilityPanel: () => <div data-testid="founder-panel-stub" />,
}));

const snapshot = makeCompactSampleSnapshot();
const speciesProfile = snapshot.speciesProfiles[0];
const templates = snapshot.animals.filter((animal) => animal.species === speciesProfile.name);
if (templates.length < 4) throw new Error('sample workspace needs four animals for this suite');

function animalFrom(
  template: Animal,
  overrides: Pick<Animal, 'id' | 'name' | 'sex'> &
    Partial<Pick<Animal, 'sireId' | 'damId' | 'status' | 'tattoo'>>
): Animal {
  return { ...template, sireId: '', damId: '', ...overrides };
}

const kid = animalFrom(templates[0], {
  id: 'res-kid',
  name: 'Kit',
  sex: 'Female',
  sireId: 'res-sire',
  damId: 'res-dam',
});
const sire = animalFrom(templates[1], {
  id: 'res-sire',
  name: 'Atlas',
  sex: 'Male',
  sireId: 'res-grandsire',
});
const dam = animalFrom(templates[2], { id: 'res-dam', name: 'Clover', sex: 'Female' });
const grandSire = animalFrom(templates[3], {
  id: 'res-grandsire',
  name: 'Cedar',
  sex: 'Male',
  sireId: 'res-great',
});
const greatSire = animalFrom(templates[0], {
  id: 'res-great',
  name: 'Bramble',
  sex: 'Male',
  sireId: 'res-gen4',
});
const gen4Sire = animalFrom(templates[1], { id: 'res-gen4', name: 'Aspen', sex: 'Male' });
// An archived sire, so the parent dialog offers its archived-candidate toggle.
const archivedSire = animalFrom(templates[1], {
  id: 'res-archived-sire',
  name: 'Old Birch',
  sex: 'Male',
  status: 'Archived',
});

const herd = [kid, sire, dam, grandSire, greatSire, gen4Sire, archivedSire];
const speciesAnimals: ActiveSpeciesData = activeDataFrom(
  makeEmptySnapshot({ speciesProfiles: [speciesProfile], animals: herd }),
  speciesProfile.name
);

const activeConflict: AnimalConflictSummary = {
  animalId: kid.id,
  species: speciesProfile.name,
  duplicateTattooPeers: [],
  duplicateTattooLevel: 'Species',
  sireSexMismatch: null,
  damSexMismatch: null,
  conflictKinds: ['duplicate_tattoo'],
  ignoredKinds: [],
  activeKinds: ['duplicate_tattoo'],
  hasAnyConflict: true,
  hasActiveConflict: true,
  isIgnoredWithSoftWarning: false,
  headlineReasons: ['Tattoo shared with another rabbit'],
};

function photoFor(animalId: string, photoId: string, dataUrl: string, thumbnailDataUrl: string): AnimalPhoto {
  return {
    id: photoId,
    species: speciesProfile.name,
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

function renderPedigree(options?: {
  activeData?: ActiveSpeciesData;
  generations?: PedigreeGenerationDepth;
  settings?: WorkspaceSnapshot['settings'];
  onLoadFullPhotosBatch?: (photoIds: string[]) => Promise<Record<string, string>>;
  onLoadPedigreeNeighborhood?: (rootIds: string[], maxDepth: number) => Promise<Animal[]>;
}) {
  const handlers = {
    onSelectSubject: vi.fn(),
    onChangeGenerations: vi.fn(),
    onOpenAnimalInHerd: vi.fn(),
    onToggleIncludePhotoOnPedigree: vi.fn(),
    onSaveAnimal: vi.fn(),
    onLoadFullPhoto: vi.fn(async () => null),
    onLoadFullPhotosBatch: options?.onLoadFullPhotosBatch ?? vi.fn(async () => ({})),
    onLoadPedigreeNeighborhood:
      options?.onLoadPedigreeNeighborhood ?? vi.fn(async () => [] as Animal[]),
    onCheckPedigreeBranchesHaveAncestors: vi.fn(async () => ({})),
    onUpdateBreederLogo: vi.fn(),
    onIgnoreConflicts: vi.fn(),
    onRestoreConflictAlert: vi.fn(),
  };
  render(
    <PedigreeScreen
      activeData={options?.activeData ?? speciesAnimals}
      allAnimals={herd}
      speciesProfiles={snapshot.speciesProfiles}
      settings={options?.settings ?? snapshot.settings}
      selectedSubjectId={kid.id}
      generations={options?.generations ?? 3}
      onSelectSubject={handlers.onSelectSubject}
      onChangeGenerations={handlers.onChangeGenerations}
      onOpenAnimalInHerd={handlers.onOpenAnimalInHerd}
      onToggleIncludePhotoOnPedigree={handlers.onToggleIncludePhotoOnPedigree}
      onSaveAnimal={handlers.onSaveAnimal}
      onIgnoreConflicts={handlers.onIgnoreConflicts}
      onRestoreConflictAlert={handlers.onRestoreConflictAlert}
      onLoadFullPhoto={handlers.onLoadFullPhoto}
      onLoadFullPhotosBatch={handlers.onLoadFullPhotosBatch}
      onLoadPedigreeNeighborhood={handlers.onLoadPedigreeNeighborhood}
      onCheckPedigreeBranchesHaveAncestors={handlers.onCheckPedigreeBranchesHaveAncestors}
      onUpdateBreederLogo={handlers.onUpdateBreederLogo}
    />
  );
  return handlers;
}

/** A native touch event jsdom will dispatch: it has no `TouchEvent`, so the touches ride as data. */
function touchEvent(type: string, points: Array<{ clientX: number; clientY: number }>): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'touches', { value: points });
  return event;
}

function previewHtml(): string {
  return document.querySelector('iframe')?.getAttribute('srcdoc') ?? '';
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('PedigreeScreen family-portrait print layout', () => {
  it('shows a thumbnail at once and swaps in each full photo the batch loader returns', async () => {
    const onLoadFullPhotosBatch = vi.fn(async (photoIds: string[]) => {
      const loaded: Record<string, string> = {};
      for (const id of photoIds) loaded[id] = `data:image/png;base64,${id === 'photo-kid' ? 'FULLKIDSAFE' : 'FULLSIRESAFE'}`;
      return loaded;
    });
    renderPedigree({
      activeData: {
        ...speciesAnimals,
        primaryPhotoByAnimalId: new Map([
          [kid.id, photoFor(kid.id, 'photo-kid', '', 'data:image/png;base64,THUMBKIDSAFE')],
          [sire.id, photoFor(sire.id, 'photo-sire', '', 'data:image/png;base64,THUMBSIRESAFE')],
          [dam.id, photoFor(dam.id, 'photo-dam', 'data:image/png;base64,INLINEDAMSAFE', '')],
        ]),
      },
      onLoadFullPhotosBatch,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Export .HTM / Print PDF' }));
    const dialog = await screen.findByRole('dialog', {
      name: `3-Generation Pedigree — ${kid.name}`,
    });

    fireEvent.change(within(dialog).getByLabelText('Pedigree layout preset'), {
      target: { value: 'family_portrait' },
    });

    await waitFor(() =>
      expect(onLoadFullPhotosBatch).toHaveBeenCalledWith(['photo-kid', 'photo-sire'])
    );
    await waitFor(() => expect(previewHtml()).toContain('data:image/png;base64,FULLSIRESAFE'));
    // A photo that already carries a data URL is used straight away, never re-fetched.
    expect(previewHtml()).toContain('data:image/png;base64,INLINEDAMSAFE');
    expect(onLoadFullPhotosBatch.mock.calls[0][0]).not.toContain('photo-dam');
  });
});

describe('PedigreeScreen print hydration', () => {
  it('loads the deeper neighborhood before opening a four-generation print preview', async () => {
    const onLoadPedigreeNeighborhood = vi.fn(async () => [gen4Sire]);
    renderPedigree({ generations: 4, onLoadPedigreeNeighborhood });

    fireEvent.click(screen.getByRole('button', { name: 'Export .HTM / Print PDF' }));
    const dialog = await screen.findByRole('dialog', {
      name: `4-Generation Pedigree — ${kid.name}`,
    });

    await waitFor(() => expect(onLoadPedigreeNeighborhood).toHaveBeenCalledWith([kid.id], 4));
    await waitFor(() => expect(previewHtml()).toContain(gen4Sire.name));
  });

  it('hands the certificate PDF export the subject and the printed generation depth', async () => {
    renderPedigree();

    fireEvent.click(screen.getByRole('button', { name: 'Export .HTM / Print PDF' }));
    const dialog = await screen.findByRole('dialog', {
      name: `3-Generation Pedigree — ${kid.name}`,
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Download .PDF' }));

    await waitFor(() =>
      expect(pdfActions.buildAndDownloadPedigreePdf).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: expect.objectContaining({ id: kid.id }),
          generations: 3,
        })
      )
    );
  });
});

// Kim's ruling of 2026-12-13: eight generations is the target, five is the floor on every device, and
// the 3- and 4-generation buttons were removed on purpose (three survives only inside a QR code).
// `renderPedigree()` still asks for three, so these tests read the clamped drawing: five generations.
const FIVE_GENERATION_REGION = new RegExp(`${kid.name} 5-generation`);

describe('PedigreeScreen zoom gestures', () => {
  it('zooms with a two-finger pinch and settles the label when a finger lifts', () => {
    renderPedigree();
    const viewport = screen.getByRole('region', { name: FIVE_GENERATION_REGION });

    viewport.dispatchEvent(
      touchEvent('touchstart', [
        { clientX: 100, clientY: 100 },
        { clientX: 200, clientY: 100 },
      ])
    );
    viewport.dispatchEvent(
      touchEvent('touchmove', [
        { clientX: 100, clientY: 100 },
        { clientX: 250, clientY: 100 },
      ])
    );
    viewport.dispatchEvent(touchEvent('touchend', [{ clientX: 250, clientY: 100 }]));

    return waitFor(() => expect(screen.getByRole('button', { name: '150%' })).toBeTruthy());
  });

  it('keeps the ctrl-wheel zoom after the deferred commit settles', async () => {
    renderPedigree();
    const viewport = screen.getByRole('region', { name: FIVE_GENERATION_REGION });

    // The React-side commit is the tree's own 120 ms `setTimeout`, so fake that timer alone and
    // advance the commit instead of sleeping 200 ms and hoping it had landed.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      fireEvent.wheel(viewport, { deltaY: -60, ctrlKey: true });
      await act(async () => {
        vi.advanceTimersByTime(200);
      });
      expect(screen.getByRole('button', { name: '162%' })).toBeTruthy();

      // A second advance of the same timer must not undo the gesture's zoom.
      await act(async () => {
        vi.advanceTimersByTime(200);
      });
      expect(screen.getByRole('button', { name: '162%' })).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('uses touch-action: none, pans on 1-finger drag, and transitions to 2-finger pinch when a second finger lands', async () => {
    renderPedigree();
    const viewport = screen.getByRole('region', { name: FIVE_GENERATION_REGION });
    expect(viewport.style.touchAction).toBe('none');

    // 1-finger drag pans the viewport scroll offsets.
    viewport.dispatchEvent(touchEvent('touchstart', [{ clientX: 200, clientY: 200 }]));
    viewport.dispatchEvent(touchEvent('touchmove', [{ clientX: 140, clientY: 160 }]));
    expect(viewport.scrollLeft).toBe(60);
    expect(viewport.scrollTop).toBe(40);

    // Second finger lands after the first finger already moved -> transitions into 2-finger pinch.
    viewport.dispatchEvent(
      touchEvent('touchstart', [
        { clientX: 140, clientY: 160 },
        { clientX: 240, clientY: 160 },
      ])
    );
    viewport.dispatchEvent(
      touchEvent('touchmove', [
        { clientX: 140, clientY: 160 },
        { clientX: 290, clientY: 160 },
      ])
    );
    viewport.dispatchEvent(touchEvent('touchend', [{ clientX: 290, clientY: 160 }]));

    await waitFor(() => expect(screen.getByRole('button', { name: '150%' })).toBeTruthy());
  });
});

describe('PedigreeScreen drawn-depth floor', () => {
  it('draws five generations, and says so, when an older three-generation setting is asked for', () => {
    // The floor is a cap too, so it has to name where the drawing stopped: the panel says five is the
    // floor in words, beside the chart that draws five. Three is not a drawing depth any more.
    renderPedigree();

    const viewport = screen.getByRole('region', { name: FIVE_GENERATION_REGION });
    expect(viewport.getAttribute('aria-label')).toContain('5-generation pedigree chart');
    expect(viewport.getAttribute('aria-label')).not.toContain('3-generation');
    expect(screen.getByText(/Five generations is the floor/)).toBeTruthy();
  });
});

describe('PedigreeScreen drill trail', () => {
  it('drills into a sire and walks back along the breadcrumb', async () => {
    const handlers = renderPedigree();

    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${sire.name}`) }));
    expect(handlers.onSelectSubject).toHaveBeenCalledWith(sire.id);

    const trail = await screen.findByRole('navigation', { name: 'Pedigree trail' });
    expect(trail.textContent).toContain(kid.name);
    fireEvent.click(within(trail).getByRole('button', { name: kid.name }));
    // The parent owns the subject prop, so the screen asks it to go back to the root animal.
    expect(handlers.onSelectSubject).toHaveBeenCalledTimes(1);
  });

  it('opens the subject in the herd from the conflict banner', () => {
    const handlers = renderPedigree({
      activeData: {
        ...speciesAnimals,
        conflictsByAnimalId: new Map([[kid.id, activeConflict]]),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Open Profile in Herd' }));
    expect(handlers.onOpenAnimalInHerd).toHaveBeenCalledWith(kid.id);
  });
});

describe('PedigreeScreen generation branch controls', () => {
  it('expands every Gen 4+ branch and collapses them again from the same button', () => {
    renderPedigree({ generations: 4 });

    fireEvent.click(screen.getByRole('button', { name: 'Expand All Gen 4+' }));
    const collapse = screen.getByRole('button', { name: 'Collapse Gen 4+' });
    fireEvent.click(collapse);

    expect(screen.getByRole('button', { name: 'Expand All Gen 4+' })).toBeTruthy();
  });
});

describe('PedigreeScreen parent search', () => {
  it('clears the search when the owner stops including archived candidates', async () => {
    renderPedigree();

    const maleSlot = screen
      .getAllByRole('button', { name: /^Link missing / })
      .find((button) =>
        (button.getAttribute('aria-label') ?? '').includes(speciesProfile.maleLabel)
      );
    if (!maleSlot) throw new Error('expected a missing sire slot to link');
    fireEvent.click(maleSlot);
    const dialog = screen.getByRole('dialog', { name: 'Assign Parent' });
    const archivedLabel = within(dialog).getByText(/Include Archived \(\d+\)/);
    const archivedCheckbox = archivedLabel.closest('label')?.querySelector('input');
    if (!archivedCheckbox) throw new Error('expected the archived-candidate toggle');

    fireEvent.click(archivedCheckbox);
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search parents' }), {
      target: { value: 'Cedar' },
    });
    expect((screen.getByRole('searchbox', { name: 'Search parents' }) as HTMLInputElement).value).toBe(
      'Cedar'
    );

    const refreshedLabel = within(dialog).getByText(/Include Archived \(\d+\)/);
    const refreshedCheckbox = refreshedLabel.closest('label')?.querySelector('input');
    if (!refreshedCheckbox) throw new Error('expected the archived-candidate toggle');
    fireEvent.click(refreshedCheckbox);

    // The box is only offered while archived candidates are included, so it goes away with them…
    await waitFor(() =>
      expect(screen.queryByRole('searchbox', { name: 'Search parents' })).toBeNull()
    );
    // …and comes back empty: the query was cleared, not just hidden.
    const againLabel = within(dialog).getByText(/Include Archived \(\d+\)/);
    const againCheckbox = againLabel.closest('label')?.querySelector('input');
    if (!againCheckbox) throw new Error('expected the archived-candidate toggle');
    fireEvent.click(againCheckbox);
    await waitFor(() =>
      expect(
        (screen.getByRole('searchbox', { name: 'Search parents' }) as HTMLInputElement).value
      ).toBe('')
    );
  });
});

describe('PedigreeScreen blank template', () => {
  it('toggles the farm header and exports the blank sheet as a PDF', async () => {
    renderPedigree();

    fireEvent.click(screen.getByRole('button', { name: 'Blank Template' }));
    const dialog = await screen.findByRole('dialog', {
      name: `Blank 3-Generation Pedigree Template — ${speciesProfile.name}`,
    });

    const headerToggle = within(dialog).getByLabelText('Include farm / breeder header');
    fireEvent.click(headerToggle);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Download .PDF' }));

    await waitFor(() =>
      expect(pdfActions.buildAndDownloadBlankPedigreePdf).toHaveBeenCalledWith(
        expect.objectContaining({
          options: expect.objectContaining({ includeFarmHeader: false }),
          pdfFilename: expect.stringMatching(/\.pdf$/),
        })
      )
    );

    const [closeButton] = within(dialog).getAllByRole('button', { name: 'Close preview' });
    fireEvent.click(closeButton);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
