// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The import review is an in-flight action: opening it writes the pending mark, and cancelling or
 * leaving clears it; a close leaves it for the next boot to compare with the old state.
 */
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import type { WorkspaceSnapshot } from '../../domain/models';
import { useExternalImporterBindings } from '../../components/external-importer/useExternalImporterBindings';
import {
  PENDING_KEEPER_ACTION_STORAGE_KEY,
  pendingKeeperAction,
} from '../workspaceStore/backupReminder';

const preview: PlatformImportPreview = {
  platformId: 'universal-pedigree',
  platformName: 'Spreadsheet or backup file',
  archiveNames: ['review.csv'],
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
  speciesDetected: [],
  newSpeciesProfiles: [],
  animals: [],
  matchedExistingAnimalsCount: 0,
  conflicts: [],
  parentLinksResolved: 0,
  placeholderAncestorsCreated: 0,
  cages: [],
  breedings: [],
  tasks: [],
  careLogs: [],
  shows: [],
  schemaDiagnosticReport: '',
};

type Props = { preview: PlatformImportPreview | null; snapshot: WorkspaceSnapshot };

afterEach(() => {
  cleanup();
  pendingKeeperAction('clear');
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('useExternalImporterBindings pending import mark', () => {
  it('writes the import mark while a review is open and clears it when the preview closes', async () => {
    const snapshot = makeEmptySnapshot();
    const initialProps: Props = { preview, snapshot };
    const { rerender } = renderHook(
      (props: Props) =>
        useExternalImporterBindings({
          snapshot: props.snapshot,
          activeSpeciesName: 'Rabbit',
          externalOcrPreview: props.preview ? { key: 'review-1', preview: props.preview } : null,
          onCommitImport: async () => undefined,
        }),
      { initialProps }
    );

    await waitFor(() =>
      expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toMatch(/^i/)
    );

    rerender({ preview: null, snapshot });
    await waitFor(() =>
      expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull()
    );
  });

  it('clears the mark when the panel unmounts and writes nothing without a preview', async () => {
    const snapshot = makeEmptySnapshot();
    const empty = renderHook(() =>
      useExternalImporterBindings({
        snapshot,
        activeSpeciesName: 'Rabbit',
        onCommitImport: async () => undefined,
      })
    );
    expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
    empty.unmount();

    const { unmount } = renderHook(() =>
      useExternalImporterBindings({
        snapshot,
        activeSpeciesName: 'Rabbit',
        externalOcrPreview: { key: 'review-2', preview },
        onCommitImport: async () => undefined,
      })
    );
    await waitFor(() =>
      expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toMatch(/^i/)
    );
    unmount();
    expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
  });
});
