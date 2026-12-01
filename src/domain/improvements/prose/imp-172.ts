/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-172, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_172: ImprovementProse = {
  summary: 'Adds `schedulerGanttLan.render.test.tsx`, mocking the `p2pLanChannel` port and driving the drawer: generating an offer passes the device id and shows the token, a rejected offer shows its error instead of a code, a pasted host offer produces the answer code, Connect refuses with no session and then completes a real one, Push Outbox is absent until the link reports connected and then sends the delta (with send failures surfaced), a picked sync folder reads peer files and merges them through `onReconcileOutboxOps`, and unmounting closes the session. Gantt coverage goes 64.5% → 85.1% (branches 79%); totals 63.79/53.55/49.98/65.38, inside the existing floors, so no ratchet is needed.',
  userIntent: 'The Gantt drawer mounts the whole LAN pairing UI — offer code, answer code, connect, push outbox, shared folder — but every one of those handlers was unreachable in tests because jsdom has no WebRTC, so a mis-wired argument would have shipped silently.',
  restorePlaybook: [
    'Use `vi.hoisted` for the controller stub and keep mutable capture (the options handed to `createLanP2pSession`) inside that hoisted object — referencing the hoisted object from its own initializer is a TDZ error.',
    'Drive the connected state by calling the captured `onStateChange(\'connected\')` inside `act`, then the Push Outbox button appears.',
    'The component closes the session on unmount, so assert `close` after `unmount()` rather than after a click.',
  ],
};
