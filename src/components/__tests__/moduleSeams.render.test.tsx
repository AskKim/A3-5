// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Red-first regression tests for the two worst module seams found in the 2026-12-16 walk:
 * `SEAM-11-1` (one animal leg count printed two ways) and `SEAM-11-2` (one Grand Champion number
 * printed four ways). Both tests read the real screen components and domain outputs.
 */

import { cleanup, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnimalProfileView } from '../herd/AnimalProfileView';
import type { AnimalProfileViewProps } from '../herd/animalProfile/types';
import { SpeciesShowsList } from '../speciesDashboard/SpeciesShowsList';
import { ELegsScreen, type ELegsScreenProps } from '../ELegsScreen';
import { clearSandboxModuleOverrides, setSandboxModuleOverride } from '../../app/moduleHiderIds';
import { buildShowHonorParts } from '../../domain/grandChampionLabel';
import { computeAnimalShowSummary } from '@askkim/pedigree-shows/showResults';
import { generateSpeciesReport } from '../../domain/reportGenerators';
import { generateShareablePedigreeCardHtml } from '../../domain/shareablePedigreeCard';
import type { ShowEvent } from '../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { lazyNamedRoute } from '@utils/lazyRoute';

const TS = '2026-12-16T10:00:00.000Z';

const firestorm = makeAnimal('firestorm', {
  name: 'Copper Creek Firestorm',
  sex: 'Male',
  tattoo: 'NZR-201',
  breed: 'New Zealand',
  variety: 'Red',
  status: 'Active',
  birthDateIso: '2025-07-24',
  weightGrams: 4650,
  registrationNumber: 'REG-NZR-9201',
  grandChampionNumber: 'GC-NZR-201',
  legsCount: 3,
});

const clover = makeAnimal('clover', {
  name: 'Copper Creek Crimson Clover',
  sex: 'Female',
  tattoo: 'NZR-202',
  breed: 'New Zealand',
  variety: 'Red',
  status: 'Active',
  legsCount: 0,
});

const show: ShowEvent = {
  id: 'show-pnw',
  species: 'Rabbit',
  name: 'Pacific Northwest ARBA All-Breed Show',
  location: 'County Fairgrounds Pavilion',
  sanctioningBody: 'ARBA',
  eventDateIso: '2026-11-25',
  entryDeadlineIso: '2026-11-11',
  enteredAnimalIds: [firestorm.id, clover.id],
  results: [
    {
      animalId: firestorm.id,
      classPlacement: '1st',
      awards: ['BOB', 'BOV'],
      judgeName: 'Sample ARBA Judge',
      judgeNotes: 'Best of breed on type and shoulder.',
      legsEarned: 1,
      pointsEarned: 0,
      legCertificateNumber: '',
      eLegAttachments: [],
    },
    {
      animalId: clover.id,
      classPlacement: '1st',
      awards: ['BOS'],
      judgeName: 'Sample ARBA Judge',
      judgeNotes: '',
      legsEarned: 1,
      eLegAttachments: [],
    },
  ],
  notes: '',
  createdAt: TS,
  updatedAt: TS,
};

const settings = makeSettings();
const speciesProfile = makeSpeciesProfile('Rabbit');
const allAnimals = [firestorm, clover];
const snapshot = makeEmptySnapshot({
  settings,
  speciesProfiles: [speciesProfile],
  animals: allAnimals,
  shows: [show],
});
const summary = computeAnimalShowSummary(firestorm, [show], []);

type WoolHarvestPanelProps = ComponentProps<
  typeof import('../WoolHarvestPanel')['WoolHarvestPanel']
>;
const WoolHarvestPanel = lazyNamedRoute<WoolHarvestPanelProps>(
  () => import('../WoolHarvestPanel'),
  'WoolHarvestPanel',
  'Wool & Fiber Panel'
);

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

function profileProps(): AnimalProfileViewProps {
  const store = buildHerdStoreStub(makeEmptySnapshot({ animals: allAnimals }));
  return {
    WoolHarvestPanel,
    activeAlleleProvenance: null,
    activeAnimal: firestorm,
    activeAnimalLogs: [],
    activeAnimalShowSummary: summary,
    activeAnimalWithdrawal: null,
    activeAnimalWoolHarvests: [],
    activeCarriers: { confirmed: [], suspected: [], cleared: [], hasAny: false },
    activeLineageAnalysis: null,
    allAnimals,
    alleleInference: null,
    appBaseUrl: 'https://example.test/',
    careLogSubmitLock,
    effectiveWeightUnit: 'lbs_oz',
    idLabels: { fieldLabel: 'ID', shortLabel: 'ID', placeholder: 'NZR-201' },
    includeThermalCageCardQr: false,
    inlineAnimalLock: noopLock,
    logAdministrationRoute: '',
    logBodyConditionScore: '',
    logDateIso: '2026-12-16',
    logDosage: '',
    logFamachaScore: '',
    logFecalEggCount: '',
    logMedicationName: '',
    logNotes: '',
    onRecordShowLeg: vi.fn(async () => ({ ok: true as const, legCount: 3 })),
    logTitle: '',
    logType: 'Health / Vet',
    logUltrasoundFetalCount: '',
    logUltrasoundResult: '',
    logWeightInput: '',
    logWithdrawalDays: '',
    offspring: [],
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
    herdById: new Map(allAnimals.map((a) => [a.id, a])),
    conflictsByAnimalId: new Map(),
    photosByAnimalId: new Map(),
    primaryPhotoByAnimalId: new Map(),
    speciesProfiles: [speciesProfile],
    store,
    submitCareLog: vi.fn(async () => undefined),
    visibleCareLogCount: 5,
    visibleCoiByAnimalId: new Map(),
    weightMeta: { unitLabel: 'Weight', shortUnit: 'lb', placeholder: '10.25' },
    weightPoints: [],
  };
}

function eLegsProps(): ELegsScreenProps {
  return {
    animals: allAnimals,
    shows: [show],
    careLogs: [],
    speciesProfile,
    settings,
    today: '2026-12-16',
    onBackToHub: vi.fn(),
    onOpenAnimal: vi.fn(),
    onSaveShow: vi.fn(async () => true),
    onLogCareEntry: vi.fn(async () => true),
  };
}

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
});

describe('SEAM-11-1 leg count has one owner and one form', () => {
  it('SEAM-11-1 the record and Shows report the same leg count', () => {
    render(<AnimalProfileView deps={profileProps()} />);
    const profileCell = screen.getByText('Show Legs / GC').parentElement;
    expect(profileCell?.textContent).toContain('3 legs');
    cleanup();

    render(
      <SpeciesShowsList
        shows={[show]}
        onEditShow={vi.fn()}
        onOpenShowDocumentPreview={vi.fn()}
        onDeleteShow={vi.fn()}
        herdById={new Map(allAnimals.map((a) => [a.id, a]))}
        onOpenELegLightbox={vi.fn()}
        onOpenAnimal={vi.fn()}
      />
    );
    expect(screen.getByText('3 legs')).toBeTruthy();
    expect(screen.queryByText('2 Legs')).toBeNull();
    expect(screen.queryByText('+1 Leg')).toBeNull();
  });

  it('SEAM-11-1 E-Legs and the Pedigree print the same leg count in the same words', () => {
    setSandboxModuleOverride('e-legs', 'active');
    render(<ELegsScreen {...eLegsProps()} />);
    expect(screen.getByText('3 legs')).toBeTruthy();
    expect(screen.queryByText(/\d+\/3 legs/)).toBeNull();
    expect(screen.getByText(/1 leg to GC/)).toBeTruthy();
    cleanup();

    const card = generateShareablePedigreeCardHtml(
      firestorm,
      allAnimals,
      [speciesProfile],
      settings,
      3,
      undefined,
      { shows: [show], careLogs: [] }
    );
    expect(card).toContain('3 legs');
    expect(card).not.toContain('3 Legs');
  });
});

describe('SEAM-11-2 Grand Champion number has one owner and one form', () => {
  it('SEAM-11-2 the record, E-Legs, Reports and Pedigree print one Grand Champion number', () => {
    render(<AnimalProfileView deps={profileProps()} />);
    const identityCell = screen.getByText('Registration / GC').parentElement;
    const legsCell = screen.getByText('Show Legs / GC').parentElement;
    expect(identityCell?.textContent).toContain('GC-NZR-201');
    expect(legsCell?.textContent).toContain('GC-NZR-201');
    expect(legsCell?.textContent).not.toContain('GC #');
    expect(screen.queryByText(/Grand Champion #/)).toBeNull();
    cleanup();

    setSandboxModuleOverride('e-legs', 'active');
    render(<ELegsScreen {...eLegsProps()} />);
    expect(screen.getByText(/Grand Champion GC-NZR-201 \(3 legs\)/)).toBeTruthy();
    expect(screen.queryByText(/GC #/)).toBeNull();
    cleanup();

    expect(summary.gcProgress.shortLabel).toBe('GC-NZR-201');
    expect(
      buildShowHonorParts({
        grandChampionNumber: firestorm.grandChampionNumber,
        shortLabel: summary.gcProgress.shortLabel,
      }).legsLabel
    ).toBe('GC-NZR-201');

    const report = generateSpeciesReport(snapshot, 'Rabbit', 'male-report', {
      showsModuleVisible: true,
    });
    const row = report.rows.find((entry) => entry.animalId === firestorm.id);
    expect(row?.cells.gcNo).toBe('GC-NZR-201');
    expect(row?.cells.gcProgress).toBe('GC-NZR-201');

    const card = generateShareablePedigreeCardHtml(
      firestorm,
      allAnimals,
      [speciesProfile],
      settings,
      3,
      undefined,
      { shows: [show], careLogs: [] }
    );
    expect(card).toContain('GC-NZR-201');
    expect(card).not.toContain('GC: GC-');
  });
});
