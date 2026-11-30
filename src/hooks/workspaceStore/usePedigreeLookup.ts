/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Loading the ancestors a pedigree screen needs, including parents that were
 * moved out of the live barn into an archive file.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pedigree neighbourhood and branch lookups, extracted from `useWorkspaceStore` as a sub-hook
 * (Q7 slice: pedigree neighbourhood lookup).
 *
 * `loadPedigreeNeighborhood` asks the adapter for the rows first (SQL recursion on the real store),
 * falls back to a breadth-first walk of the in-memory snapshot, then lazily fills missing parents
 * from the bounded LRU ancestor cache and finally from the OPFS herd archives. Each archive key is
 * read once per session, which is what keeps a deep pedigree from re-reading the same ZIP.
 *
 * The cache refs stay owned by the store so they survive slice re-renders and are cleared together
 * with the snapshot on reload.
 */
import { useCallback, useMemo, type MutableRefObject } from 'react';
import type { Animal, WorkspaceSnapshot } from '../../domain/models';
import { isOpfsSupported, loadOpfsHerdArchive } from '../../storage/opfsStorage';

/** The two recursive reads a pedigree screen needs; the full `StorageAdapter` satisfies them. */
export interface PedigreeLookupStoragePort {
  queryPedigreeNeighborhood?(rootIds: string[], maxDepth: number): Promise<Animal[]>;
  queryPedigreeBranchAncestorsExist?(animalIds: string[]): Promise<Record<string, boolean>>;
}

export interface PedigreeLookupDeps {
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  adapterRef: MutableRefObject<PedigreeLookupStoragePort | null>;
  /** Bounded LRU of resolved ancestors; cleared whenever the snapshot is replaced. */
  ancestorCacheRef: MutableRefObject<Map<string, Animal>>;
  /** Archive keys already read this session, so one ZIP is not unpacked twice. */
  loadedArchiveKeysRef: MutableRefObject<Set<string>>;
}

const ANCESTOR_CACHE_LIMIT = 256;

export interface PedigreeLookup {
  loadPedigreeNeighborhood: (rootIds: string[], maxDepth: number) => Promise<Animal[]>;
  checkPedigreeBranchesHaveAncestors: (animalIds: string[]) => Promise<Record<string, boolean>>;
}

export async function loadPedigreeNeighborhoodAction(
  deps: PedigreeLookupDeps,
  rootIds: string[],
  maxDepth: number
): Promise<Animal[]> {
  const cleanRoots = Array.from(
    new Set(rootIds.filter((id) => typeof id === 'string' && id.trim().length > 0))
  );
  if (cleanRoots.length === 0) return [];
  const boundedDepth = Math.min(8, Math.max(0, Math.floor(maxDepth)));
  const adapter = deps.adapterRef.current;

  const resolvedMap = new Map<string, Animal>();
  if (adapter?.queryPedigreeNeighborhood) {
    const rows = await adapter.queryPedigreeNeighborhood(cleanRoots, boundedDepth);
    for (const a of rows) {
      resolvedMap.set(a.id, a);
    }
  } else {
    const all = deps.snapshotRef.current?.animals ?? [];
    const byId = new Map<string, Animal>(all.map((a) => [a.id, a]));
    const visited = new Set<string>();
    let frontier = cleanRoots;
    for (let depth = 0; depth <= boundedDepth && frontier.length > 0; depth++) {
      const nextFrontier: string[] = [];
      for (const id of frontier) {
        if (visited.has(id)) continue;
        visited.add(id);
        const found = byId.get(id);
        if (!found) continue;
        resolvedMap.set(found.id, found);
        if (depth < boundedDepth) {
          if (found.sireId && !visited.has(found.sireId)) nextFrontier.push(found.sireId);
          if (found.damId && !visited.has(found.damId)) nextFrontier.push(found.damId);
        }
      }
      frontier = nextFrontier;
    }
  }

  // Hydrate any offloaded OPFS /archives ancestor stubs lazily from cache or OPFS
  const cache = deps.ancestorCacheRef.current;
  const walkCacheParents = () => {
    let extraFrontier: string[] = [];
    for (const a of resolvedMap.values()) {
      if (a.sireId && !resolvedMap.has(a.sireId)) extraFrontier.push(a.sireId);
      if (a.damId && !resolvedMap.has(a.damId)) extraFrontier.push(a.damId);
    }
    for (let step = 0; step < boundedDepth && extraFrontier.length > 0; step++) {
      const nextExtra: string[] = [];
      for (const pid of extraFrontier) {
        if (resolvedMap.has(pid)) continue;
        const cachedParent = cache.get(pid);
        if (cachedParent) {
          // Refresh LRU position
          cache.delete(pid);
          cache.set(pid, cachedParent);
          resolvedMap.set(cachedParent.id, cachedParent);
          if (cachedParent.sireId && !resolvedMap.has(cachedParent.sireId)) {
            nextExtra.push(cachedParent.sireId);
          }
          if (cachedParent.damId && !resolvedMap.has(cachedParent.damId)) {
            nextExtra.push(cachedParent.damId);
          }
        }
      }
      extraFrontier = nextExtra;
    }
  };

  walkCacheParents();

  const candidateArchiveKeys = new Set<string>();
  for (const a of resolvedMap.values()) {
    if (!a.offloadedArchiveKey) continue;
    const missingParent =
      (a.sireId && !resolvedMap.has(a.sireId)) ||
      (a.damId && !resolvedMap.has(a.damId));
    if (missingParent || !deps.loadedArchiveKeysRef.current.has(a.offloadedArchiveKey)) {
      candidateArchiveKeys.add(a.offloadedArchiveKey);
    }
  }
  if (candidateArchiveKeys.size > 0 && isOpfsSupported()) {
    for (const archiveKey of candidateArchiveKeys) {
      deps.loadedArchiveKeysRef.current.add(archiveKey);
      try {
        const loaded = await loadOpfsHerdArchive(archiveKey, deps.snapshotRef.current?.settings);
        if (loaded?.unpacked?.animals) {
          for (const archAnimal of loaded.unpacked.animals) {
            if (cache.has(archAnimal.id)) cache.delete(archAnimal.id);
            cache.set(archAnimal.id, archAnimal);
            while (cache.size > ANCESTOR_CACHE_LIMIT) {
              const oldest = cache.keys().next().value;
              if (oldest !== undefined) cache.delete(oldest);
              else break;
            }
          }
        }
      } catch {
        // Best-effort archive hydration; stub remains safely usable
      }
    }
    walkCacheParents();
  }

  // Keep bounded LRU cache synced with fresh records
  for (const a of resolvedMap.values()) {
    if (cache.has(a.id)) cache.delete(a.id);
    cache.set(a.id, a);
    while (cache.size > ANCESTOR_CACHE_LIMIT) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
      else break;
    }
  }

  return Array.from(resolvedMap.values());
}

export async function checkPedigreeBranchesHaveAncestorsAction(
  deps: PedigreeLookupDeps,
  animalIds: string[]
): Promise<Record<string, boolean>> {
  const cleanIds = Array.from(
    new Set(animalIds.filter((id) => typeof id === 'string' && id.trim().length > 0))
  );
  if (cleanIds.length === 0) return {};
  const adapter = deps.adapterRef.current;
  if (adapter?.queryPedigreeBranchAncestorsExist) {
    return adapter.queryPedigreeBranchAncestorsExist(cleanIds);
  }
  const byId = new Map<string, Animal>((deps.snapshotRef.current?.animals ?? []).map((a) => [a.id, a]));
  const out: Record<string, boolean> = {};
  for (const id of cleanIds) {
    const a = byId.get(id);
    out[id] = Boolean(
      a &&
        ((a.sireId && byId.has(a.sireId)) ||
          (a.damId && byId.has(a.damId)) ||
          a.offloadedArchiveKey)
    );
  }
  return out;
}

export function usePedigreeLookup(deps: PedigreeLookupDeps): PedigreeLookup {
  const ports = useMemo<PedigreeLookupDeps>(
    () => ({
      snapshotRef: deps.snapshotRef,
      adapterRef: deps.adapterRef,
      ancestorCacheRef: deps.ancestorCacheRef,
      loadedArchiveKeysRef: deps.loadedArchiveKeysRef,
    }),
    [deps.snapshotRef, deps.adapterRef, deps.ancestorCacheRef, deps.loadedArchiveKeysRef]
  );

  const loadPedigreeNeighborhood = useCallback(
    (rootIds: string[], maxDepth: number) =>
      loadPedigreeNeighborhoodAction(ports, rootIds, maxDepth),
    [ports]
  );

  const checkPedigreeBranchesHaveAncestors = useCallback(
    (animalIds: string[]) => checkPedigreeBranchesHaveAncestorsAction(ports, animalIds),
    [ports]
  );

  return { loadPedigreeNeighborhood, checkPedigreeBranchesHaveAncestors };
}
