/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-489, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_489: ImprovementProse = {
  summary:
    'The 2026-12-02 whole-suite run put the tree at 78.63 % statements, 67.23 % branches, 70.58 % functions and 80.64 % lines against the 75/64/68/77 global floors, so the aggregate was never the problem: `src/hooks/**` missed its own 80/82 floors by 23 statements and 29 lines, and four files with real behaviour had never been imported by a test. The keyboard-inset effect now has header tests for the published variable, the focus-reveal call, listener teardown and the no-visualViewport early-out, taking `useKeyboardInset.ts` from 22.7 % to 100 % of its lines. The nine facade identity selectors — eight of them previously private, so unreachable from a test — are exported and pinned against a real store mounted on the in-memory adapter, proving each one hands back the live store instead of a copy. The capability card is tested across its Tier 1 preset offer, the already-active state, both matrices, Home dismissal, the Settings reopen strip and the close button; the help modal across both close paths, all three filters, Expand/Collapse All and the active-species accordion; the cloud folder panel across opt-in, the too-short token rejection, a memory-only connection, a clean sync, a tripped 507 breaker with reset and dismiss, and a failed sync that must show an error rather than a success message; and the PDF adapter across its safe-URL rejection, its downscale-and-encode path, all three give-up paths and both filename rules. No floor moved and no `coverage.include` narrowed: these are assertions on states a keeper reaches, and the coverage is what followed.',
  userIntent:
    'The handoff existed because a passing aggregate hid a failing area: anyone reading only the totals would have concluded there was nothing to do while `verify:coverage` was red on hooks. The measurement is recorded in the plan so the next person starts from numbers rather than re-running a four-minute suite to find out where the thin spots are. The four panels were chosen because each one is a place where a silent regression costs a keeper something real — a device that never gets its low-memory preset, help that will not open offline, a cloud sync that claims success after a quota failure, or a pedigree whose photo cannot be embedded in the PDF.',
  restorePlaybook: [
    'Measure before changing a floor: `npx vitest run --coverage --coverage.reportOnFailure` writes `coverage/coverage-summary.json` even on failure, so the per-area map survives a red run. Use the shard scripts (`coverage:hooks`) for a 40-second read of one area while iterating; only the whole suite can judge a floor.',
    'Keep the facade selectors exported. They are identity functions and the test mounts the real store to prove they return it; making them private again re-blinds the only runtime check the facades have.',
    'The keyboard-inset test installs a `visualViewport` stub on `window` and removes it in `afterEach`; a test that leaves it behind changes `--kb-inset` for every later test in the file.',
    'The cloud panel’s fixture spreads its overrides last: `hasMemoryTokenByProvider` is part of `CloudSyncClientState`, not the persisted state, and a fixture that hardcodes it after the spread silently un-connects every "connected" case.',
    'Do not add a boot/service-worker file to reach a percentage (`src/main.tsx`, `src/sw.ts`, `App.tsx`): those need a harness of their own, and the remaining testable pots are the storage worker and the herd screens, which is the next plan.',
  ],
};
