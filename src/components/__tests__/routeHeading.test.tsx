// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks that the browser tab name, the one page heading and where the keyboard
 * lands all follow the screen you opened, so a screen-reader user is told the page changed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `RouteHeading` and `useRouteChrome` are the only code that writes `document.title` and moves focus
 * after a navigation, and until this file no test mentioned either one. These cases pin the promises
 * their module headers make: the tab name per route, the scroll reset that starts a route at the top,
 * focus on the new route's heading after
 * a navigation, no focus stolen on first paint, and the `<main>` fallback once the heading's frame
 * window has passed. `requestAnimationFrame` is replaced by a queue the tests flush by hand, because
 * jsdom's own rAF is timing-based and the hook retries over a bounded number of frames.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_TITLE_SUFFIX, routeDocumentTitle, useRouteChrome } from '../../hooks/useRouteChrome';
import {
  ROUTE_TITLES,
  SHELL_HEADING_ROUTES,
  type WorkspaceRoute,
} from '../../hooks/workspaceStore/workspaceRoutes';
import { RouteHeading } from '../RouteHeading';

const ROUTES = Object.keys(ROUTE_TITLES) as WorkspaceRoute[];
const FRAME_WINDOW = 30;

let frames: FrameRequestCallback[] = [];
const nativeRequestFrame = window.requestAnimationFrame;
const nativeCancelFrame = window.cancelAnimationFrame;

beforeEach(() => {
  frames = [];
  window.requestAnimationFrame = (callback: FrameRequestCallback): number => {
    frames.push(callback);
    return frames.length;
  };
  window.cancelAnimationFrame = (): void => {};
  document.title = '';
  window.history.replaceState(null, '', '/');
  window.history.scrollRestoration = 'auto';
});

afterEach(() => {
  cleanup();
  window.requestAnimationFrame = nativeRequestFrame;
  window.cancelAnimationFrame = nativeCancelFrame;
  document.body.innerHTML = '';
  window.history.replaceState(null, '', '/');
  window.history.scrollRestoration = 'auto';
});

/** Runs the queued frame callbacks in order; the hook re-queues itself while it waits for a heading. */
function flushFrames(count: number): void {
  for (let index = 0; index < count; index += 1) {
    const callback = frames.shift();
    if (!callback) return;
    callback(0);
  }
}

interface HarnessProps {
  route: WorkspaceRoute;
  heading: 'main' | 'page-title' | 'none';
}

function ChromeHarness({ route, heading }: HarnessProps) {
  useRouteChrome(route);
  return (
    <div>
      {heading === 'main' ? (
        <main>
          <h1 data-testid="route-heading">Screen heading</h1>
        </main>
      ) : null}
      {heading === 'page-title' ? (
        <h1 id="page-title" data-testid="route-heading">
          Screen heading
        </h1>
      ) : null}
      <div id="main-content" data-testid="main-content" tabIndex={-1}>
        Loading…
      </div>
    </div>
  );
}

describe('useRouteChrome — the tab name follows the route', () => {
  it('names the tab after every route it ships', () => {
    const { rerender } = render(<ChromeHarness route={ROUTES[0]} heading="none" />);

    for (const route of ROUTES) {
      rerender(<ChromeHarness route={route} heading="none" />);
      expect(document.title, `${route} tab name`).toBe(`${ROUTE_TITLES[route]} — ${APP_TITLE_SUFFIX}`);
      expect(document.title).toBe(routeDocumentTitle(route));
    }
  });
});

describe('useRouteChrome — focus follows a navigation', () => {
  it('moves focus to the new <main> heading after a route change', () => {
    const { rerender } = render(<ChromeHarness route="herd" heading="main" />);
    flushFrames(2);
    expect(document.activeElement).toBe(document.body);

    rerender(<ChromeHarness route="breeding" heading="main" />);
    flushFrames(1);

    const heading = screen.getByTestId('route-heading');
    expect(document.activeElement).toBe(heading);
    expect(heading.getAttribute('tabindex')).toBe('-1');
  });

  it('moves focus to the shell #page-title heading', () => {
    const { rerender } = render(<ChromeHarness route="herd" heading="page-title" />);
    rerender(<ChromeHarness route="pedigree" heading="page-title" />);
    flushFrames(1);

    expect(document.activeElement).toBe(screen.getByTestId('route-heading'));
  });
});

describe('useRouteChrome — a new route starts at the top', () => {
  // A single-page route change keeps the window offset, so Home opened from deep in Import / Export
  // rendered part-way down. The scroll belongs to the same navigation as the focus move.
  it('scrolls the window to the top on a navigation and never on first paint', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    const { rerender } = render(<ChromeHarness route="herd" heading="main" />);
    flushFrames(2);
    expect(scrollTo).not.toHaveBeenCalled();

    rerender(<ChromeHarness route="settings" heading="main" />);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });

    scrollTo.mockRestore();
  });

  it('HOME-CONTENT-ORDER-1 turns browser scroll restoration off so Back opens Home at the top', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    window.history.scrollRestoration = 'auto';

    const { rerender } = render(<ChromeHarness route="home" heading="page-title" />);

    expect(window.history.scrollRestoration).toBe('manual');
    rerender(<ChromeHarness route="settings" heading="main" />);
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'auto' });
    scrollTo.mockRestore();
  });

  it('HOME-CONTENT-ORDER-1 leaves a hash target to the browser on first paint', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    window.history.replaceState(null, '', '/#anchor-target');

    render(<ChromeHarness route="home" heading="page-title" />);

    expect(scrollTo).not.toHaveBeenCalled();
    scrollTo.mockRestore();
  });
});

describe('useRouteChrome — first paint is silent', () => {
  it('leaves focus alone when the shell first mounts', () => {
    render(<ChromeHarness route="herd" heading="main" />);
    flushFrames(FRAME_WINDOW + 1);

    expect(document.activeElement).toBe(document.body);
  });
});

describe('useRouteChrome — the <main> fallback', () => {
  it('focuses #main-content once the heading window has passed', () => {
    const { rerender } = render(<ChromeHarness route="herd" heading="none" />);
    rerender(<ChromeHarness route="breeding" heading="none" />);

    flushFrames(FRAME_WINDOW);
    expect(document.activeElement, 'still waiting for a lazy screen').toBe(document.body);

    flushFrames(1);
    expect(document.activeElement).toBe(screen.getByTestId('main-content'));
  });
});

describe('RouteHeading — the shell heading', () => {
  it('renders one #page-title <h1> for every route with no heading of its own', () => {
    for (const route of SHELL_HEADING_ROUTES) {
      const { unmount } = render(<RouteHeading route={route} />);
      const heading = screen.getByRole('heading', { level: 1 });

      expect(heading.id, `${route} heading id`).toBe('page-title');
      expect(heading.textContent).toBe(ROUTE_TITLES[route]);
      expect(heading.getAttribute('tabindex')).toBe('-1');
      unmount();
    }
  });

  it('renders nothing on a route that owns its own heading', () => {
    const nonShell = ROUTES.filter((route) => !SHELL_HEADING_ROUTES.has(route));
    expect(nonShell.length).toBeGreaterThan(0);

    for (const route of nonShell) {
      const { container, unmount } = render(<RouteHeading route={route} />);
      expect(container.innerHTML, `${route} shell heading`).toBe('');
      unmount();
    }
  });

  it('lets the home screen name the workspace instead of the module', () => {
    render(<RouteHeading route="home" homeTitle="Kim's Barn" />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe("Kim's Barn");
  });

  it('names the tab through the hook it mounts', () => {
    render(<RouteHeading route="herd" />);

    expect(document.title).toBe(`${ROUTE_TITLES.herd} — ${APP_TITLE_SUFFIX}`);
  });
});
