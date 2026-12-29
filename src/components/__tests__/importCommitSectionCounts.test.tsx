// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the merge button as the keeper reads it before pressing it. A spreadsheet row
 * that carries a weight is not one of the hub's records, so the button must not print a zero beside
 * the animals it is about to merge.
 * PART 2 — FOR AI / DEVELOPERS: `ImportCommitSection` rendered with the props the importer panel
 * hands it. The preview is the only input; the button text is read, not the handler.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ImportCommitSection } from '../external-importer/ImportCommitSection';
import type { ExternalImporterBindings } from '../external-importer/useExternalImporterBindings';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import { makeAnimal } from '../../domain/__tests__/testFixtures';
import {
  makeBreeding,
  makeCareLog,
} from '../../storage/__tests__/support/collectionFixtures';

afterEach(cleanup);

type CommitProps = Pick<
  ExternalImporterBindings,
  | 'showDiagnostics'
  | 'setShowDiagnostics'
  | 'copiedReport'
  | 'manualCopyDiagnostic'
  | 'isImporting'
  | 'importAndOptimizePhotos'
  | 'photoProgress'
  | 'preview'
  | 'handleCopyDiagnostic'
  | 'commitImportPreview'
  | 'hasImportableRecords'
  | 'markNewPedigreePending'
  | 'setMarkNewPedigreePending'
>;

function buildPreview(overrides: Partial<PlatformImportPreview> = {}): PlatformImportPreview {
  return {
    platformId: 'universal-pedigree',
    platformName: 'Universal Pedigree / Spreadsheet',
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
    warnings: [],
    speciesDetected: ['Rabbit'],
    newSpeciesProfiles: [],
    animals: [makeAnimal('a-import-1')],
    matchedExistingAnimalsCount: 0,
    conflicts: [],
    parentLinksResolved: 0,
    placeholderAncestorsCreated: 0,
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    schemaDiagnosticReport: 'herd.csv · 1 row · headers: Name, Weight',
    ...overrides,
  };
}

function renderSection(overrides: Partial<PlatformImportPreview> = {}): void {
  const props: CommitProps = {
    showDiagnostics: false,
    setShowDiagnostics: () => undefined,
    copiedReport: false,
    manualCopyDiagnostic: false,
    isImporting: false,
    importAndOptimizePhotos: false,
    photoProgress: null,
    preview: buildPreview(overrides),
    handleCopyDiagnostic: async () => {
      // The diagnostics panel stays closed, so no copy runs.
    },
    commitImportPreview: async () => {
      // The test reads the button's words; it never presses the merge.
    },
    hasImportableRecords: true,
    markNewPedigreePending: false,
    setMarkNewPedigreePending: () => undefined,
  };
  render(<ImportCommitSection {...props} />);
}

describe('ImportCommitSection — the merge button counts only what it will print', () => {
  it('leaves out the records clause when the file brings no breedings or care rows', () => {
    // A spreadsheet's `Weight` column becomes `animal.weightGrams` and adds no breeding or care row,
    // so the file has nothing to put behind `Records`. The button used to read
    // `Merge 2 Animals & 0 Records Into Workspace`, a zero that reads as if nothing is coming.
    renderSection({ animals: [makeAnimal('a-import-1'), makeAnimal('a-import-2')] });

    const button = screen.getByRole('button', { name: /Merge 2 Animals/ });
    expect(button.textContent).toBe('Merge 2 Animals Into This App');
    expect(button.textContent).not.toMatch(/0 Records/);
  });

  it('still names the records the file does bring', () => {
    renderSection({
      animals: [makeAnimal('a-import-1')],
      breedings: [makeBreeding('b-import-1')],
      careLogs: [makeCareLog('c-import-1'), makeCareLog('c-import-2')],
    });

    expect(screen.getByRole('button', { name: /Merge 1 Animal/ }).textContent).toBe(
      'Merge 1 Animal & 3 Records Into This App'
    );
  });
});
