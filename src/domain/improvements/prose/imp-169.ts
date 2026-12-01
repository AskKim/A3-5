/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-169, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_169: ImprovementProse = {
  summary: 'Adds `schedulerGantt.render.test.tsx`, mounting the real component against the predefined sample barn: the empty-filter copy, timeline bars with the click-to-inspect panel, `Move +1d` reschedule with its shifted due date, Done/Reopen and delete calls, a Low-priority five-day-late nestbox chore that escalates to High so the banner and `Apply N Smart Escalations` run, the 14/21/30-day window and grouping toggles, unresolved outbox collisions with keep/use-other/dismiss callbacks, a malformed manual delta rejected with an alert and a valid one merged through `onReconcileOutboxOps`, and the no-WebRTC fallback copy. Coverage goes 0% → 46.8%, totals to 63.46/53.35/49.67/65.03, so the global floors move to 62/52/48/64 and components to 36/29/24/38.',
  userIntent: 'The drag-and-drop Gantt timeline sat at zero coverage: it is the only place a breeder nudges chore dates, applies smart escalations and reconciles a LAN outbox, and a regression there would look like chores silently moving or vanishing.',
  restorePlaybook: [
    'Gantt bars are `role="button"` divs labelled `Title (start to due)`; find one by its due date rather than by title, which is formatted from animals and breedings.',
    'Escalation needs a priority bump, so clone a sample chore to `category: \'Nestbox\'`, `priority: \'Low\'` and a due date five days back — an already-High chore is overdue but not escalated.',
    'jsdom has no `RTCPeerConnection`, so `supportsLanWebRtcP2p()` is false: assert the fallback copy and the disabled Generate button instead of a handshake.',
  ],
};
