// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Lost & Found page: every row draws, a route row opens its route, a document row links its
 * page, a Show me panel renders the real thing, a mark survives a reload, and the summary counts
 * what the log says.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LostAndFoundPage } from '../LostAndFoundPage';
import { ROUTES } from '../routes';
import { LOST_AND_FOUND_ITEMS, LOST_AND_FOUND_ITEM_IDS } from '../../domain/lostAndFound';
import type { WorkspaceSnapshot } from '../routes/types';

/** No demo that needs live records is opened by these tests, so the stub never reaches one. */
const EMPTY_SNAPSHOT = {} as unknown as WorkspaceSnapshot;

function renderPage() {
  const props = { onBackToAdmin: vi.fn(), onOpenRoute: vi.fn(), snapshot: EMPTY_SNAPSHOT };
  const view = render(<LostAndFoundPage {...props} />);
  return { props, view };
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('LostAndFoundPage', () => {
  it('draws one row per item and the summary line', () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: 'Lost & Found' })).toBeTruthy();
    for (const item of LOST_AND_FOUND_ITEMS) {
      expect(screen.getByRole('heading', { level: 3, name: item.title })).toBeTruthy();
    }
    expect(document.body.textContent).toContain(
      `0 of ${LOST_AND_FOUND_ITEM_IDS.length} seen in the last 30 days`
    );
  });

  it('opens a route row through the shell, and every route row names a real route', () => {
    const { props } = renderPage();
    const routeRows = LOST_AND_FOUND_ITEMS.filter((item) => item.door.kind === 'route');
    expect(routeRows.length).toBeGreaterThan(0);

    for (const item of routeRows) {
      if (item.door.kind !== 'route') continue;
      expect(Object.keys(ROUTES)).toContain(item.door.route);
    }

    const buttons = screen.getAllByRole('button', { name: 'Open' });
    fireEvent.click(buttons[0]);
    expect(props.onOpenRoute).toHaveBeenCalledWith(routeRows[0].door.kind === 'route' ? routeRows[0].door.route : '');
  });

  it('links the 404 document as a real anchor', () => {
    renderPage();
    const anchor = screen.getByRole('link', { name: 'Open' });
    expect(anchor.getAttribute('href')).toBe('/404.html');
  });

  it('renders the real thing in a panel when Show me is pressed', () => {
    renderPage();

    fireEvent.click(screen.getAllByRole('button', { name: 'Show me' })[0]);
    // The first demo row is the structured-data panel, which asks the served page for its blocks.
    expect(document.body.textContent).toMatch(/JSON-LD|served page/);
  });

  it('marks a row seen, counts it, and keeps it after a reload', () => {
    const first = renderPage();
    fireEvent.click(screen.getByRole('button', { name: `Mark ${LOST_AND_FOUND_ITEMS[0].title} as seen` }));

    expect(document.body.textContent).toContain(`1 of ${LOST_AND_FOUND_ITEM_IDS.length} seen`);
    expect(window.localStorage.getItem('pedigree.adminLostAndFound.seen.v1')).toContain(
      LOST_AND_FOUND_ITEMS[0].id
    );

    first.view.unmount();
    renderPage();
    expect(document.body.textContent).toContain(`1 of ${LOST_AND_FOUND_ITEM_IDS.length} seen`);
  });

  it('exports the local log in the committed file shape', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: `Mark ${LOST_AND_FOUND_ITEMS[1].title} as seen` }));
    fireEvent.click(screen.getByRole('button', { name: 'Export log' }));

    const block = screen.getByLabelText('The exported log block') as HTMLTextAreaElement;
    const parsed = JSON.parse(block.value) as { schema: number; entries: { id: string }[] };
    expect(parsed.schema).toBe(1);
    expect(parsed.entries.map((entry) => entry.id)).toEqual([LOST_AND_FOUND_ITEMS[1].id]);
  });

  it('clears the device log on request', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: `Mark ${LOST_AND_FOUND_ITEMS[0].title} as seen` }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear this device' }));
    expect(document.body.textContent).toContain(`0 of ${LOST_AND_FOUND_ITEM_IDS.length} seen`);
  });

  it('returns to Admin', () => {
    const { props } = renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Back to Admin' }));
    expect(props.onBackToAdmin).toHaveBeenCalledTimes(1);
  });
});
