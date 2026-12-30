/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pedigree tree's derived data: scoped ancestors, slots, branch expansion, allele provenance, incest analysis and summary figures.
 * PART 2 — FOR AI / DEVELOPERS: Branch-data concern split out of `usePedigreeScreenBindings`.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  analyzeAlleleProvenance,
  AnimalAlleleProvenanceResult,
} from '../../domain/genetics/alleleInference';
import {
  Animal,
  PedigreeGenerationDepth,
  SpeciesProfile,
} from '../../domain/models';
import { analyzePedigreeTree } from '../../domain/pedigreeAnalysis';
import {
  buildPedigreeBranchViewport,
  buildPedigreeSlots,
  getGen3BranchesWithKnownAncestors,
  type CoiAnalysis,
} from '../../domain/pedigreeCalculator';
import { computeAnimalShowSummary } from '@askkim/pedigree-shows/showResults';
import { resolveDrawnPedigreeGenerations } from './pedigreeScreenHelpers';

export function usePedigreeBranchData(
  subject: Animal | null,
  speciesProfile: SpeciesProfile,
  animals: Animal[],
  herdById: Map<string, Animal>,
  shows: Parameters<typeof computeAnimalShowSummary>[1],
  careLogs: Parameters<typeof computeAnimalShowSummary>[2],
  coiByAnimalId: Map<string, CoiAnalysis>,
  generations: PedigreeGenerationDepth,
  onLoadPedigreeNeighborhood?: (rootIds: string[], maxDepth: number) => Promise<Animal[]>,
  onCheckPedigreeBranchesHaveAncestors?: (
    animalIds: string[]
  ) => Promise<Record<string, boolean>>
) {

  const [dimUniqueAncestors, setDimUniqueAncestors] = useState<boolean>(true);
  const [showRegistrationFlags, setShowRegistrationFlags] = useState<boolean>(true);
  const [expandedGen3Branches, setExpandedGen3Branches] = useState<Set<number>>(() => new Set());
  const [lazyAncestorsById, setLazyAncestorsById] = useState<Map<string, Animal>>(() => new Map());
  const [externalKnownGen4Branches, setExternalKnownGen4Branches] = useState<Set<number>>(
    () => new Set()
  );
  const [loadingGen3Branches, setLoadingGen3Branches] = useState<Set<number>>(() => new Set());

  const subjectShowSummary = useMemo(
    () => (subject ? computeAnimalShowSummary(subject, shows, careLogs) : null),
    [subject, shows, careLogs]
  );

  // Build an immediate 0..3 generation map so unexpanded Gen 4+ ancestors are never traversed eagerly
  const gen0To3BaseMap = useMemo(() => {
    if (!subject) return herdById;
    if (!onLoadPedigreeNeighborhood) return herdById;
    const map = new Map<string, Animal>();
    const frontier: string[] = [subject.id];
    const visited = new Set<string>();
    for (let depth = 0; depth <= 3 && frontier.length > 0; depth++) {
      const next: string[] = [];
      for (let i = 0; i < frontier.length; i++) {
        const id = frontier[i];
        if (!id || visited.has(id)) continue;
        visited.add(id);
        const rec = herdById.get(id) ?? lazyAncestorsById.get(id);
        if (!rec) continue;
        map.set(rec.id, rec);
        if (depth < 3) {
          if (rec.sireId && !visited.has(rec.sireId)) next.push(rec.sireId);
          if (rec.damId && !visited.has(rec.damId)) next.push(rec.damId);
        }
      }
      frontier.length = 0;
      for (let i = 0; i < next.length; i++) frontier.push(next[i]);
    }
    return map;
  }, [subject, herdById, lazyAncestorsById, onLoadPedigreeNeighborhood]);

  // Scoped pedigree lookup merges Gen 0..3 neighborhood with lazily fetched Gen 4+ / archived records
  const activePedigreeMap = useMemo(() => {
    if (!onLoadPedigreeNeighborhood) return herdById;
    if (lazyAncestorsById.size === 0) return gen0To3BaseMap;
    const merged = new Map<string, Animal>(gen0To3BaseMap);
    lazyAncestorsById.forEach((animal, id) => {
      merged.set(id, herdById.get(id) ?? animal);
    });
    return merged;
  }, [gen0To3BaseMap, lazyAncestorsById, herdById, onLoadPedigreeNeighborhood]);

  // Fetch immediate Gen 0..3 neighborhood & probe whether Gen-3 nodes have deeper SQLite/OPFS ancestors
  useEffect(() => {
    if (!subject) {
      setLazyAncestorsById(new Map());
      setExternalKnownGen4Branches(new Set());
      return;
    }
    let cancelled = false;

    const hydrateImmediateAndProbe = async () => {
      if (onLoadPedigreeNeighborhood) {
        try {
          const rows = await onLoadPedigreeNeighborhood([subject.id], 3);
          if (cancelled) return;
          setLazyAncestorsById((prev) => {
            const next = new Map(prev);
            for (const a of rows) {
              next.set(a.id, a);
            }
            return next;
          });
        } catch {
          // Safe fallback to gen0To3BaseMap
        }
      }

      if (generations >= 4 && onCheckPedigreeBranchesHaveAncestors) {
        const g3Slots = buildPedigreeSlots(subject, gen0To3BaseMap, 3, speciesProfile).filter(
          (sl) => sl.generation === 3 && sl.animal
        );
        const g3Ids = g3Slots.flatMap((sl) => (sl.animal ? [sl.animal.id] : []));
        if (g3Ids.length === 0) {
          if (!cancelled) setExternalKnownGen4Branches(new Set());
          return;
        }
        try {
          const existsMap = await onCheckPedigreeBranchesHaveAncestors(g3Ids);
          if (cancelled) return;
          const knownSet = new Set<number>();
          for (const sl of g3Slots) {
            if (sl.animal && existsMap[sl.animal.id]) {
              knownSet.add(sl.slotIndex);
            }
          }
          setExternalKnownGen4Branches(knownSet);
        } catch {
          // A failed probe only drops the "known" badges: fall back to the empty set.
          if (!cancelled) setExternalKnownGen4Branches(new Set());
        }
      } else if (!cancelled) {
        setExternalKnownGen4Branches(new Set());
      }
    };

    void hydrateImmediateAndProbe();
    return () => {
      cancelled = true;
    };
  }, [
    subject?.id,
    generations,
    speciesProfile.name,
    animals.length,
    onLoadPedigreeNeighborhood,
    onCheckPedigreeBranchesHaveAncestors,
  ]);

  const drawnGenerations = resolveDrawnPedigreeGenerations(generations);
  const slots = useMemo(() => {
    if (!subject) return [];
    return buildPedigreeSlots(subject, activePedigreeMap, drawnGenerations, speciesProfile);
  }, [subject, activePedigreeMap, drawnGenerations, speciesProfile]);

  useEffect(() => {
    setExpandedGen3Branches(new Set());
    setLazyAncestorsById(new Map());
    setLoadingGen3Branches(new Set());
  }, [subject?.id, generations, speciesProfile.name]);

  const branchViewport = useMemo(
    () =>
      buildPedigreeBranchViewport(
        slots,
        drawnGenerations,
        expandedGen3Branches,
        externalKnownGen4Branches
      ),
    [slots, drawnGenerations, expandedGen3Branches, externalKnownGen4Branches]
  );

  const treeAnalysis = useMemo(() => {
    if (!subject) return null;
    return analyzePedigreeTree(subject, slots, speciesProfile.name);
  }, [subject, slots, speciesProfile.name]);

  const isConvergenceDimmingActive = Boolean(
    dimUniqueAncestors && treeAnalysis?.hasConvergentAncestors
  );
  const isArbaFlagOverlayActive = Boolean(
    showRegistrationFlags && treeAnalysis?.isArbaSpecies
  );

  const { provenanceByAnimalId, hasVisibleGenotypes } = useMemo(() => {
    const map = new Map<string, AnimalAlleleProvenanceResult>();
    let anyGeno = false;
    for (const sl of branchViewport.visibleSlots) {
      const a = sl.animal;
      if (!a || map.has(a.id)) continue;
      const prov = analyzeAlleleProvenance(a, activePedigreeMap, animals, speciesProfile.name);
      map.set(a.id, prov);
      if (!prov.isCustomSpeciesFallback && prov.loci.length > 0) {
        anyGeno = true;
      }
    }
    return { provenanceByAnimalId: map, hasVisibleGenotypes: anyGeno };
  }, [branchViewport.visibleSlots, activePedigreeMap, animals, speciesProfile.name]);

  const fetchAndMergeBranchAncestors = useCallback(
    async (branchIndices: number[]) => {
      if (!subject || !onLoadPedigreeNeighborhood || generations < 4 || branchIndices.length === 0) {
        return;
      }
      const targetRoots: string[] = [];
      for (const bIdx of branchIndices) {
        const g3Slot = slots.find((sl) => sl.generation === 3 && sl.slotIndex === bIdx);
        if (g3Slot?.animal?.id) {
          targetRoots.push(g3Slot.animal.id);
        }
      }
      if (targetRoots.length === 0) return;
      setLoadingGen3Branches((prev) => {
        const next = new Set(prev);
        for (const b of branchIndices) next.add(b);
        return next;
      });
      try {
        const fetched = await onLoadPedigreeNeighborhood(
          targetRoots,
          Math.max(1, generations - 3)
        );
        setLazyAncestorsById((prev) => {
          const next = new Map(prev);
          for (const a of fetched) next.set(a.id, a);
          return next;
        });
      } finally {
        setLoadingGen3Branches((prev) => {
          const next = new Set(prev);
          for (const b of branchIndices) next.delete(b);
          return next;
        });
      }
    },
    [subject, onLoadPedigreeNeighborhood, generations, slots]
  );

  const toggleGen3Branch = useCallback(
    (branchIndex: number) => {
      const willExpand = !expandedGen3Branches.has(branchIndex);
      setExpandedGen3Branches((prev) => {
        const next = new Set(prev);
        if (next.has(branchIndex)) {
          next.delete(branchIndex);
        } else {
          next.add(branchIndex);
        }
        return next;
      });
      if (willExpand) {
        void fetchAndMergeBranchAncestors([branchIndex]);
      }
    },
    [expandedGen3Branches, fetchAndMergeBranchAncestors]
  );

  const branchesWithKnownGen4 = useMemo(() => {
    if (generations < 4) return [];
    const combined = new Set<number>(getGen3BranchesWithKnownAncestors(slots));
    externalKnownGen4Branches.forEach((b) => combined.add(b));
    return Array.from(combined).sort((a, b) => a - b);
  }, [slots, generations, externalKnownGen4Branches]);

  const handleExpandBranchesBatch = useCallback(
    (branchIndices: number[]) => {
      setExpandedGen3Branches(new Set(branchIndices));
      void fetchAndMergeBranchAncestors(branchIndices);
    },
    [fetchAndMergeBranchAncestors]
  );

  const coi = subject ? coiByAnimalId.get(subject.id) : null;

  const offspring = useMemo(
    () =>
      subject ? animals.filter((a) => a.sireId === subject.id || a.damId === subject.id) : [],
    [animals, subject]
  );

  return {
    activePedigreeMap,
    branchesWithKnownGen4,
    branchViewport,
    coi,
    dimUniqueAncestors,
    drawnGenerations,
    expandedGen3Branches,
    externalKnownGen4Branches,
    fetchAndMergeBranchAncestors,
    gen0To3BaseMap,
    handleExpandBranchesBatch,
    hasVisibleGenotypes,
    isArbaFlagOverlayActive,
    isConvergenceDimmingActive,
    lazyAncestorsById,
    loadingGen3Branches,
    offspring,
    provenanceByAnimalId,
    setDimUniqueAncestors,
    setExpandedGen3Branches,
    setExternalKnownGen4Branches,
    setLazyAncestorsById,
    setLoadingGen3Branches,
    setShowRegistrationFlags,
    showRegistrationFlags,
    slots,
    subjectShowSummary,
    toggleGen3Branch,
    treeAnalysis,
  };
}
