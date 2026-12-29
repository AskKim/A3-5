/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Clears impossible parent links in an import preview and returns plain warnings.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Sanitizes imported pedigree links for sex, age and future-birth disagreements without refusing the record.
 */

import { Animal, localDayIso, nowIsoUtc } from '../../models';
/**
 * Pedigree sanity for an import preview: impossible links are cleared here,
 * where the keeper can read why, instead of silently at apply time. Sex,
 * age and future-birth disagreements are warnings only — the file may hold a
 * typo the keeper can fix, and the record itself is not refused.
 */
export function sanitizeImportedPedigreeLinks(
  animals: Animal[],
  knownAnimals: readonly Animal[] = []
): string[] {
  const warnings: string[] = [];
  const byId = new Map<string, Animal>();
  for (const a of knownAnimals) byId.set(a.id, a);
  for (const a of animals) byId.set(a.id, a);
  const label = (a: Animal) => a.name || a.tattoo || a.id;
  const reaches = (fromId: string, targetId: string): boolean => {
    const seen = new Set<string>();
    const stack = [fromId];
    while (stack.length > 0) {
      const id = stack.pop() as string;
      if (id === targetId) return true;
      if (seen.has(id)) continue;
      seen.add(id);
      const node = byId.get(id);
      if (node?.sireId) stack.push(node.sireId);
      if (node?.damId) stack.push(node.damId);
    }
    return false;
  };
  const today = localDayIso(nowIsoUtc());
  for (const animal of animals) {
    if (animal.sireId && animal.sireId === animal.damId) {
      warnings.push(
        `${label(animal)}: same animal as sire and dam; dam link left blank.`
      );
      animal.damId = '';
    }
    for (const role of ['sireId', 'damId'] as const) {
      const parentId = animal[role];
      if (!parentId) continue;
      if (parentId === animal.id) {
        warnings.push(`${label(animal)}: names itself as a parent; link left blank.`);
        animal[role] = '';
        continue;
      }
      if (reaches(parentId, animal.id)) {
        warnings.push(
          `${label(animal)}: pedigree cycle; ${role === 'sireId' ? 'sire' : 'dam'} link left blank.`
        );
        animal[role] = '';
        continue;
      }
      const parent = byId.get(parentId);
      if (!parent) continue;
      const wantSex = role === 'sireId' ? 'Male' : 'Female';
      if (parent.sex !== 'Unknown' && parent.sex !== wantSex) {
        warnings.push(
          `${label(parent)} is ${parent.sex} but named ${role === 'sireId' ? 'sire' : 'dam'} of ${label(animal)}.`
        );
      }
      if (animal.birthDateIso && parent.birthDateIso && parent.birthDateIso >= animal.birthDateIso) {
        warnings.push(
          `"${label(animal)}" (born ${animal.birthDateIso}) is born before its ${role === 'sireId' ? 'sire' : 'dam'} "${label(parent)}" (born ${parent.birthDateIso}). One of the two birth dates is wrong.`
        );
      }
    }
    if (animal.birthDateIso && animal.birthDateIso > today) {
      warnings.push(`${label(animal)}: future birth date ${animal.birthDateIso}.`);
    }
    if (!Number.isFinite(animal.weightGrams) || animal.weightGrams > 5_000_000) {
      warnings.push(`${label(animal)}: impossible weight left at 0.`);
      animal.weightGrams = 0;
    }
    if (!Number.isFinite(animal.legsCount) || animal.legsCount < 0 || animal.legsCount > 999) {
      animal.legsCount = 0;
    }
  }
  return warnings;
}
