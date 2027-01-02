// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared mocks, fixtures and render helpers for the components screen-panel residual suites. Each
 * focused file imports this helper and calls setupComponentsScreenPanelsTestHooks().
 */
import { cleanup } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, vi } from 'vitest';
import { makeCompactSampleSnapshot, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
} from '../../app/moduleHiderIds';

// Decorative icon stub (tests assert text, roles and classes only). Kept in each split file so the
// runner keeps this suite in the isolated jsdom project, as the single original file was.
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

const ganttMode = vi.hoisted(() => ({ real: false, throwing: false }));
vi.mock('../SchedulerGantt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../SchedulerGantt')>();
  const Real = actual.SchedulerGantt;
  return {
    SchedulerGantt: (props: ComponentProps<typeof Real>) => {
      if (ganttMode.throwing) throw new Error('Scheduler chunk failed to load');
      return ganttMode.real ? (
        <Real {...props} />
      ) : (
        <div data-testid="gantt-stub">{`${props.tasks.length} chores`}</div>
      );
    },
  };
});

// The console writes its quota probe, export canary and worker reclaim through app ports; record
// each port call so the tests wait on the port and its promise rather than on rendered wording.
const devPortState = vi.hoisted(() => ({
  verifyQuota: vi.fn(),
  runCanary: vi.fn(),
  terminateWorker: vi.fn(),
}));

// The console reads these ports on mount; fake them so the screen renders in jsdom.
vi.mock('../../app/ports/opfsStorage', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/opfsStorage')>()),
  inspectOpfsNamespaces: async () => ({
    supported: false,
    inspectedAtIso: '2026-01-01T00:00:00.000Z',
    totalFiles: 0,
    totalBytes: 0,
    namespaces: [],
  }),
  runOpfsExportCanary: (
    ...args: Parameters<typeof import('../../app/ports/opfsStorage').runOpfsExportCanary>
  ) => devPortState.runCanary(...args),
  readPriorUseSentinel: () => null,
  readOpfsPruneSyncWarning: () => null,
  getActiveOpfsHandleCount: () => 0,
  getActiveTempFiles: () => [],
}));

vi.mock('../../app/ports/storageProtection', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/storageProtection')>()),
  verifyStorageQuotaForDiagnosticAction: (
    ...args: Parameters<
      typeof import('../../app/ports/storageProtection').verifyStorageQuotaForDiagnosticAction
    >
  ) => devPortState.verifyQuota(...args),
}));

vi.mock('../../app/ports/offThreadWorkerClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/offThreadWorkerClient')>()),
  terminateIdleArchiveWorker: () => devPortState.terminateWorker(),
}));

vi.mock('../../app/ports/localSyncChannels', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/localSyncChannels')>()),
  loadAllSyncOperationsFromIdb: async () => [],
  loadAllSyncConflictsFromIdb: async () => [],
  getCurrentTabId: () => 'tab-test',
}));


export { ganttMode, devPortState };

export const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((next, fail) => {
    resolve = next;
    reject = fail;
  });
  return { promise, resolve, reject };
}


let compactTemplate: WorkspaceSnapshot | null = null;

/** A fresh clone of the cached sample snapshot, so a test can edit it safely. */
export function freshCompactSampleSnapshot(): WorkspaceSnapshot {
  compactTemplate ??= makeCompactSampleSnapshot();
  return structuredClone(compactTemplate);
}

let emptyTemplate: WorkspaceSnapshot | null = null;

/** A fresh clone of the cached empty snapshot, so a test can edit it safely. */
export function freshEmptySnapshot(): WorkspaceSnapshot {
  emptyTemplate ??= makeEmptySnapshot();
  return structuredClone(emptyTemplate);
}

export function setupComponentsScreenPanelsTestHooks(): void {
  afterEach(() => {
    cleanup();
    clearSandboxModuleOverrides();
    resetSandboxModuleOverridesCache();
  });
}
