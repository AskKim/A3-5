/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finds orphaned photos and records whose links point at missing animals.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Collects record integrity issues across snapshot collections.
 */

import {
  Animal,
  AnimalPhoto,
  WorkspaceSnapshot,
  isAnimalArchived,
} from '../models';
import {
  HealthIssue,
  isPlainObject,
  asArray,
  safeStr,
} from './shared';

export function collectRecordIntegrityIssues(
  snapshot: WorkspaceSnapshot,
  rawAnimals: Animal[],
  allById: Map<string, Animal>,
  issues: HealthIssue[]
): void {
  const bornOn = (value: unknown): string => {
    const text = safeStr(value).trim();
    return /^\d{4}-\d{2}-\d{2}/.test(text) && text >= '1800-01-01' ? text.slice(0, 10) : '';
  };
  const animalLabel = (animal: Animal | undefined, fallback: string): string =>
    safeStr(animal && animal.name).trim() || safeStr(animal && animal.tattoo).trim() || fallback;
  // 3c. A pairing with no parent, an open pairing whose parent was archived, a kindling before its
  // dam was born, and a care log dated before its animal was born. Reported only: rows stay as written.
  let noParent = 0;
  let archivedParent = 0;
  let kindlingBeforeDam = 0;
  const kindlingBeforeDamExamples: string[] = [];
  for (const b of asArray(snapshot.breedings)) {
    if (!isPlainObject(b)) continue;
    const sire = allById.get(safeStr(b.sireId));
    const dam = allById.get(safeStr(b.damId));
    // A finished pairing keeps its history when a parent is later archived.
    if (!sire || !dam) noParent++;
    else if (
      ['Born', 'Weaned', 'Missed'].indexOf(safeStr(b.status)) < 0 &&
      (isAnimalArchived(sire) || isAnimalArchived(dam))
    )
      archivedParent++;
    const damBorn = bornOn(dam && dam.birthDateIso);
    const kindled = bornOn(b.actualBirthDateIso);
    if (damBorn && kindled && kindled < damBorn) {
      kindlingBeforeDam++;
      kindlingBeforeDamExamples.push(
        `Kindling ${kindled} for dam ${animalLabel(dam, 'Unnamed dam')} (born ${damBorn}).`
      );
    }
  }
  let earlyLog = 0;
  const earlyLogExamples: string[] = [];
  for (const l of asArray(snapshot.careLogs)) {
    if (!isPlainObject(l)) continue;
    const animal = allById.get(safeStr(l.animalId));
    const born = bornOn(animal && animal.birthDateIso);
    const on = bornOn(l.dateIso);
    if (born && on && on < born) {
      earlyLog++;
      const type = safeStr(l.type).trim();
      const label = type === 'Weight Check' ? 'Weigh-in' : type || 'Care Log';
      const species = safeStr(animal && animal.species).trim() || 'animal';
      earlyLogExamples.push(
        `${label} ${on} for ${animalLabel(animal, 'Unnamed animal')} (${species} born ${born}).`
      );
    }
  }
  if (noParent > 0)
    issues.push({
      code: 'BREEDING_MISSING_PARENT',
      severity: 'warn',
      autoRepairable: false,
      count: noParent,
      title: `${noParent} breeding record(s) with no sire or no dam`,
      detail: 'Kept so the pairing history survives. Pick both parents, or mark the pairing Missed.',
    });
  if (archivedParent > 0)
    issues.push({
      code: 'BREEDING_PARENT_ARCHIVED',
      severity: 'warn',
      autoRepairable: false,
      count: archivedParent,
      title: `${archivedParent} open breeding(s) whose sire or dam is archived`,
      detail: 'An archived parent has left the herd. Pair an active animal, or mark the pairing Missed.',
    });
  if (earlyLog > 0)
    issues.push({
      code: 'CARE_LOG_BEFORE_BIRTH',
      severity: 'warn',
      autoRepairable: false,
      count: earlyLog,
      title: `${earlyLog} care log(s) dated before the animal was born`,
      detail: 'Kept because the note may still be right. Correct the date on the animal profile.',
      examples: earlyLogExamples,
    });
  if (kindlingBeforeDam > 0)
    issues.push({
      code: 'KINDLING_BEFORE_DAM_BIRTH',
      severity: 'warn',
      autoRepairable: false,
      count: kindlingBeforeDam,
      title: `${kindlingBeforeDam} kindling(s) before the dam birth`,
      detail: 'Kept as written; one date is wrong.',
      examples: kindlingBeforeDamExamples,
    });

  // 4. Photos primary flag & orphaned photos
  const photosByAnimal = new Map<string, AnimalPhoto[]>();
  let orphanedPhotoCount = 0;
  for (const photo of asArray(snapshot.animalPhotos)) {
    if (!isPlainObject(photo)) continue;
    if (!allById.has(photo.animalId)) {
      orphanedPhotoCount++;
      continue;
    }
    const list = photosByAnimal.get(photo.animalId) || [];
    list.push(photo);
    photosByAnimal.set(photo.animalId, list);
  }

  let primaryMismatchAnimals = 0;
  for (const list of photosByAnimal.values()) {
    const primaryCount = list.filter((p) => p.isPrimary).length;
    if (list.length > 0 && primaryCount !== 1) {
      primaryMismatchAnimals++;
    }
  }
  if (primaryMismatchAnimals > 0) {
    issues.push({
      code: 'PHOTO_PRIMARY_MISMATCH',
      severity: 'warn',
      autoRepairable: true,
      count: primaryMismatchAnimals,
      title: `${primaryMismatchAnimals} animal gallery/galleries missing a single Cover Photo`,
      detail: 'Assigns a deterministic primary photo so herd thumbnails and pedigrees display cleanly.',
    });
  }
  if (orphanedPhotoCount > 0) {
    issues.push({
      code: 'ORPHANED_PHOTO',
      severity: 'warn',
      autoRepairable: false,
      count: orphanedPhotoCount,
      title: `${orphanedPhotoCount} photo(s) whose parent animal record no longer exists`,
      detail: 'Kept untouched to guarantee zero data loss; download a Complete Backup (.ZIP) if you want raw files.',
    });
  }

  // 4b. Rows the keeper wrote on a sample animal: the sample row is gone, the keeper's record is not.
  let orphanedCareLogs = 0;
  for (const l of asArray(snapshot.careLogs)) {
    if (!isPlainObject(l)) continue;
    if (!allById.has(safeStr(l.animalId))) orphanedCareLogs++;
  }
  let orphanedWoolHarvests = 0;
  for (const wh of asArray(snapshot.woolHarvests)) {
    if (!isPlainObject(wh)) continue;
    if (!allById.has(safeStr(wh.animalId))) orphanedWoolHarvests++;
  }
  // 4c. A parent born after its own kit means one of the two dates was typed the wrong way round.
  const parentBirth = (id: string): string => bornOn(allById.get(id)?.birthDateIso);
  let parentBornAfterChild = 0;
  const parentBornAfterChildExamples: string[] = [];
  for (const animal of rawAnimals) {
    const born = bornOn(animal.birthDateIso);
    if (!born) continue;
    const damId = safeStr(animal.damId);
    const sireId = safeStr(animal.sireId);
    const damBorn = parentBirth(damId);
    const sireBorn = parentBirth(sireId);
    const later: string[] = [];
    if (damBorn && damBorn > born)
      later.push(`Dam ${animalLabel(allById.get(damId), 'Unnamed dam')} born ${damBorn}`);
    if (sireBorn && sireBorn > born)
      later.push(`Sire ${animalLabel(allById.get(sireId), 'Unnamed sire')} born ${sireBorn}`);
    if (later.length > 0) {
      parentBornAfterChild++;
      parentBornAfterChildExamples.push(
        `Kit ${animalLabel(animal, 'Unnamed animal')} born ${born} before its ${later.join(' and ')}.`
      );
    }
  }
  if (parentBornAfterChild > 0) {
    issues.push({
      code: 'PARENT_BORN_AFTER_CHILD',
      severity: 'warn',
      autoRepairable: false,
      count: parentBornAfterChild,
      title: `${parentBornAfterChild} animal(s) born before a parent was born`,
      detail: 'Kept as written. One of the two birth dates is wrong.',
      examples: parentBornAfterChildExamples,
    });
  }

  if (orphanedCareLogs > 0) {
    issues.push({
      code: 'ORPHANED_CARE_LOG',
      severity: 'warn',
      autoRepairable: false,
      count: orphanedCareLogs,
      title: `${orphanedCareLogs} care log(s) whose animal record no longer exists`,
      detail: 'Kept untouched to guarantee zero data loss. The sample animal\u2019s name is in the note.',
    });
  }
  if (orphanedWoolHarvests > 0) {
    issues.push({
      code: 'ORPHANED_WOOL_HARVEST',
      severity: 'warn',
      autoRepairable: false,
      count: orphanedWoolHarvests,
      title: `${orphanedWoolHarvests} wool harvest(s) whose animal record no longer exists`,
      detail: 'Kept untouched to guarantee zero data loss. The sample animal\u2019s name is in the note.',
    });
  }
}
