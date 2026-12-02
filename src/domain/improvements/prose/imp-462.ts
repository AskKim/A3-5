/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-462, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_462: ImprovementProse = {
  summary: "`buildDiffEnvelope` now assembles the outbox diff params (entity type, previous/next, device id, logical counter, timestamp, record revision) for the eight write paths that used to spell them out inline. The helper returns the same object the diff function always received, so the emitted `SyncOperation` rows are identical apart from their per-op UUID; the focused test asserts that equivalence with the op id stripped.",
  userIntent: "Make the outbox envelope one construction, so a new entity write cannot omit the device id, logical counter, timestamp or record revision.",
  restorePlaybook: [
    "`buildDiffEnvelope` only gathers facts; it deliberately does not call the diff, so call sites keep control of when the operations are computed.",
    "The `nextCounter` field stays the deps' allocator function itself — it is called later, per operation, exactly as before.",
    "The focused test compares the helper's operations to a hand-built envelope's with the random `op_id` removed.",
  ],
};
