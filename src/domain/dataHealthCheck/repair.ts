/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Fixes the safe data-health issues without destroying good records.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Applies record normalizers to a snapshot and returns a `HealthRepairResult`.
 */

import { normalizeJournalEntry } from '@askkim/pedigree-journal/journal';
import {
  normalizeJudgeAssignment,
  normalizeJudgeClubContact,
  normalizeJudgeExpense,
} from '@askkim/pedigree-judge/judgeNotebook';
import { normalizeMileageLog } from '../mileageTaxLog';
import {
  Animal,
  AnimalPhoto,
  AnimalReservation,
  WorkspaceSnapshot,
  JournalEntry,
  WorkspaceSettings,
  ClientContact,
  FeedAllocation,
  FeedBatch,
  isSameSpecies,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
  LedgerEntry,
  MileageLog,
  normalizeYouthProjectFeedLogs,
  nowIsoUtc,
  ProcessingLog,
  resolveSpeciesProfile,
  SpeciesProfile,
  WaitlistEntry,
  WoolHarvest,
  YouthProjectBook,
} from '../models';
import { buildSpeciesHerdMap, wouldCreateCycle } from '../pedigreeCalculator';
import {
  HealthRepairResult,
  isPlainObject,
  safeStr,
  collectUsedSpeciesNames,
} from './shared';
import { analyzeWorkspaceDataHealth, appendRepairNote } from './report';

export function repairWorkspaceDataHealth(snapshot: WorkspaceSnapshot): HealthRepairResult {
  const reportBefore = analyzeWorkspaceDataHealth(snapshot);
  const ts = nowIsoUtc();
  const repairsApplied: string[] = [];

  // 1. Deduplicate speciesProfiles
  const dedupedSpecies: SpeciesProfile[] = [];
  const speciesByKey = new Map<string, SpeciesProfile>();
  for (const sp of Array.isArray(snapshot.speciesProfiles) ? snapshot.speciesProfiles : []) {
    if (!isPlainObject(sp)) continue;
    const cleanName = safeStr(sp.name).trim();
    const key = cleanName.toLowerCase();
    if (!key) continue;
    if (!speciesByKey.has(key)) {
      const normalized = { ...sp, name: cleanName };
      speciesByKey.set(key, normalized);
      dedupedSpecies.push(normalized);
    } else {
      repairsApplied.push(`Merged duplicate "${cleanName}" species profile.`);
    }
  }

  // 2. Restore missing speciesProfiles for orphaned records
  const usedSpecies = collectUsedSpeciesNames(snapshot);
  for (const spName of usedSpecies) {
    const key = spName.toLowerCase();
    if (!speciesByKey.has(key)) {
      const created = {
        ...resolveSpeciesProfile(spName, dedupedSpecies),
        sortOrder: dedupedSpecies.length,
        updatedAt: ts,
      };
      speciesByKey.set(key, created);
      dedupedSpecies.push(created);
      repairsApplied.push(`Created missing "${created.name}" species hub so existing records appear.`);
    }
  }

  // 3. Repair dangling, cross-species, and cyclic parent links + negative/non-finite numeric values
  const workingAnimals: Animal[] = (Array.isArray(snapshot.animals) ? snapshot.animals : [])
    .filter((a): a is Animal => isPlainObject(a) && typeof a.id === 'string' && a.id.trim().length > 0)
    .map((a) => ({
      ...a,
      name: safeStr(a.name, 'Unnamed'),
      species: safeStr(a.species, 'Rabbit'),
      notes: safeStr(a.notes, ''),
      sireId: typeof a.sireId === 'string' ? a.sireId : '',
      damId: typeof a.damId === 'string' ? a.damId : '',
    }));
  const workingById = new Map(workingAnimals.map((a) => [a.id, a]));
  // Prebuild per-species maps once (O(N)); animal objects mutate in place so maps stay current!
  const herdMapsBySpecies = new Map<string, Map<string, Animal>>();
  for (const a of workingAnimals) {
    const key = a.species.trim().toLowerCase();
    if (!herdMapsBySpecies.has(key)) {
      herdMapsBySpecies.set(key, buildSpeciesHerdMap(workingAnimals, a.species));
    }
  }

  for (const animal of workingAnimals) {
    let changed = false;

    const w = Number(animal.weightGrams);
    if (!Number.isFinite(w) || w < 0) {
      animal.weightGrams = 0;
      changed = true;
      repairsApplied.push(`Reset invalid/negative weight on "${animal.name}" to 0.`);
    }
    const legs = Number(animal.legsCount);
    if (!Number.isFinite(legs) || legs < 0) {
      animal.legsCount = 0;
      changed = true;
      repairsApplied.push(`Reset invalid/negative leg count on "${animal.name}" to 0.`);
    }
    if (
      animal.salePriceCents !== undefined &&
      (!Number.isFinite(Number(animal.salePriceCents)) || Number(animal.salePriceCents) < 0)
    ) {
      animal.salePriceCents = 0;
      changed = true;
    }
    if (
      animal.purchaseCostCents !== undefined &&
      (!Number.isFinite(Number(animal.purchaseCostCents)) || Number(animal.purchaseCostCents) < 0)
    ) {
      animal.purchaseCostCents = 0;
      changed = true;
    }

    const herdMap = herdMapsBySpecies.get(animal.species.trim().toLowerCase()) || new Map<string, Animal>();

    // Check Sire
    if (animal.sireId) {
      const sire = workingById.get(animal.sireId);
      if (!sire) {
        animal.notes = appendRepairNote(
          animal.notes,
          `[Health Repair: unlinked missing sire ID ${animal.sireId}]`
        );
        animal.sireId = '';
        changed = true;
        repairsApplied.push(`Unlinked missing sire ID on "${animal.name}" (saved ID in Notes).`);
      } else if (!isSameSpecies(sire.species, animal.species)) {
        animal.notes = appendRepairNote(
          animal.notes,
          `[Health Repair: unlinked cross-species sire "${sire.name}" (${sire.species})]`
        );
        animal.sireId = '';
        changed = true;
        repairsApplied.push(`Unlinked cross-species sire "${sire.name}" on "${animal.name}".`);
      } else if (sire.id === animal.id || wouldCreateCycle(animal.id, sire.id, herdMap)) {
        animal.notes = appendRepairNote(
          animal.notes,
          `[Health Repair: broke circular sire loop with "${sire.name}"]`
        );
        animal.sireId = '';
        changed = true;
        repairsApplied.push(`Broke circular sire loop on "${animal.name}".`);
      }
    }

    // Check Dam
    if (animal.damId) {
      const dam = workingById.get(animal.damId);
      if (!dam) {
        animal.notes = appendRepairNote(
          animal.notes,
          `[Health Repair: unlinked missing dam ID ${animal.damId}]`
        );
        animal.damId = '';
        changed = true;
        repairsApplied.push(`Unlinked missing dam ID on "${animal.name}" (saved ID in Notes).`);
      } else if (!isSameSpecies(dam.species, animal.species)) {
        animal.notes = appendRepairNote(
          animal.notes,
          `[Health Repair: unlinked cross-species dam "${dam.name}" (${dam.species})]`
        );
        animal.damId = '';
        changed = true;
        repairsApplied.push(`Unlinked cross-species dam "${dam.name}" on "${animal.name}".`);
      } else if (dam.id === animal.id || wouldCreateCycle(animal.id, dam.id, herdMap)) {
        animal.notes = appendRepairNote(
          animal.notes,
          `[Health Repair: broke circular dam loop with "${dam.name}"]`
        );
        animal.damId = '';
        changed = true;
        repairsApplied.push(`Broke circular dam loop on "${animal.name}".`);
      }
    }

    if (changed) {
      animal.updatedAt = ts;
    }
  }

  // 4. Repair AnimalPhoto primary flags deterministically
  const workingPhotos: AnimalPhoto[] = (Array.isArray(snapshot.animalPhotos) ? snapshot.animalPhotos : [])
    .filter((p): p is AnimalPhoto => isPlainObject(p) && typeof p.id === 'string')
    .map((p) => ({ ...p }));
  const photosByAnimal = new Map<string, AnimalPhoto[]>();
  for (const photo of workingPhotos) {
    if (!workingById.has(photo.animalId)) continue;
    const list = photosByAnimal.get(photo.animalId) || [];
    list.push(photo);
    photosByAnimal.set(photo.animalId, list);
  }
  for (const [animalId, list] of photosByAnimal.entries()) {
    // Repair is where corrupt rows end up, so a photo that arrived without `sortOrder` or
    // `createdAt` (older schema, hand-edited import) is ordered by its defaults instead of throwing
    // `undefined.localeCompare` — the analyze pass never reads those fields, so nothing warned first.
    list.sort(
      (a, b) =>
        (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0) ||
        safeStr(a.createdAt).localeCompare(safeStr(b.createdAt))
    );
    const primaries = list.filter((p) => p.isPrimary);
    if (primaries.length !== 1 && list.length > 0) {
      const winnerId = (primaries[0] || list[0]).id;
      for (const p of list) {
        const nextPrimary = p.id === winnerId;
        if (p.isPrimary !== nextPrimary) {
          p.isPrimary = nextPrimary;
          p.updatedAt = ts;
        }
      }
      const ownerName = workingById.get(animalId)?.name || animalId;
      repairsApplied.push(`Normalized Cover Photo selection for "${ownerName}".`);
    }
  }

  // 5. Repair invalid default/pinned species in WorkspaceSettings
  let nextSettings: WorkspaceSettings = { ...snapshot.settings };
  let settingsChanged = false;
  if (dedupedSpecies.length > 0) {
    const validKeys = new Set(dedupedSpecies.map((s) => s.name.toLowerCase()));
    if (!nextSettings.defaultSpecies || !validKeys.has(nextSettings.defaultSpecies.trim().toLowerCase())) {
      nextSettings.defaultSpecies = dedupedSpecies[0].name;
      settingsChanged = true;
      repairsApplied.push(`Set default species to "${dedupedSpecies[0].name}".`);
    }
    if (
      (nextSettings.pinnedLandingSpecies || '').trim() &&
      !validKeys.has(nextSettings.pinnedLandingSpecies.trim().toLowerCase())
    ) {
      nextSettings.pinnedLandingSpecies = '';
      settingsChanged = true;
      repairsApplied.push('Cleared invalid startup pinned species (app will open safely on Home).');
    }
  }
  if (settingsChanged) {
    nextSettings = { ...nextSettings, updatedAt: ts };
  }

  // 6. Sanitize FeedBatch & FeedAllocation numeric fields without deleting user ledger records
  const workingFeedBatches: FeedBatch[] = (Array.isArray(snapshot.feedBatches) ? snapshot.feedBatches : [])
    .filter((f): f is FeedBatch => isPlainObject(f) && typeof f.id === 'string' && f.id.trim().length > 0)
    .map((f) => {
      const next = { ...f };
      let changed = false;
      for (const key of ['bagCount', 'bagWeightValue', 'totalQuantity', 'remainingQuantity', 'lowStockThreshold'] as const) {
        const val = Number(next[key]);
        if (!Number.isFinite(val) || val < 0) {
          next[key] = 0;
          changed = true;
        }
      }
      if (next.totalCostCents !== undefined && (!Number.isFinite(Number(next.totalCostCents)) || Number(next.totalCostCents) < 0)) {
        next.totalCostCents = 0;
        changed = true;
      }
      if (changed) {
        next.updatedAt = ts;
        repairsApplied.push(`Normalized negative/invalid numeric quantity on feed batch "${next.productName || next.lotNumber || next.id}".`);
      }
      return next;
    });

  const workingFeedAllocations: FeedAllocation[] = (Array.isArray(snapshot.feedAllocations) ? snapshot.feedAllocations : [])
    .filter((fa): fa is FeedAllocation => isPlainObject(fa) && typeof fa.id === 'string' && fa.id.trim().length > 0)
    .map((fa) => {
      const val = Number(fa.quantity);
      if (!Number.isFinite(val) || val < 0) {
        repairsApplied.push(`Reset negative/invalid feed allocation quantity for "${fa.targetLabel || fa.id}" to 0.`);
        return { ...fa, quantity: 0, updatedAt: ts };
      }
      return { ...fa };
    });

  const workingLedgerEntries: LedgerEntry[] = (Array.isArray(snapshot.ledgerEntries) ? snapshot.ledgerEntries : [])
    .filter((le): le is LedgerEntry => isPlainObject(le) && typeof le.id === 'string' && le.id.trim().length > 0)
    .map((le) => {
      const amt = Number(le.amountCents);
      if (!Number.isFinite(amt) || amt < 0) {
        repairsApplied.push(`Reset negative/invalid amount on ledger entry "${le.title || le.id}" to 0.`);
        return { ...le, amountCents: 0, updatedAt: ts };
      }
      return { ...le };
    });

  const workingProcessingLogs: ProcessingLog[] = (Array.isArray(snapshot.processingLogs) ? snapshot.processingLogs : [])
    .filter((pl): pl is ProcessingLog => isPlainObject(pl) && typeof pl.id === 'string' && pl.id.trim().length > 0)
    .map((pl) => {
      const next = { ...pl };
      let changed = false;
      for (const key of ['animalCount', 'liveWeightGrams', 'dressedWeightGrams', 'peltCount'] as const) {
        const val = Number(next[key]);
        if (!Number.isFinite(val) || val < 0) {
          next[key] = key === 'animalCount' ? 1 : 0;
          changed = true;
        }
      }
      if (changed) {
        next.updatedAt = ts;
        repairsApplied.push(`Normalized negative/invalid numeric weight or count on processing log "${next.title || next.id}".`);
      }
      return next;
    });

  const workingYouthBooks: YouthProjectBook[] = (Array.isArray(snapshot.youthProjectBooks) ? snapshot.youthProjectBooks : [])
    .filter((yp): yp is YouthProjectBook => isPlainObject(yp) && typeof yp.id === 'string' && yp.id.trim().length > 0)
    .map((yp) => ({
      ...yp,
      linkedAnimalIds: Array.isArray(yp.linkedAnimalIds) ? yp.linkedAnimalIds.filter((id) => typeof id === 'string') : [],
      linkedBreedingIds: Array.isArray(yp.linkedBreedingIds) ? yp.linkedBreedingIds.filter((id) => typeof id === 'string') : [],
      feedLogs: normalizeYouthProjectFeedLogs(yp.feedLogs),
    }));

  const workingClientContacts: ClientContact[] = (Array.isArray(snapshot.clientContacts) ? snapshot.clientContacts : [])
    .filter((cc): cc is ClientContact => isPlainObject(cc) && typeof cc.id === 'string' && cc.id.trim().length > 0)
    .map((cc) => ({
      ...cc,
      tags: Array.isArray(cc.tags) ? cc.tags.filter((t): t is string => typeof t === 'string') : [],
    }));

  const workingWaitlistEntries: WaitlistEntry[] = (Array.isArray(snapshot.waitlistEntries) ? snapshot.waitlistEntries : [])
    .filter((wl): wl is WaitlistEntry => isPlainObject(wl) && typeof wl.id === 'string' && wl.id.trim().length > 0)
    .map((wl) => {
      const rank = Number(wl.priorityRank);
      if (!Number.isFinite(rank) || rank < 1) {
        repairsApplied.push(`Normalized waitlist priority rank for "${wl.clientName || wl.id}" to 1.`);
        return { ...wl, priorityRank: 1, updatedAt: ts };
      }
      return { ...wl };
    });

  const workingReservations: AnimalReservation[] = (Array.isArray(snapshot.animalReservations) ? snapshot.animalReservations : [])
    .filter((ar): ar is AnimalReservation => isPlainObject(ar) && typeof ar.id === 'string' && ar.id.trim().length > 0)
    .map((ar) => {
      const next = { ...ar };
      let changed = false;
      for (const key of ['totalPriceCents', 'depositRequiredCents', 'depositPaidCents'] as const) {
        const val = Number(next[key]);
        if (!Number.isFinite(val) || val < 0) {
          next[key] = 0;
          changed = true;
        }
      }
      if (changed) {
        next.updatedAt = ts;
        repairsApplied.push(`Reset negative/invalid price or deposit field on reservation "${next.agreementNumber || next.id}".`);
      }
      return next;
    });

  const workingWoolHarvests: WoolHarvest[] = (Array.isArray(snapshot.woolHarvests) ? snapshot.woolHarvests : [])
    .filter((wh): wh is WoolHarvest => isPlainObject(wh) && typeof wh.id === 'string' && wh.id.trim().length > 0)
    .map((wh) => {
      const next = { ...wh };
      let changed = false;
      for (const key of ['primeWeightGrams', 'gradeWeightGrams', 'shearingIntervalDays', 'stapleLengthMm'] as const) {
        if (next[key] !== undefined) {
          const val = Number(next[key]);
          if (!Number.isFinite(val) || val < 0) {
            next[key] = 0;
            changed = true;
          }
        }
      }
      if (changed) {
        next.updatedAt = ts;
        repairsApplied.push(`Reset negative/invalid fiber measurement on wool harvest "${next.id}".`);
      }
      return next;
    });

  const workingMileageLogs: MileageLog[] = (
    Array.isArray(snapshot.mileageLogs) ? snapshot.mileageLogs : []
  )
    .map((ml) => normalizeMileageLog(ml))
    .filter((ml): ml is MileageLog => Boolean(ml));

  const workingJournalEntries: JournalEntry[] = (
    Array.isArray(snapshot.journalEntries) ? snapshot.journalEntries : []
  )
    .map((je) => normalizeJournalEntry(je))
    .filter((je): je is JournalEntry => Boolean(je));

  const workingJudgeClubs: JudgeClubContact[] = (
    Array.isArray(snapshot.judgeClubs) ? snapshot.judgeClubs : []
  )
    .map((jc) => normalizeJudgeClubContact(jc))
    .filter((jc): jc is JudgeClubContact => Boolean(jc));

  const workingJudgeAssignments: JudgeAssignment[] = (
    Array.isArray(snapshot.judgeAssignments) ? snapshot.judgeAssignments : []
  )
    .map((ja) => normalizeJudgeAssignment(ja))
    .filter((ja): ja is JudgeAssignment => Boolean(ja));

  const workingJudgeExpenses: JudgeExpense[] = (
    Array.isArray(snapshot.judgeExpenses) ? snapshot.judgeExpenses : []
  )
    .map((jx) => normalizeJudgeExpense(jx))
    .filter((jx): jx is JudgeExpense => Boolean(jx));

  const nextSnapshot: WorkspaceSnapshot = {
    ...snapshot,
    settings: nextSettings,
    speciesProfiles: dedupedSpecies,
    animals: workingAnimals,
    animalPhotos: workingPhotos,
    feedBatches: workingFeedBatches,
    feedAllocations: workingFeedAllocations,
    ledgerEntries: workingLedgerEntries,
    processingLogs: workingProcessingLogs,
    youthProjectBooks: workingYouthBooks,
    clientContacts: workingClientContacts,
    waitlistEntries: workingWaitlistEntries,
    animalReservations: workingReservations,
    woolHarvests: workingWoolHarvests,
    mileageLogs: workingMileageLogs,
    journalEntries: workingJournalEntries,
    judgeClubs: workingJudgeClubs,
    judgeAssignments: workingJudgeAssignments,
    judgeExpenses: workingJudgeExpenses,
  };

  const reportAfter = analyzeWorkspaceDataHealth(nextSnapshot);

  return {
    nextSnapshot,
    repairsApplied,
    reportBefore,
    reportAfter,
  };
}
