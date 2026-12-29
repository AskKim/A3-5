/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: PART 1 — FOR HUMANS: A development-only tool that pretends a second phone edited the same herd, so the real merge code can be tested without two devices.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * fabricates conflicting sync operations and calls `mergeDeltaOperations`; gated by `?devHarness=1`.
 *
 * Development-only sync conflict harness.
 *
 * The P2P sync module is hidden in this build (`src/app/moduleHiderIds.ts` sets `p2p-sync` to
 * `hidden`), so the Sync tab cannot stage two devices. This module fabricates the diverging copy in
 * memory instead and feeds it to the SAME entry point the Sync tab uses, `mergeDeltaOperations`
 * from `src/domain/syncOutbox/merge.ts`.
 *
 * What it exercises: op validation, the field-level replay, the `device_id` + `new_value` +
 * timestamp conflict rule, and the conflict entries the Sync tab would show for resolution.
 * What it does NOT exercise: the transport (WebRTC/outbox delivery), the conflict-resolution UI,
 * and writing the merged snapshot back to SQLite — the harness keeps the merged result in memory so
 * a probe run can never damage real records.
 *
 * The panel that calls it renders only when the URL carries `?devHarness=1` (see
 * `SyncConflictHarnessPanel.tsx`), and it is not linked from any screen.
 */
import type { WorkspaceSnapshot } from '../../domain/models';
import type { SyncOperation } from '../../domain/inputSanitization';

import { mergeDeltaOperations } from '../../domain/syncOutbox/merge';
import { nextPaint } from '../../hooks/workspaceStore/paintBeforeWrite';

const HARNESS_SECOND_DEVICE = 'dev-harness-b';
const HARNESS_FIRST_DEVICE = 'dev-harness-a';
const HARNESS_OP_CEILING = 2500;

/** Two devices edit the same `weightGrams` field on the same animals to different values. */
export function buildConflictHarnessPayload(snapshot: WorkspaceSnapshot): {
  existingOps: SyncOperation[];
  incomingOps: SyncOperation[];
} {
  const animals = snapshot.animals.slice(0, HARNESS_OP_CEILING);
  const stamp = new Date().toISOString();
  const make = (animalId: string, device: string, value: number, index: number): SyncOperation => ({
    op_id: `${device}-${animalId}`,
    entity_type: 'animal',
    entity_uuid: animalId,
    device_id: device,
    timestamp: stamp,
    logical_counter: index + 1,
    field_name: 'weightGrams',
    new_value: value,
  });
  return {
    existingOps: animals.map((animal, index) =>
      make(animal.id, HARNESS_FIRST_DEVICE, animal.weightGrams ?? 3000, index)
    ),
    incomingOps: animals.map((animal, index) =>
      make(animal.id, HARNESS_SECOND_DEVICE, (animal.weightGrams ?? 3000) + 250, index)
    ),
  };
}

/**
 * Run the real merge with a busy note painted first, then report what it did. The merged snapshot
 * stays in memory; nothing is persisted.
 */
export async function runSyncConflictMergeHarness(
  snapshot: WorkspaceSnapshot,
  notify: (message: string) => void
): Promise<{ appliedOpCount: number; conflicts: number; animals: number }> {
  const { existingOps, incomingOps } = buildConflictHarnessPayload(snapshot);
  notify(`Merging ${incomingOps.length} conflicting field edits from a second device…`);
  // Paint the note before the merge takes the main thread.
  await nextPaint();
  const result = mergeDeltaOperations(
    snapshot,
    existingOps,
    incomingOps,
    HARNESS_FIRST_DEVICE
  );
  const summary = {
    appliedOpCount: result.appliedOpCount,
    conflicts: result.newConflicts.length,
    animals: result.nextSnapshot.animals.length,
  };
  notify(
    `Conflict merge harness: ${summary.appliedOpCount} ops applied, ${summary.conflicts} conflicts, ${summary.animals} animals in the merged copy.`
  );
  return summary;
}
