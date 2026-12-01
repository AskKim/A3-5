/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-170, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_170: ImprovementProse = {
  summary: 'New `@features/reminders` module: `buildReminderSchedule` turns dated tasks and milestone offsets into an ordered reminder list, with lead reminders always including the day itself, watermark keys that never re-fire, snoozes that defer the fire time instead of duplicating, grace/horizon windows, strict UTC calendar arithmetic and a deterministic sort. It stays free of React, storage, DOM globals and domain vocabulary — the caller supplies species-adjusted offsets and titles — so it can run inside a worker, a native bridge or a plain test. 17 cases cover month/year/leap boundaries, impossible dates, dedupe, snooze and ordering.',
  userIntent: 'The app has no reminder implementation at all, and the first platform-ingress milestone needs the scheduling rules to exist before any delivery channel (service worker or WorkerManager) can transport them.',
  restorePlaybook: [
    'Keep biological rules out of `@features/reminders`: the caller passes species-adjusted offset days and titles, so the builder holds no gestation or species table.',
    'Calendar math stays `Date.UTC`-based like the rest of the repo; never add millisecond arithmetic or a local-time parse.',
  ],
};
