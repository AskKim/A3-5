/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lists the fields where an imported animal differs from the one already in the herd.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Builds human-readable field contradictions with units, species labels and parent checks.
 */

import { Animal, formatReadableDate, formatSexForSpecies, formatWeight, resolveSpeciesProfile, resolveSpeciesWeightUnit, SpeciesProfile, WeightUnit } from '../../models';
import { AnimalFieldContradiction, AnimalConflictFieldKey, FieldResolutionChoice } from './conflictTypes';
import { formatParentLabel, isSameParentAnimal } from './preexistingMatchIndex';

export function buildAnimalContradictions(
  existing: Animal,
  incoming: Animal,
  options: {
    preferredUnit: WeightUnit;
    speciesProfiles: SpeciesProfile[];
    allKnownAnimalsById?: Map<string, Animal>;
  },
  rowFold = false
): AnimalFieldContradiction[] {
  const contradictions: AnimalFieldContradiction[] = [];
  const sp = resolveSpeciesProfile(existing.species, options.speciesProfiles);
  const allKnownAnimalsById = options.allKnownAnimalsById ?? new Map<string, Animal>();
  const add = (
    field: AnimalConflictFieldKey,
    label: string,
    existingDisplay: string,
    incomingDisplay: string,
    supportsCombine = false,
    defaultChoice: FieldResolutionChoice = supportsCombine ? 'combine' : 'existing'
  ) =>
    contradictions.push({
      field,
      label,
      existingDisplay,
      incomingDisplay,
      supportsCombine,
      defaultChoice,
    });

  const checkText = (
    field: AnimalConflictFieldKey,
    label: string,
    caseInsensitive = false,
    supportsCombine = false
  ) => {
    const exClean = ((existing[field] as string) || '').trim();
    const incClean = ((incoming[field] as string) || '').trim();
    if (!exClean || !incClean) return;
    const exNorm = exClean.toLowerCase();
    const incNorm = incClean.toLowerCase();
    if (caseInsensitive ? exNorm === incNorm : exClean === incClean) return;
    // For notes, if one already contains the other substring, no contradiction
    if (supportsCombine && (exNorm.includes(incNorm) || incNorm.includes(exNorm))) return;
    add(field, label, exClean, incClean, supportsCombine);
  };

  checkText('name', 'Name', rowFold);
  checkText('tattoo', 'Tag / Tattoo', true);

  if (
    existing.sex !== 'Unknown' &&
    incoming.sex !== 'Unknown' &&
    existing.sex !== incoming.sex
  ) {
    add(
      'sex',
      'Biological Sex',
      `${formatSexForSpecies(existing.sex, sp)} (${existing.sex})`,
      `${formatSexForSpecies(incoming.sex, sp)} (${incoming.sex})`
    );
  }

  if (!rowFold) {
    if (existing.status && incoming.status && existing.status !== incoming.status) {
      add('status', 'Herd Status', existing.status, incoming.status);
    }
    if (Boolean(existing.archived) !== Boolean(incoming.archived)) {
      add(
        'archived',
        'Active vs. Archived',
        existing.archived ? 'Archived' : 'Active Herd',
        incoming.archived ? 'Archived' : 'Active Herd',
        false,
        incoming.archived ? 'incoming' : 'existing'
      );
    }
  }

  if (
    existing.birthDateIso &&
    incoming.birthDateIso &&
    existing.birthDateIso !== incoming.birthDateIso
  ) {
    add(
      'birthDateIso',
      'Birth Date',
      `${formatReadableDate(existing.birthDateIso)} (${existing.birthDateIso})`,
      `${formatReadableDate(incoming.birthDateIso)} (${incoming.birthDateIso})`
    );
  }

  checkText('breed', 'Breed', true);
  checkText('variety', 'Color / Variety', true);

  // Weight: treat > 5g difference when both > 0 as a contradiction
  const effectiveUnit = resolveSpeciesWeightUnit(sp, { preferredUnit: options.preferredUnit });
  if (
    existing.weightGrams > 0 &&
    incoming.weightGrams > 0 &&
    Math.abs(existing.weightGrams - incoming.weightGrams) > 5
  ) {
    add(
      'weightGrams',
      'Current Weight',
      formatWeight(existing.weightGrams, effectiveUnit),
      formatWeight(incoming.weightGrams, effectiveUnit)
    );
  }

  checkText('registrationNumber', 'Registration #', true);
  if (!rowFold) {
    checkText('grandChampionNumber', 'Grand Champion #', true);
    checkText('genotypeRaw', 'Genotype / DNA');
    checkText('rufusLevel', 'Rufus Intensity', true);
    checkText('cageLocation', 'Cage / Group Location', true);
    checkText('breederName', 'Breeder', true);
    checkText('ownerName', 'Owner', true);

    const checkParent = (field: 'sireId' | 'damId', label: string) => {
      if (
        existing[field] &&
        incoming[field] &&
        !isSameParentAnimal(existing[field], incoming[field], allKnownAnimalsById)
      ) {
        add(
          field,
          label,
          formatParentLabel(existing[field], allKnownAnimalsById),
          formatParentLabel(incoming[field], allKnownAnimalsById)
        );
      }
    };
    checkParent('sireId', `${sp.maleLabel} / Sire`);
    checkParent('damId', `${sp.femaleLabel} / Dam`);

    checkText('notes', 'Notes', false, true);
  }

  return contradictions;
}
