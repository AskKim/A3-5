/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the sample herd, but only when something explicitly asks for it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The one lazy door to `domain/sampleData` for storage callers. The sample builder is heavy and the
 * adapter must not pull it into the boot graph (IMP-080), so this module keeps the dynamic import in
 * one place: `webSqliteAdapter` calls it only for an explicit `initialSeed: 'sample'` reset, and
 * every automatic path lands on `buildEmptyShellSnapshot()` instead.
 */

import type { WorkspaceSnapshot } from '../domain/models';

/** Builds the sample-herd snapshot. Callers must have an explicit user choice behind the call. */
export async function buildSampleSeedSnapshot(): Promise<WorkspaceSnapshot> {
  const { buildFullPredefinedSampleSnapshot } = await import('../domain/sampleData');
  return buildFullPredefinedSampleSnapshot();
}
