// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * PART 1 — FOR HUMANS: This unmounts anything a jsdom test file rendered, so the next file in the
 * same shared worker starts from an empty page. Files are expected to call `cleanup()` themselves;
 * this catches the one that forgets, which is how the `ExportersSection` `<select>` used to end up
 * in front of `carrierTraitComboboxFlows.render.test.tsx`. It deliberately does NOT wipe
 * `document.body.innerHTML`: that would hide markup written outside React instead of reporting it.
 *
 * PART 2 — FOR AI / DEVELOPERS: Wired only into the jsdom projects in `vitest.config.ts`
 * (`setupFiles`), never into the `node` ones, which have no `document`. Vitest runs a file's own
 * `afterEach` hooks before this one (setup hooks are registered first), so a suite's cleanup is
 * never pre-empted. A leak probe over four full `verify:coverage` runs on 2026-12-08 (492 files)
 * found an empty `document.body` at every jsdom file start, so nothing is leaking today; this
 * stays as the guard that keeps that true.
 *
 * jsdom's `window.scrollTo` is a "not implemented" stub that allocates and prints a full error stack
 * on every call, so hundreds of them flood stderr across UI render suites. A no-op replacement keeps
 * the call site exercised without the noise; it changes no assertion and no other jsdom default.
 *
 * `waitFor` and `findBy*` use Testing Library's 1-second default. Under a full four-project parallel
 * suite a jsdom worker can be CPU-starved and miss that wall on a clean test: `externalImporterPanel`
 * failed once and passed 15/15 on rerun, and `eLegsScreen` failed once inside the Merge Train's
 * full-suite baseline and passed 10/10 locally. Five seconds still fails if the state never settles,
 * while leaving a real wait inside the 15-second per-test timeout; no assertion or test is removed.
 */
import { afterEach } from 'vitest';
import { cleanup, configure } from '@testing-library/react';

configure({ asyncUtilTimeout: 5000 });

if (typeof window !== 'undefined') {
  window.scrollTo = () => {};
}

afterEach(() => {
  cleanup();
  // Form drafts are device-local persistence; one test's half-typed form must not restore
  // into the next. Within a test, remount restore still works.
  try {
    const draftKeys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith('pedigree.formDraft.')) draftKeys.push(key);
    }
    for (const key of draftKeys) localStorage.removeItem(key);
    // Herd saved views also persist the last list filter between mounts; a test's chosen filter
    // must not restore into the next test. Within one test, remount restore still works.
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key?.includes('pedigree.herd.savedViews.v1')) localStorage.removeItem(key);
      if (key?.startsWith('pedigree.benchSession.v1.')) localStorage.removeItem(key);
    }
  } catch {
    // No storage in this environment.
  }
});
