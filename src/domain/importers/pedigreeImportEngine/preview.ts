/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the review screen for a pedigree import: the animals and family links it read, what already exists, conflicts and warnings, and how two previews from one drop merge into one.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pedigree import preview: `buildPedigreeImportPreview` turns `PedigreeImportState` into a `PlatformImportPreview` with warnings, matches, conflicts and show hints; `mergePedigreeImportPreviews` unions rows by id, sums counts and fills blanks for the same animal arriving twice.
 */

import {
  Animal,
  AnimalImportConflict,
  PlatformImportPreview,
  SHOW_AWARD_OPTIONS,
  ShowEvent,
  SpeciesProfile,
  WeightUnit,
  WorkspaceSnapshot,
  buildAnimalContradictions,
  isSampleRecordAnimal,
  mergeSampleParentImpacts,
  rowFoldConflict,
  sampleParentImpactFor,
  sanitizeImportedPedigreeLinks,
} from './shared';
import { pedigreeImportEntityId } from './types';
import type { PedigreeImportState } from './state';

/**
 * Builds the one show a chart line named for its animal.
 *
 * The award is mapped to a `ShowAwardCode` only when the chart wrote that code exactly (`BOB`,
 * `Best of Breed`). Anything else is kept word for word in `awardNotes`, so a chart's own shorthand
 * never turns into an award the breeder did not win.
 */
function buildImportedShowEvent(
  animalId: string,
  hint: { showName: string; showAward: string },
  animal: Animal | undefined,
  ts: string
): ShowEvent {
  const award = hint.showAward.trim();
  const code = SHOW_AWARD_OPTIONS.find(
    (opt) =>
      award.toLowerCase() === opt.code.toLowerCase() ||
      award.toLowerCase() === opt.label.toLowerCase()
  )?.code;
  return {
    id: pedigreeImportEntityId('show', animal?.species || 'item', `${animalId}::${hint.showName}`),
    // The importer resolves (and so creates) the species before it reads a row, hence the fallback.
    species: animal?.species || 'Rabbit',
    name: hint.showName,
    location: '',
    sanctioningBody: '',
    eventDateIso: '',
    entryDeadlineIso: '',
    enteredAnimalIds: [animalId],
    results: [
      {
        animalId,
        classPlacement: '',
        awards: code ? [code] : [],
        judgeNotes: '',
        legsEarned: 0,
        eLegAttachments: [],
        ...(award && !code ? { awardNotes: award } : {}),
      },
    ],
    notes: '',
    createdAt: ts,
    updatedAt: ts,
  };
}

export function buildPedigreeImportPreview(
  descriptor: { readonly id: string; readonly name: string },
  state: PedigreeImportState,
  existingSnapshot: WorkspaceSnapshot,
  archiveNames: string[]
): PlatformImportPreview {
      const {
    binaryUnsupportedNames, warnings, animalsById, matchedExistingByAnimalId, likelyMatches, tagCollisions,
    foldConflicts,
    workingSpeciesProfiles, diagnostics, parentLinksResolved,
    speciesDetectedSet, newSpeciesProfiles, placeholderAncestorsCreated,
    csvTables, unresolvedParentLinks, showHintsByAnimalId, ocrScannerEnabled,
  } = state;
    if (binaryUnsupportedNames.length > 0) {
      const unclassified: string[] = [];
      for (const name of binaryUnsupportedNames) {
        const addImportSkipWarning = (reason: string) => warnings.push(`Skipped "${name}": ${reason}`);
        if (/\.xpedx$/i.test(name)) {
          addImportSkipWarning(`Evans .XPEDX pedigree file; pick a CSV or JSON file instead.`);
        } else if (/\.(?:sqlite3?|db)$/i.test(name)) {
          addImportSkipWarning(`it is an app .SQLITE backup; restore it with Replace Workspace (.SQLITE) in section 2A above.`);
        } else if (/\.pdf$/i.test(name)) {
          addImportSkipWarning(
            ocrScannerEnabled
              ? `PDF file; use the Paper & PDF Pedigree Scanner in section 2B below.`
              : `PDF file; copy or export the pedigree rows as CSV, then import that CSV here.`
          );
        } else if (/\.xlsx?$/i.test(name)) {
          addImportSkipWarning(`Excel workbook; save it as CSV, then pick it here.`);
        } else {
          unclassified.push(name);
        }
      }
      if (unclassified.length > 0) {
        const sample = unclassified.slice(0, 4).join(', ');
        warnings.push(
          `Skipped unsupported file(s) (${sample}). Export other programs' pedigrees as CSV.`
        );
      }
    }

    // A table with no name column is not refused: the keeper's tag is still a real record, and the
    // importer names the animal after it. That fallback must be said out loud, though, because a
    // review list of tag-shaped names reads like a parsing fault when nobody has been warned.
    for (const diagnostic of diagnostics) {
      if (diagnostic.classification !== 'animals') continue;
      // Only a flat table has columns to be missing: a JSON tree names each node itself.
      if (!/\.(?:csv|tsv|txt)$/i.test(diagnostic.entryPath)) continue;
      const named = diagnostic.matchedColumns.some((column) =>
        /^(?:name|animal|animal\s+name|subject|subject\s+animal)$/i.test(column.trim())
      );
      if (named) continue;
      // An empty review list is its own sentence: a keeper sent to "the review list" when no row was
      // read is looking at a blank screen that the warning says is full.
      warnings.push(
        diagnostic.animalsRead === 0
          ? `No Name or ID column in ${diagnostic.entryPath}. Add one, or skip the file.`
          : `No name column was found in ${diagnostic.entryPath}. Each animal from that table is named after its tag (tattoo or registration number); check the review list before merging.`
      );
    }

    // One plain sentence per shared tag the import actually kept apart. A repeat row can touch a
    // shared tag and then fold into the first copy by name; only count animals that stayed in the
    // preview, so the sentence never says "both were kept" when one animal is all the keeper sees.
    const keptByTag = new Map<string, number>();
    for (const animal of animalsById.values()) {
      const tags = new Set(
        [animal.tattoo, animal.registrationNumber]
          .map((t) => (t || '').trim().toLowerCase())
          .filter((t) => t.length > 0)
      );
      for (const key of tags) keptByTag.set(key, (keptByTag.get(key) ?? 0) + 1);
    }
    for (const { tag } of tagCollisions.values()) {
      const kept = keptByTag.get(tag.trim().toLowerCase()) ?? 0;
      if (kept < 2) continue;
      warnings.push(
        kept === 2
          ? `Two animals have the ear tag ${tag}, so both were kept — check which one you meant.`
          : `${kept} animals have the ear tag ${tag}, so all were kept — check which one you meant.`
      );
    }

    const allKnownAnimalsById = new Map<string, Animal>();
    for (const ex of existingSnapshot.animals) allKnownAnimalsById.set(ex.id, ex);
    for (const inc of animalsById.values()) {
      if (!allKnownAnimalsById.has(inc.id)) allKnownAnimalsById.set(inc.id, inc);
    }

    const conflicts: AnimalImportConflict[] = [];
    for (const [animalId, match] of matchedExistingByAnimalId.entries()) {
      const inc = animalsById.get(animalId);
      if (!inc) continue;
      const contradictions = buildAnimalContradictions(match.animal, inc, {
        preferredUnit: existingSnapshot.settings.preferredUnit,
        speciesProfiles: workingSpeciesProfiles,
        allKnownAnimalsById,
      });
      if (contradictions.length > 0) {
        conflicts.push({
          animalId,
          species: match.animal.species,
          displayName: match.animal.name || inc.name,
          displayTag: match.animal.tattoo || inc.tattoo,
          matchedBy: match.matchedBy,
          existingAnimal: match.animal,
          incomingAnimal: inc,
          contradictions,
        });
      }
    }
    // A row-to-row disagreement joins the same review list. One card per animal, as the panel
    // keys its rows by animal id.
    for (const rowConflict of foldConflicts.values()) conflicts.push(rowConflict);

    const sampleParentImpact = sampleParentImpactFor(
      existingSnapshot.animals,
      animalsById.values(),
      speciesDetectedSet
    );

    // Impossible links are cleared and named in the preview, and the link
    // count is what will actually land, not what was attempted.
    warnings.push(
      ...sanitizeImportedPedigreeLinks(Array.from(animalsById.values()), existingSnapshot.animals)
    );
    const actualParentLinks = Array.from(animalsById.values()).reduce(
      (n, a) => n + (a.sireId ? 1 : 0) + (a.damId ? 1 : 0),
      0
    );
    void parentLinksResolved;
    const reportLines: string[] = [
      `Importer: ${descriptor.name}`,
      `Files (${archiveNames.length}): ${archiveNames.join(', ')}`,
      `Animals & Ancestors Parsed: ${animalsById.size} (${actualParentLinks} parent links resolved)`,
      ...diagnostics.map(
        (d) =>
          `- [${d.classification}] ${d.entryPath} (${d.rowCount} items) | Matched: ${d.matchedColumns.join(', ')}`
      ),
    ];

    return {
      platformId: descriptor.id,
      platformName: descriptor.name,
      archiveNames,
      diagnostics,
      stagedPhotos: [],
      stagedPhotosRawBytes: 0,
      missingPhotoZipRefsCount: 0,
      deferredMediaCount: 0,
      deferredMediaBytes: 0,
      deferredMediaSampleNames: [],
      deferredManifestRowCount: 0,
      animalsWithMultipleImagesCount: 0,
      duplicateRowsDropped: state.duplicateRowCount,
      warnings: [
        ...warnings,
        ...(sampleParentImpact ? [sampleParentImpact.warning] : []),
        // A re-import whose animals are all here adds nothing — unless those matches are unedited
        // sample records: those are replaced, so "nothing new" would be false.
        ...(animalsById.size > 0 &&
        matchedExistingByAnimalId.size >= animalsById.size &&
        !Array.from(matchedExistingByAnimalId.values()).some((match) =>
          isSampleRecordAnimal(match.animal)
        )
          ? [
              `No new animals will be added: all ${animalsById.size} animals in this file already match animals in this workspace.`,
            ]
          : []),
      ],
      speciesDetected: Array.from(speciesDetectedSet),
      newSpeciesProfiles,
      animals: Array.from(animalsById.values()),
      matchedExistingAnimalsCount: matchedExistingByAnimalId.size,
      likelyMatches: Array.from(likelyMatches.values()),
      conflicts,
      parentLinksResolved: actualParentLinks,
      placeholderAncestorsCreated,
      cages: [],
      breedings: [],
      tasks: [],
      careLogs: [],
      shows: Array.from(showHintsByAnimalId.entries()).map(([animalId, hint]) =>
        buildImportedShowEvent(animalId, hint, allKnownAnimalsById.get(animalId), state.ts)
      ),
      csvTables,
      csvDateWindowLeftOutCount: state.csvDateWindowLeftOutCount,
      unresolvedParentLinks,
      sampleParentImpact,
      schemaDiagnosticReport: reportLines.join('\n'),
    };

}

/**
 * Folds a second pedigree preview into the first.
 *
 * Two previews from one drop have to read as one: rows are unioned by id, names are unioned, counts
 * are summed and the two diagnostic reports sit one after the other.
 */
export function mergePedigreeImportPreviews(
  base: PlatformImportPreview,
  extra: PlatformImportPreview,
  context?: {
    preferredUnit: WeightUnit;
    speciesProfiles: SpeciesProfile[];
    allKnownAnimalsById: Map<string, Animal>;
  }
): PlatformImportPreview {
  const mergedById = <T extends { id: string }>(left: T[], right: T[]): T[] => {
    const seen = new Set(left.map((row) => row.id));
    return [...left, ...right.filter((row) => !seen.has(row.id))];
  };
  const mergeContext = {
    preferredUnit: context?.preferredUnit ?? ('lbs_oz' as WeightUnit),
    speciesProfiles: context?.speciesProfiles ?? [],
    allKnownAnimalsById: context?.allKnownAnimalsById ?? new Map<string, Animal>(),
  };
  const foldConflicts: AnimalImportConflict[] = [];
  /**
   * The same animal can arrive from two files of one drop that share a tattoo, and both derive the
   * same id. Dropping the second copy would also drop any field only the second file carries, so the
   * surviving record fills its blanks from the duplicate while keeping the value both records set.
   */
  const mergeSameAnimal = (base: Animal, extra: Animal): Animal => ({
    ...base,
    sireId: base.sireId || extra.sireId,
    damId: base.damId || extra.damId,
    breed: base.breed || extra.breed,
    variety: base.variety || extra.variety,
    sex: base.sex === 'Unknown' && extra.sex !== 'Unknown' ? extra.sex : base.sex,
    birthDateIso: base.birthDateIso || extra.birthDateIso,
    weightGrams: base.weightGrams || extra.weightGrams,
    registrationNumber: base.registrationNumber || extra.registrationNumber,
    grandChampionNumber: base.grandChampionNumber || extra.grandChampionNumber,
    // A chart line carries no show, so its imported ShowEvent is rebuilt from the two fields.
    ...(base.importShowName || extra.importShowName
      ? { importShowName: base.importShowName || extra.importShowName }
      : {}),
    ...(base.importShowAward || extra.importShowAward
      ? { importShowAward: base.importShowAward || extra.importShowAward }
      : {}),
    legsCount: base.legsCount || extra.legsCount,
    genotypeRaw: base.genotypeRaw || extra.genotypeRaw,
    genotype: base.genotypeRaw ? base.genotype : extra.genotype,
    breederName: base.breederName || extra.breederName,
    ownerName: base.ownerName || extra.ownerName,
    cageLocation: base.cageLocation || extra.cageLocation,
  });
  const mergedAnimals = (left: Animal[], right: Animal[]): Animal[] => {
    const byId = new Map(left.map((animal) => [animal.id, animal]));
    const order = left.map((animal) => animal.id);
    for (const animal of right) {
      const existing = byId.get(animal.id);
      if (!existing) {
        byId.set(animal.id, animal);
        order.push(animal.id);
      } else {
        // A real fact both files set differently goes to the keeper; a flag or blank fills quietly.
        const facts = {
          name: animal.name,
          tattoo: animal.tattoo,
          breed: animal.breed,
          variety: animal.variety,
          sex: animal.sex,
          birthDateIso: animal.birthDateIso,
          weightGrams: animal.weightGrams,
          registrationNumber: animal.registrationNumber,
        } as Animal;
        const conflict = rowFoldConflict(existing, facts, 'ID', mergeContext);
        if (conflict) foldConflicts.push(conflict);
        byId.set(animal.id, mergeSameAnimal(existing, animal));
      }
    }
    return order.map((id) => byId.get(id)).filter((animal): animal is Animal => Boolean(animal));
  };
  const profilesByName = (left: SpeciesProfile[], right: SpeciesProfile[]): SpeciesProfile[] => {
    const seen = new Set(left.map((profile) => profile.name.trim().toLowerCase()));
    return [...left, ...right.filter((p) => !seen.has(p.name.trim().toLowerCase()))];
  };
  // Merge the animals first: that pass records the real facts the two halves disagree on.
  const mergedAnimalsList = mergedAnimals(base.animals, extra.animals);
  const conflictsByAnimal = new Map(base.conflicts.map((conflict) => [conflict.animalId, conflict]));
  for (const conflict of extra.conflicts) {
    if (!conflictsByAnimal.has(conflict.animalId)) {
      conflictsByAnimal.set(conflict.animalId, conflict);
    }
  }
  for (const rowConflict of foldConflicts) {
    if (!conflictsByAnimal.has(rowConflict.animalId)) {
      conflictsByAnimal.set(rowConflict.animalId, rowConflict);
    }
  }
  const likelyMatches = [...(base.likelyMatches ?? []), ...(extra.likelyMatches ?? [])];
  const sampleParentImpact = mergeSampleParentImpacts([
    base.sampleParentImpact,
    extra.sampleParentImpact,
  ]);

  return {
    platformId: base.platformId,
    platformName: base.platformName,
    archiveNames: Array.from(new Set([...base.archiveNames, ...extra.archiveNames])),
    diagnostics: [...base.diagnostics, ...extra.diagnostics],
    stagedPhotos: mergedById(base.stagedPhotos, extra.stagedPhotos),
    stagedPhotosRawBytes: base.stagedPhotosRawBytes + extra.stagedPhotosRawBytes,
    missingPhotoZipRefsCount: base.missingPhotoZipRefsCount + extra.missingPhotoZipRefsCount,
    deferredMediaCount: base.deferredMediaCount + extra.deferredMediaCount,
    deferredMediaBytes: base.deferredMediaBytes + extra.deferredMediaBytes,
    deferredMediaSampleNames: Array.from(
      new Set([...base.deferredMediaSampleNames, ...extra.deferredMediaSampleNames])
    ),
    deferredManifestRowCount: base.deferredManifestRowCount + extra.deferredManifestRowCount,
    animalsWithMultipleImagesCount:
      base.animalsWithMultipleImagesCount + extra.animalsWithMultipleImagesCount,
    duplicateRowsDropped:
      (base.duplicateRowsDropped ?? 0) + (extra.duplicateRowsDropped ?? 0),
    warnings: [...base.warnings, ...extra.warnings],
    speciesDetected: Array.from(new Set([...base.speciesDetected, ...extra.speciesDetected])),
    newSpeciesProfiles: profilesByName(base.newSpeciesProfiles, extra.newSpeciesProfiles),
    animals: mergedAnimalsList,
    matchedExistingAnimalsCount:
      base.matchedExistingAnimalsCount + extra.matchedExistingAnimalsCount,
    ...(likelyMatches.length > 0 ? { likelyMatches } : {}),
    sampleParentImpact,
    conflicts: Array.from(conflictsByAnimal.values()),
    parentLinksResolved: base.parentLinksResolved + extra.parentLinksResolved,
    placeholderAncestorsCreated:
      base.placeholderAncestorsCreated + extra.placeholderAncestorsCreated,
    cages: mergedById(base.cages, extra.cages),
    breedings: mergedById(base.breedings, extra.breedings),
    tasks: mergedById(base.tasks, extra.tasks),
    careLogs: mergedById(base.careLogs, extra.careLogs),
    shows: mergedById(base.shows, extra.shows),
    ...(base.csvTables || extra.csvTables
      ? { csvTables: [...(base.csvTables ?? []), ...(extra.csvTables ?? [])] }
      : {}),
    ...(base.unresolvedParentLinks || extra.unresolvedParentLinks
      ? {
          unresolvedParentLinks: [
            ...(base.unresolvedParentLinks ?? []),
            ...(extra.unresolvedParentLinks ?? []),
          ],
        }
      : {}),
    schemaDiagnosticReport: [base.schemaDiagnosticReport, extra.schemaDiagnosticReport]
      .filter(Boolean)
      .join('\n\n'),
  };
}
