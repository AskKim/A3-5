// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When the browser refuses a worker (an embedded WebView with workers
 * disabled, a CSP that blocks the module), the app still has to export a backup — and it has to
 * say so once, in the diagnostics ring, instead of looking like nothing happened.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/storage/offThreadWorkerClient.ts` — the `getOrCreateWorker()` catch (the "Web Worker
 * unavailable in this browser context" diagnostic) is only reachable when the `Worker`
 * constructor itself throws, so this suite stubs `Worker` to throw and asserts the fallback
 * still returns a real archive plus the recorded diagnostic.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { logDiagnosticEvent } from '../crashLogger';
import {
  buildCompleteBackupZipOffThread,
  isArchiveWorkerDisabled,
  resetArchiveWorkerForTests,
} from '../offThreadWorkerClient';
import { buildEmptyShellSnapshot, type WorkspaceSnapshot } from '../../domain/models';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';

vi.mock('../crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../crashLogger')>();
  return { ...actual, logDiagnosticEvent: vi.fn() };
});

const logDiagnosticEventMock = vi.mocked(logDiagnosticEvent);

function buildCompactSampleSnapshot(): WorkspaceSnapshot {
  const full = buildFullPredefinedSampleSnapshot();
  const empty = buildEmptyShellSnapshot();
  return {
    ...empty,
    settings: full.settings,
    speciesProfiles: full.speciesProfiles.filter(
      (profile) => profile.name === 'Rabbit' || profile.name === 'Goat'
    ),
    animals: [
      ...full.animals.filter((animal) => animal.species === 'Rabbit').slice(0, 3),
      ...full.animals.filter((animal) => animal.species === 'Goat').slice(0, 1),
    ],
    cages: full.cages.filter((cage) => cage.species === 'Rabbit').slice(0, 2),
    breedings: full.breedings.filter((breeding) => breeding.species === 'Rabbit').slice(0, 2),
    tasks: full.tasks.filter((task) => task.species === 'Rabbit').slice(0, 2),
  };
}

describe('archive worker unavailable', () => {
  beforeEach(() => {
    logDiagnosticEventMock.mockClear();
    resetArchiveWorkerForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetArchiveWorkerForTests();
  });

  it('falls back to main-thread archiving and records why when Worker cannot be constructed', async () => {
    vi.stubGlobal(
      'Worker',
      class {
        constructor() {
          throw new Error('the host blocks workers');
        }
      }
    );

    const summary = await buildCompleteBackupZipOffThread(buildCompactSampleSnapshot());

    expect(summary.bytes.byteLength).toBeGreaterThan(0);
    expect(isArchiveWorkerDisabled()).toBe(true);
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        category: 'runtime',
        message:
          'Corrective action: Web Worker unavailable in this browser context — using async main-thread archive processing',
      })
    );
  });
});
