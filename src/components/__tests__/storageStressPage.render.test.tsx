// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Storage Stress page as the owner first sees it: the Last run panel at the top, absent until a
 * run has been recorded, and four size buttons with Small first and marked as the default.
 */

import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildAdminStorageStressServices } from '../../app/adminViewHost';
import { StorageStressPage, type StorageStressStorePort } from '../StorageStressPage';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';

const LAST_RUN_KEY = 'pedigree.storageStress.lastRun.v1';

const store = {
  snapshot: makeEmptySnapshot(),
} as unknown as StorageStressStorePort;

function renderPage() {
  return render(
    <StorageStressPage
      onBackToAdmin={() => undefined}
      store={store}
      services={buildAdminStorageStressServices()}
    />
  );
}

const sectionIds = (container: HTMLElement) =>
  [...container.querySelectorAll('section')].map((row) => row.getAttribute('aria-labelledby'));

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('storage stress page on open', () => {
  it('shows no Last run panel before any run, rather than an empty one', () => {
    const { queryByText } = renderPage();
    expect(queryByText('Last run')).toBeNull();
  });

  it('offers the shared factory reset, in the same words as the Settings page', () => {
    const { getByRole, getByText } = renderPage();
    expect(getByText(/Start over: erase everything in this browser/)).toBeTruthy();
    expect(getByRole('button', { name: /Erase everything in this browser/ })).toBeTruthy();
  });

  it('refuses to write while the stress species holds a keeper row', () => {
    const keeper = makeAnimal('keeper-1', { species: 'Storage Stress' });
    const withKeeper = {
      snapshot: makeEmptySnapshot({ animals: [keeper] }),
    } as unknown as StorageStressStorePort;
    const { getByText, getByRole } = render(
      <StorageStressPage
        onBackToAdmin={() => undefined}
        store={withKeeper}
        services={buildAdminStorageStressServices()}
      />
    );
    expect(getByText(/Refused:/)).toBeTruthy();
    for (const name of [/^Small/, /^Medium/, /^Large/, /^Detonate/]) {
      expect((getByRole('button', { name }) as HTMLButtonElement).disabled).toBe(true);
    }
  });

  it('puts the Last run panel above the write buttons once a run is recorded', () => {
    window.localStorage.setItem(
      LAST_RUN_KEY,
      JSON.stringify({
        schema: 1,
        deviceLine: 'Tier 3 · Phone · ~4 GB browser RAM',
        presetId: 'small',
        startedAtIso: '2026-12-13T05:00:00.000Z',
        heartbeatAtIso: '2026-12-13T05:00:01.000Z',
        rowsWritten: 120,
        elapsedMs: 1000,
        endedAtIso: null,
        endedAs: null,
      })
    );
    const { container, getByText } = renderPage();
    const ids = sectionIds(container);
    const lastRun = ids.indexOf('storage-stress-last-run-title');
    const writeSet = ids.indexOf('storage-stress-run-title');
    expect(lastRun).toBeGreaterThan(-1);
    expect(writeSet).toBeGreaterThan(-1);
    expect(lastRun).toBeLessThan(writeSet);
    expect(getByText(/This run was cut off/)).toBeTruthy();
    expect(getByText(/Tier 3 · Phone · ~4 GB browser RAM/)).toBeTruthy();
    expect(getByText(/Size: Small/)).toBeTruthy();
  });
});
