// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When one screen cannot load, the app shows a readable panel with a retry, a
 * home button and a reload, and it never leaves the whole window blank. This suite proves what a
 * keeper sees in each of those cases.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `RouteErrorBoundary` from `src/utils/lazyRoute.tsx`. A render suite: the boundary is exercised
 * through its public props only, with the module's own configuration hook for the crash sink.
 */

import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  RouteChunkError,
  RouteErrorBoundary,
  configureLazyRouteDefaults,
  resetLazyRouteDefaults,
} from '../lazyRoute';

afterEach(() => {
  resetLazyRouteDefaults();
  vi.restoreAllMocks();
});

function ThrowOnce({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('TypeError: Cannot read properties of null');
  }
  return <p>Screen content</p>;
}

describe('lazyRoute error boundary', () => {
  it('renders the screen while it is healthy', () => {
    render(
      <RouteErrorBoundary routeLabel="Herd" routeKey="herd">
        <p>Screen content</p>
      </RouteErrorBoundary>
    );

    expect(screen.getByText('Screen content')).toBeTruthy();
  });

  it('shows the chunk wording, records the crash and reloads from Retry on a chunk failure', () => {
    const reload = vi.fn();
    Object.defineProperty(window, 'location', {
      value: { reload },
      configurable: true,
    });
    const onReactCrash = vi.fn();
    const onCleanSessionExit = vi.fn();
    configureLazyRouteDefaults({ onReactCrash, onCleanSessionExit });

    const ChunkBoom = () => {
      throw new Error('Failed to fetch dynamically imported module: /assets/herd.js');
    };

    render(
      <RouteErrorBoundary routeLabel="Herd" routeKey="herd">
        <ChunkBoom />
      </RouteErrorBoundary>
    );

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Could not open Herd')).toBeTruthy();
    expect(screen.getByText(/could not load because a file did not download/i)).toBeTruthy();
    expect(onReactCrash).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('Retry Screen'));

    expect(onCleanSessionExit).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('retries in place for an ordinary error, and the home button navigates away', () => {
    const onNavigateHome = vi.fn();
    const { rerender } = render(
      <RouteErrorBoundary routeLabel="Herd" routeKey="herd" onNavigateHome={onNavigateHome}>
        <ThrowOnce shouldThrow />
      </RouteErrorBoundary>
    );

    expect(screen.getByText('Could not open Herd')).toBeTruthy();
    expect(screen.getByText(/unexpected error interrupted this screen/)).toBeTruthy();

    // The child recovers on the next render, so Retry must clear the caught error and re-render it.
    rerender(
      <RouteErrorBoundary routeLabel="Herd" routeKey="herd" onNavigateHome={onNavigateHome}>
        <ThrowOnce shouldThrow={false} />
      </RouteErrorBoundary>
    );
    fireEvent.click(screen.getByText('Retry Screen'));

    expect(screen.getByText('Screen content')).toBeTruthy();

    // A new route key is a fresh screen, so a caught error never follows the keeper to another tab.
    render(
      <RouteErrorBoundary routeLabel="Breeding" routeKey="breeding">
        <ThrowOnce shouldThrow />
      </RouteErrorBoundary>
    );
    expect(screen.getByText('Could not open Breeding')).toBeTruthy();
  });

  it('clears a caught error when the same boundary receives a new route key', () => {
    const Boom = () => {
      throw new Error('boom');
    };
    const { rerender } = render(
      <RouteErrorBoundary routeLabel="Herd" routeKey="herd">
        <Boom />
      </RouteErrorBoundary>
    );
    expect(screen.getByText('Could not open Herd')).toBeTruthy();

    rerender(
      <RouteErrorBoundary routeLabel="Breeding" routeKey="breeding">
        <p>Breeding screen</p>
      </RouteErrorBoundary>
    );

    expect(screen.getByText('Breeding screen')).toBeTruthy();
  });

  it('reloads the app from the ordinary error panel and follows the home button on the chunk notice', () => {
    const reload = vi.fn();
    Object.defineProperty(window, 'location', {
      value: { reload },
      configurable: true,
    });
    const onCleanSessionExit = vi.fn();
    const onNavigateHome = vi.fn();
    configureLazyRouteDefaults({ onCleanSessionExit });

    const { unmount } = render(
      <RouteErrorBoundary routeLabel="Herd" routeKey="herd">
        <ThrowOnce shouldThrow />
      </RouteErrorBoundary>
    );
    fireEvent.click(screen.getByText('Reload App'));
    expect(onCleanSessionExit).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
    unmount();

    const MissingChunk = () => {
      throw new RouteChunkError('Settings', 'settings-old.js', true);
    };
    render(
      <RouteErrorBoundary
        routeLabel="Settings"
        routeKey="settings"
        onNavigateHome={onNavigateHome}
        homeButtonLabel="Back to Herd"
      >
        <MissingChunk />
      </RouteErrorBoundary>
    );
    fireEvent.click(screen.getByText('Back to Herd'));
    expect(onNavigateHome).toHaveBeenCalledTimes(1);
  });

  it('reloads a stale notice to a fresh address online instead of the cached copy', async () => {
    const replace = vi.fn();
    const reload = vi.fn();
    Object.defineProperty(window, 'location', {
      value: {
        href: 'https://askkim.github.io/A3-5/settings/',
        replace,
        reload,
      },
      configurable: true,
    });
    configureLazyRouteDefaults({ onApplyUpdate: async () => true });
    const MissingChunk = () => {
      throw new RouteChunkError('Settings', 'SettingsRouteView-BGcXBy2W.js', true);
    };

    render(
      <RouteErrorBoundary routeLabel="Settings" routeKey="settings">
        <MissingChunk />
      </RouteErrorBoundary>
    );
    fireEvent.click(screen.getByText('Reload to update'));

    await vi.waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    const target = new URL(String(replace.mock.calls[0]?.[0]));
    expect(target.pathname).toBe('/A3-5/settings/');
    expect(target.searchParams.has('fresh')).toBe(true);
    expect(reload).not.toHaveBeenCalled();
  });

  it.each([
    ['Settings', 'SettingsRouteView-BGcXBy2W.js'],
    ['Import / Export Hub', 'ImportExportHubScreen-CW6_EyLQ.js'],
    ['Development', 'DevelopmentRouteView-pSTtaCq9.js'],
  ])('shows the clear reload notice for a stale %s chunk', async (label, fileName) => {
    const MissingChunk = () => {
      throw new RouteChunkError(label, fileName, true);
    };

    render(
      <RouteErrorBoundary routeLabel={label} routeKey={label}>
        <MissingChunk />
      </RouteErrorBoundary>
    );

    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.getByText(`${label} could not open`)).toBeTruthy();
    expect(screen.getByText(/could not load because the app has been updated/i).textContent).toContain(
      fileName
    );
    expect(screen.getByText('Reload to update')).toBeTruthy();
  });

  it('reloads after the update action rejects and does nothing when the host has no reload function', async () => {
    const reload = vi.fn();
    Object.defineProperty(window, 'location', {
      value: { reload },
      configurable: true,
    });
    const onApplyUpdate = vi.fn(async () => {
      throw new Error('update failed');
    });
    configureLazyRouteDefaults({ onApplyUpdate });
    const MissingChunk = () => {
      throw new RouteChunkError('Settings', 'settings-old.js', true);
    };

    render(
      <RouteErrorBoundary routeLabel="Settings" routeKey="settings">
        <MissingChunk />
      </RouteErrorBoundary>
    );
    fireEvent.click(screen.getByText('Reload to update'));
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));

    Object.defineProperty(window, 'location', {
      value: {},
      configurable: true,
    });
    const onCleanSessionExit = vi.fn();
    configureLazyRouteDefaults({ onCleanSessionExit });
    fireEvent.click(screen.getByText('Reload to update'));
    expect(onCleanSessionExit).not.toHaveBeenCalled();
  });
});
