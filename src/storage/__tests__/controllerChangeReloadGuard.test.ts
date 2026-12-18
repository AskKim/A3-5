// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The app used to flash-reload the page the first time a worker took charge,
 * even when there was no update. This suite proves that flash is gone, and that a real update on a
 * page that already had a worker still reloads once.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect IMP-618, part D. `attachControllerChangeReloadGuard` reloaded on every `controllerchange`,
 * including the first claim of a page that booted with no controller (first visit, or site data just
 * cleared). That claim replaced nothing, so the reload was a flash with no update behind it and no
 * log line. The guard now waits for evidence: the page must have booted under a worker, and only
 * then does a takeover reload it — once, ever.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  attachControllerChangeReloadGuard,
  resetPwaUpdateManagerForTests,
} from '../pwaUpdateManager';

interface GuardContainer {
  controller: unknown;
  addEventListener: (event: 'controllerchange', fn: () => void) => void;
  fire: () => void;
}

function containerWithController(controller: unknown): GuardContainer {
  const handlers: Array<() => void> = [];
  return {
    controller,
    addEventListener: (_event, fn) => {
      handlers.push(fn);
    },
    fire: () => {
      for (const handler of handlers) handler();
    },
  };
}

afterEach(() => {
  resetPwaUpdateManagerForTests();
  vi.restoreAllMocks();
});

describe('controllerchange reload guard (IMP-618 D)', () => {
  it('does not reload when a first worker claims a page that booted with none', () => {
    const reload = vi.fn();
    const sw = containerWithController(null);

    attachControllerChangeReloadGuard(sw, reload);
    // A first install claims the page: nothing was replaced, so nothing should reload.
    sw.fire();

    expect(reload).not.toHaveBeenCalled();
  });

  it('reloads exactly once when a waiting worker takes over a controlled page', () => {
    const reload = vi.fn();
    const sw = containerWithController({ state: 'activated' });

    attachControllerChangeReloadGuard(sw, reload);
    sw.fire();
    sw.fire();

    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads once when a waiting worker takes over after a first claim (NETWORK-GAIN-LOSS-1-H)', () => {
    const reload = vi.fn();
    const sw = containerWithController(null);

    attachControllerChangeReloadGuard(sw, reload);
    // First install claims the page: nothing was replaced, so no reload.
    sw.fire();
    expect(reload).not.toHaveBeenCalled();

    // A later waiting worker takes over the now-controlled page: this one replaces build A.
    sw.fire();
    sw.fire();

    expect(reload).toHaveBeenCalledTimes(1);
  });
});
