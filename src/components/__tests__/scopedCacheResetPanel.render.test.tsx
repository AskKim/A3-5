// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ScopedCacheResetPanel } from '../diagnostics/ScopedCacheResetPanel';

describe('ScopedCacheResetPanel', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('previews matching vs sibling caches, focuses Cancel, cancels on Escape, and clears only scoped items', async () => {
    const origin = window.location.origin;
    const ownCache = `workbox-precache-v2-${origin}/`;
    const siblingCache = `workbox-precache-v2-${origin}/A3-5/`;
    const skippedByName = ['diagnostics-chunks', 'pedigree-manual-offline'];
    const deleted: string[] = [];
    const unregistered: string[] = [];
    const ownScope = `${origin}/`;
    const siblingScope = `${origin}/A3-5/`;
    localStorage.setItem('herd-marker', 'keep me');
    vi.stubGlobal('caches', {
      keys: async () => [ownCache, siblingCache, ...skippedByName],
      delete: async (name: string) => {
        deleted.push(name);
        return true;
      },
    });
    Object.defineProperty(window.navigator, 'serviceWorker', {
      configurable: true,
      value: {
        getRegistrations: async () => [
          {
            scope: ownScope,
            unregister: async () => {
              unregistered.push(ownScope);
              return true;
            },
          },
          {
            scope: siblingScope,
            unregister: async () => {
              unregistered.push(siblingScope);
              return true;
            },
          },
        ],
      },
    });

    render(<ScopedCacheResetPanel />);

    await waitFor(() => expect(screen.getByText('Will clear (1)')).toBeTruthy());
    expect(screen.getByText('Will leave alone (3)')).toBeTruthy();
    expect(screen.getByText(siblingCache)).toBeTruthy();
    expect(screen.getByText('diagnostics-chunks')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Clear App Shell Cache/i }));
    const cancel = await screen.findByRole('button', { name: /^Cancel$/ });
    await waitFor(() => expect(document.activeElement).toBe(cancel));

    fireEvent.keyDown(cancel, { key: 'Escape' });
    expect(screen.queryByRole('button', { name: /Confirm Clear App Cache/i })).toBeNull();
    expect(deleted).toEqual([]);
    expect(unregistered).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: /Clear App Shell Cache/i }));
    const confirm = await screen.findByRole('button', { name: /Confirm Clear App Cache/i });
    fireEvent.click(confirm);

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(/Cleared 1 app cache\(s\)/i)
    );
    expect(deleted).toEqual([ownCache]);
    expect(unregistered).toEqual([ownScope]);
    expect(localStorage.getItem('herd-marker')).toBe('keep me');
    expect(screen.getByRole('status').textContent).toMatch(/Left 3 cache\(s\)/i);
    expect(screen.getByRole('status').textContent).toMatch(/not changed/i);
  });

  it('leaves every cache alone when Cache Storage is unavailable', async () => {
    vi.stubGlobal('caches', undefined);
    Object.defineProperty(window.navigator, 'serviceWorker', {
      configurable: true,
      value: undefined,
    });

    render(<ScopedCacheResetPanel />);

    await waitFor(() => expect(screen.getByText(/Cache Storage is not available/i)).toBeTruthy());
    expect(
      (screen.getByRole('button', { name: /Clear App Shell Cache/i }) as HTMLButtonElement).disabled
    ).toBe(true);
  });
});
