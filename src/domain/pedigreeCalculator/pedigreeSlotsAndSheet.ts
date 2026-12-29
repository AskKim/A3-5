/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lays out pedigree slots and print-sheet pages.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Slot building, branch viewport, sheet plan and sheet notices.
 */

import { Animal, BiologicalSex, formatAncestorLabel, getSpeciesParentLabels, SpeciesProfile } from '../models';
import { PedigreeSlot } from './coiRisk';
function slotRoleLabel(gen: number, idx: number, speciesProfile?: SpeciesProfile): string {
  const parentLabels = getSpeciesParentLabels(speciesProfile);

  if (gen === 0) return 'Subject';
  if (gen === 1) return idx === 0 ? parentLabels.sire : parentLabels.dam;
  if (gen === 2) {
    switch (idx) {
      case 0:
        return 'Paternal Grandsire';
      case 1:
        return 'Paternal Granddam';
      case 2:
        return 'Maternal Grandsire';
      default:
        return 'Maternal Granddam';
    }
  }
  const side = idx < 1 << (gen - 1) ? 'Sire Line' : 'Dam Line';
  const parentRole = idx % 2 === 0 ? 'Sire' : 'Dam';
  if (gen === 3) return `Great-Grand${parentRole.toLowerCase()} (${side})`;
  if (gen === 4) return `2nd Great-Grand${parentRole.toLowerCase()} (${side})`;
  if (gen === 5) return `3rd Great-Grand${parentRole.toLowerCase()} (${side})`;
  if (gen === 6) return `4th Great-Grand${parentRole.toLowerCase()} (${side})`;
  if (gen === 7) return `5th Great-Grand${parentRole.toLowerCase()} (${side})`;
  if (gen === 8) return `6th Great-Grand${parentRole.toLowerCase()} (${side})`;
  return `G${gen} ${side} ${parentRole}`;
}

/**
 * Builds an ordered list of pedigree tree slots from Generation 0 (Subject) up to `maxGeneration` (1–8).
 * Tracks `occurrenceCount` so repeated linebred ancestors are highlighted automatically.
 */
export function buildPedigreeSlots(
  subject: Animal,
  herdById: Map<string, Animal>,
  maxGeneration: number = 3,
  speciesProfile?: SpeciesProfile
): PedigreeSlot[] {
  const cappedGen = Math.min(8, Math.max(1, maxGeneration));
  const rawGrid: (Animal | null)[][] = [];
  rawGrid[0] = [subject];
  // Ancestor ids on each slot's own branch: a link that repeats one is a
  // cycle, not linebreeding, and must stop instead of filling every slot.
  const pathGrid: string[][][] = [[[subject.id]]];

  for (let gen = 1; gen <= cappedGen; gen++) {
    const prevRow = rawGrid[gen - 1];
    const currRow: (Animal | null)[] = [];
    const currPaths: string[][] = [];
    prevRow.forEach((parent, idx) => {
      const path = pathGrid[gen - 1][idx];
      for (const parentId of [parent?.sireId, parent?.damId]) {
        const ancestor =
          parentId && !path.includes(parentId) ? herdById.get(parentId) ?? null : null;
        currRow.push(ancestor);
        currPaths.push(ancestor ? [...path, ancestor.id] : path);
      }
    });
    rawGrid[gen] = currRow;
    pathGrid[gen] = currPaths;
  }

  // Count ancestor occurrences across generations 1..cappedGen
  const counts = new Map<string, number>();
  for (let gen = 1; gen <= cappedGen; gen++) {
    for (const a of rawGrid[gen]) {
      if (a) {
        counts.set(a.id, (counts.get(a.id) ?? 0) + 1);
      }
    }
  }

  const slots: PedigreeSlot[] = [];
  for (let gen = 0; gen <= cappedGen; gen++) {
    const row = rawGrid[gen];
    for (let idx = 0; idx < row.length; idx++) {
      const animal = row[idx];
      const childAnimal = gen > 0 ? rawGrid[gen - 1][Math.floor(idx / 2)] : null;
      const expectedSex: BiologicalSex = gen === 0 ? subject.sex : idx % 2 === 0 ? 'Male' : 'Female';

      slots.push({
        generation: gen,
        slotIndex: idx,
        animal,
        roleLabel: slotRoleLabel(gen, idx, speciesProfile),
        occurrenceCount: animal && gen > 0 ? counts.get(animal.id) ?? 1 : 1,
        childAnimalId: childAnimal?.id ?? '',
        expectedSex,
      });
    }
  }

  return slots;
}

/**
 * Counts filled ancestor slots in generations 1–3 (total 14) using `buildPedigreeSlots`
 * so linebred repeats, cycles, and dangling IDs match the rendered pedigree chart identically.
 */
export function countThreeGenKnownSlots(
  animal: Animal,
  herdById: Map<string, Animal>,
  speciesProfile?: SpeciesProfile
): { known: number; total: 14 } {
  const slots = buildPedigreeSlots(animal, herdById, 3, speciesProfile);
  let known = 0;
  for (const slot of slots) {
    if (slot.generation >= 1 && slot.generation <= 3 && slot.animal !== null) {
      known += 1;
    }
  }
  return { known, total: 14 };
}

/** Branch summary used by the 3-generation viewport. */
interface PedigreeGen3BranchSummary {
  branchIndex: number; // 0..7 corresponding to generation 3 slotIndex
  slotKey: string; // "3:<branchIndex>"
  isExpanded: boolean;
  hiddenTotalSlots: number;
  hiddenKnownAncestors: number;
  hasKnownAncestors: boolean;
}

/** Visible branch window plus its offset for panning. */
interface PedigreeBranchViewportResult {
  visibleSlots: PedigreeSlot[];
  branchSummaries: Map<string, PedigreeGen3BranchSummary>;
  totalSlotsCount: number;
  visibleSlotsCount: number;
  hiddenSlotsCount: number;
  hiddenKnownAncestorsCount: number;
}

/**
 * Maps any slot at generation >= 4 back to its Generation-3 great-grandparent branch index (0..7).
 * Returns `null` for generations 0..3.
 */
export function getGen3BranchIndex(generation: number, slotIndex: number): number | null {
  if (generation < 4) return null;
  const shift = generation - 3;
  return Math.floor(slotIndex / (1 << shift));
}

/**
 * Keeps Generation 0–3 (`15` slots max) active in the pedigree chart DOM by default and filters
 * Generation 4–6 ancestor slots strictly to explicitly expanded Generation-3 branches.
 * Note: `buildPedigreeSlots` continues returning full depth for `.HTM` & Binder printouts.
 */
export function buildPedigreeBranchViewport(
  slots: PedigreeSlot[],
  maxGeneration: number,
  expandedGen3Branches: ReadonlySet<number>,
  externalKnownBranches?: ReadonlySet<number>
): PedigreeBranchViewportResult {
  const branchTotals = new Array<number>(8).fill(0);
  const branchKnowns = new Array<number>(8).fill(0);

  if (maxGeneration >= 4) {
    for (const slot of slots) {
      const branchIdx = getGen3BranchIndex(slot.generation, slot.slotIndex);
      if (branchIdx === null || branchIdx < 0 || branchIdx >= 8) continue;
      branchTotals[branchIdx] += 1;
      if (slot.animal) {
        branchKnowns[branchIdx] += 1;
      }
    }
  }

  const branchSummaries = new Map<string, PedigreeGen3BranchSummary>();
  if (maxGeneration >= 4) {
    for (let b = 0; b < 8; b++) {
      const isExpanded = expandedGen3Branches.has(b);
      const hasExternal = Boolean(externalKnownBranches?.has(b));
      const knownCount = branchKnowns[b];
      branchSummaries.set(`3:${b}`, {
        branchIndex: b,
        slotKey: `3:${b}`,
        isExpanded,
        hiddenTotalSlots: isExpanded ? 0 : branchTotals[b],
        hiddenKnownAncestors: isExpanded ? 0 : knownCount,
        hasKnownAncestors: knownCount > 0 || hasExternal,
      });
    }
  }

  const visibleSlots: PedigreeSlot[] = [];
  let hiddenKnownAncestorsCount = 0;

  for (const slot of slots) {
    if (slot.generation <= 3) {
      visibleSlots.push(slot);
      continue;
    }
    const branchIdx = getGen3BranchIndex(slot.generation, slot.slotIndex);
    if (branchIdx !== null && expandedGen3Branches.has(branchIdx)) {
      visibleSlots.push(slot);
    } else if (slot.animal) {
      hiddenKnownAncestorsCount += 1;
    }
  }

  return {
    visibleSlots,
    branchSummaries,
    totalSlotsCount: slots.length,
    visibleSlotsCount: visibleSlots.length,
    hiddenSlotsCount: slots.length - visibleSlots.length,
    hiddenKnownAncestorsCount,
  };
}

/** One physical sheet in a pedigree print job. */
export interface PedigreeSheetPlan {
  rootGen: number;
  rootSlotIdx: number;
  branchBanner: string;
  pageNumber: number;
  totalPages: number;
}

/**
 * PRINT-SHEET-HEADER-1: the single source for how a pedigree splits across printed sheets.
 * 3-5 generations fit one sheet; 6-7 split into the sire and dam ancestry lines; 8 splits into
 * four grandparent quadrants. Both the direct PDF and the HTML print preview follow this plan.
 */
export function buildPedigreeSheetPlan(
  depth: number,
  speciesProfile: SpeciesProfile,
  slotMap: Map<string, PedigreeSlot>
): PedigreeSheetPlan[] {
  const sp = speciesProfile;
  if (depth <= 5) {
    return [{ rootGen: 0, rootSlotIdx: 0, branchBanner: '', pageNumber: 1, totalPages: 1 }];
  }
  if (depth <= 7) {
    const sire = slotMap.get('1:0')?.animal;
    const dam = slotMap.get('1:1')?.animal;
    return [
      {
        rootGen: 1,
        rootSlotIdx: 0,
        branchBanner: `Sheet 1 of 2 | ${sp.maleLabel}'s Ancestry Line (Gen 2-${depth}): ${formatAncestorLabel(sire, sp.maleLabel)}`,
        pageNumber: 1,
        totalPages: 2,
      },
      {
        rootGen: 1,
        rootSlotIdx: 1,
        branchBanner: `Sheet 2 of 2 | ${sp.femaleLabel}'s Ancestry Line (Gen 2-${depth}): ${formatAncestorLabel(dam, sp.femaleLabel)}`,
        pageNumber: 2,
        totalPages: 2,
      },
    ];
  }
  const quadrantConfigs: Array<{ idx: number; label: string }> = [
    { idx: 0, label: `Paternal Grandsire Line (${sp.maleLabel}'s ${sp.maleLabel})` },
    { idx: 1, label: `Paternal Granddam Line (${sp.maleLabel}'s ${sp.femaleLabel})` },
    { idx: 2, label: `Maternal Grandsire Line (${sp.femaleLabel}'s ${sp.maleLabel})` },
    { idx: 3, label: `Maternal Granddam Line (${sp.femaleLabel}'s ${sp.femaleLabel})` },
  ];
  return quadrantConfigs.map((quad, qIdx) => {
    const parentSlot = slotMap.get(`1:${quad.idx >> 1}`)?.animal;
    const gpSlot = slotMap.get(`2:${quad.idx}`)?.animal;
    const parentTag = quad.idx < 2 ? sp.maleLabel : sp.femaleLabel;
    return {
      rootGen: 2,
      rootSlotIdx: quad.idx,
      branchBanner: `Sheet ${qIdx + 1} of 4 | ${quad.label}: ${formatAncestorLabel(parentSlot, parentTag)} -> ${formatAncestorLabel(gpSlot, 'Gen 2')} (Gen 3-8)`,
      pageNumber: qIdx + 1,
      totalPages: 4,
    };
  });
}

/**
 * PRINT-SHEET-HEADER-1: the plain header line that tells a reader both pages are needed.
 * Empty for a one-sheet pedigree so the page count stays truthful.
 */
export function formatPedigreeSheetNotice(totalPages: number, pageNumber: number): string {
  if (totalPages <= 1) return '';
  if (totalPages === 2) {
    return pageNumber === 1
      ? 'This pedigree is 2 pages. You need both pages.'
      : 'Page 2 of 2 — the other half of this pedigree.';
  }
  if (pageNumber === 1) return `This pedigree is ${totalPages} pages. You need all ${totalPages} pages.`;
  return `Page ${pageNumber} of ${totalPages} — part ${pageNumber} of this pedigree.`;
}

/**
 * Returns the Generation-3 branch indices (`0..7`) that have at least one recorded Generation 4+ ancestor.
 */
export function getGen3BranchesWithKnownAncestors(slots: PedigreeSlot[]): number[] {
  const active = new Set<number>();
  for (const slot of slots) {
    if (slot.generation >= 4 && slot.animal) {
      const b = getGen3BranchIndex(slot.generation, slot.slotIndex);
      if (b !== null) active.add(b);
    }
  }
  return Array.from(active).sort((a, b) => a - b);
}

