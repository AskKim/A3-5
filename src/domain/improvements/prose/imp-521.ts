/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-516.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose, see `loadImprovementsProse()`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_521: ImprovementProse = {
  summary:
    'The startup recovery paths are the ones a keeper meets when storage is already misbehaving, and none of them ran under test: the emergency startup rolling-backup scan, the in-memory auto-repair when the re-save is refused, the health scan that throws, and the deep-link cleanup the browser refuses. Each now has a case that forces the failure and asserts the diagnostic recorded and that startup still lands on a usable workspace instead of a blank screen. Alongside them, the Backup Sync folder\'s re-authorization and disconnect refusals — the two arms of that channel that reported nothing in the suite — now assert the error the keeper sees and that the previous folder status is not overwritten with a success claim.',
  userIntent:
    'A recovery path that has never failed in a test is a recovery path nobody has run. The diagnostics exist precisely for the moment the keeper has a broken workspace, and the failure that matters is the one where the recovery silently does nothing.',
  restorePlaybook: [
    'Force the failure at the storage or channel boundary; do not mock the reporter, since that tests nothing.',
    'Assert the workspace still loads: a recovery that reports but leaves a blank screen has not recovered.',
    'Assert the absence of a success claim (no "Re-authorized"/"Disconnected" status after a refusal).',
    'Three arms in the same deferred block are still uncovered — persistent-storage probe, conflict retention prune and conflict load — and belong in the next slice.',
  ],
};
