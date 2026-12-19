// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two promises about opening the app. A phone whose site data was cleared must
 * open like a brand-new install — no marker, no prompt, just the getting-started wizard — and a crash
 * during opening must leave a notice the keeper can still read, in the log, after the screen changes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Rule 5 and rule 6 of the boot-record task, at the store boundary. The OPFS mock holds an app-written
 * vault backup but no prior-use marker, which is exactly the state of a keeper who cleared site data:
 * detection must answer "fresh install", and the boot must land silently. The log assertions read
 * `@storage/bootLog` from localStorage, never from React state.
 */

import 'fake-indexeddb/auto';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { buildEmptyShellSnapshot } from '../../domain/models';
import { readBootLog } from '../../storage/bootLog';
import {
  detectReturningUserWipedStorage,
  readPriorUseSentinel,
  saveOpfsVaultBackup,
  setOpfsRootResolverForTest,
} from '../../storage/opfsStorage';
import { createInMemoryOpfsMock } from '../../storage/__tests__/support/inMemoryOpfs';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { shouldShowFirstRunWizard, type WorkspaceRoute } from '../workspaceStore/workspaceRoutes';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

async function booted(view: { result: { current: ReturnType<typeof useWorkspaceStore> } }) {
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, '', '/');
});

afterEach(() => {
  cleanup();
  setOpfsRootResolverForTest(null);
  localStorage.clear();
});

describe('rule 5 — a wiped workspace opens like a fresh install and says nothing', () => {
  it('gives zero notices, one first-run wizard and one empty-workspace log entry', async () => {
    const opfs = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => opfs.rootHandle);
    // The app's own backup survives; the keeper's marker does not. This is a cleared origin.
    const keeper = makeCompactSampleSnapshot();
    keeper.animals.push({ ...keeper.animals[0], id: 'keeper-animal-wiped', name: 'Keeper Doe' });
    await saveOpfsVaultBackup(keeper, { kind: 'manual' });
    expect(readPriorUseSentinel()).toBeNull();

    const detected = await detectReturningUserWipedStorage();
    expect(detected.detected).toBe(false);
    expect(detected.reason).toBe('none');

    const adapter = createMemoryStorageAdapter(buildEmptyShellSnapshot());
    adapter.getWipedRecoveryContext = () => detected;
    const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await booted(view);

    const state = view.result.current;
    // No prompt, and nothing on either notice channel.
    expect(state.wipedRecoveryContext).toBeNull();
    expect(state.errorMessage).toBeNull();
    expect(state.statusMessage).toBeNull();
    // One first-run wizard: the landing screen, with setup still unfinished.
    const wizardShown = shouldShowFirstRunWizard(
      state.route as WorkspaceRoute,
      !state.snapshot!.settings.workspaceNameOnboarded
    );
    expect(wizardShown).toBe(true);

    // One log entry, saying the workspace was empty.
    const entries = readBootLog();
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      kind: 'boot',
      bootNumber: 1,
      workspaceEmpty: true,
      rowCount: 0,
      outcome: 'landed',
    });
  });
});

describe('rule 6 — nothing that matters auto-vanishes', () => {
  it('keeps a startup crash notice on the banner and writes the same text to the log', async () => {
    const adapter = createMemoryStorageAdapter(buildEmptyShellSnapshot());
    adapter.initialize = vi.fn(async () => {
      throw new Error('hydrate blew up');
    });

    const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await booted(view);

    const banner = view.result.current.errorMessage;
    expect(banner).toBe(
      'The database could not be opened, so the app used a saved copy. Review recent edits and download a backup.'
    );
    // The banner is the dismissible channel: nothing clears it on a timer. The record holds the same
    // text, read back from storage, so it is still there after a reload.
    const crashEntry = readBootLog().find((entry) => entry.kind === 'crash');
    expect(crashEntry?.message).toBe(banner);
    expect(crashEntry?.raised).toBe('startup-recovery');
    expect(crashEntry?.screen).toBe('home');
    expect(readBootLog().find((entry) => entry.kind === 'boot')).toMatchObject({
      kind: 'boot',
      outcome: 'recovery_shown',
    });
  });
});
