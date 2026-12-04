/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-619, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for IMP-619 (`loadImprovementsProse()` via `./index.ts`).
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_619: ImprovementProse = {
  summary:
    'On a 2-core dev VM (`6ed616b` baseline), `npm run verify:coverage` took `454.04s` (`7m 35.6s` wall). ' +
    '`vitest.config.ts` now statically partitions test files into four projects (`node-shared`, `jsdom-shared`, ' +
    '`node-isolated`, `jsdom-isolated`), allowing clean files with no module mocks, fake timers, global stubs, ' +
    'non-writable property overrides, or `fake-indexeddb` to reuse worker environments (`isolate: false`) ' +
    'without respawning workers across `node`/`jsdom` switches, while keeping `isolate: true` as the root default ' +
    'and for all isolated suites. `maxWorkers` rises to `Math.min(4, Math.max(2, availableParallelism()))` so ' +
    '4-core CI runners use all four cores without over-spawning jsdom workers on larger machines. ' +
    '`src/domain/__tests__/testFixtures.ts` adds `makeCompactSampleSnapshot()` (3 species, 10 `seed-` animals, ' +
    'and linked sample records instead of 1,988 records) used by `hubFixture.tsx` and component, storage, hook, ' +
    'and domain suites that do not test full-dataset scale (while full-scale suites like `sampleData.test.ts`, ' +
    '`watertightResilience.test.ts`, and `supportBundle.test.ts` retain `buildFullPredefinedSampleSnapshot()`). ' +
    '`gateScriptsFailClosed.test.ts` executes `./node_modules/.bin/tsx` directly without `npx`, ' +
    '`diagnosticsAndSupportPanel.deep.render.test.tsx` mocks the registry with 3 representative entries to avoid ' +
    'rendering 583 DOM cards per test, and `herdRegistry.render.test.tsx` awaits the lazy `AnimalEditorModal` mount ' +
    'after sample removal so its dynamic import settles before worker teardown. Verified wall time on the 2-core VM ' +
    'dropped to `268.23s` (`4m 29.86s` real, `-40.9%`), keeping all 475 test files, 4,600 tests, `coverage.include` ' +
    '(`src/**/*.{ts,tsx}`), and every global (`89.04%` stmts, `77.32%` br, `83.9%` fn, `90.9%` lines) and per-area ' +
    'coverage floor unchanged.',
  userIntent:
    'Make `npm run verify:coverage` substantially faster on both local 2-core VMs and 4-core CI runners without ' +
    'skipping tests, narrowing coverage, lowering thresholds, or loosening isolation for stateful suites.',
  restorePlaybook: [
    'Keep `vitest.config.ts` partitioned into the four environment/isolation projects (`node-shared`, `jsdom-shared`, `node-isolated`, `jsdom-isolated`) with `isolate: true` as root default and on all `NEEDS_ISOLATION_RE` suites.',
    'Do not convert remaining `buildFullPredefinedSampleSnapshot()` scale tests (`sampleData*`, `watertightResilience`, `onboarding`, `backupVault`, `opfsStorage*`, `archiveAndImportWorker*`) to `makeCompactSampleSnapshot()`.',
    'When tests open `React.lazy` modals or routes in `jsdom-shared`, always await the suspended UI before returning so Vite module loading finishes prior to test teardown.',
  ],
};
