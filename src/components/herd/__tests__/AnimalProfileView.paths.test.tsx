// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Remaining behaviour paths for the animal profile: the conflict alert's own
 * Edit Details action, a dam sex-mismatch link, the litter Open breeding
 * button, gallery add/primary/caption/delete callbacks, and inferred-allele
 * save with notes and conflicts.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AnimalProfileView } from '../AnimalProfileView';
import type { AnimalProfileViewProps } from '../animalProfile/types';
import { buildHerdStoreStub } from '../../__tests__/support/herdStoreStub';
import { clearSandboxModuleOverrides, setSandboxModuleOverride } from '../../../app/moduleHiderIds';
import {
  resetImageOptimizerPort,
  setImageOptimizerPort,
  type ImageOptimizerPort,
} from '../../../app/ports/imageOptimizer';
import { lazyNamedRoute } from '@utils/lazyRoute';
import type { ComponentProps } from 'react';
import type { Animal, AnimalPhoto, BreedingRecord } from '../../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../../domain/__tests__/testFixtures';

const TS = '2026-01-15T12:00:00.000Z';
const THUMB =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

const sire = makeAnimal('a-sire', { name: 'Baron', sex: 'Male', tattoo: 'S-1' });
const dam = makeAnimal('a-dam', { name: 'Clover', sex: 'Female', tattoo: 'D-1' });
const kid = makeAnimal('a-kid', { name: 'Pip', tattoo: 'K-1', sireId: sire.id, damId: dam.id });
const willow = makeAnimal('a-willow', {
  name: 'Willow',
  sex: 'Female',
  tattoo: 'W-1',
  birthDateIso: '2025-03-01',
  sireId: sire.id,
  damId: dam.id,
  genotypeRaw: 'A_ B_',
});
const allAnimals = [sire, dam, kid, willow];
const herdById = new Map(allAnimals.map((animal) => [animal.id, animal]));
const speciesProfile = makeSpeciesProfile('Rabbit');
const settings = makeSettings();

function makePhoto(id: string, overrides: Partial<AnimalPhoto> = {}): AnimalPhoto {
  return {
    id,
    species: 'Rabbit',
    animalId: willow.id,
    isPrimary: false,
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.png`,
    mimeType: 'image/png',
    width: 1,
    height: 1,
    originalBytes: 68,
    storedBytes: 68,
    thumbnailDataUrl: THUMB,
    dataUrl: THUMB,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

type WoolHarvestPanelProps = ComponentProps<
  typeof import('../../WoolHarvestPanel')['WoolHarvestPanel']
>;
const WoolHarvestPanel = lazyNamedRoute<WoolHarvestPanelProps>(
  () => import('../../WoolHarvestPanel'),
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
    photosByAnimalId: new Map([[willow.id, [makePhoto('p1', { isPrimary: true })]]]),
    primaryPhotoByAnimalId: new Map([[willow.id, makePhoto('p1', { isPrimary: true })]]),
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

const breedingRecord: BreedingRecord = {
  id: 'br-1',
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
};

beforeEach(() => {
  setSandboxModuleOverride('genetics', 'active');
  setSandboxModuleOverride('cage-cards', 'active');
  setSandboxModuleOverride('pedigree-cards', 'active');
  setSandboxModuleOverride('qr-codes', 'active');
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetImageOptimizerPort();
  vi.restoreAllMocks();
});

describe('AnimalProfileView remaining paths', () => {
  it('clicks the conflict alert Edit Details and the dam sex-mismatch link', () => {
    const conflictsByAnimalId = new Map([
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
          headlineReasons: ['parent sex mismatch'],
        },
      ],
    ]) as unknown as AnimalProfileViewProps['conflictsByAnimalId'];
    const props = renderView({ conflictsByAnimalId });

    const alert = screen.getByRole('alert');
    fireEvent.click(screen.getAllByRole('button', { name: 'Clover' })[0]);
    expect(props.store.setSelectedAnimalId).toHaveBeenCalledWith(dam.id);

    fireEvent.click(screen.getAllByRole('button', { name: /Edit Details/ })[0]);
    expect(props.setEditingAnimal).toHaveBeenCalledWith(
      expect.objectContaining({ id: willow.id })
    );
    expect(props.setShowAnimalModal).toHaveBeenCalledWith(true);
    expect(alert.textContent).toMatch(/Profile Data Conflict Detected/);
  });

  it('opens the breeding event from the litter list', () => {
    const onStartBreedingForAnimal = vi.fn();
    renderView({ breedings: [breedingRecord], onStartBreedingForAnimal });

    fireEvent.click(screen.getByRole('button', { name: 'Open breeding' }));
    expect(onStartBreedingForAnimal).toHaveBeenCalledWith(willow.id);
  });

  it('saves inferred alleles with notes and shows genetic conflicts', async () => {
    const alleleInference: NonNullable<AnimalProfileViewProps['alleleInference']> = {
      updatedPairs: [{ locus: 'A', allele1: 'A', allele2: 'a' }],
      formatted: 'Aa B_',
      notes: [
        {
          locus: 'A',
          before: 'A_',
          after: 'Aa',
          reason: 'One parent is aa.',
        },
      ],
      conflicts: ['Locus B: impossible combination from recorded parents.'],
    };
    const props = renderView({ alleleInference });

    expect(screen.getByText(/Inferred A: /)).toBeTruthy();
    expect(screen.getByText('Genetic Conflict: Locus B: impossible combination from recorded parents.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Save Inferred Alleles \(1\)/ }));
    await waitFor(() =>
      expect(props.onSaveAnimal).toHaveBeenCalledWith(
        expect.objectContaining({ genotypeRaw: 'Aa B_' })
      )
    );
  });

  it('uploads a photo, saves a caption, sets a new primary and deletes a photo through the store', async () => {
    const p1 = makePhoto('p1', { isPrimary: true, caption: 'Old' });
    const p2 = makePhoto('p2', { caption: 'Second' });
    const port: ImageOptimizerPort = {
      optimizeImageFile: async () => ({
        originalFileName: 'new.png',
        mimeType: 'image/webp',
        width: 1,
        height: 1,
        originalBytes: 68,
        storedBytes: 60,
        savingsPercent: 10,
        thumbnailDataUrl: THUMB,
        dataUrl: THUMB,
      }),
      optimizeStagedImporterPhotos: async () => ({
        photos: [],
        totalOriginalBytes: 0,
        totalStoredBytes: 0,
        failedFiles: [],
      }),
    };
    setImageOptimizerPort(port);

    const props = renderView({
      photosByAnimalId: new Map([[willow.id, [p1, p2]]]),
      primaryPhotoByAnimalId: new Map([[willow.id, p1]]),
    });

    const caption = screen.getByLabelText('Photo caption');
    fireEvent.change(caption, { target: { value: '  Side profile  ' } });
    fireEvent.blur(caption);
    await waitFor(() =>
      expect(props.store.updateAnimalPhotoCaption).toHaveBeenCalledWith('p1', 'Side profile')
    );

    fireEvent.click(screen.getByRole('button', { name: 'Set Primary' }));
    await waitFor(() =>
      expect(props.store.setPrimaryAnimalPhoto).toHaveBeenCalledWith(willow.id, 'p2')
    );

    fireEvent.click(screen.getByLabelText('Delete photo'));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(props.store.deleteAnimalPhoto).toHaveBeenCalledWith('p2'));

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], 'new.png', {
      type: 'image/png',
    });
    Object.defineProperty(fileInput, 'files', { value: [file], configurable: true });
    fireEvent.change(fileInput);
    await waitFor(() =>
      expect(props.store.addOptimizedAnimalPhotos).toHaveBeenCalledWith(
        willow,
        expect.arrayContaining([expect.objectContaining({ originalFileName: 'new.png' })])
      )
    );
  });
});
