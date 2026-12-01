/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Recording a fix no longer costs a second edit to the bundle budget. The size
 * ceiling on the registry's prose chunk is now worked out from the registry's own source size, so a
 * fix that adds an entry grows both sides together instead of asking the author to re-measure and
 * re-pin a number.
 * PART 2 — FOR AI / DEVELOPERS: IMP-375. Registered through `./index.ts`, which is generated; do not
 * move it back into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_375: ImprovementEntry = {
  id: 'IMP-375',
  claimToken: '1911cb0b-e718-4785-a9d8-602a73c0cc8e',
  title: 'The Prose Budget Follows Its Source Instead Of A Pinned Number',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  userIntent:
    '`scripts/chunk-budget.json` pinned `dataChunkKiB` at a measured number, so every recorded fix — whose own summary is rendered into the `improvement-registry` chunk — moved that number and forced a second edit plus a `--write-budget` run. Two chats recording entries at the same time therefore collided on one line of a generated-feeling file, and the pin tracked prose rather than a regression.',
  summary:
    '`scripts/verify-chunk-graph.ts` now derives the data-chunk ceiling from the source that renders into `improvement-registry`: every `.ts` file under `src/domain/improvements/` (the entry modules included) is summed and multiplied by `DATA_CHUNK_SOURCE_MARGIN` (`0.95`), which on this tree is 1,353 KiB of source against a 1,080 KiB chunk (ratio 0.79) and a 1,284 KiB ceiling, so there is slack for minifier variance and the ceiling still fails on a real prose or code regression. The budget file keeps the key as the literal `"dataChunkKiB": "derived"`, and a hand number coming back is a failure with an explanation rather than a silently loosened gate. `--write-budget` writes the same literal, so re-recording the rest of the budget no longer rewrites a data number either, and `dataChunkKiB` leaves the pinned-token drift report because there is no number left to repoint. The one historical numeric pin, IMP-373\'s `"dataChunkKiB": 1080`, becomes the derived shape token in the same change so `verify:improvements` still guards the field. Measured on the merged tree: 114 chunks, 639 static edges, largest chunk 380 KiB, precache 129 entries / 5,347 KiB, data 1,080 KiB / 0 KiB precached and the boot ceiling unchanged, so the change is prose-free and leaves every other budget exactly where it was.',
  files: [
    'scripts/verify-chunk-graph.ts',
    'scripts/chunk-budget.json',
    'src/domain/improvements/entries/imp-373.ts',
    'src/domain/improvements/entries/imp-375.ts',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-chunk-graph.ts',
      requiredSubstrings: [
        'REGISTRY_SOURCE_DIR',
        'DATA_CHUNK_SOURCE_MARGIN',
        'derivedDataCeilingKiB',
        'dataChunkKiB must be the literal',
      ],
      rationale:
        'The derived ceiling is the whole point: a later edit that goes back to a pinned number, or drops the source walk, would put the per-entry budget edit back on the write path.',
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: ['"dataChunkKiB": "derived"'],
      rationale:
        'The literal is the contract the gate reads; a number here means the ceiling was pinned again and prose growth will start colliding on this line.',
    },
  ],
  restorePlaybook: [
    'Derive, do not re-pin: the ceiling is `registry source KiB × 0.95`, so a failure means prose or code grew out of proportion to `src/domain/improvements/`, not that the number needs raising.',
    'Run the gate against a fresh `npm run build`; `verify:chunks` can only measure a `dist/` that exists and warns when it is older than `src/`.',
  ],
};
