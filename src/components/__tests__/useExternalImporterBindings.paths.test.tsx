// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * useExternalImporterBindings paths: likely-match photo filtering, per-animal
 * conflict bulk choices, CSV column reset branches, the native back guard and
 * the native leave confirmation with and without a bridge dispatcher.
 */

import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import type { Animal } from '../../domain/models';
import type { AnimalImportConflict } from '../../domain/importers/conflictResolver';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import type { ExternalImporterPanelProps } from '../external-importer/externalImporterTypes';
import { useExternalImporterBindings } from '../external-importer/useExternalImporterBindings';

const bridgeMock = vi.hoisted(() => {
  const state: {
    handlers: Array<() => boolean | Promise<boolean>>;
    hasNativeBridge: boolean;
    dispatchBackPress: (() => Promise<boolean>) | undefined;
  } = {
    handlers: [],
    hasNativeBridge: true,
    dispatchBackPress: undefined,
  };
  return {
    state,
    bridge: {
      getCapabilities: () => ({ hasNativeBridge: state.hasNativeBridge }),
      registerBackHandler: (handler: () => boolean | Promise<boolean>) => {
        state.handlers.push(handler);
        return () => undefined;
      },
      get dispatchBackPress() {
        return state.dispatchBackPress;
      },
    },
  };
});

vi.mock('@app/PlatformBridgeContext', () => ({
  usePlatformBridge: () => bridgeMock.bridge,
}));

vi.mock('../../hooks/workspaceStore/pendingKeeperActionLazy', () => ({
  loadPendingKeeperAction: vi.fn(async () => ({
    b: vi.fn(),
    c: vi.fn(),
  })),
}));

const snapshot = buildFullPredefinedSampleSnapshot();
const incoming: Animal = {
  ...snapshot.animals[0],
  id: 'import-1',
  name: 'Imported Bramble',
  tattoo: 'IMP1',
};

function conflictFor(animal: Animal): AnimalImportConflict {
  return {
    animalId: animal.id,
    species: animal.species,
    displayName: animal.name,
    displayTag: animal.tattoo,
    matchedBy: 'Tag / Tattoo',
    existingAnimal: animal,
    incomingAnimal: animal,
    contradictions: [
      {
        field: 'name',
        label: 'Name',
        existingDisplay: 'Bramble',
        incomingDisplay: animal.name,
        supportsCombine: false,
        defaultChoice: 'existing',
      },
    ],
  };
}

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
    schemaDiagnosticReport: 'herd.csv · 1 row · headers: Name, Species',
    ...overrides,
  };
}

function stagedPhoto(animalId: string) {
  return {
    id: 'photo-1',
    species: incoming.species,
    animalId,
    animalName: incoming.name,
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: 'bramble.jpg',
    entryPath: 'photos/bramble.jpg',
    mimeHint: 'image/jpeg',
    bytes: new Uint8Array([1, 2, 3]),
  };
}

function panelProps(
  preview: PlatformImportPreview | null
): ExternalImporterPanelProps {
  return {
    snapshot,
    activeSpeciesName: 'Rabbit',
    externalOcrPreview: preview ? { key: 'ocr-preview', preview } : null,
    onClearExternalOcrPreview: vi.fn(),
    onCommitImport: vi.fn(async () => undefined),
  };
}

beforeEach(() => {
  bridgeMock.state.handlers = [];
  bridgeMock.state.hasNativeBridge = true;
  bridgeMock.state.dispatchBackPress = vi.fn(async () => true);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('useExternalImporterBindings paths', () => {
  it('skips likely-match animals and their staged photos until Import is chosen', () => {
    const preview = buildPreview({
      animals: [incoming],
      likelyMatches: [{ animalId: incoming.id, reason: 'Same name as herd animal' }],
      stagedPhotos: [stagedPhoto(incoming.id)],
    });
    const { result } = renderHook(() =>
      useExternalImporterBindings(panelProps(preview))
    );

    expect(result.current.preview?.animals).toHaveLength(0);
    expect(result.current.preview?.stagedPhotos).toHaveLength(0);

    act(() => result.current.setLikelyMatchChoice(incoming.id, 'import'));
    expect(result.current.preview?.animals).toHaveLength(1);
    expect(result.current.preview?.stagedPhotos).toHaveLength(1);
  });

  it('applies per-animal conflict choices and resets CSV column mapping', () => {
    const preview = buildPreview({
      animals: [incoming],
      conflicts: [conflictFor(incoming)],
    });
    const { result } = renderHook(() =>
      useExternalImporterBindings(panelProps(preview))
    );

    act(() => result.current.setAllChoicesForAnimal(incoming.id, 'incoming'));
    expect(Object.values(result.current.conflictSelections)).toContain('incoming');

    act(() => result.current.setAllChoicesForAnimal('missing-animal', 'existing'));
    expect(Object.values(result.current.conflictSelections)).toContain('incoming');

    act(() => result.current.handleCsvColumnSelectionChange('herd.csv', 'Breed', '', 'breed'));
    expect(Object.values(result.current.csvColumnMapping)).toContain('breed');

    act(() =>
      result.current.handleCsvColumnSelectionChange('herd.csv', 'Breed', 'breed', 'breed')
    );
    expect(Object.values(result.current.csvColumnMapping)).not.toContain('breed');

    act(() => result.current.handleCsvColumnSelectionChange('herd.csv', 'Name', '', 'name'));
    expect(Object.values(result.current.csvColumnMapping)).toContain('name');

    act(() => result.current.handleCsvColumnSelectionChange('herd.csv', 'Name', '', ''));
    expect(Object.values(result.current.csvColumnMapping)).not.toContain('name');

    act(() => result.current.handleCsvColumnSelectionChange('herd.csv', 'Notes', 'notes', ''));
    expect(Object.values(result.current.csvColumnMapping)).toContain('__ignore__');
  });

  it('holds the native back guard, warns, and dispatches the back press on confirm', async () => {
    const props = panelProps(buildPreview({ animals: [incoming] }));
    const first = renderHook(() => useExternalImporterBindings(props));

    await waitFor(() => expect(bridgeMock.state.handlers).toHaveLength(1));
    let handled = false;
    act(() => {
      handled = Boolean(bridgeMock.state.handlers[0]());
    });
    expect(handled).toBe(true);
    expect(first.result.current.leaveWarningOpen).toBe(true);

    const dispatchBackPress = vi.fn(async () => true);
    bridgeMock.state.dispatchBackPress = dispatchBackPress;
    act(() => first.result.current.confirmLeaveWarning());
    expect(props.onClearExternalOcrPreview).toHaveBeenCalled();
    await waitFor(() => expect(dispatchBackPress).toHaveBeenCalledTimes(1));
    await Promise.resolve();

    first.unmount();
    bridgeMock.state.handlers = [];

    bridgeMock.state.dispatchBackPress = undefined;
    const second = renderHook(() =>
      useExternalImporterBindings(panelProps(buildPreview({ animals: [incoming] })))
    );
    await waitFor(() => expect(bridgeMock.state.handlers).toHaveLength(1));
    act(() => {
      bridgeMock.state.handlers[0]();
    });
    expect(second.result.current.leaveWarningOpen).toBe(true);
    act(() => second.result.current.confirmLeaveWarning());
    await Promise.resolve();
    expect(second.result.current.leaveWarningOpen).toBe(false);
  });
});
