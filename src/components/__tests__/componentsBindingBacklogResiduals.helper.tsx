/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared mocks, fixtures and render helpers for the components binding backlog suites.
 */
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

import { clearSandboxModuleOverrides, resetSandboxModuleOverridesCache } from '../../app/moduleHiderIds';
import { makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import type { GeneticsBreakdownSectionProps } from '../breeding/GeneticsBreakdownSection';
import type { BreedingScreenProps } from '../breeding/useBreedingBindings';
import type { useHubImportActionsParams } from '../hub/useHubImportActions';
import { parseExternalImportOffThread } from '../../app/ports/offThreadWorkerClient';
import { copyTextWithFallback } from '@utils/webFileActions';
import { resumePersistedDirectorySyncIfGranted, syncWithPickedDirectory } from '../../app/ports/localSyncChannels';
import { activeDataFrom } from './activeSpeciesDataFixture';

export {
  parseExternalImportOffThread,
  copyTextWithFallback,
  resumePersistedDirectorySyncIfGranted,
  syncWithPickedDirectory,
};

// The folder-sync transport is the one seam a unit test cannot open: the real one asks the browser
// for a directory picker. Everything else in the module stays real for the other describes here.
vi.mock('../../app/ports/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/localSyncChannels')>();
  return {
    ...actual,
    syncWithPickedDirectory: vi.fn(),
    resumePersistedDirectorySyncIfGranted: vi.fn(),
  };
});

// The off-thread parser is the only way a staged archive becomes a preview; the worker itself is a
// different suite's subject, so this file returns the preview the commit flow consumes.
vi.mock('../../app/ports/offThreadWorkerClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/offThreadWorkerClient')>();
  return { ...actual, parseExternalImportOffThread: vi.fn() };
});

// Only the clipboard helper is replaced: a jsdom page has no clipboard, and the hook's manual
// fallback is the branch under test here.
vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return { ...actual, copyTextWithFallback: vi.fn(async () => 'unsupported' as const) };
});


export function setupBindingTestHooks(): void {
  afterEach(() => {
    cleanup();
    clearSandboxModuleOverrides();
    resetSandboxModuleOverridesCache();
  });
}

export function geneticsProps(over: Partial<GeneticsBreakdownSectionProps> = {}): GeneticsBreakdownSectionProps {
  return {
    coiAnalysis: null,
    damProvenance: null,
    geneticsPreview: null,
    pairingCarrierRisks: [],
    selectedDam: undefined,
    selectedSire: undefined,
    sireProvenance: null,
    speciesProfile: makeSpeciesProfile('Rabbit'),
    usingQuickDam: false,
    usingQuickSire: false,
    ...over,
  };
}

export function makeBreedingProps(over: Partial<BreedingScreenProps> = {}): BreedingScreenProps {
  return {
    activeData: activeDataFrom(makeEmptySnapshot(), 'Rabbit'),
    settings: makeSettings(),
    onLogBreeding: vi.fn(async () => true),
    onUpdateOutcome: vi.fn(async () => true),
    onDeleteBreeding: vi.fn(),
    ...over,
  };
}

export function makeHubImportParams(
  over: Partial<useHubImportActionsParams> = {}
): useHubImportActionsParams {
  const lock = {
    isSubmitting: false,
    isLockedNow: () => false,
    runLocked: async <T,>(fn: () => Promise<T> | T): Promise<{ skipped: boolean; value?: T }> => ({
      skipped: false,
      value: await fn(),
    }),
  };
  return {
    activeDeviceTier: 3,
    binderIncludeArchived: false,
    deltaUploadLock: lock,
    encryptOutgoingSync: false,
    exporterActionLock: { lockedKeys: [], hasAnyLocked: false, isKeyLocked: () => false, runKeyLocked: async <T,>(_key: string, fn: () => Promise<T> | T) => ({ skipped: false, value: await fn() }) },
    exporterAnimalId: 'an-1',
    exporterGenerations: 3,
    exporterSpeciesScope: 'Rabbit',
    folderSyncLock: lock,
    resolvedBinderSpecies: 'Rabbit',
    setExporterError: vi.fn(),
    setExporterFeedback: vi.fn(),
    setFolderSyncBusy: vi.fn(),
    setSyncError: vi.fn(),
    setSyncFeedback: vi.fn(),
    setSyncNeutral: vi.fn(),
    settings: makeSettings(),
    syncOperations: [],
    syncPassphrase: '',
    onImportDeltaOperations: vi.fn(async () => undefined),
    deviceId: 'dev-1',
    snapshot: makeEmptySnapshot(),
    ...over,
  };
}
