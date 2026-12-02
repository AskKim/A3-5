/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The sixteen copies of the track-transaction / untrack-on-every-arm / settle dance in the local sync channel are now one runner that every call site uses.
 * PART 2 — FOR AI / DEVELOPERS: IMP-461, allocated from `claims/IMP-461.json` (claimToken below).
 *
 * `runTrackedTx(db, stores, mode, body, abortMessage)` opens the transaction, tracks it, installs complete/error/abort arms that untrack and settle, and then hands the transaction to `body`, which may settle early through the given `resolve` / `reject`. Call sites keep their own store names, mode, writes and abort message, and every one that used to resolve `null` on abort or error still does so by assigning its own handler over the default. Transaction boundaries are unchanged: same stores, same mode, same single transaction per call.
 */
import type { ImprovementEntry } from '../types';

export const IMP_461: ImprovementEntry = {
  id: 'IMP-461',
  claimToken: 'aaf4ef2a-680c-445b-bfd0-e3277f090cfa',
  title: "One Runner Owns The Tracked IndexedDB Transaction",
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/storage/localSyncChannels.ts',
    'src/storage/__tests__/runTrackedTx.test.ts',
    'src/domain/improvements/entries/imp-461.ts',
    'src/domain/improvements/prose/imp-461.ts',
    'src/domain/improvements/claims/IMP-461.json',
  ],
  invariants: [
    {
      filePath: 'src/storage/localSyncChannels.ts',
      requiredSubstrings: ["export function runTrackedTx", "trackActiveIdbTransaction(tx)"],
      rationale:
        "The runner is the only place the transaction is tracked now; if that call disappears, nothing aborts or untracks these transactions and a save can hang on a stalled write.",
    },
  ],
};
