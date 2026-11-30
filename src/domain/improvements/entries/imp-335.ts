/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The OPFS leaf that every storage path imports finally has tests, so its
 * handle hygiene and its quota retry are pinned instead of hoped for.
 * PART 2 — FOR AI / DEVELOPERS: IMP-335. Registered through the generated `./index.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_335: ImprovementEntry = {
  id: 'IMP-335',
  claimToken: '87da0281-4a82-4ba5-a5e9-1bec644f1dbb',
  title: 'OPFS Leaf Pinned by Fake-Handle Tests',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'IMP-298 repointed every OPFS consumer at the engine leaf and left that module with no test at all, so the code that decides whether a large export survives a full disk was the least proven path in storage. The owner asked for the OPFS work to be taken as its own handoff, starting with the leaf.',
  summary:
    'Added `src/engine/storage/__tests__/opfsStream.test.ts`: 19 fake-handle tests over `@engine/storage/opfsStream`, driven entirely through `setOpfsRootResolverForTest` with an in-memory directory, file and writable handle, so no browser is involved. Covered: close-once semantics and the closed-handle set, a flush that only touches handles publishing one and lets a failure surface, the size and truncate guards, the active-handle registry (track, untrack, count, flush-all counting only clean flushes, release-all), the active temp-file registry, `isOpfsQuotaError` on every shape browsers actually throw, the runtime probe and namespace creation, text read and directory listing, the streamed temp write path (empty chunks skipped, file unmarked after a normal write, kept active on request, partial file removed and mark cleared when the producer throws), the purge-and-retry recovery on a QuotaExceededError with its corrective-action log, the write/read/remove round trip, and `/tmp` purge counting that skips active files unless asked. No production file changed; row 2 of `docs/plans/handoff-opfs-storage.yaml` is marked DONE in the same change.',
  files: [
    'src/engine/storage/__tests__/opfsStream.test.ts',
    'docs/plans/handoff-opfs-storage.yaml',
    'src/domain/improvements/entries/imp-335.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/engine/storage/__tests__/opfsStream.test.ts',
      requiredSubstrings: [
        'setOpfsRootResolverForTest',
        'writeTempOpfsFileStreamed',
        "name: 'QuotaExceededError'",
      ],
      rationale:
        'A leaf test that stopped using the root resolver would have to reach for a real browser, and the quota case is the only proof that a full disk still returns the file.',
    },
  ],
  restorePlaybook: [
    'Drive the module through `setOpfsRootResolverForTest`; a case that needs a real OPFS handle is a device check and belongs in the platform handoff, not here.',
    'Reset in `afterEach` (resolver null plus `resetOpfsProbesForTests`) — the handle and temp-file registries are module state shared across cases.',
    'Assert the guard rather than the call: close-once, flush counting and the quota retry are the behaviours a regression shows up in.',
  ],
};
