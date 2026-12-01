/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-173, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_173: ImprovementProse = {
  summary: 'Two modules instead of one: `src/storage/reminderScheduler.ts` owns the persisted state (`pedigree.reminders.v1`), the OS permission mapping, snoozes and the delivered-key watermark, and shows notifications only when permission is granted, the user opted in, the document is visible and a service worker is ready; `src/app/ports/reminders.tsx` is the composition point that builds the `@features/reminders` schedule and hands the due entries to delivery, exposed as an injectable port with a provider. Delivery is a silent no-op in every failure mode and one failing notification cannot block the batch. 13 storage cases and 4 port cases cover persistence, permission, freeze, dedupe and composition.',
  userIntent: 'The schedule builder needs a channel: an opt-in that survives reloads, a permission handshake that never nags, and delivery that cannot double-fire when a tab is reopened — with the layering rule that `src/storage` may not import `@features`.',
  restorePlaybook: [
    'Do not move delivery into `@features/reminders` and do not import `@features` from `src/storage`: the app port is the permitted composition point.',
    'Keep the tag equal to the reminder key — it is what makes a re-open replace, not duplicate, the same notification.',
  ],
};
