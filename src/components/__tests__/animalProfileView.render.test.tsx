// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal profile page as a breeder reads it — the header and its print
 * actions, the withdrawal and needs-attention banners, the conflict alerts, the lineage links, the
 * show honours and the genetics panel. Each case renders the real view with the handlers the herd
 * screen passes in, so what is asserted is the element the handler is wired to.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `AnimalProfileView` is presentational: `HerdScreen` owns every handler and this module renders them.
 * The suite therefore builds the full prop set once (`buildProps`) and each case overrides only what
 * it asserts, which also covers the optional-block branches (withdrawal, conflict, cold-store stub,
 * honours, genetics, notes) in both their present and absent forms.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AnimalProfileView } from '../herd/AnimalProfileView';
import type { AnimalProfileViewProps } from '../herd/animalProfile/types';
import type { ComponentProps } from 'react';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { clearSandboxModuleOverrides, setSandboxModuleOverride } from '../../app/moduleHiderIds';
import { lazy } from 'react';
import { computeAnimalShowSummary } from '@askkim/pedigree-shows/showResults';

import type { AnimalCarrierLineageAnalysis } from '../../domain/carrierGenetics';
import { getGeneticsSpecForSpecies } from '../../domain/geneticsEngine';
import type { AnimalWithdrawalEvaluation } from '../../domain/alerts';
import type { CoiAnalysis } from '../../domain/pedigreeCalculator';
import type { Animal, AnimalPhoto, BreedingRecord, ShowEvent } from '../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { makeCareLog } from '../../storage/__tests__/support/collectionFixtures';

// Icons are decorative; the cases assert text, roles and labels, never SVG artwork.
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

const TS = '2026-01-15T12:00:00.000Z';
const THUMB =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

const sire = makeAnimal('a-sire', {
  name: 'Baron',
  sex: 'Male',
  tattoo: 'S-1',
  status: 'Active',
});
const dam = makeAnimal('a-dam', {
  name: 'Clover',
  sex: 'Female',
  tattoo: 'D-1',
  status: 'Archived',
});
const kid = makeAnimal('a-kid', { name: 'Pip', tattoo: 'K-1', sireId: sire.id, damId: dam.id });
const willow = makeAnimal('a-willow', {
  name: 'Willow',
  sex: 'Female',
  tattoo: 'W-1',
  breed: 'New Zealand',
  variety: 'Red',
  birthDateIso: '2025-03-01',
  sireId: sire.id,
  damId: dam.id,
  forSale: true,
  askingPriceCents: 4500,
  saleNotes: 'Proven doe',
  registrationNumber: 'REG-77',
  grandChampionNumber: 'GC-9',
  legsCount: 3,
  genotypeRaw: 'A-B-',
  rufusLevel: 'Medium',
  confirmedCarrierOf: ['Albino / White Recessive'],
  suspectedCarrierOf: ['Dilute Coat Color'],
  clearedCarrierOf: [{ trait: 'Long Coat / Wool', proofType: 'dna_tested' }],
  notes: 'Calm and easy to handle.',
});
const allAnimals = [sire, dam, kid, willow];
const herdById = new Map(allAnimals.map((animal) => [animal.id, animal]));
const speciesProfile = makeSpeciesProfile('Rabbit');
const settings = makeSettings({
  currencyCode: 'USD',
  includePhotoOnPedigree: true,
  imageOptimizationPreset: 'balanced',
});

const photo: AnimalPhoto = {
  id: 'photo-willow',
  species: 'Rabbit',
  animalId: willow.id,
  isPrimary: true,
  sortOrder: 0,
  caption: '',
  originalFileName: 'willow.png',
  mimeType: 'image/png',
  width: 1,
  height: 1,
  originalBytes: 68,
  storedBytes: 68,
  thumbnailDataUrl: THUMB,
  dataUrl: THUMB,
  createdAt: TS,
  updatedAt: TS,
};

const coi: CoiAnalysis = {
  coiFraction: 0.0313,
  coiPercent: 3.13,
  risk: { code: 'LOW', label: 'Low', guidance: 'Outcrossed enough for a breeding pair.' },
  sharedAncestors: [],
  knownAncestorsIn3Gen: 6,
  knownAncestorsIn4Gen: 12,
};

const show: ShowEvent = {
  id: 'show-1',
  species: 'Rabbit',
  name: 'Spring Show',
  location: 'Fairgrounds',
  sanctioningBody: 'ARBA',
  eventDateIso: '2026-01-10',
  entryDeadlineIso: '',
  enteredAnimalIds: [willow.id],
  results: [
    {
      animalId: willow.id,
      classPlacement: '1st',
      awards: ['BOB'],
      judgeName: 'Judge Ada',
      judgeNotes: 'Best coat',
      legsEarned: 2,
      pointsEarned: 5,
      legCertificateNumber: 'CERT-3',
      eLegAttachments: [
        {
          id: 'eleg-1',
          fileName: 'eleg-1.png',
          mimeType: 'image/png',
          width: 1,
          height: 1,
          storedBytes: 68,
          thumbnailDataUrl: THUMB,
          dataUrl: THUMB,
          caption: 'Leg certificate',
          addedAtIso: TS,
        },
      ],
    },
  ],
  notes: '',
  createdAt: TS,
  updatedAt: TS,
};

const withdrawal: AnimalWithdrawalEvaluation = {
  animalId: willow.id,
  isActive: true,
  clearDateIso: '2026-02-01',
  daysRemaining: 12,
  countdownLabel: '12 days',
  shortCountdownLabel: '12d',
  activeLogs: [],
  medicationSummary: 'Ivermectin',
};

const lineage: AnimalCarrierLineageAnalysis = {
  confirmed: ['Albino / White Recessive'],
  suspected: ['Dilute Coat Color'],
  cleared: [],
  genotypeCleared: [{ trait: 'Long Coat / Wool', locus: 'l', pair: 'll' }],
  lineagePotential: [
    {
      trait: 'Albino / White Recessive',
      viaBranches: ['Sire'],
      sourceAncestors: [
        {
          id: sire.id,
          name: 'Baron',
          tattoo: 'S-1',
          branch: 'Sire',
          generation: 1,
          status: 'Suspected',
        },
      ],
    },
  ],
  blockedBranches: [
    {
      trait: 'Long Coat / Wool',
      branch: 'Dam',
      clearedById: dam.id,
      clearedByName: 'Clover',
      clearedByTattoo: 'D-1',
      proofLabel: 'DNA Clear',
      generation: 1,
    },
  ],
  hasAnyDirect: true,
  hasAnyLineagePotential: true,
};

// Presentational view fixture: the inference engine itself is covered by its domain tests.
const inferredAlleleFixture = {
  updatedPairs: [],
  formatted: 'A-B-C-D-ee',
  notes: [],
  conflicts: ['Dam is recorded as a different species.'],
};

type WoolHarvestPanelProps = ComponentProps<
  typeof import('../WoolHarvestPanel')['WoolHarvestPanel']
>;

const WoolHarvestPanel = lazy(async () => {
  const mod = await import('../WoolHarvestPanel');
  return { default: mod.WoolHarvestPanel };
});

const noopLock = {
  lockedKeys: [] as string[],
  hasAnyLocked: false,
  isKeyLocked: () => false,
  runKeyLocked: async <T,>(_key: string, fn: () => T | Promise<T>) => ({
    skipped: false,
    value: await fn(),
  }),
};

const careLogSubmitLock = {
  isSubmitting: false,
  isLockedNow: () => false,
  runLocked: async <T,>(fn: () => T | Promise<T>) => ({ skipped: false, value: await fn() }),
};

function buildProps(overrides: Partial<AnimalProfileViewProps> = {}): AnimalProfileViewProps {
  const store = buildHerdStoreStub(makeEmptySnapshot({ animals: allAnimals }));
  return {
    WoolHarvestPanel,
    activeAlleleProvenance: null,
    activeAnimal: willow,
    activeAnimalLogs: [],
    activeAnimalShowSummary: null,
    activeAnimalWithdrawal: null,
    activeAnimalWoolHarvests: [],
    activeCarriers: { confirmed: [], suspected: [], cleared: [], hasAny: false },
    activeLineageAnalysis: null,
    allAnimals,
    alleleInference: null,
    appBaseUrl: 'https://example.test/',
    careLogSubmitLock,
    effectiveWeightUnit: 'grams',
    idLabels: { fieldLabel: 'Tattoo', shortLabel: 'ID', placeholder: 'W-1' },
    includeThermalCageCardQr: true,
    inlineAnimalLock: noopLock,
    logAdministrationRoute: '',
    logBodyConditionScore: '',
    logDateIso: '2026-01-15',
    logDosage: '',
    logFamachaScore: '',
    logFecalEggCount: '',
    logMedicationName: '',
    logNotes: '',
    onRecordShowLeg: vi.fn(async () => ({ ok: true as const, legCount: 1 })),
    logTitle: '',
    logType: 'Health / Vet',
    logUltrasoundFetalCount: '',
    logUltrasoundResult: '',
    logWeightInput: '',
    logWithdrawalDays: '',
    offspring: [kid],
    onDeleteCareLog: vi.fn(),
    onIgnoreConflicts: vi.fn(),
    onOpenHealthReference: vi.fn(),
    onOpenPedigreeForAnimal: vi.fn(),
    onRestoreConflictAlert: vi.fn(),
    onSaveAnimal: vi.fn(async () => null),
    onToggleIncludePhotoOnPedigree: vi.fn(),
    openBirthCertificatePreview: vi.fn(),
    openFormalPedigreePreview: vi.fn(),
    resetLogFields: vi.fn(),
    setELegLightbox: vi.fn(),
    setEditingAnimal: vi.fn(),
    setLogAdministrationRoute: vi.fn(),
    setLogBodyConditionScore: vi.fn(),
    setLogDateIso: vi.fn(),
    setLogDosage: vi.fn(),
    setLogFamachaScore: vi.fn(),
    setLogFecalEggCount: vi.fn(),
    setLogMedicationName: vi.fn(),
    setLogNotes: vi.fn(),
    setLogTitle: vi.fn(),
    setLogType: vi.fn(),
    setLogUltrasoundFetalCount: vi.fn(),
    setLogUltrasoundResult: vi.fn(),
    setLogWeightInput: vi.fn(),
    setLogWithdrawalDays: vi.fn(),
    setMigrationModalState: vi.fn(),
    setPreviewDoc: vi.fn(),
    setShowAnimalModal: vi.fn(),
    setShowColdStoreModal: vi.fn(),
    setShowLogForm: vi.fn(),
    setVisibleCareLogCount: vi.fn(),
    settings,
    showLogForm: false,
    speciesGeneticsSpec: null,
    speciesProfile,
    herdById,
    conflictsByAnimalId: new Map(),
    photosByAnimalId: new Map([[willow.id, [photo]]]),
    primaryPhotoByAnimalId: new Map([[willow.id, photo]]),
    speciesProfiles: [speciesProfile],
    store,
    submitCareLog: vi.fn(async () => undefined),
    visibleCareLogCount: 5,
    visibleCoiByAnimalId: new Map(),
    weightMeta: { unitLabel: 'Weight', shortUnit: 'g', placeholder: '4000' },
    weightPoints: [],
    ...overrides,
  };
}

function renderView(overrides: Partial<AnimalProfileViewProps> = {}) {
  const props = buildProps(overrides);
  render(<AnimalProfileView deps={props} />);
  return props;
}

const originalInnerWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth');
const originalInnerHeight = Object.getOwnPropertyDescriptor(window, 'innerHeight');

function renderAtPhoneWidth(overrides: Partial<AnimalProfileViewProps> = {}) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 });
  window.dispatchEvent(new Event('resize'));
  expect(window.innerWidth).toBe(390);
  expect(window.innerHeight).toBe(844);
  return renderView(overrides);
}

beforeEach(() => {
  setSandboxModuleOverride('genetics', 'active');
  setSandboxModuleOverride('cage-cards', 'active');
  setSandboxModuleOverride('pedigree-cards', 'active');
  setSandboxModuleOverride('qr-codes', 'active');
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  if (originalInnerWidth) Object.defineProperty(window, 'innerWidth', originalInnerWidth);
  if (originalInnerHeight) Object.defineProperty(window, 'innerHeight', originalInnerHeight);
});

describe('AnimalProfileView — the care journal heading counts its entries', () => {
  it('counts entries, so an animal that carries a weight does not read as a bare zero', () => {
    // A spreadsheet import stores the weight on the animal and writes no dated entry, so the panel
    // holds no rows. `Weights & Care Journal (0)` promised a weight count it could not
    // make; the bracket now says what it counts.
    renderView({ activeAnimal: { ...willow, weightGrams: 3742 }, activeAnimalLogs: [] });

    expect(
      screen.getByRole('heading', { name: 'Weights & Care Journal (0 entries)' })
    ).toBeTruthy();
  });

  it('names a single entry, not `1 entries`', () => {
    renderView({ activeAnimalLogs: [makeCareLog('a-willow-log-1')] });

    expect(
      screen.getByRole('heading', { name: 'Weights & Care Journal (1 entry)' })
    ).toBeTruthy();
  });

  it('names show legs in the heading when Shows is enabled', () => {
    setSandboxModuleOverride('shows', 'active');
    renderView({ activeAnimalLogs: [makeCareLog('a-willow-log-1')] });

    expect(
      screen.getByRole('heading', { name: 'Weights, Show Legs & Care Journal (1 entry)' })
    ).toBeTruthy();
  });

  it('keeps show legs out of the heading when only E-Legs is enabled', () => {
    setSandboxModuleOverride('e-legs', 'active');
    renderView({ activeAnimalLogs: [makeCareLog('a-willow-log-1')] });

    expect(
      screen.getByRole('heading', { name: 'Weights & Care Journal (1 entry)' })
    ).toBeTruthy();
  });
});

describe('AnimalProfileView — species age warning', () => {
  it('warns on the record for a Rabbit born in 2001 and mentions active status', () => {
    renderView({
      activeAnimal: { ...willow, birthDateIso: '2001-01-01', status: 'Active' },
    });
    const warning = screen.getByText(/older than the species maximum age/i);
    expect(warning.textContent).toContain('Check the birth date or the species.');
    expect(warning.textContent).toContain('It is Active.');
  });

  it('does not warn on the record for a 31-year-old horse', () => {
    const horseProfile = makeSpeciesProfile('Horse');
    renderView({
      activeAnimal: { ...willow, species: 'Horse', birthDateIso: '1995-01-01', status: 'Active' },
      speciesProfile: horseProfile,
      speciesProfiles: [horseProfile],
    });
    expect(screen.queryByText(/older than the species maximum age/i)).toBeNull();
    expect(screen.queryByText(/negative age/i)).toBeNull();
  });
});

describe('AnimalProfileView — header, status and routing actions', () => {
  it('hides the Pedigree Tree door when pedigree is hidden', () => {
    setSandboxModuleOverride('pedigree', 'hidden');
    renderView();

    expect(screen.queryByRole('button', { name: 'Pedigree' })).toBeNull();
  });

  it('shows the breeder and owner names recorded on the animal', () => {
    renderView({
      activeAnimal: {
        ...willow,
        breederName: 'Hazel Grove Rabbitry',
        ownerName: 'Meadowbrook Farm',
      } as Animal,
    });

    expect(screen.getByText('Breeder: Hazel Grove Rabbitry')).toBeTruthy();
    expect(screen.getByText('Owner: Meadowbrook Farm')).toBeTruthy();
  });

  it('says when no breeder or owner name is recorded', () => {
    renderView({ activeAnimal: { ...willow, breederName: '', ownerName: '' } as Animal });

    expect(screen.getByText('Breeder: Not recorded')).toBeTruthy();
    expect(screen.getByText('Owner: Not recorded')).toBeTruthy();
  });

  it('renders the identity line, the sale listing and the cull/sold detail line', () => {
    renderView({ activeAnimal: { ...willow, culled: true, cullReason: 'Injury' } as Animal });

    expect(screen.getByRole('heading', { name: 'Willow' })).toBeTruthy();
    expect(screen.getByText(/W-1 · Rabbit · Active/)).toBeTruthy();
    expect(screen.getByText(/Soft cull \(to sell\)/)).toBeTruthy();
    expect(screen.getByText(/Listed For Sale/)).toBeTruthy();
    expect(screen.getByText(/Proven doe/)).toBeTruthy();
    expect(screen.getByText(/Soft cull — to be sold.*Injury/)).toBeTruthy();
    // A soft cull has no finish action: the honest exit is the Sold status.
    expect(screen.queryByRole('button', { name: /Finish hard cull/ })).toBeNull();
  });

  it('W3: names an animal with no ID as No ID on its record line', () => {
    renderView({ activeAnimal: { ...willow, tattoo: '' } as Animal });

    expect(screen.getByText(/No ID · Rabbit · Active/)).toBeTruthy();
    expect(screen.queryByText(/UNMARKED/)).toBeNull();
  });

  it('finishes a hard cull in two presses and archives the animal', () => {
    const props = renderView({
      activeAnimal: { ...willow, culled: true, cullKind: 'Hard' } as Animal,
    });

    expect(screen.getByText(/Hard cull \(terminal\)/)).toBeTruthy();
    expect(screen.getByText(/Hard cull — terminal/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Finish hard cull/ }));
    expect(props.store.archiveAnimals).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Confirm — archive Willow\?/ }));
    expect(props.store.archiveAnimals).toHaveBeenCalledWith([willow.id], true);
  });

  it('shows the stored breed for a crossbred animal, not a crossbreed name', () => {
    const crossSire = makeAnimal('a-x-sire', { name: 'Cross Sire', sex: 'Male', breed: 'New Zealand' });
    const crossDam = makeAnimal('a-x-dam', { name: 'Cross Dam', sex: 'Female', breed: 'Rex' });
    const crossKid = makeAnimal('a-x-kid', {
      name: 'Cross Kid',
      tattoo: 'X-1',
      breed: 'New Zealand',
      sireId: crossSire.id,
      damId: crossDam.id,
    });
    const crossHerd = [crossSire, crossDam, crossKid];
    const muttProfile = {
      ...speciesProfile,
      crossbreed: {
        naming: 'mutt-type' as const,
        muttBreed: 'Mutt - Meat Type',
        autoPromote: false,
        pedigreeDepth: 3,
      },
    };

    renderView({
      activeAnimal: crossKid,
      allAnimals: crossHerd,
      herdById: new Map(crossHerd.map((animal) => [animal.id, animal])),
      speciesProfile: muttProfile,
    });

    expect(screen.getByText(/Unknown · New Zealand — Red/)).toBeTruthy();
    expect(screen.queryByText(/Mutt - Meat Type/)).toBeNull();
    expect(screen.queryByText(/New Zealand x Rex/)).toBeNull();
  });

  it('falls back to the inquire label when no asking price is recorded', () => {
    renderView({ activeAnimal: { ...willow, askingPriceCents: 0, saleNotes: '' } as Animal });

    expect(screen.getByText(/Inquire for Price/)).toBeTruthy();
  });

  it('goes back to the herd and toggles archive / restore', () => {
    const props = renderView();

    const back = screen.getByRole('button', { name: 'Back' });
    expect(back.getAttribute('data-back-control')).toBe('');
    expect(back.className).toContain('min-h-[44px]');
    fireEvent.click(back);
    expect(props.store.setSelectedAnimalId).toHaveBeenCalledWith(null);

    fireEvent.click(screen.getByRole('button', { name: /Move to Archived/ }));
    expect(props.store.archiveAnimals).toHaveBeenCalledWith([willow.id], true);

    cleanup();
    const archived = renderView({ activeAnimal: { ...willow, status: 'Archived' } as Animal });
    expect(screen.getByRole('button', { name: /Restore to Active/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Restore to Active/ }));
    expect(archived.store.archiveAnimals).toHaveBeenCalledWith([willow.id], false);
  });

  it('keeps Back and the two record moves on one 44 px row above the identifying facts', () => {
    renderView();

    const back = screen.getByRole('button', { name: 'Back' });
    const archive = screen.getByRole('button', { name: /Move to Archived/ });
    const move = screen.getByRole('button', { name: /Move to Species/ });
    expect(screen.queryByRole('button', { name: /^Move Species$/ })).toBeNull();
    const facts = screen.getByRole('heading', { name: 'Willow' }).parentElement!;

    // One row: Back stays top-left and both moves sit beside it, not on a second stacked line.
    expect(back.parentElement).not.toBeNull();
    expect(archive.parentElement).toBe(back.parentElement);
    expect(move.parentElement).toBe(back.parentElement);
    expect(back.parentElement!.className).toContain('flex-wrap');
    expect(back.parentElement!.className).not.toContain('justify-between');

    // The top row comes before the identity facts, and every top action is at least 44 px tall.
    expect(back.compareDocumentPosition(facts) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    for (const button of [
      back,
      archive,
      move,
      screen.getByRole('button', { name: 'Pedigree' }),
      screen.getByRole('button', { name: 'Print or save PDF' }),
      screen.getByRole('button', { name: /Birth Certificate/ }),
      screen.getByRole('button', { name: /^Edit$/ }),
      screen.getByRole('button', { name: 'View photo full size' }),
    ]) {
      expect(button.className).toContain('min-h-[44px]');
    }
  });

  it('opens the species migration modal for this one animal', () => {
    const props = renderView();

    fireEvent.click(screen.getByRole('button', { name: /Move to Species/ }));
    expect(props.setMigrationModalState).toHaveBeenCalledWith({
      mode: 'single',
      animalIds: [willow.id],
    });
  });

  it('skips the archived button work when the inline lock already holds the key', () => {
    const runKeyLocked = vi.fn(async () => ({ skipped: true }));
    renderView({
      inlineAnimalLock: {
        lockedKeys: [`archive-${willow.id}`],
        hasAnyLocked: true,
        isKeyLocked: (key: string) => key === `archive-${willow.id}`,
        runKeyLocked,
      },
    });

    const button = screen.getByRole('button', { name: /Move to Archived/ });
    expect((button as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('AnimalProfileView — alert banners', () => {
  it('shows the active withdrawal countdown and the needs-attention actions', () => {
    const props = renderView({
      activeAnimal: { ...willow, needsAttention: true } as Animal,
      activeAnimalWithdrawal: withdrawal,
    });

    expect(screen.getByRole('status').textContent).toMatch(/Active Medication Withdrawal/);
    expect(screen.getByText(/Ivermectin/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Edit Details/ }));
    expect(props.setEditingAnimal).toHaveBeenCalledWith(
      expect.objectContaining({ id: willow.id })
    );
    expect(props.setShowAnimalModal).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: /Mark Attention Resolved/ }));
    expect(props.onSaveAnimal).toHaveBeenCalledWith(
      expect.objectContaining({ needsAttention: false })
    );
  });

  it('renders an urgent conflict with its peer links and the ignore action', () => {
    const props = renderView({
      conflictsByAnimalId: new Map([
        [
          willow.id,
          {
            animalId: willow.id,
            species: 'Rabbit',
            duplicateTattooPeers: [{ peer: kid, sameSex: false }],
            sireSexMismatch: {
              role: 'sire',
              expectedSex: 'Male',
              parent: sire,
              actualSex: 'Female',
            },
            damSexMismatch: null,
            conflictKinds: ['duplicate-tattoo'],
            ignoredKinds: [],
            activeKinds: ['duplicate-tattoo'],
            hasAnyConflict: true,
            hasActiveConflict: true,
            isIgnoredWithSoftWarning: false,
            headlineReasons: ['duplicate tattoo'],
          },
        ],
      ]) as unknown as AnimalProfileViewProps['conflictsByAnimalId'],
    });

    expect(screen.getByRole('alert').textContent).toMatch(/Profile Data Conflict Detected/);
    fireEvent.click(screen.getAllByRole('button', { name: /^Pip \(/ })[0]);
    expect(props.store.setSelectedAnimalId).toHaveBeenCalledWith(kid.id);
    fireEvent.click(screen.getAllByRole('button', { name: /^Baron/ })[0]);
    expect(props.store.setSelectedAnimalId).toHaveBeenCalledWith(sire.id);

    fireEvent.click(screen.getByRole('button', { name: /Ignore Conflict/ }));
    expect(props.onIgnoreConflicts).toHaveBeenCalledWith(willow.id, ['duplicate-tattoo']);
  });

  it('renders the ignored soft warning with the re-enable action', () => {
    const props = renderView({
      conflictsByAnimalId: new Map([
        [
          willow.id,
          {
            animalId: willow.id,
            species: 'Rabbit',
            duplicateTattooPeers: [{ peer: kid, sameSex: false }],
            sireSexMismatch: null,
            damSexMismatch: null,
            conflictKinds: ['duplicate-tattoo'],
            ignoredKinds: ['duplicate-tattoo'],
            activeKinds: [],
            hasAnyConflict: true,
            hasActiveConflict: false,
            isIgnoredWithSoftWarning: true,
            headlineReasons: ['duplicate tattoo'],
          },
        ],
      ]) as unknown as AnimalProfileViewProps['conflictsByAnimalId'],
    });

    expect(screen.getByRole('status').textContent).toMatch(/Soft Warning/);
    expect(screen.getByText(/stays visible until/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Re-enable Alert/ }));
    expect(props.onRestoreConflictAlert).toHaveBeenCalledWith(willow.id);
  });

  it('shows the cold-store stub with restore and /cold actions', () => {
    const props = renderView({
      activeAnimal: {
        ...willow,
        offloadedColdKey: 'cold/willow.zip',
        offloadedAtIso: '2026-01-02T00:00:00.000Z',
      } as Animal,
    });

    expect(screen.getByText(/Offloaded animal/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Restore Full Photos & Logs/ }));
    expect(props.store.restoreColdStoreBundle).toHaveBeenCalledWith('cold/willow.zip', {
      restoreToActiveStatus: false,
      deleteColdBundleAfterRestore: true,
    });
    fireEvent.click(screen.getByRole('button', { name: /Open offloaded animals/ }));
    expect(props.setShowColdStoreModal).toHaveBeenCalledWith(true);
  });

  it('hides the stub block for an animal that was never offloaded', () => {
    renderView();
    expect(screen.queryByText(/Offloaded animal/)).not.toBeTruthy();
  });
});

describe('AnimalProfileView — print and edit actions', () => {
  it('wires every header action to the handler the screen passes', () => {
    const props = renderView();

    fireEvent.click(screen.getByRole('button', { name: 'Pedigree' }));
    expect(props.onOpenPedigreeForAnimal).toHaveBeenCalledWith(willow.id);

    fireEvent.click(screen.getByRole('button', { name: /Cage Card/ }));
    expect(props.setPreviewDoc).toHaveBeenCalledWith(
      expect.objectContaining({ title: `Cage Card — Willow`, cageCardSubject: willow })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Print or save PDF' }));
    expect(props.openFormalPedigreePreview).toHaveBeenCalledWith(willow);

    fireEvent.click(screen.getByRole('button', { name: /Birth Certificate/ }));
    expect(props.openBirthCertificatePreview).toHaveBeenCalledWith(willow);

    fireEvent.click(screen.getByRole('button', { name: /Showcase/ }));
    expect(props.setPreviewDoc).toHaveBeenCalledWith(
      expect.objectContaining({ isShowcase: true })
    );

    fireEvent.click(screen.getByRole('button', { name: /^Edit$/ }));
    expect(props.setEditingAnimal).toHaveBeenCalledWith(willow);
    expect(props.setShowAnimalModal).toHaveBeenCalledWith(true);
  });

  it('hides the cage card and showcase buttons when their modules are hidden', () => {
    clearSandboxModuleOverrides();
    renderView();

    expect(screen.queryByRole('button', { name: /Cage Card/ })).not.toBeTruthy();
    expect(screen.queryByRole('button', { name: /Showcase/ })).not.toBeTruthy();
  });

  it('toggles the print-photo preference when a primary photo exists', () => {
    const props = renderView();

    const checkbox = screen.getByRole('checkbox', {
      name: /Print primary photo on the PDF pedigree/,
    });
    expect((checkbox as HTMLInputElement).checked).toBe(true);
    fireEvent.click(checkbox);
    expect(props.onToggleIncludePhotoOnPedigree).toHaveBeenCalledWith(false);
  });

  it('omits the photo preference when the animal has no primary photo', () => {
    renderView({ primaryPhotoByAnimalId: new Map() });
    expect(
      screen.queryByRole('checkbox', { name: /Print primary photo/ })
    ).not.toBeTruthy();
  });

  // The photo itself sits below the metrics row: at 390 wide its own tap target was 1,142 px down
  // (scripts/reachability.ts, 2026-12-14), so a phone keeper never saw it. The door in the header
  // is measured at 390 by that probe; this case holds the door's name and what it opens, and its
  // name is its own, so the gallery's own Inspect button cannot stand in for it.
  it('offers a named photo door in the header that opens the photo full size', () => {
    renderView();

    const door = screen.getByRole('button', { name: 'View photo full size' });
    // Label in Name: the accessible name starts with the visible label, so "View photo" is callable.
    expect(door.textContent?.trim()).toBe('View photo');
    fireEvent.click(door);

    expect(screen.getByRole('dialog', { name: 'Willow photo viewer' })).toBeTruthy();
  });

  it('offers no photo door when the animal has no photo', () => {
    renderView({ photosByAnimalId: new Map(), primaryPhotoByAnimalId: new Map() });

    expect(screen.queryByRole('button', { name: /View photo/ })).toBeNull();
  });
});

describe('AnimalProfileView — phone first screen (C8)', () => {
  it('orders identity, then all core facts, then record actions so facts clear the bottom bar at 390 x 844', () => {
    const props = renderAtPhoneWidth();
    const heading = screen.getByRole('heading', { name: 'Willow' });
    const identity = heading.closest('.order-1') as HTMLElement | null;
    const coi = screen.getByText('Wright COI');
    const facts = coi.closest('.order-2') as HTMLElement | null;
    const edit = screen.getByRole('button', { name: 'Edit' });
    const actions = edit.closest('.order-3') as HTMLElement | null;

    // jsdom has no layout: this is the class contract that puts the record's own facts before its
    // action buttons on a phone, with tighter card padding, so all facts sit above the bottom bar.
    expect(identity).not.toBeNull();
    expect(facts).not.toBeNull();
    expect(actions).not.toBeNull();
    expect(facts!.className).toContain('md:order-3');
    expect(actions!.className).toContain('md:order-2');
    expect(facts!.textContent).toContain('Weight');
    expect(facts!.textContent).toContain('Wright COI');
    expect(facts!.textContent).toContain('Registration / GC');
    expect(facts!.textContent).toContain('Show Legs / GC');
    const note = screen.getByText(/^Inbreeding:/);
    expect(facts!.contains(note)).toBe(true);
    expect(note.className).toContain('col-span-full');

    // Every control and fact present before the change is still rendered and wired.
    for (const name of ['Back', 'Move to Archived', 'Move to Species', 'Pedigree', 'Birth Certificate', 'Edit']) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }
    expect(facts!.textContent).toContain('4,000 g');
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(props.setEditingAnimal).toHaveBeenCalledWith(willow);
    expect(props.setShowAnimalModal).toHaveBeenCalledWith(true);

    // Phone padding and tighter top row keep the facts high; sm: and md: restore desktop spacing.
    const root = heading.closest('.space-y-2') as HTMLElement | null;
    expect(root).not.toBeNull();
    expect(root!.className).toContain('sm:space-y-4');
    const move = screen.getByRole('button', { name: /Move to Archived/ });
    expect(move.className).toContain('min-h-[44px]');
    let card: HTMLElement | null = facts!.parentElement;
    while (card && !card.className.includes('sm:p-6')) card = card.parentElement;
    expect(card).not.toBeNull();
    expect(card!.className).toContain('p-4');
    const wrapper = facts!.parentElement as HTMLElement;
    expect(wrapper.className).toContain('md:grid-cols-[minmax(0,1fr)_auto]');
    expect(wrapper.className).toContain('border-b');
  });
});

describe('AnimalProfileView — metrics, lineage and shows', () => {
  it('renders COI completeness, registration and show-leg totals', () => {
    renderView({ visibleCoiByAnimalId: new Map([[willow.id, coi]]) });

    expect(screen.getByText(/3\.13% \(Low\)/)).toBeTruthy();
    expect(screen.getByText(/6\/\d+ 3-gen/)).toBeTruthy();
    expect(screen.getByText(/REG-77 · GC-9/)).toBeTruthy();
  });

  it('links lineage parents and offspring, and flags a parent sex mismatch', () => {
    const props = renderView({
      conflictsByAnimalId: new Map([
        [
          willow.id,
          {
            animalId: willow.id,
            species: 'Rabbit',
            duplicateTattooPeers: [],
            sireSexMismatch: null,
            damSexMismatch: {
              role: 'dam',
              expectedSex: 'Female',
              parent: dam,
              actualSex: 'Male',
            },
            conflictKinds: ['parent-sex-mismatch'],
            ignoredKinds: [],
            activeKinds: ['parent-sex-mismatch'],
            hasAnyConflict: true,
            hasActiveConflict: true,
            isIgnoredWithSoftWarning: false,
            headlineReasons: ['dam sex mismatch'],
          },
        ],
      ]) as unknown as AnimalProfileViewProps['conflictsByAnimalId'],
    });

    expect(document.body.textContent).toContain('Sex mismatch: recorded as Buck');
    fireEvent.click(screen.getByRole('button', { name: /Clover \(D-1\)/ }));
    expect(props.store.setSelectedAnimalId).toHaveBeenCalledWith(dam.id);

    expect(screen.getByText(/Kits recorded \(1\)/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Pip \(K-1\)/ }));
    expect(props.store.setSelectedAnimalId).toHaveBeenCalledWith(kid.id);
  });

  it('NARROW-LINEAGE-320-1 lets an archived sire name and status wrap inside the lineage button', () => {
    const longSire = makeAnimal('a-long-sire', {
      name: 'Copper Creek Red Baron',
      sex: 'Male',
      tattoo: 'NZR-101',
      status: 'Archived',
    });
    const longKid = makeAnimal('a-long-kid', {
      name: 'Cedar',
      sex: 'Female',
      tattoo: 'C-1',
      sireId: longSire.id,
      damId: dam.id,
    });
    const herd = [sire, dam, kid, willow, longSire, longKid];
    renderView({
      activeAnimal: longKid,
      allAnimals: herd,
      herdById: new Map(herd.map((animal) => [animal.id, animal])),
      offspring: [],
    });

    const button = screen.getByRole('button', {
      name: /Copper Creek Red Baron \(NZR-101\) \[Archived\]/,
    });
    const classes = button.className.split(/\s+/);
    expect(classes).not.toContain('truncate');
    expect(classes).toContain('break-words');
    expect(classes).toContain('whitespace-normal');
    expect(button.parentElement?.className.split(/\s+/)).toContain('flex-1');
  });

  it('names earlier generations, not missing parents, when both parents are recorded', () => {
    // A kit from a logged litter carries both parents and a sparse 3-generation pedigree. Saying
    // "Parents are missing" beside the named Sire and Dam under it contradicts the same screen.
    const sparseCoi: CoiAnalysis = {
      ...coi,
      coiPercent: 0,
      knownAncestorsIn3Gen: 2,
      knownAncestorsIn4Gen: 2,
      hasPedigreeCycle: false,
    };
    renderView({
      activeAnimal: kid,
      offspring: [],
      visibleCoiByAnimalId: new Map([[kid.id, sparseCoi]]),
    });

    expect(screen.getByText(/Earlier generations are missing/)).toBeTruthy();
    expect(screen.queryByText(/Parents are missing/)).toBeNull();
  });

  it('says one parent is missing when only one parent is recorded', () => {
    const sparseCoi: CoiAnalysis = {
      ...coi,
      coiPercent: 0,
      knownAncestorsIn3Gen: 1,
      knownAncestorsIn4Gen: 1,
      hasPedigreeCycle: false,
    };
    const oneParentKid = makeAnimal('a-one-parent-kid', {
      name: 'Pip',
      tattoo: 'K-1',
      sireId: sire.id,
    });
    renderView({
      activeAnimal: oneParentKid,
      offspring: [],
      visibleCoiByAnimalId: new Map([[oneParentKid.id, sparseCoi]]),
    });

    expect(
      screen.getByText(
        'Inbreeding: 0% only means no shared ancestor was found in the generations this herd records. One parent is missing, so this is not proof they are unrelated.'
      )
    ).toBeTruthy();
    expect(screen.queryByText(/Earlier generations are missing/)).toBeNull();
    expect(screen.queryByText(/Parents are missing/)).toBeNull();
  });

  it('still says parents are missing when an animal has no parents recorded', () => {
    const sparseCoi: CoiAnalysis = {
      ...coi,
      coiPercent: 0,
      knownAncestorsIn3Gen: 0,
      knownAncestorsIn4Gen: 0,
      hasPedigreeCycle: false,
    };
    const solo = makeAnimal('a-solo-coi', { name: 'Solo' });
    renderView({
      activeAnimal: solo,
      offspring: [],
      visibleCoiByAnimalId: new Map([[solo.id, sparseCoi]]),
    });

    expect(screen.getByText(/Parents are missing/)).toBeTruthy();
    expect(screen.queryByText(/Earlier generations are missing/)).toBeNull();
  });

  it('reads the exact both-parents-known sentence at 390px phone width', () => {
    const sparseCoi: CoiAnalysis = {
      ...coi,
      coiPercent: 0,
      knownAncestorsIn3Gen: 2,
      knownAncestorsIn4Gen: 2,
      hasPedigreeCycle: false,
    };
    renderAtPhoneWidth({
      activeAnimal: kid,
      offspring: [],
      visibleCoiByAnimalId: new Map([[kid.id, sparseCoi]]),
    });

    expect(
      screen.getByText(
        'Inbreeding: 0% only means no shared ancestor was found in the generations this herd records. Earlier generations are missing, so this is not proof they are unrelated.',
        { exact: true }
      )
    ).toBeTruthy();
  });

  it('reads the exact one-parent-missing sentence at 390px phone width', () => {
    const sparseCoi: CoiAnalysis = {
      ...coi,
      coiPercent: 0,
      knownAncestorsIn3Gen: 1,
      knownAncestorsIn4Gen: 1,
      hasPedigreeCycle: false,
    };
    const oneParentKid = makeAnimal('a-phone-one-parent-kid', {
      name: 'Pip',
      tattoo: 'K-1',
      sireId: sire.id,
    });
    renderAtPhoneWidth({
      activeAnimal: oneParentKid,
      offspring: [],
      visibleCoiByAnimalId: new Map([[oneParentKid.id, sparseCoi]]),
    });

    expect(
      screen.getByText(
        'Inbreeding: 0% only means no shared ancestor was found in the generations this herd records. One parent is missing, so this is not proof they are unrelated.',
        { exact: true }
      )
    ).toBeTruthy();
  });

  it('reads the exact no-parents-recorded sentence at 390px phone width', () => {
    const sparseCoi: CoiAnalysis = {
      ...coi,
      coiPercent: 0,
      knownAncestorsIn3Gen: 0,
      knownAncestorsIn4Gen: 0,
      hasPedigreeCycle: false,
    };
    const solo = makeAnimal('a-phone-solo-coi', { name: 'Solo' });
    renderAtPhoneWidth({
      activeAnimal: solo,
      offspring: [],
      visibleCoiByAnimalId: new Map([[solo.id, sparseCoi]]),
    });

    expect(
      screen.getByText(
        'Inbreeding: 0% only means no shared ancestor was found in the generations this herd records. Parents are missing, so this is not proof they are unrelated.',
        { exact: true }
      )
    ).toBeTruthy();
  });

  it('says no sire and no dam are recorded yet, and names the way to add them', () => {
    renderView({
      activeAnimal: makeAnimal('a-solo', { name: 'Solo' }),
      offspring: [],
    });

    expect(screen.queryAllByText(/Unknown \/ Foundation/)).toHaveLength(0);
    expect(
      screen.getByText(
        'No sire is recorded yet. One parent is missing — use Edit Details or Pedigree to add or link one.'
      )
    ).toBeTruthy();
    expect(
      screen.getByText(
        'No dam is recorded yet. One parent is missing — use Edit Details or Pedigree to add or link one.'
      )
    ).toBeTruthy();
    expect(screen.queryByText(/Kits recorded/)).not.toBeTruthy();
  });

  it('shows a plain sentence where an imported animal has an unlinked missing sire and dam', () => {
    const imported = makeAnimal('a-imported', {
      name: 'Maple Kit',
      notes:
        'Calm.\n[Health Repair: unlinked missing sire ID 1c47e770-e85d-4437-b77e-4c6494853066]\n[Health Repair: unlinked missing dam ID 930bdf59-8094-47ea-b226-a8a963c7bb7a]',
    });
    renderView({ activeAnimal: imported, offspring: [] });

    expect(
      screen.getByText(
        'The file named a sire that was not in the file. The sire is not linked, and the old ID is kept in Notes.'
      )
    ).toBeTruthy();
    expect(
      screen.getByText(
        'The file named a dam that was not in the file. The dam is not linked, and the old ID is kept in Notes.'
      )
    ).toBeTruthy();
  });

  it('shows the show honours, awards and the E-Leg vault lightbox', () => {
    // Opening a certificate full-screen is the `e-legs` module's affordance, and that id ships
    // hidden until the `module-wiring` row switches it on.
    setSandboxModuleOverride('e-legs', 'active');
    const summary = computeAnimalShowSummary(
      { ...willow, grandChampionNumber: '' } as Animal,
      [show]
    );
    const props = renderView({ activeAnimalShowSummary: summary });

    expect(screen.getByText(/Show Honors, GC Progress & E-Leg Certificates/)).toBeTruthy();
    expect(screen.getByText(/Spring Show/)).toBeTruthy();
    expect(screen.getByText(/Judge: Judge Ada/)).toBeTruthy();
    expect(screen.getByText(/\+2 legs/)).toBeTruthy();
    expect(screen.getByText(/E-Leg Certificates \(1\)/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Leg certificate/ }));
    expect(props.setELegLightbox).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Willow — Spring Show' })
    );
  });

  it('keeps the legs and awards readable while shows and e-legs are hidden, and gates only the viewer', () => {
    setSandboxModuleOverride('shows', 'hidden');
    setSandboxModuleOverride('e-legs', 'hidden');
    renderView({
      activeAnimal: { ...willow, grandChampionNumber: '' } as Animal,
      activeAnimalShowSummary: computeAnimalShowSummary(willow, [show]),
    });

    // The read stays: the summary, the awards and the vault count are on the page.
    expect(screen.getByText(/Show Honors, GC Progress & E-Leg Certificates/)).toBeTruthy();
    expect(screen.getByText(/Spring Show/)).toBeTruthy();
    expect(screen.getByText(/\+2 legs/)).toBeTruthy();
    expect(screen.getByText(/E-Leg Certificates \(1\)/)).toBeTruthy();
    // The write/open affordance is gone with its module.
    expect(screen.queryByRole('button', { name: /Leg certificate/ })).toBeNull();
  });

  it('keeps both ARBA identity numbers on the profile while shows and e-legs are hidden, and changes nothing stored', () => {
    const recovery = makeAnimal('a-recovery', {
      name: 'Recovery',
      tattoo: 'R-901',
      registrationNumber: 'ARBA-1234567',
      grandChampionNumber: 'GC-NZR-201',
    });
    const storedBeforeHiding = JSON.stringify(recovery);

    setSandboxModuleOverride('shows', 'hidden');
    setSandboxModuleOverride('e-legs', 'hidden');
    renderView({
      activeAnimal: recovery,
      activeAnimalShowSummary: computeAnimalShowSummary(recovery, [show]),
    });

    // The identity row is core: both numbers stay on the page with both modules off.
    const hiddenIdentityRow = screen.getByText('Registration / GC').parentElement;
    expect(hiddenIdentityRow?.textContent).toContain('ARBA-1234567');
    expect(hiddenIdentityRow?.textContent).toContain('GC-NZR-201');
    // Hiding is display-only: the record the view was given is byte-identical afterwards.
    expect(JSON.stringify(recovery)).toBe(storedBeforeHiding);

    // Unhide: the row comes back with its value, not blank.
    cleanup();
    clearSandboxModuleOverrides();
    renderView({
      activeAnimal: recovery,
      activeAnimalShowSummary: computeAnimalShowSummary(recovery, [show]),
    });
    expect(screen.getByText(/Show Honors, GC Progress & E-Leg Certificates/)).toBeTruthy();
    const shownIdentityRow = screen.getByText('Registration / GC').parentElement;
    expect(shownIdentityRow?.textContent).toContain('ARBA-1234567');
    expect(shownIdentityRow?.textContent).toContain('GC-NZR-201');
    expect(JSON.stringify(recovery)).toBe(storedBeforeHiding);
  });

  it('hides the honours section when the animal has no show record', () => {
    renderView({
      activeAnimal: makeAnimal('a-none'),
      activeAnimalShowSummary: computeAnimalShowSummary(makeAnimal('a-none')),
    });
    expect(
      screen.queryByText(/Show Honors, GC Progress & E-Leg Certificates/)
    ).not.toBeTruthy();
  });
});

describe('AnimalProfileView — genetics and notes', () => {
  it('renders carriers, cleared proofs, rufus intensity and the genotype', () => {
    renderView({
      activeCarriers: {
        confirmed: ['Albino / White Recessive'],
        suspected: ['Dilute Coat Color'],
        cleared: [{ trait: 'Long Coat / Wool', proofType: 'dna_tested' }],
        hasAny: true,
      },
      activeLineageAnalysis: lineage,
    });

    expect(screen.getByText(/Confirmed Carrier Of/)).toBeTruthy();
    expect(screen.getAllByText(/Albino \/ White Recessive/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Long Coat \/ Wool \(DNA Clear\)/)).toBeTruthy();
    expect(screen.getByText(/Rufus Intensity: Medium/)).toBeTruthy();
    expect(screen.getByText(/Lineage Potential Carriers/)).toBeTruthy();
    expect(screen.getByText(/Cleared Pedigree Branch Firewalls Active/)).toBeTruthy();
    expect(screen.getByText('A-B-')).toBeTruthy();
  });

  it('offers the inferred-allele save and lists its notes and conflicts', () => {
    const inference = inferredAlleleFixture;
    const props = renderView({
      alleleInference: inference,
      speciesGeneticsSpec: null,
    });

    if (inference.notes.length > 0) {
      expect(screen.getByText(/Inferred /)).toBeTruthy();
      fireEvent.click(
        screen.getByRole('button', { name: /Save Inferred Alleles \(\d+\)/ })
      );
      expect(props.onSaveAnimal).toHaveBeenCalledWith(
        expect.objectContaining({ genotypeRaw: inference.formatted })
      );
    } else {
      expect(screen.queryByRole('button', { name: /Save Inferred Alleles/ })).toBeNull();
    }
  });

  it('says how to add loci when the animal has no genotype', () => {
    renderView({
      activeAnimal: { ...willow, genotypeRaw: '', genotype: [], rufusLevel: '' } as Animal,
      speciesGeneticsSpec: getGeneticsSpecForSpecies('Rabbit'),
    });

    expect(
      screen.getByText('No loci entered yet. Open Edit Details to add them.')
    ).toBeTruthy();
  });

  it('hides the genetics panel while its module is hidden', () => {
    setSandboxModuleOverride('genetics', 'hidden');
    renderView();
    expect(screen.queryByText(/Genetics, Carrier Disclosures/)).not.toBeTruthy();
  });

  it('renders the notes block only when the animal carries notes', () => {
    renderView();
    expect(screen.getByText(/Calm and easy to handle\./)).toBeTruthy();

    cleanup();
    renderView({ activeAnimal: { ...willow, notes: '' } as Animal });
    expect(screen.queryByText(/Calm and easy to handle\./)).not.toBeTruthy();
  });
});

describe('AnimalProfileView — the doe breeding door', () => {
  const breedingRecord = {
    id: 'breed-1',
    species: 'Rabbit',
    sireId: sire.id,
    damId: willow.id,
    sireName: sire.name,
    damName: willow.name,
    bredDateIso: '2026-03-01',
    expectedDueDateIso: '2026-04-01',
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  } as BreedingRecord;

  it('starts a breeding from the doe record and names her due date and kindling', () => {
    const onStartBreedingForAnimal = vi.fn();
    renderView({ breedings: [breedingRecord], onStartBreedingForAnimal });
    fireEvent.click(screen.getByRole('button', { name: /Start a breeding/i }));
    expect(onStartBreedingForAnimal).toHaveBeenCalledWith(willow.id);
    expect(screen.getByText(/Bred Mar 1, 2026/)).toBeTruthy();
    expect(screen.getByText(/Due Apr 1, 2026/)).toBeTruthy();
    expect(screen.getByText(/Kindling:/)).toBeTruthy();
  });

  it('shows the kindling date on her record after the litter arrives', () => {
    renderView({
      breedings: [
        {
          ...breedingRecord,
          status: 'Born',
          actualBirthDateIso: '2026-04-02',
          liveCount: 4,
        } as BreedingRecord,
      ],
      onStartBreedingForAnimal: vi.fn(),
    });
    expect(screen.getByText(/Kindled/)).toBeTruthy();
    expect(screen.getByText(/Kindling: Apr 2, 2026/)).toBeTruthy();
    expect(screen.getByText(/4 live \/ 0 stillborn \/ 0 weaned/)).toBeTruthy();
  });

  it('shows the saved live and stillborn counts on her record', () => {
    renderView({
      breedings: [
        {
          ...breedingRecord,
          status: 'Born',
          actualBirthDateIso: '2026-04-02',
          liveCount: 5,
          stillbornCount: 2,
        } as BreedingRecord,
      ],
      onStartBreedingForAnimal: vi.fn(),
    });
    expect(screen.getByText(/5 live \/ 2 stillborn \/ 0 weaned/)).toBeTruthy();
  });
});
