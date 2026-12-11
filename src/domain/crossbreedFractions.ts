/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shows how much of an animal is one breed and how much is another, so a
 * breeder can see when a cross has been bred far enough back to count as the breed again.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Crossbreed fraction and pedigree-window maths (`src/domain/crossbreedFractions.ts`).
 *
 * PURE TypeScript, zero DOM and zero storage. It never imports the hidden genetics module: a
 * crossbreed split is pedigree bookkeeping, not a genotype question.
 *
 * The ARBA rule this encodes: an animal is registered as its breed once the outcross ancestor has
 * fallen off the three-generation pedigree. The owner confirmed 2026-12-11 that ARBA does not track
 * percentages itself — the app shows them only while the ancestor is still on the pedigree, and
 * only the *highest* share matters, because that is the breed the offspring is listed as.
 */

import { Animal, resolveCrossbreedSettings, type SpeciesProfile } from './models';

/** Generations of pedigree the outcross ancestor must clear before the animal is pure again. */
export const PEDIGREE_WINDOW_DEPTH = 3;

/** One breed's slice of an animal, as a share of the whole (0..1). */
export interface CrossbreedPart {
  breed: string;
  share: number;
  /** Human label such as `3/4`. */
  label: string;
}

export interface CrossbreedSummary {
  /** The breed carrying the highest share — the breed the animal is listed as. */
  registerAsBreed: string;
  /** Share of that breed, 0..1. */
  breedShare: number;
  /** Share that is not that breed, 0..1. */
  outcrossShare: number;
  /** Outcross share as `1/8`, `1/4`, `1/2` … or `''` when the animal is not a cross. */
  outcrossFraction: string;
  /** The largest breed that is not the registered breed, or `''`. */
  outcrossBreed: string;
  /** Every breed in the window, highest share first. */
  parts: CrossbreedPart[];
  /** True when more than one breed appears inside the pedigree window. */
  isCross: boolean;
  /**
   * True while the outcross ancestor is still inside the three-generation pedigree, so the animal
   * is still named as a cross. False means the ancestor has left the pedigree.
   */
  isInPedigreeWindow: boolean;
}

/** The only pedigree fields the fraction maths needs, so a draft animal can be measured too. */
export interface CrossbreedNode {
  id: string;
  breed: string;
  sireId?: string;
  damId?: string;
}

const EMPTY_SHARES: ReadonlyMap<string, number> = new Map();

function breedKey(breed: string): string {
  return (breed || '').trim().toLowerCase();
}

/** `key` -> the first spelling of that breed seen in the herd, so labels keep the user's casing. */
function breedDisplayNames(animals: CrossbreedNode[]): Map<string, string> {
  const names = new Map<string, string>();
  for (const animal of animals) {
    const key = breedKey(animal.breed);
    if (!key || names.has(key)) continue;
    names.set(key, (animal.breed || '').trim() || key);
  }
  return names;
}

/**
 * Shares of every breed in an animal's whole known pedigree. A parentless animal contributes its own
 * breed text; a missing parent is treated as the animal's own breed, so an unknown half never
 * invents an outcross. The walk is cycle-guarded, so a corrupt pedigree cannot hang the app.
 */
function sharesWithin(
  animalId: string,
  byId: Map<string, CrossbreedNode>,
  memo: Map<string, Map<string, number>>,
  visiting: Set<string>
): Map<string, number> {
  if (!animalId) return new Map();
  const cached = memo.get(animalId);
  if (cached) return cached;
  if (visiting.has(animalId)) return new Map();

  const animal = byId.get(animalId);
  if (!animal) {
    memo.set(animalId, new Map());
    return new Map();
  }

  const ownKey = breedKey(animal.breed) || 'unknown';
  if (!animal.sireId && !animal.damId) {
    const leaf = new Map([[ownKey, 1]]);
    memo.set(animalId, leaf);
    return leaf;
  }

  visiting.add(animalId);
  const sireShares = animal.sireId ? sharesWithin(animal.sireId, byId, memo, visiting) : EMPTY_SHARES;
  const damShares = animal.damId ? sharesWithin(animal.damId, byId, memo, visiting) : EMPTY_SHARES;
  visiting.delete(animalId);

  const result = new Map<string, number>();
  const addHalf = (shares: ReadonlyMap<string, number>) => {
    if (shares.size === 0) {
      result.set(ownKey, (result.get(ownKey) || 0) + 0.5);
      return;
    }
    for (const [breed, share] of shares) {
      result.set(breed, (result.get(breed) || 0) + share * 0.5);
    }
  };
  addHalf(sireShares);
  addHalf(damShares);

  memo.set(animalId, result);
  return result;
}

function greatestCommonDivisor(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x || 1;
}

/** Renders a 0..1 share as the smallest simple fraction, e.g. `0.125` -> `1/8`, `0.0625` -> `1/16`. */
export function shareToFractionLabel(share: number): string {
  if (!Number.isFinite(share) || share <= 0) return '';
  const steps = Math.round(share * 16);
  if (steps <= 0 || steps >= 16) return '';
  const divisor = greatestCommonDivisor(steps, 16);
  return `${steps / divisor}/${16 / divisor}`;
}

/**
 * The breed split for one animal across the pedigree window.
 * `animals` is the whole herd; a parent outside it counts as unknown.
 */
export function describeCrossbreed(
  animal: Animal,
  animals: Animal[],
  depth: number = PEDIGREE_WINDOW_DEPTH
): CrossbreedSummary {
  return describeCrossbreedNode(animal, animals, depth);
}

/**
 * The same split for any pedigree node, including an unsaved draft animal that the editor is still
 * filling in. `nodes` must contain the draft itself.
 */
export function describeCrossbreedNode(
  animal: CrossbreedNode,
  nodes: CrossbreedNode[],
  depth: number = PEDIGREE_WINDOW_DEPTH
): CrossbreedSummary {
  const byId = new Map<string, CrossbreedNode>();
  for (const item of nodes) byId.set(item.id, item);
  const animals: CrossbreedNode[] = nodes;

  const shares = sharesWithin(animal.id, byId, new Map(), new Set());
  const ownKey = breedKey(animal.breed) || 'unknown';
  const entries = Array.from(shares.entries()).sort((a, b) => b[1] - a[1]);

  if (entries.length === 0) {
    return {
      registerAsBreed: (animal.breed || '').trim(),
      breedShare: 1,
      outcrossShare: 0,
      outcrossFraction: '',
      outcrossBreed: '',
      parts: [],
      isCross: false,
      isInPedigreeWindow: false,
    };
  }

  const [topKey, topShareRaw] = entries[0];
  const topShare = Math.min(1, Math.max(0, topShareRaw));
  const outcrossShare = Math.max(0, 1 - topShare);
  const names = breedDisplayNames(animals);
  const display = (key: string) => names.get(key) || (key === ownKey ? (animal.breed || '').trim() : key);
  const parts: CrossbreedPart[] = entries.map(([breed, share]) => ({
    breed: display(breed),
    share,
    label: shareToFractionLabel(share),
  }));

  // An outcross ancestor sits on the last generation of the window at 1/2**depth. A smaller share
  // means the ancestor has left the pedigree, so the animal is registered as its breed again and
  // the fraction is no longer shown.
  const windowFloor = 1 / Math.pow(2, depth);
  const inWindow = outcrossShare >= windowFloor - 1e-9;
  const outcrossEntry = entries.find(([breed]) => breed !== topKey);
  return {
    registerAsBreed: display(topKey),
    breedShare: topShare,
    outcrossShare,
    outcrossFraction: inWindow ? shareToFractionLabel(outcrossShare) : '',
    outcrossBreed: inWindow && outcrossEntry ? display(outcrossEntry[0]) : '',
    parts,
    isCross: inWindow,
    isInPedigreeWindow: inWindow,
  };
}

/** `New Zealand 3/4 · Rex 1/4`, or `''` when the animal is not a cross inside the window. */
export function formatCrossbreedSummary(summary: CrossbreedSummary): string {
  if (!summary.isCross || summary.parts.length < 2) return '';
  return summary.parts.map((part) => `${part.breed} ${part.label || '1'}`).join(' · ');
}

/**
 * True when the animal's outcross ancestor has left the three-generation pedigree, so it registers
 * as its breed and the cross name is dropped.
 */
export function isOutsidePedigreeWindow(
  animal: Animal,
  animals: Animal[],
  depth: number = PEDIGREE_WINDOW_DEPTH
): boolean {
  return !describeCrossbreed(animal, animals, depth).isInPedigreeWindow;
}

export interface CrossbreedPairCheck {
  allowed: boolean;
  /** Plain sentence for the editor; always safe to show. */
  reason: string;
  registerAsBreed: string;
  outcrossFraction: string;
  isCross: boolean;
}

/**
 * Checks a sire + dam pair against the crossbreed rule.
 *
 * Allowed when every partial parent carries its highest share of the breed the offspring will be
 * listed as, and the two parents do not bring different outcross lines. Both parents may be 1/8 of
 * the same line: the ancestor then still sits on the third generation for the offspring.
 */
export function evaluateCrossbreedPair(params: {
  animals: Animal[];
  subjectBreed: string;
  sireId?: string;
  damId?: string;
  depth?: number;
}): CrossbreedPairCheck {
  const depth = params.depth ?? PEDIGREE_WINDOW_DEPTH;
  const byId = new Map<string, Animal>();
  for (const animal of params.animals) byId.set(animal.id, animal);

  const subjectBreed = (params.subjectBreed || '').trim();
  const subjectKey = breedKey(subjectBreed);
  const sire = params.sireId ? byId.get(params.sireId) : undefined;
  const dam = params.damId ? byId.get(params.damId) : undefined;

  if (!sire && !dam) {
    return {
      allowed: true,
      reason: 'No parents picked yet.',
      registerAsBreed: subjectBreed,
      outcrossFraction: '',
      isCross: false,
    };
  }

  const sireShare = sire ? describeCrossbreed(sire, params.animals, depth) : null;
  const damShare = dam ? describeCrossbreed(dam, params.animals, depth) : null;

  for (const parent of [
    { label: 'Sire', summary: sireShare },
    { label: 'Dam', summary: damShare },
  ]) {
    if (!parent.summary || !parent.summary.isCross) continue;
    const parentTopKey = breedKey(parent.summary.registerAsBreed);
    if (subjectKey && parentTopKey && parentTopKey !== subjectKey) {
      return {
        allowed: false,
        reason: `${parent.label} carries more ${parent.summary.registerAsBreed} than ${subjectBreed}. The offspring would be listed as ${parent.summary.registerAsBreed}, not ${subjectBreed}.`,
        registerAsBreed: parent.summary.registerAsBreed,
        outcrossFraction: parent.summary.outcrossFraction,
        isCross: true,
      };
    }
  }

  const sireOutcross = sireShare?.outcrossShare ?? 0;
  const damOutcross = damShare?.outcrossShare ?? 0;
  const offspringOutcross = (sireOutcross + damOutcross) / 2;
  const sireOutcrossBreed = sireShare?.outcrossBreed ?? '';
  const damOutcrossBreed = damShare?.outcrossBreed ?? '';
  const registerAsBreed =
    (sireShare && sireShare.breedShare >= (damShare?.breedShare ?? 0)
      ? sireShare.registerAsBreed
      : damShare?.registerAsBreed) ?? subjectBreed;
  const outcrossFraction = shareToFractionLabel(offspringOutcross);

  if (sireOutcrossBreed && damOutcrossBreed && sireOutcrossBreed !== damOutcrossBreed) {
    return {
      allowed: false,
      reason: `The parents bring two different outside breeds (${sireOutcrossBreed} and ${damOutcrossBreed}). Keep one line so the offspring has one breed to be listed as.`,
      registerAsBreed,
      outcrossFraction,
      isCross: true,
    };
  }

  if (offspringOutcross <= 0) {
    return {
      allowed: true,
      reason: `Both parents are ${registerAsBreed || 'the same breed'}, so the offspring is not a cross.`,
      registerAsBreed,
      outcrossFraction: '',
      isCross: false,
    };
  }

  const windowFloor = 1 / Math.pow(2, depth);
  if (offspringOutcross < windowFloor - 1e-9) {
    return {
      allowed: true,
      reason: `The outside ancestor has left the three-generation pedigree, so the offspring registers as ${registerAsBreed}.`,
      registerAsBreed,
      outcrossFraction: '',
      isCross: false,
    };
  }

  if (outcrossFraction === '1/8') {
    return {
      allowed: true,
      reason: `The outside ancestor starts on the third generation, so the offspring is still named as a cross (${outcrossFraction}). It can be bred on as ${registerAsBreed}.`,
      registerAsBreed,
      outcrossFraction,
      isCross: true,
    };
  }

  return {
    allowed: true,
    reason: `The outside ancestor is inside the pedigree (${outcrossFraction || 'partial'}), so the offspring is named as a cross.`,
    registerAsBreed,
    outcrossFraction,
    isCross: true,
  };
}

/**
 * The breed name an animal is listed under, with the species' crossbreed naming applied: the mutt
 * breed, or `<A> x <B>`, while the outcross ancestor still sits inside the pedigree window, and the
 * animal's own breed text otherwise.
 */
export function resolveCrossbreedBreedName(
  animal: Animal,
  animals: Animal[],
  profile: SpeciesProfile | null | undefined
): string {
  const ownBreed = (animal.breed || '').trim();
  const settings = resolveCrossbreedSettings(profile);
  const summary = describeCrossbreed(animal, animals, settings.pedigreeDepth);
  if (!summary.isCross) return ownBreed;
  return (
    crossbreedAnimalName({
      breed: summary.registerAsBreed,
      otherBreed: summary.outcrossBreed,
      naming: settings.naming,
      muttBreed: settings.muttBreed,
    }) || ownBreed
  );
}

/** `New Zealand x Rex`, or the species' mutt type when the species uses mutt naming. */
export function crossbreedAnimalName(params: {
  breed: string;
  otherBreed: string;
  naming: 'cross-name' | 'mutt-type';
  muttBreed: string;
}): string {
  const first = (params.breed || '').trim();
  const second = (params.otherBreed || '').trim();
  if (params.naming === 'mutt-type') {
    const mutt = (params.muttBreed || '').trim();
    return mutt || 'Mutt';
  }
  if (!first) return second;
  if (!second) return first;
  return `${first} x ${second}`;
}
