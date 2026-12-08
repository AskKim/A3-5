// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * PART 1 — FOR HUMANS: This keeps one jsdom test file from leaving its screen on the page for the
 * next file in the same worker. The shared projects run `isolate: false`, so the document survives
 * between files; a suite that renders without its own `afterEach(cleanup)` — or that lets an async
 * render land after cleanup — used to leave stray markup that the next file's queries found
 * (the `ExportersSection` species `<select>` broke `carrierTraitComboboxFlows.render.test.tsx`).
 * After every test this unmounts React and empties the body, so a leak is impossible by
 * construction rather than by each file remembering to clean up.
 *
 * PART 2 — FOR AI / DEVELOPERS: Wired only into the jsdom projects in `vitest.config.ts`
 * (`setupFiles`), never into `node` ones, which have no `document`. It never asserts, never skips a
 * test and never changes what a suite can query inside its own test — it only guarantees the next
 * file starts empty.
 */
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
  if (typeof document !== 'undefined') {
    document.body.innerHTML = '';
  }
});
