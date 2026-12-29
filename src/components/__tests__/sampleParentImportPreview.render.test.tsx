// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Audit #4 finding 1, preview half: imported animals a sample parent would make sample data are
 * named in the import preview with the keeper's three choices, defaulting to keep-mine, before
 * anything is merged.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'react';
import { ImportPreviewSection } from '../external-importer/ImportPreviewSection';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';

afterEach(cleanup);

function previewWithSampleParent(): PlatformImportPreview {
  return {
    platformId: 'universal-pedigree',
    platformName: 'Spreadsheet / JSON',
    archiveNames: ['herd.csv'],
    diagnostics: [],
    stagedPhotos: [],
    stagedPhotosRawBytes: 0,
    missingPhotoZipRefsCount: 0,
    deferredMediaCount: 0,
    deferredMediaBytes: 0,
    deferredMediaSampleNames: [],
    deferredManifestRowCount: 0,
    animalsWithMultipleImagesCount: 0,
    warnings: ['Sample parent warning: 1 imported animal (RealKid) has a sample parent.'],
    speciesDetected: ['Rabbit'],
    newSpeciesProfiles: [],
    animals: [
      makeAnimal('univ-rk-1', { name: 'RealKid', tattoo: 'RK-1', sireId: 'seed-rabbit-sire' }),
    ],
    matchedExistingAnimalsCount: 0,
    conflicts: [],
    parentLinksResolved: 1,
    placeholderAncestorsCreated: 0,
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    sampleParentImpact: {
      animals: [
        {
          animalId: 'univ-rk-1',
          name: 'RealKid',
          tattoo: 'RK-1',
          matchedSampleItself: false,
          nameMatchesSample: false,
          sampleParentNames: ['Sample Sire'],
        },
      ],
      breedingCount: 0,
      existingDescendantNames: [],
      warning:
        'Sample parent warning: 1 imported animal (RealKid — sample parent Sample Sire) link to or match a sample animal, so they would become sample data too. Choose below before merging — keep the flagged animals as yours, keep them as sample data, or skip them. Nothing flagged is deleted by this import.',
    },
    schemaDiagnosticReport: '',
  };
}

describe('ImportPreviewSection sample-parent choice', () => {
  it('names the flagged animal and offers keep-mine by default, keep-as-sample, and skip', () => {
    const setSampleParentChoice = vi.fn();
    const props: ComponentProps<typeof ImportPreviewSection> = {
      snapshot: makeEmptySnapshot({
        animals: [
          makeAnimal('seed-rabbit-sire', { name: 'Sample Sire', tattoo: 'SMP-1', sex: 'Male' }),
        ],
      }),
      deviceCapabilityAssessment: undefined,
      baseId: 'test',
      conflictSelections: {},
      likelyMatchChoices: {},
      setLikelyMatchChoice: vi.fn(),
      expandedConflictIds: {},
      setExpandedConflictIds: vi.fn(),
      archiveOverrides: {},
      setArchiveOverrides: vi.fn(),
      showImportLifecycleList: false,
      setShowImportLifecycleList: vi.fn(),
      csvColumnMapping: {},
      setCsvColumnMapping: vi.fn(),
      createPlaceholdersForUnlinked: true,
      setCreatePlaceholdersForUnlinked: vi.fn(),
      showDiagnostics: false,
      markNewPedigreePending: false,
      setMarkNewPedigreePending: vi.fn(),
      setShowDiagnostics: vi.fn(),
      copiedReport: false,
      manualCopyDiagnostic: false,
      isImporting: false,
      importAndOptimizePhotos: false,
      setImportAndOptimizePhotos: vi.fn(),
      importPreset: 'balanced',
      setImportPreset: vi.fn(),
      photoProgress: null,
      notePhotoFilenames: false,
      setNotePhotoFilenames: vi.fn(),
      preview: previewWithSampleParent(),
      sampleParentChoice: 'keep-mine',
      setSampleParentChoice,
      rawStagedPhotoBytes: 0,
      totalContradictingFieldsCount: 0,
      previewDataIntegritySummary: null,
      updateCustomSpeciesField: vi.fn(),
      setFieldChoice: vi.fn(),
      setAllChoicesForAnimal: vi.fn(),
      setAllChoicesBulk: vi.fn(),
      handleCopyDiagnostic: vi.fn(),
      handleCsvColumnSelectionChange: vi.fn(),
      commitImportPreview: vi.fn(),
      hasImportableRecords: true,
    };
    render(<ImportPreviewSection {...props} />);

    expect(screen.getByText(/RealKid — sample parent Sample Sire/)).toBeTruthy();
    const keepMine = screen.getByLabelText(/Keep them as my animals/) as HTMLInputElement;
    expect(keepMine.checked).toBe(true);
    fireEvent.click(screen.getByLabelText(/Skip the flagged animals/));
    expect(setSampleParentChoice).toHaveBeenCalledWith('skip');
    fireEvent.click(screen.getByLabelText(/Keep the sample link/));
    expect(setSampleParentChoice).toHaveBeenCalledWith('keep-as-sample');
  });
});
