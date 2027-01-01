/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks a pedigree for linebreeding, and whether it meets the breed registration rules.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Pedigree Linebred Convergence & ARBA Registration Readiness Engine.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with ZERO browser DOM (`window`, `document`) dependencies so the exact
 * same convergence spotlight and ARBA registration checks run offline on Web PWA and native mobile.
 */

import { Animal, isDeletedAnimalStub } from './models';
import { PedigreeSlot } from './pedigreeCalculator';

type RegistrationDeficiencyCode =
  | 'missing_tattoo'
  | 'missing_breed'
  | 'missing_variety'
  | 'missing_weight'
  | 'missing_dob'
  | 'unknown_sex'
  | 'incomplete_3gen_lineage'
  | 'breed_mismatch'
  | 'missing_ancestor_slot';

interface RegistrationDeficiency {
  code: RegistrationDeficiencyCode;
  label: string;
  shortLabel: string;
}

interface PedigreeNodeRegistrationStatus {
  slotKey: string;
  generation: number;
  isApplicable: boolean;
  isBlocking: boolean;
  deficiencies: RegistrationDeficiency[];
  summaryText: string;
}

interface PedigreeTreeAnalysis {
  isArbaSpecies: boolean;
  convergentAnimalIds: Set<string>;
  convergentSlotKeys: Set<string>;
  hasConvergentAncestors: boolean;
  registrationBySlotKey: Map<string, PedigreeNodeRegistrationStatus>;
  blockingNodeCount: number;
  blockingAnimalNodeCount: number;
  missingAncestorSlotCount: number;
  subjectRegistration: PedigreeNodeRegistrationStatus | null;
  subjectKnown3Gen: number;
}

/**
 * Returns `true` when the active species falls under ARBA (American Rabbit Breeders Association)
 * pedigree registration standards (Rabbits and Cavies / Guinea Pigs).
 */
export function isArbaRegistrationSpecies(speciesName?: string): boolean {
  const clean = (speciesName || '').trim().toLowerCase();
  return (
    clean === 'rabbit' ||
    clean === 'rabbits' ||
    clean === 'guinea pig' ||
    clean === 'guinea pigs' ||
    clean === 'cavy' ||
    clean === 'cavies'
  );
}

/**
 * Evaluates objective ARBA registration field readiness for a single animal node within a
 * 3-generation pedigree (without inventing breed-specific weight cutoffs or unverified SOP rules).
 */
export function evaluateAnimalArbaRegistration(
  animal: Animal,
  options: {
    isSubject: boolean;
    subjectBreed?: string;
    knownAncestorsIn3Gen?: number;
    speciesName?: string;
  }
): Omit<PedigreeNodeRegistrationStatus, 'slotKey' | 'generation'> {
  const effectiveSpecies = options.speciesName || animal.species;
  if (!isArbaRegistrationSpecies(effectiveSpecies)) {
    return {
      isApplicable: false,
      isBlocking: false,
      deficiencies: [],
      summaryText: '',
    };
  }

  // A marker left by a delete is not an incomplete record: its fields are gone on purpose, so the
  // readiness check says nothing about it and the pedigree draws no red slot for it.
  if (isDeletedAnimalStub(animal)) {
    return {
      isApplicable: false,
      isBlocking: false,
      deficiencies: [],
      summaryText: '',
    };
  }

  const isRabbit = (effectiveSpecies || '').trim().toLowerCase().startsWith('rabbit');
  const deficiencies: RegistrationDeficiency[] = [];

  if (!(animal.tattoo || '').trim()) {
    deficiencies.push({
      code: 'missing_tattoo',
      label: isRabbit ? 'Missing ear tattoo' : 'Missing ear tag / ID',
      shortLabel: isRabbit ? 'Tattoo' : 'Ear ID',
    });
  }

  if (!(animal.breed || '').trim()) {
    deficiencies.push({
      code: 'missing_breed',
      label: 'Missing breed',
      shortLabel: 'Breed',
    });
  }

  if (!(animal.variety || '').trim()) {
    deficiencies.push({
      code: 'missing_variety',
      label: 'Missing variety / color',
      shortLabel: 'Variety',
    });
  }

  if (!Number.isFinite(animal.weightGrams) || animal.weightGrams <= 0) {
    deficiencies.push({
      code: 'missing_weight',
      label: 'Missing weight',
      shortLabel: 'Weight',
    });
  }

  if (options.isSubject) {
    if (!(animal.birthDateIso || '').trim()) {
      deficiencies.push({
        code: 'missing_dob',
        label: 'Missing date of birth',
        shortLabel: 'DOB',
      });
    }
    if (animal.sex === 'Unknown') {
      deficiencies.push({
        code: 'unknown_sex',
        label: 'Unknown sex',
        shortLabel: 'Sex',
      });
    }
    if (
      typeof options.knownAncestorsIn3Gen === 'number' &&
      options.knownAncestorsIn3Gen < 14
    ) {
      const known = Math.max(0, Math.min(14, Math.round(options.knownAncestorsIn3Gen)));
      deficiencies.push({
        code: 'incomplete_3gen_lineage',
        label: `Incomplete 3-gen lineage (${known}/14 ancestors)`,
        shortLabel: `3-Gen ${known}/14`,
      });
    }
  } else if (options.subjectBreed && animal.breed) {
    const subjNorm = options.subjectBreed.trim().toLowerCase();
    const ancNorm = animal.breed.trim().toLowerCase();
    if (subjNorm && ancNorm && subjNorm !== ancNorm) {
      deficiencies.push({
        code: 'breed_mismatch',
        label: `Breed mismatch (${animal.breed.trim()} vs ${options.subjectBreed.trim()})`,
        shortLabel: 'Breed Mismatch',
      });
    }
  }

  const summaryText =
    deficiencies.length > 0
      ? `ARBA registration blocked: ${deficiencies.map((d) => d.label).join(', ')}`
      : '';

  return {
    isApplicable: true,
    isBlocking: deficiencies.length > 0,
    deficiencies,
    summaryText,
  };
}

/**
 * Analyzes an entire pedigree slot array for:
 * 1. Linebred convergence (ancestors appearing > 1x in generations >= 1) so unique ancestors can be dimmed.
 * 2. ARBA 3-generation registration readiness flags (Generations 0..3 only; Gen 4–6 excluded).
 */
export function analyzePedigreeTree(
  subject: Animal,
  slots: PedigreeSlot[],
  speciesName?: string
): PedigreeTreeAnalysis {
  const effectiveSpecies = speciesName || subject.species;
  const isArbaSpecies = isArbaRegistrationSpecies(effectiveSpecies);

  const convergentAnimalIds = new Set<string>();
  const convergentSlotKeys = new Set<string>();

  let subjectKnown3Gen = 0;

  for (const slot of slots) {
    const key = `${slot.generation}:${slot.slotIndex}`;
    if (slot.generation >= 1 && slot.generation <= 3 && slot.animal) {
      subjectKnown3Gen += 1;
    }
    if (slot.generation >= 1 && slot.animal && slot.occurrenceCount > 1) {
      convergentAnimalIds.add(slot.animal.id);
      convergentSlotKeys.add(key);
    }
  }

  const registrationBySlotKey = new Map<string, PedigreeNodeRegistrationStatus>();
  let blockingNodeCount = 0;
  let blockingAnimalNodeCount = 0;
  let missingAncestorSlotCount = 0;
  let subjectRegistration: PedigreeNodeRegistrationStatus | null = null;

  for (const slot of slots) {
    const slotKey = `${slot.generation}:${slot.slotIndex}`;

    if (!isArbaSpecies || slot.generation > 3) {
      registrationBySlotKey.set(slotKey, {
        slotKey,
        generation: slot.generation,
        isApplicable: false,
        isBlocking: false,
        deficiencies: [],
        summaryText: '',
      });
      continue;
    }

    if (slot.animal) {
      const evaluated = evaluateAnimalArbaRegistration(slot.animal, {
        isSubject: slot.generation === 0,
        subjectBreed: subject.breed,
        knownAncestorsIn3Gen: slot.generation === 0 ? subjectKnown3Gen : undefined,
        speciesName: effectiveSpecies,
      });
      const status: PedigreeNodeRegistrationStatus = {
        slotKey,
        generation: slot.generation,
        ...evaluated,
      };
      registrationBySlotKey.set(slotKey, status);
      if (slot.generation === 0) {
        subjectRegistration = status;
      }
      if (status.isBlocking) {
        blockingNodeCount += 1;
        blockingAnimalNodeCount += 1;
      }
    } else {
      const deficiency: RegistrationDeficiency = {
        code: 'missing_ancestor_slot',
        label: `Missing ${slot.roleLabel} (blocks 3-gen ARBA pedigree)`,
        shortLabel: 'Missing Ancestor',
      };
      const status: PedigreeNodeRegistrationStatus = {
        slotKey,
        generation: slot.generation,
        isApplicable: true,
        isBlocking: true,
        deficiencies: [deficiency],
        summaryText: deficiency.label,
      };
      registrationBySlotKey.set(slotKey, status);
      blockingNodeCount += 1;
      missingAncestorSlotCount += 1;
    }
  }

  return {
    isArbaSpecies,
    convergentAnimalIds,
    convergentSlotKeys,
    hasConvergentAncestors: convergentAnimalIds.size > 0,
    registrationBySlotKey,
    blockingNodeCount,
    blockingAnimalNodeCount,
    missingAncestorSlotCount,
    subjectRegistration,
    subjectKnown3Gen,
  };
}


// ---------------------------------------------------------------------------------------------
// Pedigree detective (T5-07b). Read-only: it reports what looks wrong with parent links and dates
// and never changes an animal. `isDeletedAnimalStub` keeps a delete marker out of the reports.

export type PedigreeFindingKind =
  | 'missing-sire'
  | 'missing-dam'
  | 'self-parent'
  | 'birth-before-parent'
  | 'duplicate-tattoo';

export interface PedigreeFinding {
  readonly kind: PedigreeFindingKind;
  /** The animal the finding is about. */
  readonly animalId: string;
  /** The other animals involved, if any, for a one-tap jump. */
  readonly involvedIds: readonly string[];
  /** One plain sentence the keeper can act on. */
  readonly sentence: string;
}

const PEDIGREE_FINDING_ORDER: Readonly<Record<PedigreeFindingKind, number>> = {
  'missing-sire': 0,
  'missing-dam': 1,
  'self-parent': 2,
  'birth-before-parent': 3,
  'duplicate-tattoo': 4,
};

function detectiveName(animal: Animal): string {
  const name = (animal.name ?? '').trim();
  const tattoo = (animal.tattoo ?? '').trim();
  if (name && tattoo) return `${name} (${tattoo})`;
  return name || tattoo || animal.id;
}

function detectiveDay(value: string | undefined): number | null {
  const text = (value ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const time = Date.parse(`${text}T00:00:00Z`);
  return Number.isFinite(time) ? time : null;
}

/**
 * Every pedigree finding in the herd, sorted so the same herd always produces the same list.
 * The input array and every animal in it are only read.
 */
export function findPedigreeFindings(animals: readonly Animal[]): readonly PedigreeFinding[] {
  const byId = new Map<string, Animal>();
  for (const animal of animals) {
    if (!isDeletedAnimalStub(animal)) byId.set(animal.id, animal);
  }

  const findings: PedigreeFinding[] = [];
  const tattooGroups = new Map<string, Animal[]>();

  for (const animal of animals) {
    if (isDeletedAnimalStub(animal)) continue;

    const sireId = (animal.sireId ?? '').trim();
    const damId = (animal.damId ?? '').trim();
    const birthDay = detectiveDay(animal.birthDateIso);

    const parentCases: ReadonlyArray<{
      readonly kind: PedigreeFindingKind;
      readonly missingKind: PedigreeFindingKind;
      readonly role: string;
      readonly parentId: string;
    }> = [
      { kind: 'self-parent', missingKind: 'missing-sire', role: 'sire', parentId: sireId },
      { kind: 'self-parent', missingKind: 'missing-dam', role: 'dam', parentId: damId },
    ];

    for (const parentCase of parentCases) {
      if (!parentCase.parentId) continue;
      if (parentCase.parentId === animal.id) {
        findings.push({
          kind: parentCase.kind,
          animalId: animal.id,
          involvedIds: [animal.id],
          sentence: `${detectiveName(animal)} is listed as its own ${parentCase.role}. Pick the real ${parentCase.role}.`,
        });
        continue;
      }
      const parent = byId.get(parentCase.parentId);
      if (!parent) {
        findings.push({
          kind: parentCase.missingKind,
          animalId: animal.id,
          involvedIds: [parentCase.parentId],
          sentence: `${detectiveName(animal)} points to a ${parentCase.role} that is not in the herd any more.`,
        });
        continue;
      }
      const parentBirth = detectiveDay(parent.birthDateIso);
      if (birthDay !== null && parentBirth !== null && birthDay < parentBirth) {
        findings.push({
          kind: 'birth-before-parent',
          animalId: animal.id,
          involvedIds: [parent.id],
          sentence: `${detectiveName(animal)} was born before its ${parentCase.role} ${detectiveName(parent)}. Check both birth dates.`,
        });
      }
    }

    const tattoo = (animal.tattoo ?? '').trim().toLowerCase();
    if (tattoo) {
      const key = `${(animal.species ?? '').trim().toLowerCase()}|${tattoo}`;
      const group = tattooGroups.get(key);
      if (group) group.push(animal);
      else tattooGroups.set(key, [animal]);
    }
  }

  for (const group of tattooGroups.values()) {
    if (group.length < 2) continue;
    const names = group.map((animal) => detectiveName(animal)).join(', ');
    for (const animal of group) {
      const others = group.filter((other) => other.id !== animal.id).map((other) => other.id);
      findings.push({
        kind: 'duplicate-tattoo',
        animalId: animal.id,
        involvedIds: others,
        sentence: `More than one ${(animal.species || 'animal').toLowerCase()} carries the tattoo number ${animal.tattoo.trim()}: ${names}.`,
      });
    }
  }

  findings.sort((left, right) => {
    const kindDelta = PEDIGREE_FINDING_ORDER[left.kind] - PEDIGREE_FINDING_ORDER[right.kind];
    if (kindDelta !== 0) return kindDelta;
    return left.animalId.localeCompare(right.animalId);
  });

  return Object.freeze(findings.map((finding) => Object.freeze(finding)));
}

/** Plain sentences for a review list, in the same order as the findings. */
export function describePedigreeFindings(
  findings: readonly PedigreeFinding[]
): readonly string[] {
  return findings.map((finding) => finding.sentence);
}
