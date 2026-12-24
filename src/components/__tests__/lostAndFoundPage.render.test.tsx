// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Lost & Found page: every row draws, a route row opens its route, a document row links its
 * page, a Show me panel renders the real thing, a mark survives a reload, and the summary counts
 * what the log says.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
  vi.unstubAllGlobals();
});

function rowFor(title: string): HTMLElement {
  const heading = screen.getByRole('heading', { level: 3, name: title });
  const row = heading.closest('li');
  if (!row) throw new Error(`row not found: ${title}`);
  return row;
}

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

  it('reads JSON-LD blocks from the served page, reports an empty page and explains a failed read', async () => {
    const response = (html: string) => ({ text: async () => html }) as unknown as Response;
    const fetchMock = vi.fn(async () =>
      response(
        '<html><head><script type="application/ld+json">{"@type":"WebSite"}</script></head></html>'
      )
    );
    vi.stubGlobal('fetch', fetchMock);
    renderPage();

    fireEvent.click(within(rowFor('Page structured data')).getByRole('button', { name: 'Show me' }));
    await waitFor(() =>
      expect(screen.getByLabelText('Structured data block 1').textContent).toBe(
        '{"@type":"WebSite"}'
      )
    );
    expect(screen.getByText(/1 block\(s\), read from/)).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith('.', expect.objectContaining({ cache: 'no-store' }));

    fetchMock.mockResolvedValueOnce(response('<html><head></head></html>'));
    fireEvent.click(within(rowFor('Page structured data')).getByRole('button', { name: 'Hide' }));
    fireEvent.click(within(rowFor('Page structured data')).getByRole('button', { name: 'Show me' }));
    await waitFor(() =>
      expect(screen.getByText('The served page carries no JSON-LD blocks.')).toBeTruthy()
    );

    fetchMock.mockRejectedValueOnce(new Error('offline'));
    fireEvent.click(within(rowFor('Page structured data')).getByRole('button', { name: 'Hide' }));
    fireEvent.click(within(rowFor('Page structured data')).getByRole('button', { name: 'Show me' }));
    await waitFor(() =>
      expect(
        screen.getByText('The served page could not be read: Check your connection and try again.')
      ).toBeTruthy()
    );

    fetchMock.mockRejectedValueOnce('not an error');
    fireEvent.click(within(rowFor('Page structured data')).getByRole('button', { name: 'Hide' }));
    fireEvent.click(within(rowFor('Page structured data')).getByRole('button', { name: 'Show me' }));
    await waitFor(() =>
      expect(
        screen.getByText('The served page could not be read: Check your connection and try again.')
      ).toBeTruthy()
    );
  });

  it('draws the storage-stress and offline demos and follows network changes', () => {
    renderPage();
    fireEvent.click(within(rowFor('Storage Stress')).getByRole('button', { name: 'Show me' }));
    expect(screen.getByText(/Admin → Storage Stress/)).toBeTruthy();

    const original = Object.getOwnPropertyDescriptor(navigator, 'onLine');
    try {
      Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
      fireEvent.click(within(rowFor('Offline')).getByRole('button', { name: 'Show me' }));
      expect(screen.getByText(/This browser reports: online/)).toBeTruthy();

      Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
      fireEvent(window, new Event('offline'));
      expect(screen.getByText(/This browser reports: offline/)).toBeTruthy();

      Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
      fireEvent(window, new Event('online'));
      expect(screen.getByText(/This browser reports: online/)).toBeTruthy();
    } finally {
      if (original) Object.defineProperty(navigator, 'onLine', original);
    }
  });

  it('copies the exported log when the clipboard is available and explains the fallback when it is not', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: `Mark ${LOST_AND_FOUND_ITEMS[0].title} as seen` }));
    const writeText = vi.fn(async (_text: string) => {});
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    try {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
      fireEvent.click(screen.getByRole('button', { name: 'Export log' }));
      await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Copied.'));
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(writeText.mock.calls[0][0]).toContain(LOST_AND_FOUND_ITEMS[0].id);

      writeText.mockRejectedValueOnce(new Error('denied'));
      fireEvent.click(screen.getByRole('button', { name: 'Export log' }));
      await waitFor(() =>
        expect(screen.getByRole('status').textContent).toContain('Select the block below')
      );

      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
      fireEvent.click(screen.getByRole('button', { name: 'Export log' }));
      await waitFor(() =>
        expect(screen.getByRole('status').textContent).toContain('Select the block below')
      );
    } finally {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original);
      } else {
        delete (navigator as unknown as { clipboard?: unknown }).clipboard;
      }
    }
  });

  it('ignores a corrupt device log and shows verdict badges from the device log', () => {
    window.localStorage.setItem('pedigree.adminLostAndFound.seen.v1', '{not json');
    const first = renderPage();
    expect(document.body.textContent).toContain(`0 of ${LOST_AND_FOUND_ITEM_IDS.length} seen`);
    first.view.unmount();

    window.localStorage.setItem(
      'pedigree.adminLostAndFound.seen.v1',
      JSON.stringify({
        schema: 1,
        entries: [
          { id: 'structured-data', seenOn: '2026-12-16', by: 'owner', verdict: 'broken' },
          { id: 'storage-stress', seenOn: '2026-12-16', by: 'owner', verdict: 'stale' },
          { id: 'offline', seenOn: '2026-12-16', by: 'owner', verdict: 'ok' },
        ],
      })
    );
    renderPage();
    expect(document.body.textContent).toContain('Seen 2026-12-16 · owner · broken');
    expect(document.body.textContent).toContain('Reported broken');
    expect(document.body.textContent).toContain('Reported stale');
    expect(document.body.textContent).toContain(`3 of ${LOST_AND_FOUND_ITEM_IDS.length} seen`);
  });

  it('keeps working when the browser exposes no localStorage at all', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'localStorage');
    try {
      Object.defineProperty(window, 'localStorage', { configurable: true, value: undefined });
      renderPage();
      expect(document.body.textContent).toContain(`0 of ${LOST_AND_FOUND_ITEM_IDS.length} seen`);
      fireEvent.click(
        screen.getByRole('button', { name: `Mark ${LOST_AND_FOUND_ITEMS[0].title} as seen` })
      );
      expect(document.body.textContent).toContain(`1 of ${LOST_AND_FOUND_ITEM_IDS.length} seen`);
    } finally {
      if (original) Object.defineProperty(window, 'localStorage', original);
    }
  });

  it('keeps one record per row when the same row is marked twice', () => {
    renderPage();
    const button = screen.getByRole('button', {
      name: `Mark ${LOST_AND_FOUND_ITEMS[0].title} as seen`,
    });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(document.body.textContent).toContain(`1 of ${LOST_AND_FOUND_ITEM_IDS.length} seen`);
    const stored = JSON.parse(
      window.localStorage.getItem('pedigree.adminLostAndFound.seen.v1') ?? '{}'
    ) as { entries: { id: string }[] };
    expect(stored.entries.map((entry) => entry.id)).toEqual([LOST_AND_FOUND_ITEMS[0].id]);
  });

  it('shows a device record with no verdict without adding a verdict word', () => {
    window.localStorage.setItem(
      'pedigree.adminLostAndFound.seen.v1',
      JSON.stringify({
        schema: 1,
        entries: [{ id: 'offline', seenOn: '2026-12-16', by: 'owner' }],
      })
    );
    renderPage();
    const row = rowFor('Offline');
    expect(row.textContent).toContain('Seen 2026-12-16 · owner');
    expect(row.textContent).not.toMatch(/Seen 2026-12-16 · owner ·/);
  });

  it('ignores a served-page answer that arrives after the structured-data panel unmounts', async () => {
    let settle: ((html: string) => void) | undefined;
    const response = (html: string) => ({ text: async () => html }) as unknown as Response;
    const pending = new Promise<Response>((resolve) => {
      settle = (html) => resolve(response(html));
    });
    vi.stubGlobal('fetch', vi.fn(() => pending));
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const view = renderPage();
    fireEvent.click(within(rowFor('Page structured data')).getByRole('button', { name: 'Show me' }));
    expect(screen.getByText(/Reading the served page/)).toBeTruthy();

    view.view.unmount();
    settle?.('<html><head></head></html>');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('ignores a served-page failure that arrives after the structured-data panel unmounts', async () => {
    let rejectRead: ((error: unknown) => void) | undefined;
    const pending = new Promise<Response>((_resolve, reject) => {
      rejectRead = reject;
    });
    vi.stubGlobal('fetch', vi.fn(() => pending));
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const view = renderPage();
    fireEvent.click(within(rowFor('Page structured data')).getByRole('button', { name: 'Show me' }));
    expect(screen.getByText(/Reading the served page/)).toBeTruthy();

    view.view.unmount();
    rejectRead?.(new Error('offline'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('shows the offline panel as online when the host has no navigator at all', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'navigator');
    try {
      Object.defineProperty(window, 'navigator', { configurable: true, value: undefined });
      renderPage();
      fireEvent.click(within(rowFor('Offline')).getByRole('button', { name: 'Show me' }));
      expect(screen.getByText(/This browser reports: online/)).toBeTruthy();
    } finally {
      if (original) Object.defineProperty(window, 'navigator', original);
    }
  });

  it('keeps marking rows in memory when device storage is blocked', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'localStorage');
    try {
      const blocked = {
        getItem: () => {
          throw new Error('blocked');
        },
        setItem: () => {
          throw new Error('blocked');
        },
      } as unknown as Storage;
      Object.defineProperty(window, 'localStorage', { configurable: true, value: blocked });
      renderPage();
      expect(document.body.textContent).toContain(`0 of ${LOST_AND_FOUND_ITEM_IDS.length} seen`);
      fireEvent.click(
        screen.getByRole('button', { name: `Mark ${LOST_AND_FOUND_ITEMS[0].title} as seen` })
      );
      expect(document.body.textContent).toContain(`1 of ${LOST_AND_FOUND_ITEM_IDS.length} seen`);
    } finally {
      if (original) Object.defineProperty(window, 'localStorage', original);
    }
  });
});
