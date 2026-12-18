// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the short "Not saved." line comes from a real failed save, not from
 * a test calling the notice by hand: the real store fails a real adapter write, names the animal,
 * and the line is set. A later save that works clears it, and so does dismissing the banner.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `reportPersistenceFailure` is the single writer for `saveFailureNoticeStore`; every save path in
 * the app reports through it. This case fails `adapter.saveAnimal` on the booted store, so the
 * label -> area path and both clear paths (success message, banner Dismiss) run for real.
 */
import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { Animal } from '../../domain/models';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { useWorkspaceStore } from '../useWorkspaceStore';
import {
  clearSaveFailureNotice,
  getSaveFailureNotice,
} from '../../app/saveFailureNoticeStore';
import { saveFailureScopeFor } from '../../components/saveFailureScope';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

afterEach(() => {
  act(() => clearSaveFailureNotice());
  cleanup();
});

async function bootedStore() {
  const adapter = createMemoryStorageAdapter(makeCompactSampleSnapshot());
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  await act(async () => {
    view.result.current.setRoute('herd');
  });
  return { view, adapter };
}

function draftFrom(view: { result: { current: ReturnType<typeof useWorkspaceStore> } }): Animal {
  return {
    ...view.result.current.snapshot!.animals[0],
    id: 'save-line-animal',
    name: 'Line Test Doe',
  } as Animal;
}

describe('the store feeds the short save-failure line', () => {
  it('records a failed save for its area, then a later successful save clears it', async () => {
    const { view, adapter } = await bootedStore();
    const workingSave = adapter.saveAnimal;
    adapter.saveAnimal = async () => {
      throw new Error('write blocked');
    };

    await act(async () => {
      await view.result.current.saveAnimal(draftFrom(view));
    });

    expect(getSaveFailureNotice()).toEqual({ action: 'save Line Test Doe' });
    expect(saveFailureScopeFor(getSaveFailureNotice()!.action)).toBe('animal');
    expect(view.result.current.errorMessage).toBe('Could not save Line Test Doe. Your last saved records are unchanged. Try again.');

    adapter.saveAnimal = workingSave;
    await act(async () => {
      await view.result.current.saveAnimal(draftFrom(view));
    });

    expect(getSaveFailureNotice()).toBeNull();
  });

  it('clears the short line when the banner is dismissed', async () => {
    const { view, adapter } = await bootedStore();
    adapter.saveAnimal = async () => {
      throw new Error('write blocked');
    };

    await act(async () => {
      await view.result.current.saveAnimal(draftFrom(view));
    });
    expect(getSaveFailureNotice()).not.toBeNull();

    await act(async () => {
      view.result.current.clearErrorMessage();
    });

    expect(getSaveFailureNotice()).toBeNull();
  });
});
