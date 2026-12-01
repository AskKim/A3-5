/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-290, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_290: ImprovementProse = {
  summary: 'Sustained pressure is reported once per condition per 10-minute cooldown (a band change still logs immediately, and a quiet sample never resets the band), and verbose `debug` samples stay in a 30-entry in-memory ring that `listDiagnosticLogs()` merges back in, so they no longer spend persisted slots. The prune walks the `timestampMs` index cursor from the expiry end and then from the newest end instead of materialising every stored row with `getAll()`, reusing the 25-write scheduler introduced by IMP-277 and adding a sweep on every foreground resume. The mail draft is explicitly allowed to open unaddressed, with a body line naming what to do when no support address exists. Measured after merging the write-counter prune: `precacheKiB` 6,446 → 6,447 for the new storage-chunk code, and the prose of this entry moved `dataChunkKiB` 833 → 836; chunks (112), static edges (641), largest chunk (372 KiB), precache entries (142) and the boot ceilings (31 / 1,214 KiB) stayed put.',
  userIntent: 'The diagnostics store promised 3/7/14-day retention while two of its own writers filled it: the 30-second heap sampler logged a fresh warning on every tick above 75%, and the 5-minute verbose heartbeat was persisted as a `memory` entry, so 288 heartbeats a day consumed the 500-entry cap in under two days and flushed the 60-slot ring in five hours. The support draft also never explained why the recipient field was blank.',
  restorePlaybook: [
    'Pressure logs are edge-triggered: a band change logs immediately, a repeat waits out the 10-minute cooldown, and a quiet sample never resets the band (that would flap around the 75% threshold).',
    'Debug-level entries are memory-only by design; `listDiagnosticLogs()` merges the 30-entry buffer back in, so the diagnostics screen and the support bundle still show the trend without spending a persisted slot.',
    'The entry cap is enforced by an index cursor walk from the newest end on every prune; never reintroduce `getAll()` pruning, which reads megabytes at the cap.',
    'No support address is configured yet: the draft is intentionally unaddressed (the address is a framework/hosting concern, not an app constant), and the body tells the user to add the one they were given.',
  ],
};
