/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The roster, housing-label and missing-ID reports: who is in the herd and what is still unmarked.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted from `reportGenerators.ts` unchanged: the report body builders for this family, moved
 * with the same column keys, row order, rounding, labels, empty messages and summary metrics.
 * Each builder still takes the same `ReportContext` and `ReportBodyHelpers` and returns the same
 * `ReportBody`, so `buildReportBody`'s one-line-per-case dispatch is untouched.
 */
import { ReportRow } from '../reportTypes';
import { formatReadableDate, formatSexForSpecies, formatWeight, isAnimalActive, isAnimalArchived, isAnimalCullPending, isAnimalNonAdult, normalizeOwnershipType, type Animal } from '../../models';
import { formatAnimalRef, formatStageLabel } from '../reportHelpers';
import { formatGrandChampionNumber } from '../../grandChampionLabel';
import type { ReportBody, ReportBodyHelpers, ReportContext } from '../reportContext';

/**
 * The Herd screen's `Active hides …` sentence, repeated here so the roster header names what the
 * active-only roster leaves out in the same words. It stays out of `models/helpers.ts`: that module
 * is in the boot closure, and the 343 B it added put the dev preview 1 KiB over its boot budget.
 */
function describeAnimalsHiddenFromActive(
  animals: ReadonlyArray<
    Partial<Pick<Animal, 'archived' | 'status' | 'culled' | 'cullKind'>>
  >
): string {
  let retired = 0;
  let archivedOnly = 0;
  let cullPending = 0;
  let sold = 0;
  let deceased = 0;
  for (const a of animals) {
    if (isAnimalArchived(a)) {
      if (a.status === 'Retired') retired++;
      else if (a.status === 'Sold') sold++;
      else if (a.status === 'Deceased') deceased++;
      else archivedOnly++;
    } else if (isAnimalCullPending(a)) {
      cullPending++;
    }
  }
  const parts = [
    retired ? `${retired} retired` : '',
    archivedOnly ? `${archivedOnly} archived` : '',
    cullPending ? `${cullPending} cull-pending` : '',
    sold ? `${sold} sold` : '',
    deceased ? `${deceased} deceased` : '',
  ].filter(Boolean);
  return parts.length > 0 ? `Active hides ${parts.join(', ')}.` : '';
}

export function rosterReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, referenceDateIso, weightUnit, idShortLabel, speciesAnimals } = ctx;
  const { matchesFilter } = helpers;
  const roster = speciesAnimals
    .filter((a) => isAnimalActive(a) && matchesFilter(a))
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));

  const adultCount = roster.filter(
    (a) => !isAnimalNonAdult(a, speciesProfile, referenceDateIso)
  ).length;
  const nonAdultCount = roster.length - adultCount;
  // The roster lists the working herd only. Name that scope and what it hides in the Herd
  // screen's own words, so `Filter: All` cannot read as every animal in the species.
  const activeCount = speciesAnimals.filter((a) => isAnimalActive(a)).length;
  const hiddenFromActive = describeAnimalsHiddenFromActive(speciesAnimals);
  const scopeNote = [`Active (${activeCount})`, hiddenFromActive].filter(Boolean).join(' · ');

  const rows: ReportRow[] = roster.map((a) => {
    const flags: string[] = [];
    if (a.culled) flags.push('Flagged for Cull');
    if (a.needsAttention) flags.push('Needs Attention');
    return {
      id: a.id,
      animalId: a.id,
      highlightTone: a.culled ? 'warning' : 'normal',
      cells: {
        idTag: a.tattoo || 'Unmarked',
        name: a.name,
        sex: formatSexForSpecies(a.sex, speciesProfile),
        stage: formatStageLabel(a, speciesProfile, referenceDateIso),
        breed: a.breed || '—',
        variety: a.variety || '—',
        dob: formatReadableDate(a.birthDateIso),
        weight: formatWeight(a.weightGrams, weightUnit),
        ownership: normalizeOwnershipType(a.ownershipType, 'Owned'),
        housing: a.cageLocation || 'Unassigned',
        regNo: a.registrationNumber || '—',
        status: a.status,
        flags: flags.length > 0 ? flags.join(', ') : '—',
      },
    };
  });

  return {
    columns: [
      { key: 'idTag', label: idShortLabel },
      { key: 'name', label: 'Name' },
      { key: 'sex', label: 'Sex' },
      { key: 'stage', label: 'Stage' },
      { key: 'breed', label: 'Breed' },
      { key: 'variety', label: 'Variety' },
      { key: 'dob', label: 'DOB' },
      { key: 'weight', label: 'Weight', align: 'right' },
      { key: 'ownership', label: 'Ownership' },
      { key: 'housing', label: 'Housing' },
      { key: 'regNo', label: 'Reg #' },
      { key: 'status', label: 'Status' },
      { key: 'flags', label: 'Flags' },
    ],
    rows,
    summaryMetrics: [
      { label: `Active ${speciesProfile.name}`, value: String(rows.length) },
      { label: 'Adults', value: String(adultCount) },
      { label: 'Non-Adults', value: String(nonAdultCount) },
    ],
    scopeNote,
  };
}

export function labelReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, weightUnit, idShortLabel, speciesAnimals, animalById } = ctx;
  const { matchesFilter } = helpers;
  const labeled = speciesAnimals
    .filter((a) => isAnimalActive(a) && matchesFilter(a))
    .sort((a, b) => {
      const cageCmp = (a.cageLocation || 'zzz').localeCompare(b.cageLocation || 'zzz');
      if (cageCmp !== 0) return cageCmp;
      const tagCmp = (a.tattoo || '').localeCompare(b.tattoo || '');
      if (tagCmp !== 0) return tagCmp;
      return (a.name || '').localeCompare(b.name || '');
    });

  const rows: ReportRow[] = labeled.map((a) => {
    const sire = a.sireId ? animalById.get(a.sireId) : undefined;
    const dam = a.damId ? animalById.get(a.damId) : undefined;
    return {
      id: a.id,
      animalId: a.id,
      cells: {
        housing: a.cageLocation || 'Unassigned',
        idTag: a.tattoo || 'Unmarked',
        name: a.name,
        sex: formatSexForSpecies(a.sex, speciesProfile),
        breedVariety: [a.breed, a.variety].filter(Boolean).join(' · ') || '—',
        dob: formatReadableDate(a.birthDateIso),
        weight: formatWeight(a.weightGrams, weightUnit),
        sire: formatAnimalRef(sire),
        dam: formatAnimalRef(dam),
        regNo: a.registrationNumber || '—',
        gcNo: formatGrandChampionNumber(a.grandChampionNumber) || '—',
      },
    };
  });

  const assignedHousingCount = labeled.filter((a) => Boolean(a.cageLocation?.trim())).length;

  return {
    columns: [
      { key: 'housing', label: 'Housing / Cage' },
      { key: 'idTag', label: idShortLabel },
      { key: 'name', label: 'Name' },
      { key: 'sex', label: 'Sex' },
      { key: 'breedVariety', label: 'Breed & Variety' },
      { key: 'dob', label: 'DOB' },
      { key: 'weight', label: 'Weight', align: 'right' },
      { key: 'sire', label: 'Sire' },
      { key: 'dam', label: 'Dam' },
      { key: 'regNo', label: 'Reg #' },
      { key: 'gcNo', label: 'GC #' },
    ],
    rows,
    summaryMetrics: [
      { label: 'Total Labels', value: String(rows.length) },
      { label: 'With Housing Assigned', value: String(assignedHousingCount) },
    ],
  };
}

export function unmarkedReport(ctx: ReportContext, helpers: ReportBodyHelpers): ReportBody {
  const { speciesProfile, filter, referenceDateIso, idShortLabel, speciesAnimals, animalById } = ctx;
  const { matchesFilter } = helpers;
  const unmarked = speciesAnimals
    .filter((a) => {
      if (!isAnimalActive(a) || !matchesFilter(a)) return false;
      const missingPrimary = !(a.tattoo || '').trim();
      const missingReg = !(a.registrationNumber || '').trim();
      return missingPrimary || missingReg;
    })
    .sort((a, b) => {
      const missA = !(a.tattoo || '').trim() ? 0 : 1;
      const missB = !(b.tattoo || '').trim() ? 0 : 1;
      if (missA !== missB) return missA - missB;
      return (a.birthDateIso || '').localeCompare(b.birthDateIso || '');
    });

  let missingPrimaryCount = 0;
  let missingRegCount = 0;

  const rows: ReportRow[] = unmarked.map((a) => {
    const noPrimary = !(a.tattoo || '').trim();
    const noReg = !(a.registrationNumber || '').trim();
    if (noPrimary) missingPrimaryCount += 1;
    if (noReg) missingRegCount += 1;
    const missingList: string[] = [];
    if (noPrimary) missingList.push(`Missing ${idShortLabel}`);
    if (noReg) missingList.push('Missing Reg #');
    return {
      id: a.id,
      animalId: a.id,
      highlightTone: noPrimary ? 'warning' : 'normal',
      cells: {
        name: a.name,
        sex: formatSexForSpecies(a.sex, speciesProfile),
        stage: formatStageLabel(a, speciesProfile, referenceDateIso),
        dob: formatReadableDate(a.birthDateIso),
        housing: a.cageLocation || 'Unassigned',
        primaryId: a.tattoo || 'Missing',
        regNo: a.registrationNumber || 'Missing',
        missing: missingList.join(' & '),
        sire: formatAnimalRef(animalById.get(a.sireId)),
        dam: formatAnimalRef(animalById.get(a.damId)),
      },
    };
  });

  return {
    columns: [
      { key: 'name', label: 'Name' },
      { key: 'sex', label: 'Sex' },
      { key: 'stage', label: 'Stage' },
      { key: 'dob', label: 'DOB' },
      { key: 'housing', label: 'Housing' },
      { key: 'primaryId', label: idShortLabel },
      { key: 'regNo', label: 'Reg #' },
      { key: 'missing', label: 'Missing Fields' },
      { key: 'sire', label: 'Sire' },
      { key: 'dam', label: 'Dam' },
    ],
    rows,
    summaryMetrics: [
      { label: 'Records Missing IDs', value: String(rows.length), tone: rows.length > 0 ? 'warning' : 'positive' },
      { label: `Missing ${idShortLabel}`, value: String(missingPrimaryCount) },
      { label: 'Missing Reg #', value: String(missingRegCount) },
    ],
  };
}
