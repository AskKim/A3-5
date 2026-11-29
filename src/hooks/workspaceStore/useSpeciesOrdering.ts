/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The actions that reorder species cards and the blocks on a species hub, all sharing one small "move this item" rule.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species ordering actions, extracted from `useWorkspaceStore` as a sub-hook.
 *
 * Two different lists (species cards, species hub blocks) used the same eight-line up/down/top
 * computation twice; `moveItemInOrder` is that rule once, pure and directly testable. The store keeps
 * ownership of state, persistence, revisions and the outbox; this slice takes the shared ports plus
 * the two capabilities it needs (a narrow adapter port, and settings writes for the hub-block map).
 *
 * Card reordering persists the whole ordered profile list in one batch write; hub blocks are part of
 * `settings.speciesHubBlockOrder`, keyed by the trimmed, lower-cased species name.
 */
import { useCallback, useMemo, type MutableRefObject } from 'react';
import type { SpeciesHubBlockId, SpeciesProfile, WorkspaceSettings, WorkspaceSnapshot } from '../../domain/models';
import { normalizeSpeciesHubBlockOrder } from '../../domain/models';
import { getAdjustedNowIsoUtc } from '../../storage/storageProtection';

export type OrderDirection = 'up' | 'down' | 'top';

/**
 * Moves `item` inside `ids`. Returns `null` when the item is absent or the move would change
 * nothing, so a caller can skip the write instead of persisting an identical list.
 */
export function moveItemInOrder<T>(
  ids: readonly T[],
  item: T,
  direction: OrderDirection
): T[] | null {
  const fromIdx = ids.indexOf(item);
  if (fromIdx === -1) return null;

  let toIdx = fromIdx;
  if (direction === 'top') toIdx = 0;
  else if (direction === 'up') toIdx = Math.max(0, fromIdx - 1);
  else toIdx = Math.min(ids.length - 1, fromIdx + 1);

  if (toIdx === fromIdx) return null;

  const next = [...ids];
  const [moved] = next.splice(fromIdx, 1);
  next.splice(toIdx, 0, moved);
  return next;
}

/** The one adapter call these actions need; the store's full `StorageAdapter` satisfies it. */
export interface SpeciesOrderingAdapterPort {
  saveSpeciesProfilesBatch(profiles: SpeciesProfile[]): Promise<void>;
}

export interface SpeciesOrderingDeps {
  /** Serialises writes through the store's single write queue. */
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  adapterRef: MutableRefObject<SpeciesOrderingAdapterPort | null>;
  reloadFromAdapter: () => Promise<void>;
  reportPersistenceFailure: (action: string, error: unknown) => void;
  updateSettingsInternal: (
    patch: Partial<WorkspaceSettings>,
    options?: { silent?: boolean }
  ) => Promise<void>;
}

/**
 * Writes the whole profile list in the given order. Already-queued callers use this directly;
 * everything else goes through `reorderSpeciesCardsAction`.
 */
export async function reorderSpeciesCardsUnqueued(
  deps: SpeciesOrderingDeps,
  orderedIds: string[]
): Promise<void> {
  const currentSnapshot = deps.snapshotRef.current;
  if (!currentSnapshot) return;
  try {
    const byId = new Map(currentSnapshot.speciesProfiles.map((sp) => [sp.id, sp]));
    const ordered: SpeciesProfile[] = [];
    const seen = new Set<string>();
    const ts = getAdjustedNowIsoUtc();

    for (const id of orderedIds) {
      const sp = byId.get(id);
      if (sp && !seen.has(id)) {
        seen.add(id);
        ordered.push({ ...sp, sortOrder: ordered.length, updatedAt: ts });
      }
    }
    for (const sp of currentSnapshot.speciesProfiles) {
      if (!seen.has(sp.id)) {
        ordered.push({ ...sp, sortOrder: ordered.length, updatedAt: ts });
      }
    }

    const adapter = deps.adapterRef.current;
    if (!adapter) throw new Error('Storage adapter is not ready');
    await adapter.saveSpeciesProfilesBatch(ordered);
    await deps.reloadFromAdapter();
  } catch (err) {
    deps.reportPersistenceFailure('reorder species cards', err);
  }
}

export async function reorderSpeciesCardsAction(
  deps: SpeciesOrderingDeps,
  orderedIds: string[]
): Promise<void> {
  return deps.enqueueStoreMutation(() => reorderSpeciesCardsUnqueued(deps, orderedIds));
}

export async function moveSpeciesCardAction(
  deps: SpeciesOrderingDeps,
  speciesId: string,
  direction: OrderDirection
): Promise<void> {
  return deps.enqueueStoreMutation(async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const ids = currentSnapshot.speciesProfiles.map((sp) => sp.id);
    const nextIds = moveItemInOrder(ids, speciesId, direction);
    if (!nextIds) return;
    await reorderSpeciesCardsUnqueued(deps, nextIds);
  });
}

export async function reorderSpeciesHubBlocksAction(
  deps: SpeciesOrderingDeps,
  speciesName: string,
  orderedBlockIds: SpeciesHubBlockId[]
): Promise<void> {
  return deps.enqueueStoreMutation(async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const key = speciesName.trim().toLowerCase();
    const normalized = normalizeSpeciesHubBlockOrder(orderedBlockIds);
    const prevMap = currentSnapshot.settings.speciesHubBlockOrder || {};
    await deps.updateSettingsInternal(
      { speciesHubBlockOrder: { ...prevMap, [key]: normalized } },
      { silent: true }
    );
  });
}

export async function moveSpeciesHubBlockAction(
  deps: SpeciesOrderingDeps,
  speciesName: string,
  blockId: SpeciesHubBlockId,
  direction: OrderDirection
): Promise<void> {
  return deps.enqueueStoreMutation(async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const key = speciesName.trim().toLowerCase();
    const ids = normalizeSpeciesHubBlockOrder(
      currentSnapshot.settings.speciesHubBlockOrder?.[key]
    );
    const nextIds = moveItemInOrder(ids, blockId, direction);
    if (!nextIds) return;
    const prevMap = currentSnapshot.settings.speciesHubBlockOrder || {};
    await deps.updateSettingsInternal(
      {
        speciesHubBlockOrder: {
          ...prevMap,
          [key]: normalizeSpeciesHubBlockOrder(nextIds),
        },
      },
      { silent: true }
    );
  });
}

export interface SpeciesOrderingActions {
  reorderSpeciesCards: (orderedIds: string[]) => Promise<void>;
  moveSpeciesCard: (speciesId: string, direction: OrderDirection) => Promise<void>;
  reorderSpeciesHubBlocks: (
    speciesName: string,
    orderedBlockIds: SpeciesHubBlockId[]
  ) => Promise<void>;
  moveSpeciesHubBlock: (
    speciesName: string,
    blockId: SpeciesHubBlockId,
    direction: OrderDirection
  ) => Promise<void>;
}

export function useSpeciesOrdering(deps: SpeciesOrderingDeps): SpeciesOrderingActions {
  const { enqueueStoreMutation, snapshotRef, adapterRef } = deps;
  const { reloadFromAdapter, reportPersistenceFailure, updateSettingsInternal } = deps;

  const ports = useMemo<SpeciesOrderingDeps>(
    () => ({
      enqueueStoreMutation,
      snapshotRef,
      adapterRef,
      reloadFromAdapter,
      reportPersistenceFailure,
      updateSettingsInternal,
    }),
    [
      enqueueStoreMutation,
      snapshotRef,
      adapterRef,
      reloadFromAdapter,
      reportPersistenceFailure,
      updateSettingsInternal,
    ]
  );

  const reorderSpeciesCards = useCallback(
    (orderedIds: string[]) => reorderSpeciesCardsAction(ports, orderedIds),
    [ports]
  );

  const moveSpeciesCard = useCallback(
    (speciesId: string, direction: OrderDirection) =>
      moveSpeciesCardAction(ports, speciesId, direction),
    [ports]
  );

  const reorderSpeciesHubBlocks = useCallback(
    (speciesName: string, orderedBlockIds: SpeciesHubBlockId[]) =>
      reorderSpeciesHubBlocksAction(ports, speciesName, orderedBlockIds),
    [ports]
  );

  const moveSpeciesHubBlock = useCallback(
    (speciesName: string, blockId: SpeciesHubBlockId, direction: OrderDirection) =>
      moveSpeciesHubBlockAction(ports, speciesName, blockId, direction),
    [ports]
  );

  return { reorderSpeciesCards, moveSpeciesCard, reorderSpeciesHubBlocks, moveSpeciesHubBlock };
}
