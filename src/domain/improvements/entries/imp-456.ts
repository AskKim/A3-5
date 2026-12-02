/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Eleven exports that nothing called are gone, so the next reader cannot
 * mistake them for supported API. Behaviour is unchanged: every one of them was referenced only by
 * its own declaration.
 * PART 2 — FOR AI / DEVELOPERS: IMP-456, allocated from `claims/IMP-456.json` (claimToken below).
 *
 * The 2026-12-02 spaghetti audit's dead-export census was re-run over `src/`, `scripts/` and the
 * test tree before deleting anything: each name below matched exactly one line — its own
 * declaration — so no caller existed to break. `isRouteLandingPath` was on the same list and stays:
 * `src/sw.ts` imports it for the landing redirect.
 *
 * Removed: `createPedigreeAppRuntime` and `evaluatePedigreeWorkloadForDevice`
 * (`src/app/pedigreeAppWiring.ts`), `IMPORTED_ANIMAL_IDENTITY_FIELDS`
 * (`src/domain/importedAnimalCompleteness.ts`), `PRERENDERED_ROUTE_NAMES` (`src/domain/routePaths.ts`),
 * the three `Generic*` sync types (`src/engine/primitives/genericSync.ts`), `stripControlChars`
 * (`src/engine/primitives/sanitization.ts`), `allocateNextLogicalCounterLocked`
 * (`src/storage/localSyncChannels.ts`), `isManualOfflineMode` (`src/storage/storageProtection.ts`)
 * and the `SliceWiringCoverage` test tuple (`src/hooks/__tests__/slicePorts.test.ts`).
 * `AppProps` stays exported for now: `src/App.tsx` is boot-locked and another entry pins its
 * checksum, so dropping that last `export` is its own slice with its own relock.
 */
import type { ImprovementEntry } from '../types';

export const IMP_456: ImprovementEntry = {
  id: 'IMP-456',
  claimToken: 'ad9c2684-809e-46bf-951b-d7bd83edab29',
  title: 'Dead Exports Removed Across App, Domain, Engine And Storage',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/app/pedigreeAppWiring.ts',
    'src/domain/importedAnimalCompleteness.ts',
    'src/domain/routePaths.ts',
    'src/engine/primitives/genericSync.ts',
    'src/engine/primitives/sanitization.ts',
    'src/hooks/__tests__/slicePorts.test.ts',
    'src/storage/localSyncChannels.ts',
    'src/storage/storageProtection.ts',
    'src/domain/improvements/entries/imp-455.ts',
    'src/domain/improvements/prose/imp-455.ts',
    'src/domain/improvements/claims/IMP-456.json',
  ],
  invariants: [
    {
      filePath: 'src/domain/routePaths.ts',
      requiredSubstrings: ['isRouteLandingPath', 'routeNameFromPathname'],
      rationale:
        'Both are live: `src/sw.ts` imports them for the landing redirect, so the audit kept them while deleting the alias beside them.',
    },
    {
      filePath: 'src/engine/primitives/sanitization.ts',
      requiredSubstrings: ['sanitizeSingleLineText', 'sanitizePlainText'],
      rationale:
        'The sanitizers callers actually use stay; removing the unused helper must not take the live ones with it.',
    },
    {
      filePath: 'src/app/pedigreeAppWiring.ts',
      requiredSubstrings: ['createPedigreeStorageRuntime', 'renderPedigreeQrSvg'],
      rationale:
        'The wiring entry points that are still referenced must survive a future purge of this file.',
    },
  ],
};
