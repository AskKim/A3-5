// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The factory-reset panel's promises in a test: it says what will be deleted
 * and that it cannot be undone, it will not erase until the exact phrase is typed, it offers a
 * backup first, and it only says "The app is reset." when the wipe reported no failures.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `FactoryResetPanel` against a mocked app port, so the test never touches a real browser store.
 * The final case is a placement guard: both screens must render this one component, never a second
 * wipe of their own.
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { FactoryResetPanel } from '../FactoryResetPanel';

const mocks = vi.hoisted(() => ({
  wipe: vi.fn(),
  reload: vi.fn(),
  download: vi.fn(),
}));

vi.mock('../../app/ports/factoryWipe', () => ({
  wipeEverythingInThisBrowser: mocks.wipe,
  reloadToFirstRun: mocks.reload,
}));

vi.mock('@utils/webFileActions', () => ({
  downloadTextFile: mocks.download,
}));

const snapshot = makeEmptySnapshot();

function renderPanel() {
  return render(<FactoryResetPanel snapshot={snapshot} />);
}

function openConfirmAndType(phrase: string) {
  fireEvent.click(screen.getByRole('button', { name: /Erase everything in this browser/ }));
  fireEvent.change(screen.getByPlaceholderText('erase everything'), { target: { value: phrase } });
}

beforeEach(() => {
  mocks.wipe.mockReset();
  mocks.reload.mockReset();
  mocks.download.mockReset();
  mocks.wipe.mockResolvedValue({
    databasesDeleted: ['pedigree_local_db'],
    databasesStillPresent: [],
    localStorageKeysRemoved: 3,
    sessionStorageKeysRemoved: 1,
    cachesDeleted: 2,
    serviceWorkersUnregistered: 1,
    opfsEntriesRemoved: 4,
    opfsEntriesStillPresent: [],
    idbConnectionsClosed: 1,
    failures: [],
  });
  mocks.download.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
});

describe('the factory reset panel', () => {
  it('says what will be deleted and that it cannot be undone', () => {
    renderPanel();
    expect(screen.getByText(/Start over: erase everything in this browser/)).toBeTruthy();
    expect(screen.getByText(/It cannot be undone/i)).toBeTruthy();
    expect(mocks.wipe).not.toHaveBeenCalled();
  });

  it('will not erase until the exact phrase is typed', () => {
    renderPanel();
    openConfirmAndType('erase');
    const erase = screen.getByRole('button', { name: /Erase everything, permanently/ }) as HTMLButtonElement;
    expect(erase.disabled).toBe(true);
    expect(mocks.wipe).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText('erase everything'), {
      target: { value: 'erase everything' },
    });
    expect(
      (screen.getByRole('button', { name: /Erase everything, permanently/ }) as HTMLButtonElement)
        .disabled
    ).toBe(false);
  });

  it('offers a backup download in the confirm step', async () => {
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: /Erase everything in this browser/ }));
    fireEvent.click(screen.getByRole('button', { name: /Download a backup first/ }));
    await waitFor(() => expect(mocks.download).toHaveBeenCalledTimes(1));
    expect(mocks.download.mock.calls[0][0]).toMatch(/^pedigree-before-reset-.*\.JSON$/);
    await waitFor(() => expect(screen.getByText(/Backup saved/)).toBeTruthy());
  });

  it('dates the pre-reset backup file name in UTC with a Z suffix', async () => {
    const originalTz = process.env.TZ;
    process.env.TZ = 'America/Chicago';
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-12-15T02:00:00Z')); // Dec 14, 20:00 CST = Dec 15, 02:00 UTC
      renderPanel();
      fireEvent.click(screen.getByRole('button', { name: /Erase everything in this browser/ }));
      fireEvent.click(screen.getByRole('button', { name: /Download a backup first/ }));
      await waitFor(() => expect(mocks.download).toHaveBeenCalledTimes(1));
      expect(mocks.download.mock.calls[0][0]).toMatch(
        /^pedigree-before-reset-2026-12-15-020000Z-[0-9a-z]{4}\.JSON$/
      );
    } finally {
      vi.useRealTimers();
      if (originalTz === undefined) delete process.env.TZ;
      else process.env.TZ = originalTz;
    }
  });

  it('wipes once, says the app is reset and then opens the first-run screen', async () => {
    renderPanel();
    openConfirmAndType('erase everything');
    fireEvent.click(screen.getByRole('button', { name: /Erase everything, permanently/ }));

    await waitFor(() => expect(mocks.wipe).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByText(/The app is reset\./)).toBeTruthy());
    await waitFor(() => expect(mocks.reload).toHaveBeenCalledTimes(1), { timeout: 4000 });
  });

  it('says the app was not reset when the wipe reports a store that refused', async () => {
    mocks.wipe.mockResolvedValue({
      databasesDeleted: [],
      databasesStillPresent: ['pedigree_local_db'],
      localStorageKeysRemoved: 0,
      sessionStorageKeysRemoved: 0,
      cachesDeleted: 0,
      serviceWorkersUnregistered: 0,
      opfsEntriesRemoved: 0,
      opfsEntriesStillPresent: [],
      idbConnectionsClosed: 0,
      failures: ['The IndexedDB database "pedigree_local_db" is still there after the wipe.'],
    });
    renderPanel();
    openConfirmAndType('erase everything');
    fireEvent.click(screen.getByRole('button', { name: /Erase everything, permanently/ }));

    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(screen.getByRole('alert').textContent).toContain(
      'The app was not reset because this browser would not clear all its data. Reload this page and try again.'
    );
    expect(screen.getByRole('alert').textContent).not.toContain('pedigree_local_db');
    expect(screen.queryByText(/The app is reset\./)).toBeNull();
    expect(mocks.reload).not.toHaveBeenCalled();
  });
});

describe('factory reset confirm keyboard', () => {
  it('focuses Cancel on the confirm step, closes on Escape, and returns focus to the Erase button', async () => {
    renderPanel();
    const trigger = screen.getByRole('button', { name: /Erase everything in this browser/ });
    trigger.focus();
    fireEvent.click(trigger);
    const dialog = screen.getByRole('alertdialog');
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    expect(document.activeElement).toBe(cancel);

    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('alertdialog')).toBeNull();
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole('button', { name: /Erase everything in this browser/ })
      )
    );
  });
});

describe('one action, two entry points', () => {
  it('is rendered by the Settings page and the Storage Stress page', () => {
    const settings = readFileSync(
      path.join(process.cwd(), 'src', 'components', 'SettingsAndSyncScreen.tsx'),
      'utf8'
    );
    const stress = readFileSync(
      path.join(process.cwd(), 'src', 'components', 'StorageStressPage.tsx'),
      'utf8'
    );
    expect(settings).toContain('<FactoryResetPanel');
    expect(stress).toContain('<FactoryResetPanel');
  });
});
