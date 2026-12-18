// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Lost & Found page merges the committed log with this device's log, newest date per row.
 * These tests hold a committed file with real rows: the committed date wins when it is newer, the
 * device date wins when it is newer, and the page names the device's own date when the two differ.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../routes/types';

const dates = vi.hoisted(() => {
  const iso = (date: Date) =>
    `${date.getFullYear().toString().padStart(4, '0')}-${(date.getMonth() + 1)
      .toString()
      .padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
  const today = new Date();
  const day = (offset: number) =>
    iso(new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset));
  return { repoToday: day(0), localOlder: day(-5), repoOlder: day(-10), localToday: day(0) };
});

vi.mock('../../domain/adminSeenLog.json?raw', () => ({
  default: JSON.stringify({
    schema: 1,
    entries: [
      { id: 'structured-data', seenOn: dates.repoToday, by: 'agent' },
      { id: 'offline', seenOn: dates.repoOlder, by: 'agent', verdict: 'ok' },
    ],
  }),
}));

import { LostAndFoundPage } from '../LostAndFoundPage';
import { LOST_AND_FOUND_ITEMS, LOST_AND_FOUND_ITEM_IDS } from '../../domain/lostAndFound';

const EMPTY_SNAPSHOT = {} as unknown as WorkspaceSnapshot;

function renderPage() {
  return render(
    <LostAndFoundPage onBackToAdmin={vi.fn()} onOpenRoute={vi.fn()} snapshot={EMPTY_SNAPSHOT} />
  );
}

function rowFor(title: string): HTMLElement {
  const heading = screen.getByRole('heading', { level: 3, name: title });
  const row = heading.closest('li');
  if (!row) throw new Error(`row not found: ${title}`);
  return row;
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('LostAndFoundPage with a committed seen log', () => {
  it('shows the committed date when it is newer and names the older device date beside it', () => {
    window.localStorage.setItem(
      'pedigree.adminLostAndFound.seen.v1',
      JSON.stringify({
        schema: 1,
        entries: [
          { id: 'structured-data', seenOn: dates.localOlder, by: 'owner', verdict: 'ok' },
        ],
      })
    );
    renderPage();

    const row = rowFor('Page structured data');
    expect(row.textContent).toContain(`Seen ${dates.repoToday} · agent`);
    expect(row.textContent).not.toMatch(/Seen \d{4}-\d{2}-\d{2} · agent ·/);
    expect(row.textContent).toContain(`This device: ${dates.localOlder}`);
    expect(document.body.textContent).toContain(`2 of ${LOST_AND_FOUND_ITEM_IDS.length} seen`);
  });

  it('shows the device date when it is newer than the committed date', () => {
    window.localStorage.setItem(
      'pedigree.adminLostAndFound.seen.v1',
      JSON.stringify({
        schema: 1,
        entries: [{ id: 'offline', seenOn: dates.localToday, by: 'owner', verdict: 'ok' }],
      })
    );
    renderPage();

    const row = rowFor('Offline');
    expect(row.textContent).toContain(`Seen ${dates.localToday} · owner · ok`);
    expect(row.textContent).not.toContain('This device:');
    expect(document.body.textContent).toContain(`2 of ${LOST_AND_FOUND_ITEM_IDS.length} seen`);
  });

  it('lists every row and the committed verdicts when this device has no marks', () => {
    renderPage();

    for (const item of LOST_AND_FOUND_ITEMS) {
      expect(screen.getByRole('heading', { level: 3, name: item.title })).toBeTruthy();
    }
    const offline = rowFor('Offline');
    expect(offline.textContent).toContain(`Seen ${dates.repoOlder} · agent · ok`);
    expect(document.body.textContent).toContain(`2 of ${LOST_AND_FOUND_ITEM_IDS.length} seen`);
  });
});
