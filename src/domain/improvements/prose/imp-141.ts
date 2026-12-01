/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-141, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_141: ImprovementProse = {
  summary: 'Extends `entityCrudController` with a `cascade` hook (related rows written before the outbox flush, sharing the primary row timestamp and operations batch), an `afterSave` hook whose text is appended to the toast, and an `onAborted` hook for builders that reject a draft; delete specs gain `cascade` and an optional `message`. Shows now delegate their leg-counter cascade, feed batches their linked-allocation cascade, feed allocations their batch/cage stock cascade, reservations their waitlist status cascade and tasks their calendar-export side effect, all through the one controller. Adds `src/hooks/barnStore/slicePorts.ts` (`SliceCorePorts`, `SLICE_CORE_PORT_KEYS`, `createSliceCorePorts`) and spreads one memoised `sliceCorePorts` bundle into all nine slices, so a shared capability is wired once; `slicePorts.test.ts` proves at compile time that every slice\'s declared core capabilities are satisfied by the bundle. `useBarnStore.ts` drops 6,986 → 6,743 lines (7,676 at the start of this phase) with the 200-key contract snapshot unchanged.',
  userIntent: 'The remaining store actions that touch more than one row (show legs, feed-batch allocations, reservation waitlist sync, task calendar export) still hand-rolled the whole queue/diff/reload sequence, and every one of the nine `use*` slices was wired by hand with the same ten capabilities — a capability added at one call site could be silently missing at another.',
  restorePlaybook: [
    'An action that writes related rows belongs on the controller with a `cascade`; that is how the related rows share the primary row timestamp, revision allocation and outbox batch.',
    'Never wire a slice by hand: spread `sliceCorePorts` and add only that slice\'s own capabilities.',
    'A slice that needs a new shared capability adds it to `SliceCorePorts` and `SLICE_CORE_PORT_KEYS`; the test tuple then fails until every slice agrees on the shape.',
  ],
};
