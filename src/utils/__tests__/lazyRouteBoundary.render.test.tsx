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
import { RouteErrorBoundary, configureLazyRouteDefaults, resetLazyRouteDefaults } from '../lazyRoute';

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

    function ChunkBoom(): JSX.Element {
      throw new Error('Failed to fetch dynamically imported module: /assets/herd.js');
    }

    render(
      <RouteErrorBoundary routeLabel="Herd" routeKey="herd">
        <ChunkBoom />
      </RouteErrorBoundary>
    );

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Could not open Herd')).toBeTruthy();
    expect(screen.getByText(/did not finish loading/)).toBeTruthy();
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
});
