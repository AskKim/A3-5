// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two background guards in the workspace store had never been exercised, so a
 * phone that paused a save while the user switched apps, or a tab whose heap crept past 80% of its
 * limit, could have behaved any way at all and the suite would still have been green. Both are now
 * driven through the real hook: a paused write must say it will resume (and, when the pause has a
 * real reason, say what that reason is), and a heap that crosses its ceiling must drop the cached
 * photos instead of letting the tab grow until the OS kills it.
 * PART 2 — FOR AI / DEVELOPERS: the store hook's `reportPersistenceFailure` and its memory-pressure
 * interval, over the in-memory adapter the other store suites use.
 *
 * `reportPersistenceFailure` branches on a `BackgroundPausedError` before it looks at quota or
 * memory, because a pause is not a failure: progress was saved and the write resumes. Its two shapes
 * are pinned here — a clean pause logs at `info` and titles the toast "Paused", a pause carrying a
 * severity reason logs at `warn` and titles the toast "Needs Attention" with a Resume hint. The
 * memory-like branch below them is what keeps a `RangeError: Array buffer allocation failed` from
 * being reported as a generic write failure with no advice.
 *
 * The heap monitor only exists on browsers exposing the non-standard `performance.memory`; the case
 * captures the 5 s interval the effect installs and calls its body, then moves `usedJSHeapSize`
 * across the 80% line, which is the same decision the timer makes after five real seconds.
 */
import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BackgroundPausedError } from '../../storage/backgroundFreezeCoordinator';
import type { Animal } from '../../domain/models';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { emitAsyncErrorToast, logDiagnosticEvent } from '../../storage/crashLogger';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return { ...actual, logDiagnosticEvent: vi.fn(), emitAsyncErrorToast: vi.fn() };
});

const logDiagnosticEventMock = vi.mocked(logDiagnosticEvent);
const toastMock = vi.mocked(emitAsyncErrorToast);

type MemoryPerformance = Performance & {
  memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number };
};

afterEach(() => {
  cleanup();
  logDiagnosticEventMock.mockClear();
  toastMock.mockClear();
  vi.restoreAllMocks();
  delete (performance as MemoryPerformance).memory;
});

async function bootedStore(failWith: unknown) {
  const adapter = createMemoryStorageAdapter(makeCompactSampleSnapshot());
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  adapter.saveAnimal = async () => {
    throw failWith;
  };
  return view;
}

function draftFrom(view: Awaited<ReturnType<typeof bootedStore>>, id: string): Animal {
  return { ...view.result.current.snapshot!.animals[0], id, name: 'Render Test Ewe' };
}

describe('a paused write is reported as a pause, not a failure', () => {
  it('logs a clean pause at info and titles its toast Paused', async () => {
    const view = await bootedStore(new BackgroundPausedError('Photo save'));

    await act(async () => {
      await view.result.current.saveAnimal(draftFrom(view, 'pause-clean-animal'));
    });

    expect(logDiagnosticEventMock).toHaveBeenCalledWith({
      level: 'info',
      category: 'lifecycle',
      message: 'Photo save paused safely when app moved to background.',
    });
    expect(toastMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Photo save Paused',
        detail: 'Progress was safely saved before switching apps and will auto-resume.',
        severity: 'warning',
        sticky: false,
      })
    );
    expect(view.result.current.errorMessage).toBeNull();
  });

  it('promotes a pause that carries a reason to a sticky Needs Attention toast', async () => {
    const view = await bootedStore(
      new BackgroundPausedError('Folder sync', {
        severityIssue: 'Folder write permission must be re-confirmed',
      })
    );

    await act(async () => {
      await view.result.current.saveAnimal(draftFrom(view, 'pause-severe-animal'));
    });

    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({ level: 'warn', category: 'lifecycle' })
    );
    expect(toastMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Folder sync Needs Attention',
        detail: 'Folder write permission must be re-confirmed Tap Resume when ready.',
        severity: 'error',
        sticky: true,
        canOpenDiagnostics: true,
      })
    );
    expect(view.result.current.errorMessage).toBeNull();
  });

  it('reports an allocation failure as low memory rather than a generic write error', async () => {
    const view = await bootedStore(new Error('Array buffer allocation failed'));

    await act(async () => {
      await view.result.current.saveAnimal(draftFrom(view, 'pause-memory-animal'));
    });

    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({ level: 'error', category: 'memory' })
    );
    expect(view.result.current.errorMessage).toBe(
      'Low device memory while trying to save Render Test Ewe. Close other browser tabs or use Compact photos in Import & Settings.'
    );
  });
});

describe('a device with no room left (job 31)', () => {
  it('says the device is full when an animal cannot be saved, and gives a way out', async () => {
    const view = await bootedStore(
      new DOMException('The quota has been exceeded.', 'QuotaExceededError')
    );

    await act(async () => {
      await view.result.current.saveAnimal(draftFrom(view, 'full-disk-animal'));
    });

    const message = view.result.current.errorMessage ?? '';
    // What happened, in the keeper's words, and the three things they can do about it.
    expect(message).toMatch(/^Device storage is full while trying to save /);
    expect(message).toContain('download a backup');
    expect(message).toContain('free device space');
    // The browser's own error text is not the keeper's sentence.
    expect(message).not.toMatch(/quota/i);
    // And it kept what it had: the animal that could not be saved is not in the herd.
    expect(
      view.result.current.snapshot?.animals.some((animal) => animal.id === 'full-disk-animal')
    ).toBe(false);
  });
});

describe('the heap monitor', () => {
  it('clears the photo cache once the heap passes 80% of its limit', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    (performance as MemoryPerformance).memory = { usedJSHeapSize: 850, jsHeapSizeLimit: 1000 };
    const intervalSpy = vi.spyOn(globalThis, 'setInterval');
    const adapter = createMemoryStorageAdapter(makeCompactSampleSnapshot());
    renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));

    await waitFor(() => expect(intervalSpy).toHaveBeenCalled());
    const tick = intervalSpy.mock.calls.find(([, delay]) => delay === 5000);
    expect(tick).toBeTruthy();

    (tick![0] as () => void)();

    expect(warn).toHaveBeenCalledWith('High memory usage detected, clearing photo cache');
  });

  it('leaves the cache alone while the heap stays under the ceiling', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    (performance as MemoryPerformance).memory = { usedJSHeapSize: 400, jsHeapSizeLimit: 1000 };
    const intervalSpy = vi.spyOn(globalThis, 'setInterval');
    const adapter = createMemoryStorageAdapter(makeCompactSampleSnapshot());
    renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));

    await waitFor(() => expect(intervalSpy).toHaveBeenCalled());
    const tick = intervalSpy.mock.calls.find(([, delay]) => delay === 5000);
    expect(tick).toBeTruthy();

    (tick![0] as () => void)();

    expect(warn).not.toHaveBeenCalled();
  });
});
