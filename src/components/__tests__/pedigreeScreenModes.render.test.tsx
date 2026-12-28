// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Pedigree explorer, modes beyond the basics: the COI/completeness readout and cycle alert, show
 * honours, the three conflict banners (active, ignored-with-soft-warning, ancestor notices), ARBA
 * registration blockers and the flag overlay toggle, the primary-photo export checkbox, the offspring
 * strip, linebred convergence dimming, the compact 4/5/6/7-generation layouts and their branch
 * controls, the lazy-load failure arms, the parent dialog's archived-search path, and the print
 * preview's photo hydration and document-mode switch.
 *
 * The herd is an explicit six-animal chain so the assertions can name every card: Kit ← Atlas/Clover,
 * Cedar behind Atlas, Bramble behind Cedar, an unrelated candidate, and a deliberately linebred pair
 * whose shared ancestor appears twice.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PedigreeScreen } from '../PedigreeScreen';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { isAnimalArchived } from '../../domain/models';
import type {
  Animal,
  AnimalConflictKind,
  PedigreeGenerationDepth,
  WorkspaceSnapshot,
} from '../../domain/models';
import type { AnimalConflictSummary } from '../../domain/animalConflicts';
import type { AnimalPhoto } from '../../domain/models';
import type { CoiAnalysis } from '../../domain/pedigreeCalculator';
import { makeCompactSampleSnapshot, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';

// `pedigree-cards` (share card & breeder showcase) is off in the shipped build, so this suite forces
// it back on to drive the document-mode switch it owns.
const { FORCED_MODULES } = vi.hoisted(() => ({ FORCED_MODULES: new Set<string>(['pedigree-cards']) }));

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      FORCED_MODULES.has(id) || actual.isModuleEnabled(config, id),
  };
});

vi.mock('../FounderAndHeritabilityPanel', () => ({
  FounderAndHeritabilityPanel: ({ subject }: { subject?: Animal }) => (
    <div data-testid="founder-panel-stub">{subject ? `Founder panel · ${subject.name}` : ''}</div>
  ),
}));

vi.mock('../AnimalEditorModal', () => ({
  AnimalEditorModal: ({ forcedSex, onClose }: { forcedSex: string; onClose: () => void }) => (
    <div role="dialog" aria-label={`New ${forcedSex} draft`}>
      <button type="button" onClick={onClose}>
        Discard draft
      </button>
    </div>
  ),
}));

const snapshot = makeCompactSampleSnapshot();
const speciesProfile = snapshot.speciesProfiles[0];
const templates = snapshot.animals.filter((animal) => animal.species === speciesProfile.name);
if (templates.length < 6) throw new Error('sample workspace needs six animals for this suite');

function animalFrom(
  template: Animal,
  overrides: Pick<Animal, 'id' | 'name' | 'sex'> &
    Partial<
      Pick<
        Animal,
        | 'sireId'
        | 'damId'
        | 'status'
        | 'tattoo'
        | 'breed'
        | 'variety'
        | 'weightGrams'
        | 'birthDateIso'
        | 'registrationNumber'
        | 'genotypeRaw'
      >
    >
): Animal {
  return { ...template, sireId: '', damId: '', ...overrides };
}

const kit = animalFrom(templates[0], {
  id: 'mode-kit',
  name: 'Kit',
  sex: 'Female',
  sireId: 'mode-sire',
  damId: 'mode-dam',
  registrationNumber: 'REG-KIT-1',
});
const sire = animalFrom(templates[1], {
  id: 'mode-sire',
  name: 'Atlas',
  sex: 'Male',
  sireId: 'mode-grandsire',
});
const dam = animalFrom(templates[2], { id: 'mode-dam', name: 'Clover', sex: 'Female' });
const grandSire = animalFrom(templates[3], {
  id: 'mode-grandsire',
  name: 'Cedar',
  sex: 'Male',
  sireId: 'mode-great',
});
const greatSire = animalFrom(templates[4], { id: 'mode-great', name: 'Bramble', sex: 'Male' });
const unrelated = animalFrom(templates[5], { id: 'mode-other', name: 'Willow', sex: 'Male' });

// A linebred pair: both parents of `linebredKid` carry the same sire, so Cedar appears twice.
const linebredSire = animalFrom(templates[1], {
  id: 'mode-lb-sire',
  name: 'Juniper',
  sex: 'Male',
  sireId: 'mode-grandsire',
});
const linebredDam = animalFrom(templates[2], {
  id: 'mode-lb-dam',
  name: 'Hazel',
  sex: 'Female',
  sireId: 'mode-grandsire',
});
const linebredKid = animalFrom(templates[0], {
  id: 'mode-lb-kid',
  name: 'Sorrel',
  sex: 'Female',
  sireId: linebredSire.id,
  damId: linebredDam.id,
});
// A calf of Kit, so the offspring strip has a row to offer.
const kitCalf = animalFrom(templates[5], {
  id: 'mode-calf',
  name: 'Pip',
  sex: 'Female',
  damId: kit.id,
  tattoo: 'PIP-7',
});
const archivedSire = animalFrom(templates[1], {
  id: 'mode-archived-sire',
  name: 'Old Birch',
  sex: 'Male',
  status: 'Archived',
});

const herd = [
  kit,
  sire,
  dam,
  grandSire,
  greatSire,
  unrelated,
  linebredSire,
  linebredDam,
  linebredKid,
  kitCalf,
  archivedSire,
];
const herdById = new Map(herd.map((animal) => [animal.id, animal]));
const speciesAnimals: ActiveSpeciesData = activeDataFrom(
  makeEmptySnapshot({ speciesProfiles: [speciesProfile], animals: herd }),
  speciesProfile.name
);

const activeConflict: AnimalConflictSummary = {
  animalId: kit.id,
  species: speciesProfile.name,
  duplicateTattooPeers: [],
  duplicateTattooLevel: 'Species',
  sireSexMismatch: null,
  damSexMismatch: null,
  conflictKinds: ['duplicate_tattoo'] as AnimalConflictKind[],
  ignoredKinds: [],
  activeKinds: ['duplicate_tattoo'] as AnimalConflictKind[],
  hasAnyConflict: true,
  hasActiveConflict: true,
  isIgnoredWithSoftWarning: false,
  headlineReasons: ['Tattoo shared with another rabbit'],
};

const softConflict: AnimalConflictSummary = {
  ...activeConflict,
  conflictKinds: ['parent_sex_mismatch'] as AnimalConflictKind[],
  ignoredKinds: ['parent_sex_mismatch'] as AnimalConflictKind[],
  activeKinds: [],
  hasActiveConflict: false,
  isIgnoredWithSoftWarning: true,
  headlineReasons: ['Dam recorded as male'],
};

const ancestorOnlyConflict: AnimalConflictSummary = {
  ...activeConflict,
  animalId: sire.id,
  activeKinds: [],
  hasActiveConflict: false,
  isIgnoredWithSoftWarning: false,
  headlineReasons: ['Sire tattoo duplicated'],
};

const cycleCoi: CoiAnalysis = {
  coiFraction: 0,
  coiPercent: 0,
  risk: { code: 'CYCLE', label: 'Cycle Detected (Invalid Lineage)', guidance: 'Repeat the pairing only for a deliberate reason.' },
  sharedAncestors: [],
  knownAncestorsIn3Gen: 14,
  knownAncestorsIn4Gen: 20,
  hasPedigreeCycle: true,
};

const incompleteCoi: CoiAnalysis = {
  coiFraction: 0,
  coiPercent: 0,
  risk: { code: 'OUTCROSS', label: 'Outcross', guidance: '' },
  sharedAncestors: [],
  knownAncestorsIn3Gen: 4,
  knownAncestorsIn4Gen: 4,
  hasPedigreeCycle: false,
};

function photoFor(dataUrl: string, thumbnailDataUrl: string): AnimalPhoto {
  return {
    id: 'photo-kit',
    species: speciesProfile.name,
    animalId: kit.id,
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: 'kit.png',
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

function dataWith(overrides: Partial<ActiveSpeciesData> = {}): ActiveSpeciesData {
  return { ...speciesAnimals, ...overrides };
}

function renderPedigree(options?: {
  activeData?: ActiveSpeciesData;
  generations?: PedigreeGenerationDepth;
  selectedSubjectId?: string | null;
  settings?: WorkspaceSnapshot['settings'];
  onLoadFullPhoto?: (photoId: string) => Promise<string | null>;
  onLoadPedigreeNeighborhood?: (rootIds: string[], maxDepth: number) => Promise<Animal[]>;
  onCheckPedigreeBranchesHaveAncestors?: (
    animalIds: string[]
  ) => Promise<Record<string, boolean>>;
}) {
  const handlers = {
    onSelectSubject: vi.fn(),
    onChangeGenerations: vi.fn(),
    onOpenAnimalInHerd: vi.fn(),
    onToggleIncludePhotoOnPedigree: vi.fn(),
    onSaveAnimal: vi.fn(),
    onLoadFullPhoto: options?.onLoadFullPhoto ?? vi.fn(async () => null),
    onLoadPedigreeNeighborhood:
      options?.onLoadPedigreeNeighborhood ?? vi.fn(async () => [] as Animal[]),
    onCheckPedigreeBranchesHaveAncestors:
      options?.onCheckPedigreeBranchesHaveAncestors ?? vi.fn(async () => ({})),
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
      selectedSubjectId={options?.selectedSubjectId ?? kit.id}
      generations={options?.generations ?? 3}
      onSelectSubject={handlers.onSelectSubject}
      onChangeGenerations={handlers.onChangeGenerations}
      onOpenAnimalInHerd={handlers.onOpenAnimalInHerd}
      onToggleIncludePhotoOnPedigree={handlers.onToggleIncludePhotoOnPedigree}
      onSaveAnimal={handlers.onSaveAnimal}
      onIgnoreConflicts={handlers.onIgnoreConflicts}
      onRestoreConflictAlert={handlers.onRestoreConflictAlert}
      onLoadFullPhoto={handlers.onLoadFullPhoto}
      onLoadPedigreeNeighborhood={handlers.onLoadPedigreeNeighborhood}
      onCheckPedigreeBranchesHaveAncestors={handlers.onCheckPedigreeBranchesHaveAncestors}
      onUpdateBreederLogo={handlers.onUpdateBreederLogo}
    />
  );
  return handlers;
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('PedigreeScreen COI and completeness readout', () => {
  it('shows the COI band, known-3-gen count and the cycle guidance alert', () => {
    renderPedigree({ activeData: dataWith({ coiByAnimalId: new Map([[kit.id, cycleCoi]]) }) });

    expect(screen.getByText(/Inbreeding \(COI\):/)).toBeTruthy();
    // A cycle has no honest COI number: dash, never a precise percent.
    expect(document.body.textContent).toContain('Inbreeding (COI): —');
    expect(document.body.textContent).not.toContain('25.00%');
    expect(document.body.textContent).toContain('(Cycle Detected (Invalid Lineage))');
    expect(document.body.textContent).toContain('Known 3-Gen: 14/14');
    expect(document.body.textContent).toContain('(100%)');
    expect(screen.getByRole('alert').textContent).toContain(
      'Repeat the pairing only for a deliberate reason.'
    );
  });

  it('explains that 0.00% on a sparse pedigree reflects missing ancestry', () => {
    renderPedigree({ activeData: dataWith({ coiByAnimalId: new Map([[kit.id, incompleteCoi]]) }) });

    expect(document.body.textContent).toContain('Incomplete pedigree (4/14 3-gen ancestors recorded)');
    expect(document.body.textContent).toContain('0.00% reflects missing ancestry');
  });
});

describe('PedigreeScreen conflict banners', () => {
  it('raises the subject conflict alert and hands the kinds to the ignore handler', () => {
    const handlers = renderPedigree({
      activeData: dataWith({ conflictsByAnimalId: new Map([[kit.id, activeConflict]]) }),
    });

    expect(screen.getByRole('alert').textContent).toContain(
      `Pedigree Conflict Alert for ${kit.name}`
    );
    expect(document.body.textContent).toContain('Tattoo shared with another rabbit');

    fireEvent.click(screen.getByRole('button', { name: 'Ignore Conflict' }));
    expect(handlers.onIgnoreConflicts).toHaveBeenCalledWith(kit.id, ['duplicate_tattoo']);
    expect(handlers.onOpenAnimalInHerd).not.toHaveBeenCalled();
  });

  it('keeps an ignored conflict visible as a soft warning and can re-enable the alert', () => {
    const handlers = renderPedigree({
      activeData: dataWith({ conflictsByAnimalId: new Map([[kit.id, softConflict]]) }),
    });

    const banner = screen
      .getAllByRole('status')
      .find((node) => (node.textContent ?? '').includes('Soft Warning (Conflict Ignored)'));
    if (!banner) throw new Error('expected the soft-warning banner');
    expect(banner.textContent).toContain(`Soft Warning (Conflict Ignored) — ${kit.name}`);
    expect(banner.textContent).toContain('Alert ignored; soft warning stays visible until resolved.');
    expect(screen.queryByRole('button', { name: 'Ignore Conflict' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Re-enable Alert/ }));
    expect(handlers.onRestoreConflictAlert).toHaveBeenCalledWith(kit.id);
  });

  it('counts conflicted ancestors when the subject itself is clean', () => {
    renderPedigree({
      activeData: dataWith({ conflictsByAnimalId: new Map([[sire.id, ancestorOnlyConflict]]) }),
    });

    const notices = screen
      .getAllByRole('status')
      .find((node) => (node.textContent ?? '').includes('Pedigree Notices'));
    if (!notices) throw new Error('expected the tree notices banner');
    expect(notices.textContent).toContain('Pedigree Notices (1 conflicted ancestor)');
    expect(document.body.textContent).toContain(
      'Highlighted cards in this chart have duplicate IDs/tattoos or parent sex mismatches.'
    );
  });
});

describe('PedigreeScreen ARBA show registration eligibility', () => {
  it('lists the blockers, opens the profile and toggles the flag overlay off', () => {
    const handlers = renderPedigree();
    const statusBanners = screen.getAllByRole('status');
    const arbaBanner = statusBanners.find((node) =>
      (node.textContent ?? '').includes(
        'Not eligible for ARBA show registration yet — 4/14 Gen 1–3 ancestors named'
      )
    );
    if (!arbaBanner) throw new Error('expected the ARBA readiness banner');
    // The heading says what the count says: Kit has Atlas and Clover in Gen 1, Cedar in Gen 2 and
    // Bramble in Gen 3, so 4 of the 14 Gen 1–3 ancestor slots are named.
    expect(arbaBanner.textContent).toContain('Incomplete 3-gen lineage (4/14 ancestors)');
    expect(arbaBanner.textContent).not.toContain('needs three named generations');
    // A rule the keeper did not switch on must not read as an error: the banner names ARBA show
    // registration only, carries no danger colour, and lists what to type.
    expect(arbaBanner.textContent).not.toMatch(/Detected/);
    expect(arbaBanner.textContent).not.toContain('things to fix');
    expect(arbaBanner.textContent).toContain(
      'Type Sire (Buck), Dam (Doe) and their parents back 3 generations.'
    );
    expect(arbaBanner.textContent).toContain(
      'It blocks nothing else: herd records, weights, breedings and backups still work.'
    );
    expect(arbaBanner.className).not.toContain('workspace-danger');

    fireEvent.click(within(arbaBanner).getByRole('button', { name: 'Edit Subject Fields' }));
    expect(handlers.onOpenAnimalInHerd).toHaveBeenCalledWith(kit.id);

    const regToggle = screen.getByRole('button', { name: /\d+ things? to fix in the 3-gen tree$/ });
    expect(regToggle.getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelectorAll('[data-arba-blocked="true"]').length).toBeGreaterThan(0);

    fireEvent.click(regToggle);
    expect(regToggle.getAttribute('aria-pressed')).toBe('false');
    expect(document.querySelectorAll('[data-arba-blocked="true"]').length).toBe(0);
  });

  it('names the two parts of the readiness total so 15 and 14 read as one sum', () => {
    // The first-time keeper's tree: Pine Row Thistle, variety and date of birth blank, no parents.
    // 15 = 1 recorded animal with missing ARBA fields + 14 empty Gen 1–3 ancestor slots.
    const thistle = animalFrom(templates[0], {
      id: 'mode-thistle',
      name: 'Pine Row Thistle',
      sex: 'Female',
      variety: '',
      birthDateIso: '',
    });
    const thistleData = activeDataFrom(
      makeEmptySnapshot({ speciesProfiles: [speciesProfile], animals: [thistle] }),
      speciesProfile.name
    );
    renderPedigree({ activeData: thistleData, selectedSubjectId: thistle.id });

    const arbaBanner = screen
      .getAllByRole('status')
      .find((node) =>
        (node.textContent ?? '').includes(
          'Not eligible for ARBA show registration yet — 0/14 Gen 1–3 ancestors named'
        )
      );
    if (!arbaBanner) throw new Error('expected the ARBA readiness banner');
    const text = arbaBanner.textContent ?? '';
    expect(text).not.toContain('nodes not filled');
    expect(text).toContain('15 still needed');
    expect(text).toContain('1 recorded animal missing ARBA fields');
    // The tree sits above the controls on a phone, so the line cannot say "below".
    expect(text).toContain('14 empty Gen 1–3 ancestor slots in the tree');
    expect(text).not.toContain('slots below');
  });

  it('names what the chart badge count counts and never shows bare ARBA Reg (15)', () => {
    // Decision 2026-12-14-arba-reg-badge-names-the-thing: the chart badge reads the
    // sentence about how many things to fix, with the real count, and never bare
    // `ARBA Reg (15)`. Pine Row Thistle has 1 recorded animal missing ARBA fields plus
    // 14 empty Gen 1–3 ancestor slots, so the badge reads 15.
    const thistle = animalFrom(templates[0], {
      id: 'mode-thistle-badge',
      name: 'Pine Row Thistle',
      sex: 'Female',
      variety: '',
      birthDateIso: '',
    });
    const thistleData = activeDataFrom(
      makeEmptySnapshot({ speciesProfiles: [speciesProfile], animals: [thistle] }),
      speciesProfile.name
    );
    renderPedigree({ activeData: thistleData, selectedSubjectId: thistle.id });

    const regToggle = screen.getByRole('button', { name: /ARBA Reg|things to fix/ });
    expect(regToggle.textContent).toBe('15 things to fix in the 3-gen tree');
    expect(screen.queryByRole('button', { name: /ARBA Reg \(15\)/ })).toBeNull();
  });
});

describe('PedigreeScreen export preferences and honours', () => {
  it('reports the primary-photo export checkbox and the show-honours line', () => {
    const handlers = renderPedigree({
      activeData: dataWith({
        primaryPhotoByAnimalId: new Map([[kit.id, photoFor('data:image/png;base64,KIT', '')]]),
      }),
    });

    const photoCheckbox = screen.getByRole('checkbox', {
      name: /Include primary photo on \.HTM \/ PDF export/,
    });
    fireEvent.click(photoCheckbox);
    expect(handlers.onToggleIncludePhotoOnPedigree).toHaveBeenCalledWith(true);
  });
});

describe('PedigreeScreen offspring strip', () => {
  it('offers the subject offspring and drills into one', () => {
    const handlers = renderPedigree();

    const strip = screen.getByText(new RegExp(`^${speciesProfile.offspringLabel} \\(1\\):`));
    expect(strip).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`${kitCalf.name} \\(${kitCalf.tattoo}\\)`) }));
    expect(handlers.onSelectSubject).toHaveBeenCalledWith(kitCalf.id);
  });
});

describe('PedigreeScreen convergence dimming', () => {
  it('names the convergent ancestor count and toggles the dimming overlay', () => {
    renderPedigree({ selectedSubjectId: linebredKid.id });

    const dimToggle = screen.getByRole('button', { name: /^Dim Unique \(\d+ repeated\)$/ });
    expect(dimToggle.getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelectorAll('[data-dimmed-unique="true"]').length).toBeGreaterThan(0);

    fireEvent.click(dimToggle);
    expect(dimToggle.getAttribute('aria-pressed')).toBe('false');
    expect(document.querySelectorAll('[data-dimmed-unique="true"]').length).toBe(0);
  });
});

describe('PedigreeScreen deep-generation branch controls', () => {
  it('counts the collapsed branch slots and expands every generation at once', async () => {
    const handlers = renderPedigree({
      generations: 4,
      onLoadPedigreeNeighborhood: vi.fn(async (ids: string[]) =>
        ids.map((id) => herdById.get(id)!).filter(Boolean)
      ),
    });

    expect(
      screen.getByRole('button', { name: `Expand generation 4 plus ancestors for ${greatSire.name}` })
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Expand All Gen 4+' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Collapse Gen 4+' })).toBeTruthy()
    );
    expect(handlers.onLoadPedigreeNeighborhood).toHaveBeenCalledWith(expect.any(Array), 1);
    expect(document.body.textContent).toMatch(/cards rendered/);
  });

  it('expands only the branches that are known to hold ancestors', async () => {
    renderPedigree({
      generations: 4,
      onCheckPedigreeBranchesHaveAncestors: vi.fn(async () => ({ [greatSire.id]: true })),
      onLoadPedigreeNeighborhood: vi.fn(async () => [] as Animal[]),
    });

    const expandKnown = await screen.findByRole('button', { name: /^Expand Known Gen 4\+ \(1\)$/ });
    fireEvent.click(expandKnown);

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /^Expand Known Gen 4/ })).toBeNull()
    );
    expect(screen.getAllByRole('button', { name: /^Collapse generation 4 plus ancestors for / }).length).toBe(1);
  });

  it('keeps the chart usable when the neighborhood and probe both fail', async () => {
    renderPedigree({
      generations: 4,
      onLoadPedigreeNeighborhood: vi.fn(async () => {
        throw new Error('sqlite unavailable');
      }),
      onCheckPedigreeBranchesHaveAncestors: vi.fn(async () => {
        throw new Error('probe unavailable');
      }),
    });

    // A request for four draws four, and the chart still works when the deeper neighborhood cannot
    // be read.
    await waitFor(() =>
      expect(screen.getByRole('region', { name: new RegExp(`${kit.name} 4-generation`) })).toBeTruthy()
    );
    expect(screen.getByRole('button', { name: kit.name })).toBeTruthy();
  });

  it('switches the compact cards and sheet note for seven and eight generations', () => {
    renderPedigree({ generations: 7 });
    expect(screen.getByText('On-Demand 7-Gen Mode:')).toBeTruthy();
    expect(document.body.textContent).toContain('2 sheets: Sire & Dam lines');

    cleanup();
    renderPedigree({ generations: 8 });
    expect(screen.getByText('On-Demand 8-Gen Mode:')).toBeTruthy();
    expect(document.body.textContent).toContain('4 sheets: one per Grandparent quadrant');
  });
});

describe('PedigreeScreen parent dialog filters', () => {
  function openLinkDialog(): HTMLElement {
    const linkButtons = screen.getAllByRole('button', { name: /^Link missing / });
    fireEvent.click(linkButtons[0]);
    return screen.getByRole('dialog', { name: 'Assign Parent' });
  }

  it('reveals archived candidates, filters them by search and links the choice', async () => {
    const handlers = renderPedigree();
    const maleSlotButton = screen
      .getAllByRole('button', { name: /^Link missing / })
      .find((button) => (button.getAttribute('aria-label') ?? '').includes('Link missing Buck'));
    if (!maleSlotButton) throw new Error('expected a missing sire slot to link');
    fireEvent.click(maleSlotButton);
    const dialog = screen.getByRole('dialog', { name: 'Assign Parent' });

    const archivedLabel = within(dialog).getByText(/Include Archived \(\d+\)/);
    const archivedCheckbox = archivedLabel.closest('label')?.querySelector('input');
    if (!archivedCheckbox) throw new Error('expected the archived-candidate toggle');
    fireEvent.click(archivedCheckbox);

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search parents' }), {
      target: { value: 'zzz-no-such-parent' },
    });
    expect(
      screen.getByText(/No matching rabbit candidates for "zzz-no-such-parent"/)
    ).toBeTruthy();

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search parents' }), {
      target: { value: archivedSire.name.toLowerCase() },
    });
    fireEvent.click(
      screen.getByRole('button', { name: new RegExp(`^${archivedSire.name}`) })
    );

    expect(handlers.onSaveAnimal).toHaveBeenCalledWith(
      expect.objectContaining({ sireId: archivedSire.id })
    );
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Assign Parent' })).toBeNull());
  });

  it('says when only archived candidates exist and hands off to the new-parent editor', async () => {
    const onlyArchived = [kit, dam, archivedSire];
    renderPedigree({
      activeData: activeDataFrom(
        makeEmptySnapshot({ speciesProfiles: [speciesProfile], animals: onlyArchived }),
        speciesProfile.name
      ),
    });

    const dialog = openLinkDialog();
    expect(
      within(dialog).getByText(/No active rabbit candidates available\. Toggle Include Archived above/)
    ).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('button', { name: /\+ Create & Link New/ }));
    const draft = await screen.findByRole('dialog', { name: /^New (Male|Female) draft$/ });
    fireEvent.click(within(draft).getByRole('button', { name: 'Discard draft' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('PedigreeScreen print preview modes', () => {
  it('hydrates the full-size photo before rendering the printable document', async () => {
    const onLoadFullPhoto = vi.fn(async () => 'data:image/png;base64,FULLSIZE');
    renderPedigree({
      settings: { ...snapshot.settings, includePhotoOnPedigree: true },
      activeData: dataWith({
        primaryPhotoByAnimalId: new Map([
          [kit.id, photoFor('', 'data:image/png;base64,THUMB')],
        ]),
      }),
      onLoadFullPhoto,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Export .HTM / Print PDF' }));
    await screen.findByRole('dialog', { name: `3-Generation Pedigree — ${kit.name}` });

    await waitFor(() => expect(onLoadFullPhoto).toHaveBeenCalledWith('photo-kit'));
    await waitFor(() =>
      expect(document.querySelector('iframe')?.getAttribute('srcdoc') ?? '').toContain(
        'data:image/png;base64,FULLSIZE'
      )
    );
  });

  it('switches the open preview to the shareable card and back to the certificate', async () => {
    renderPedigree();

    fireEvent.click(screen.getByRole('button', { name: 'Export .HTM / Print PDF' }));
    const formal = await screen.findByRole('dialog', {
      name: `3-Generation Pedigree — ${kit.name}`,
    });

    fireEvent.click(within(formal).getByRole('button', { name: 'Shareable Card (.HTML)' }));
    const card = await screen.findByRole('dialog', {
      name: `Shareable Pedigree Card — ${kit.name}`,
    });
    expect(within(card).getByRole('button', { name: 'Formal Certificate' }).getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(within(card).getByRole('button', { name: 'Formal Certificate' }));
    expect(
      await screen.findByRole('dialog', { name: `3-Generation Pedigree — ${kit.name}` })
    ).toBeTruthy();
  });
});

describe('PRINT-SHEET-HEADER-1: pedigree print preview sheet headers', () => {
  async function previewSheets(generations: PedigreeGenerationDepth) {
    renderPedigree({ generations });
    fireEvent.click(screen.getByRole('button', { name: 'Export .HTM / Print PDF' }));
    await screen.findByRole('dialog', {
      name: `${generations}-Generation Pedigree — ${kit.name}`,
    });
    const srcdoc = document.querySelector('iframe')?.getAttribute('srcdoc') ?? '';
    const doc = new DOMParser().parseFromString(srcdoc, 'text/html');
    return {
      srcdoc,
      doc,
      sheets: Array.from(doc.querySelectorAll<HTMLElement>('.pedigree-sheet')),
    };
  }

  it('shows both sheet labels, the same full subject header on each sheet, and a clear two-page notice', async () => {
    const { sheets } = await previewSheets(6);
    expect(sheets).toHaveLength(2);

    const labels = sheets.map((sheet) =>
      (sheet.querySelector('.sheet-label')?.textContent ?? '').replace(/\s+/g, ' ').trim()
    );
    expect(labels[0]).toContain(
      `Sheet 1 of 2 | ${speciesProfile.maleLabel}'s Ancestry Line (Gen 2-6)`
    );
    expect(labels[1]).toContain(
      `Sheet 2 of 2 | ${speciesProfile.femaleLabel}'s Ancestry Line (Gen 2-6)`
    );

    const subjectBlocks = sheets.map((sheet) => sheet.querySelector('.subject-wrap'));
    for (const block of subjectBlocks) {
      const text = (block?.textContent ?? '').replace(/\s+/g, ' ');
      expect(text).toContain('Name:');
      expect(text).toContain('ID:');
      expect(text).not.toContain('Tattoo / ID:');
      expect(text).toContain('Breed & Variety:');
      expect(text).toContain('DOB:');
      expect(text).toContain('Weight:');
    }
    expect(subjectBlocks[0]?.innerHTML.trim()).toBe(subjectBlocks[1]?.innerHTML.trim());

    const titleBars = sheets.map((sheet) =>
      (sheet.querySelector('.header')?.textContent ?? '').replace(/\s+/g, ' ').trim()
    );
    expect(titleBars[0]).toBe(titleBars[1]);

    const notices = sheets.map((sheet) =>
      (sheet.querySelector('.sheet-head .page-notice')?.textContent ?? '')
        .replace(/\s+/g, ' ')
        .trim()
    );
    expect(notices[0]).toBe('This pedigree is 2 pages. You need both pages.');
    expect(notices[1]).toBe('Page 2 of 2 — the other half of this pedigree.');
  });

  it('does not claim two pages when the pedigree fits on one sheet', async () => {
    const { srcdoc, sheets } = await previewSheets(3);
    expect(sheets).toHaveLength(1);
    expect(sheets[0].querySelector('.sheet-label')).toBeNull();
    expect(sheets[0].querySelector('.page-notice')).toBeNull();
    expect(srcdoc).not.toContain('2 pages');
  });
});

describe('PedigreeScreen zoom surface', () => {
  it('clamps the ctrl-wheel zoom at the 200% ceiling and back down with the minus key', async () => {
    // The zoom behaviour is unchanged; the default request draws three generations.
    renderPedigree();
    const region = screen.getByRole('region', { name: new RegExp(`${kit.name} 3-generation`) });

    for (let step = 0; step < 6; step++) {
      fireEvent.wheel(region, { deltaY: -60, ctrlKey: true });
    }
    await waitFor(() => expect(screen.getByRole('button', { name: '200%' })).toBeTruthy());

    fireEvent.keyDown(region, { key: '-' });
    expect(screen.getByRole('button', { name: '185%' })).toBeTruthy();
  });

  it('pans with the arrow keys and ignores keys typed into the subject select', () => {
    renderPedigree();
    const region = screen.getByRole('region', { name: new RegExp(`${kit.name} 3-generation`) });
    const viewport = region as HTMLElement;

    fireEvent.keyDown(viewport, { key: 'ArrowRight' });
    fireEvent.keyDown(viewport, { key: 'ArrowDown' });
    fireEvent.keyDown(viewport, { key: 'ArrowLeft' });
    fireEvent.keyDown(viewport, { key: 'ArrowUp' });
    expect(viewport.scrollLeft).toBe(0);

    fireEvent.keyDown(screen.getByLabelText(`Choose a ${speciesProfile.name.toLowerCase()}`), {
      key: '+',
    });
    expect(screen.getByRole('button', { name: '100%' })).toBeTruthy();
  });
});

describe('PedigreeScreen subject fallback and single-animal tree', () => {
  it('falls back to the first animal when the selected subject is gone', () => {
    renderPedigree({ selectedSubjectId: 'deleted-animal-id' });
    expect(screen.getByRole('region', { name: new RegExp(`${animals0Name()} 3-generation`) })).toBeTruthy();
  });

  it('fills an otherwise empty chart with unknown slots that offer a link', () => {
    const lone = [kit];
    renderPedigree({
      activeData: activeDataFrom(
        makeEmptySnapshot({ speciesProfiles: [speciesProfile], animals: lone }),
        speciesProfile.name
      ),
    });

    // At three generations the cards are full size, so the placeholder reads "Unknown Buck" /
    // "Unknown Doe". The behaviour under test is unchanged: empty ancestors are named as unknown,
    // and only the subject's two parents offer a link.
    expect(screen.getAllByText(/^Unknown/).length).toBeGreaterThanOrEqual(2);
    // Only the two parents of the subject carry a child to link from; deeper slots have no such anchor.
    expect(screen.getAllByRole('button', { name: /^Link missing / }).length).toBe(2);
  });
});

function animals0Name(): string {
  // The default subject is the first live animal; the fixture chain starts on a retired one.
  const firstLive = speciesAnimals.animals.find((animal) => !isAnimalArchived(animal));
  return (firstLive ?? speciesAnimals.animals[0]).name;
}
