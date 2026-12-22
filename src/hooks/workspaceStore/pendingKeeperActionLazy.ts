/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One boot-side door to the half-write notice. The notice code and its three
 * sentences load on demand, so they do not sit in the first paint.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Boot-side dynamic-import loader for HALF-WRITE-NOTICE-1. The real implementation and
 * `INTERRUPTED_ACTION_NOTICES` live in `pendingKeeperAction.ts` and `interruptedActionNotice.ts`;
 * both ride the existing `speciesMigration` lazy chunk when an action starts or boot consumes the
 * mark, so the notice adds no new chunk, precache entry or chunk edge. Callers use the short lazy
 * exports `b` (begin), `c` (clear) and `r` (read) to keep boot tokens small.
 */
export const loadPendingKeeperAction = () => import('./pendingKeeperAction');
