// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The development harness must stay out of a normal visit, and the frame yield that lets a busy note
 * paint before a write must always resolve.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import { SyncConflictHarnessPanel, isSyncConflictHarnessRequested } from '../SyncConflictHarnessPanel';
import { nextPaint } from '../../hooks/workspaceStore/paintBeforeWrite';

const snapshot = {
  animals: Array.from({ length: 3 }, (_, i) => ({ id: `a${i}`, name: `Animal ${i}`, species: 'Rabbit', weightGrams: 4000 })),
  animalPhotos: [],
  speciesProfiles: [],
  cages: [],
  breedings: [],
  tasks: [],
  careLogs: [],
  shows: [],
  settings: {},
} as unknown as WorkspaceSnapshot;

const setQuery = (search: string) => {
  window.history.replaceState(null, '', `/${search}`);
};

// jsdom paints frames on a wall-clock timer, which can stall under full-suite load. Running the
// callback synchronously keeps the test on the same code path without waiting for a real frame.
const runNextFrameImmediately = () =>
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    callback(0);
    return 1;
  });

describe('SyncConflictHarnessPanel', () => {
  afterEach(() => {
    setQuery('');
    vi.restoreAllMocks();
  });

  it('renders nothing on a normal visit', () => {
    setQuery('');
    expect(isSyncConflictHarnessRequested()).toBe(false);
    render(<SyncConflictHarnessPanel snapshot={snapshot} />);
    expect(screen.queryByRole('button', { name: /Run conflict merge harness/i })).toBeNull();
  });

  it('runs the merge and reports the conflicts it logged', async () => {
    setQuery('?devHarness=1');
    expect(isSyncConflictHarnessRequested()).toBe(true);
    render(<SyncConflictHarnessPanel snapshot={snapshot} />);

    const frame = runNextFrameImmediately();
    fireEvent.click(screen.getByRole('button', { name: /Run conflict merge harness/i }));

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(/3 ops applied, 3 conflicts/)
    );
    expect(frame).toHaveBeenCalled();
  });
});

describe('nextPaint', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('resolves', async () => {
    const frame = runNextFrameImmediately();
    await expect(nextPaint()).resolves.toBeUndefined();
    expect(frame).toHaveBeenCalledTimes(1);
  });

  it('resolves without requestAnimationFrame', async () => {
    vi.stubGlobal('requestAnimationFrame', undefined);
    await expect(nextPaint()).resolves.toBeUndefined();
  });
});
