/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Holds the working notes for one pedigree import while it runs: animals read, warnings, species found, parent links, tables and matched existing records, before the final preview is built.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `createPedigreeImportState` initialises the mutable `PedigreeImportState`: warnings, diagnostics, working species profiles, animals by id, conflicts, likely matches, tag collisions, parent links, CSV tables and show hints.
 */

import {
  Animal,
  AnimalImportConflict,
  AnimalImportLikelyMatch,
  ClearedCarrierRecord,
  CsvTableColumnResolution,
  CsvTableMappingSummary,
  DetectedTableDiagnostic,
  ImporterRunOptions,
  PreexistingAnimalMatch,
  ShowEvent,
  SpeciesProfile,
  UnresolvedParentLink,
  WorkspaceSnapshot,
  buildAnimalContradictions,
  createMissingSpeciesProfile,
  findPreexistingAnimalMatch,
  importDuplicateRowWarning,
  isAnimalArchived,
  isSameSpecies,
  nowIsoUtc,
  parseGenotypeString,
} from './shared';
import { pedigreeImportEntityId } from './types';
import type { ParsedCellMeta } from './types';
import { sanitizeAnimalCustomFields, type AnimalCustomFieldsMap } from '../../customSpeciesFields';
import { detectSpeciesFromText, findLikelyNameMatch } from './textParsing';

    interface PendingCsvParentRow {
      entryPath: string;
      rowNumber: number;
      row: Record<string, string>;
      resolution: CsvTableColumnResolution;
      subject: Animal;
      species: string;
      breed: string;
    }

export type PedigreeImportState = ReturnType<typeof createPedigreeImportState>;

export function createPedigreeImportState(
  existingSnapshot: WorkspaceSnapshot,
  options: ImporterRunOptions
) {
    const ts = nowIsoUtc();
    const warnings: string[] = [];
    const diagnostics: DetectedTableDiagnostic[] = [];

    const workingSpeciesProfiles: SpeciesProfile[] = [...existingSnapshot.speciesProfiles];
    const newSpeciesProfiles: SpeciesProfile[] = [];
    const speciesDetectedSet = new Set<string>();

    const ensurePedigreeImportSpecies = (rawSpecies: string | undefined, hintText: string, fileName: string): SpeciesProfile => {
      const candidate =
        (rawSpecies || '').trim() ||
        detectSpeciesFromText(hintText, fileName, options.fallbackSpeciesName || 'Rabbit');
      speciesDetectedSet.add(candidate);
      const existing = workingSpeciesProfiles.find((p) => isSameSpecies(p.name, candidate));
      if (existing) return existing;
      const override = options.customSpeciesOverrides?.[candidate.trim().toLowerCase()];
      const created = createMissingSpeciesProfile(
        candidate,
        workingSpeciesProfiles.length,
        ts,
        override
      );
      workingSpeciesProfiles.push(created);
      newSpeciesProfiles.push(created);
      return created;
    };

    const animalsById = new Map<string, Animal>();
    const matchedExistingByAnimalId = new Map<string, PreexistingAnimalMatch>();
    const likelyMatches = new Map<string, AnimalImportLikelyMatch>();
    const animalLookup = new Map<string, string>();
    const resolvedRealAnimalIds = new Set<string>();
    const csvTables: CsvTableMappingSummary[] = [];
    const unresolvedParentLinks: UnresolvedParentLink[] = [];
    let csvDateWindowLeftOutCount = 0;
    let parentLinksResolved = 0;
    let placeholderAncestorsCreated = 0;
    /**
     * Ear tags this import found on two records that disagree — one entry per tag, not per row, so the
     * keeper reads one sentence about the tag and not a line for every row that carried it.
     */
    const tagCollisions = new Map<string, { tag: string; count: number }>();
    const sameNameKeptApart = new Set<string>();
    /** Rows that merged into an animal this import already created, so one row was dropped. */
    let duplicateRowCount = 0;
    /** Real-fact disagreements between two rows of this import, shown with the herd conflicts. */
    const foldConflicts = new Map<string, AnimalImportConflict>();

    const pendingCsvParentRows: PendingCsvParentRow[] = [];
    /** Photo columns read from a roster row, keyed by the imported subject's animal id. */
    const csvPhotoRefs = new Map<string, string>();

    const existingWorkspaceById = new Map<string, Animal>();
    const existingWorkspaceLookup = new Map<string, Animal>();
    const existingWorkspaceNameCounts = new Map<string, number>();
    for (const ex of existingSnapshot.animals) {
      existingWorkspaceById.set(ex.id, ex);
      const spKey = ex.species.trim().toLowerCase();
      const nameClean = (ex.name || '').trim().toLowerCase();
      if (nameClean) {
        const nk = `${spKey}::${nameClean}`;
        existingWorkspaceNameCounts.set(nk, (existingWorkspaceNameCounts.get(nk) || 0) + 1);
      }
    }
    for (const ex of existingSnapshot.animals) {
      const spKey = ex.species.trim().toLowerCase();
      const regClean = (ex.registrationNumber || '').trim().toLowerCase();
      const tatClean = (ex.tattoo || '').trim().toLowerCase();
      const idClean = (ex.id || '').trim().toLowerCase();
      const nameClean = (ex.name || '').trim().toLowerCase();
      if (idClean && !existingWorkspaceLookup.has(`${spKey}::id::${idClean}`)) {
        existingWorkspaceLookup.set(`${spKey}::id::${idClean}`, ex);
      }
      if (regClean && !existingWorkspaceLookup.has(`${spKey}::reg::${regClean}`)) {
        existingWorkspaceLookup.set(`${spKey}::reg::${regClean}`, ex);
      }
      if (tatClean && !existingWorkspaceLookup.has(`${spKey}::tat::${tatClean}`)) {
        existingWorkspaceLookup.set(`${spKey}::tat::${tatClean}`, ex);
      }
      if (
        nameClean &&
        (existingWorkspaceNameCounts.get(`${spKey}::${nameClean}`) || 0) === 1 &&
        !existingWorkspaceLookup.has(`${spKey}::name::${nameClean}`)
      ) {
        existingWorkspaceLookup.set(`${spKey}::name::${nameClean}`, ex);
      }
    }

    const findExistingWorkspaceParent = (
      species: string,
      tokens: Array<string | undefined>
    ): Animal | undefined => {
      const spKey = species.trim().toLowerCase();
      for (const rawTok of tokens) {
        const clean = (rawTok || '').trim().toLowerCase();
        if (!clean) continue;
        const hit =
          existingWorkspaceLookup.get(`${spKey}::id::${clean}`) ||
          existingWorkspaceLookup.get(`${spKey}::reg::${clean}`) ||
          existingWorkspaceLookup.get(`${spKey}::tat::${clean}`) ||
          existingWorkspaceLookup.get(`${spKey}::name::${clean}`);
        if (hit) return hit;
      }
      return undefined;
    };

    const registerToken = (species: string, token: string | undefined, id: string) => {
      const clean = (token || '').trim().toLowerCase();
      if (!clean) return;
      const key = `${species.trim().toLowerCase()}::${clean}`;
      if (!animalLookup.has(key)) animalLookup.set(key, id);
    };

    const resolveOrInsertAnimal = (
      species: string,
      meta: ParsedCellMeta & {
        status?: Animal['status'];
        archived?: boolean;
        importShowName?: string;
        importShowAward?: string;
        cageLocation?: string;
        breederName?: string;
        ownerName?: string;
        rufusLevel?: Animal['rufusLevel'];
        needsAttention?: boolean;
        ownershipType?: Animal['ownershipType'];
        culled?: boolean;
        cullDateIso?: string;
        cullReason?: string;
        cullKind?: Animal['cullKind'];
        forSale?: boolean;
        askingPriceCents?: number;
        saleNotes?: string;
        soldDateIso?: string;
        salePriceCents?: number;
        buyerName?: string;
        deceasedDateIso?: string;
        deathCause?: string;
        /** The file's own `Updated_At_UTC` stamp, when it carried a valid one. */
        updatedAt?: string;
        /** Record data the export writes and this importer reads back. */
        confirmedCarrierOf?: string[];
        suspectedCarrierOf?: string[];
        clearedCarrierOf?: ClearedCarrierRecord[];
        /** Raw `custom:<id>` cells from the roster, typed against the species definitions below. */
        customFields?: AnimalCustomFieldsMap;
      },
      seedHint: string,
      defaultBreed = '',
      markAsRealSubject = false,
      countDuplicateRows = false
    ): Animal => {
      const spLower = species.trim().toLowerCase();
      const speciesProfile = workingSpeciesProfiles.find((p) => isSameSpecies(p.name, species));
      const incomingCustomFields = meta.customFields
        ? sanitizeAnimalCustomFields(speciesProfile?.customFields, meta.customFields)
        : undefined;
      let collisionTagKey = '';
      const lookupCandidates = [meta.tattoo, meta.registrationNumber, meta.name]
        .map((t) => (t || '').trim().toLowerCase())
        .filter((t) => t.length > 0 && t !== 'imported ancestor');

      /** The tokens that prove nothing on their own: a herd may hold two animals on one tag. */
      const tagTokens = new Set(
        [meta.tattoo, meta.registrationNumber]
          .map((t) => (t || '').trim().toLowerCase())
          .filter((t) => t.length > 0)
      );
      /**
       * Whether this row is a second sighting of `existing` and not a different animal that happens
       * to share its tag. A tag is not proof of identity: the editor's "Add anyway" path and the
       * pre-restore inspector's duplicate count both keep duplicate tags on purpose, so a name or
       * notes that disagrees means two animals. A blank on either side is filled, never a
       * disagreement, and a merge must never drop a name or notes it cannot see on one side.
       * A differing real fact (birth date, breed, variety, sex, weight, registration number, tattoo)
       * is not two animals: it goes to the keeper with both values shown.
       */
      const isSameAnimalSighting = (existing: Animal): boolean => {
        const sameText = (a: string | undefined, b: string | undefined) =>
          (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();
        if (meta.name && existing.name && !sameText(meta.name, existing.name)) return false;
        if (meta.notes && existing.notes && !sameText(meta.notes, existing.notes)) return false;
        return true;
      };

      for (const tok of lookupCandidates) {
        const hitId = animalLookup.get(`${spLower}::${tok}`);
        if (hitId) {
          const existing = animalsById.get(hitId);
          if (existing) {
            // A shared name is not identity when neither animal has a tag or registration number:
            // two untagged animals in one file can share a name, and merging them loses one.
            const existingHasTag = Boolean(
              (existing.tattoo || '').trim() || (existing.registrationNumber || '').trim()
            );
            // A shared name never folds two differently-tagged animals into
            // one: Twin/T1 and Twin/T2 are two animals, not two sightings.
            const tagConflict =
              ((meta.tattoo || '').trim() && (existing.tattoo || '').trim() &&
                (meta.tattoo || '').trim().toLowerCase() !== (existing.tattoo || '').trim().toLowerCase()) ||
              ((meta.registrationNumber || '').trim() && (existing.registrationNumber || '').trim() &&
                (meta.registrationNumber || '').trim().toLowerCase() !==
                  (existing.registrationNumber || '').trim().toLowerCase());
            if (!tagTokens.has(tok) && tagConflict) {
              const warnKey = `${spLower}::${tok}`;
              if (!sameNameKeptApart.has(warnKey)) {
                sameNameKeptApart.add(warnKey);
                warnings.push(
                  `Two animals share the name "${meta.name}" but carry different ear tags, so both were kept — check which one you meant.`
                );
              }
              continue;
            }
            if (!tagTokens.has(tok) && tagTokens.size === 0 && !existingHasTag) {
              continue;
            }
            if (tagTokens.has(tok) && !isSameAnimalSighting(existing)) {
              // Two animals, not one: the incoming row gets its own record below, and the keeper is
              // told once per tag. Nothing is refused — the herd keeps both and the keeper fixes it.
              const tag = (meta.tattoo || meta.registrationNumber || tok).trim();
              const key = `${spLower}::${tag.toLowerCase()}`;
              const seen = tagCollisions.get(key);
              tagCollisions.set(key, { tag, count: (seen?.count ?? 1) + 1 });
              collisionTagKey = key;
              continue;
            }
            if (collisionTagKey) {
              const c = tagCollisions.get(collisionTagKey);
              if (c) c.count > 2 ? (c.count -= 1) : tagCollisions.delete(collisionTagKey);
              collisionTagKey = '';
            }
            if (countDuplicateRows) {
              // A real fact differs: the keeper picks between the two rows in the review.
              const contradictions = buildAnimalContradictions(
                existing,
                meta as unknown as Animal,
                {
                  preferredUnit: existingSnapshot.settings.preferredUnit,
                  speciesProfiles: workingSpeciesProfiles,
                },
                true
              );
              if (contradictions.length > 0) {
                foldConflicts.set(existing.id, {
                  animalId: existing.id,
                  species: existing.species,
                  displayName: existing.name || meta.name,
                  displayTag: existing.tattoo || meta.tattoo,
                  matchedBy: meta.tattoo ? 'Tag / Tattoo' : 'Name',
                  existingAnimal: existing,
                  incomingAnimal: meta as unknown as Animal,
                  contradictions,
                  rowFold: true,
                });
              } else {
                warnings.push(
                  importDuplicateRowWarning(meta.tattoo || meta.registrationNumber || meta.name)
                );
              }
              duplicateRowCount += 1;
            }
            const copyIfBlank = [
              'tattoo', 'notes', 'variety', 'birthDateIso', 'weightGrams',
              'registrationNumber', 'grandChampionNumber', 'rufusLevel', 'ownershipType',
              'cullDateIso', 'cullReason', 'cullKind', 'soldDateIso', 'salePriceCents', 'buyerName',
              'askingPriceCents', 'saleNotes',
              'deceasedDateIso', 'deathCause', 'legsCount', 'cageLocation', 'breederName', 'ownerName',
            ] as const;
            for (const key of copyIfBlank) {
              if (!existing[key] && meta[key]) (existing as unknown as Record<string, unknown>)[key] = meta[key];
            }
            if (!existing.breed && (meta.breed || defaultBreed)) existing.breed = meta.breed || defaultBreed;
            if (existing.archived === undefined && meta.archived !== undefined) existing.archived = meta.archived;
            if (existing.needsAttention === undefined && meta.needsAttention !== undefined) existing.needsAttention = meta.needsAttention;
            if (existing.culled === undefined && meta.culled !== undefined) existing.culled = meta.culled;
            if (existing.forSale === undefined && meta.forSale !== undefined) existing.forSale = meta.forSale;
            if (!existing.genotypeRaw && meta.genotypeRaw) {
              existing.genotypeRaw = meta.genotypeRaw;
              existing.genotype = parseGenotypeString(meta.genotypeRaw, species);
            }
            if (!existing.confirmedCarrierOf?.length && meta.confirmedCarrierOf?.length) {
              existing.confirmedCarrierOf = meta.confirmedCarrierOf;
            }
            if (!existing.suspectedCarrierOf?.length && meta.suspectedCarrierOf?.length) {
              existing.suspectedCarrierOf = meta.suspectedCarrierOf;
            }
            if (!existing.clearedCarrierOf?.length && meta.clearedCarrierOf?.length) {
              existing.clearedCarrierOf = meta.clearedCarrierOf;
            }
            if (incomingCustomFields) {
              const merged = { ...(existing.customFields || {}) };
              for (const [id, value] of Object.entries(incomingCustomFields)) {
                if (merged[id] === undefined || merged[id] === '') merged[id] = value;
              }
              existing.customFields = merged;
            }
            if (existing.sex === 'Unknown' && meta.sex !== 'Unknown') existing.sex = meta.sex;
            if (meta.updatedAt && (!existing.updatedAt || meta.updatedAt > existing.updatedAt)) {
              existing.updatedAt = meta.updatedAt;
            }
            if (markAsRealSubject) resolvedRealAnimalIds.add(existing.id);
            return existing;
          }
        }
      }

      const seedBase = meta.tattoo || meta.registrationNumber || meta.name || seedHint;
      let detId = pedigreeImportEntityId('univ', species, seedBase);
      let preexisting = findPreexistingAnimalMatch(existingSnapshot.animals, {
        species,
        candidateDeterministicId: detId,
        tattoo: meta.tattoo,
        registrationNumber: meta.registrationNumber,
        name: meta.name,
        birthDateIso: meta.birthDateIso,
      });

      // K3: a name that matches the herd never merges a row. A name-only hit (or a deterministic
      // ID built from a row with no tag) is offered in the review as Skip or Import as a new animal.
      const noTag = !(meta.tattoo || '').trim() && !(meta.registrationNumber || '').trim();
      if (
        preexisting &&
        (preexisting.matchedBy === 'Name' ||
          preexisting.matchedBy === 'Name & Birth Date' ||
          (noTag && preexisting.matchedBy === 'ID'))
      ) {
        preexisting = null;
      }
      const likelyReason = preexisting
        ? null
        : findLikelyNameMatch(existingSnapshot.animals, {
            species,
            name: meta.name,
            tattoo: meta.tattoo,
            birthDateIso: meta.birthDateIso,
          });

      // The id is built from the tag, so a second animal on a tag this import already holds would
      // take the first animal's id and replace it — the defect a keeper saw as a lost animal. That
      // row becomes its own record, keyed by the row seed, so both animals survive the import. A
      // likely match also never reuses an id already in the herd.
      let n = 0;
      while (
        animalsById.has(preexisting ? preexisting.animal.id : detId) ||
        (likelyReason && existingSnapshot.animals.some((a) => a.id === detId))
      ) {
        preexisting = null;
        detId = pedigreeImportEntityId('univ', species, `${seedBase}::${seedHint}${n++ ? `::${n}` : ''}`);
      }

      const finalId = preexisting ? preexisting.animal.id : detId;
      if (preexisting && !matchedExistingByAnimalId.has(finalId)) {
        matchedExistingByAnimalId.set(finalId, preexisting);
      }
      if (likelyReason && !likelyMatches.has(finalId)) {
        likelyMatches.set(finalId, { animalId: finalId, reason: likelyReason });
      }

      const resolvedStatus = meta.status ?? 'Active';
      const resolvedArchived =
        meta.archived !== undefined ? meta.archived : isAnimalArchived({ status: resolvedStatus });

      const created: Animal = {
        id: finalId,
        tattoo: meta.tattoo,
        name: meta.name || meta.tattoo || 'Imported Animal',
        species,
        breed: meta.breed || defaultBreed,
        variety: meta.variety,
        sex: meta.sex,
        status: resolvedStatus,
        archived: resolvedArchived,
        birthDateIso: meta.birthDateIso,
        weightGrams: meta.weightGrams,
        genotype: meta.genotypeRaw ? parseGenotypeString(meta.genotypeRaw, species) : [],
        genotypeRaw: meta.genotypeRaw,
        registrationNumber: meta.registrationNumber,
        grandChampionNumber: meta.grandChampionNumber,
        legsCount: meta.legsCount,
        cageLocation: meta.cageLocation || '',
        breederName: meta.breederName || '',
        ownerName: meta.ownerName || '',
        ...(meta.rufusLevel ? { rufusLevel: meta.rufusLevel } : {}),
        ...(meta.ownershipType ? { ownershipType: meta.ownershipType } : {}),
        ...(meta.needsAttention !== undefined ? { needsAttention: meta.needsAttention } : {}),
        ...(meta.culled !== undefined ? { culled: meta.culled } : {}),
        ...(meta.cullDateIso ? { cullDateIso: meta.cullDateIso } : {}),
        ...(meta.cullReason ? { cullReason: meta.cullReason } : {}),
        ...(meta.cullKind ? { cullKind: meta.cullKind } : {}),
        ...(meta.forSale !== undefined ? { forSale: meta.forSale } : {}),
        ...(meta.askingPriceCents ? { askingPriceCents: meta.askingPriceCents } : {}),
        ...(meta.saleNotes ? { saleNotes: meta.saleNotes } : {}),
        ...(meta.soldDateIso ? { soldDateIso: meta.soldDateIso } : {}),
        ...(meta.salePriceCents ? { salePriceCents: meta.salePriceCents } : {}),
        ...(meta.buyerName ? { buyerName: meta.buyerName } : {}),
        ...(meta.deceasedDateIso ? { deceasedDateIso: meta.deceasedDateIso } : {}),
        ...(meta.deathCause ? { deathCause: meta.deathCause } : {}),
        ...(meta.confirmedCarrierOf?.length ? { confirmedCarrierOf: meta.confirmedCarrierOf } : {}),
        ...(meta.suspectedCarrierOf?.length ? { suspectedCarrierOf: meta.suspectedCarrierOf } : {}),
        ...(meta.clearedCarrierOf?.length ? { clearedCarrierOf: meta.clearedCarrierOf } : {}),
        ...(incomingCustomFields ? { customFields: incomingCustomFields } : {}),
        ...(meta.importShowName ? { importShowName: meta.importShowName } : {}),
        ...(meta.importShowAward ? { importShowAward: meta.importShowAward } : {}),
        sireId: '',
        damId: '',
        notes: meta.notes,
        createdAt: preexisting?.animal.createdAt || ts,
        // A roster round trip keeps the file's own stamp when it had one; other formats stamp now.
        updatedAt: meta.updatedAt || ts,
      };
      animalsById.set(finalId, created);
      if (markAsRealSubject || preexisting) {
        resolvedRealAnimalIds.add(finalId);
      }
      registerToken(species, meta.tattoo, finalId);
      registerToken(species, meta.registrationNumber, finalId);
      registerToken(species, meta.name, finalId);
      return created;
    };

    const linkParentSafe = (
      child: Animal,
      role: 'sire' | 'dam',
      parent: Pick<Animal, 'id'>
    ) => {
      if (child.id === parent.id) return;
      if (role === 'sire' && child.sireId !== parent.id) {
        child.sireId = parent.id;
        parentLinksResolved++;
      } else if (role === 'dam' && child.damId !== parent.id) {
        child.damId = parent.id;
        parentLinksResolved++;
      }
    };

    const binaryUnsupportedNames: string[] = [];
    /** Animals whose chart named a show. The importer turns each into one `ShowEvent` at preview time. */
    const showHintsByAnimalId = new Map<string, { showName: string; showAward: string }>();
    const markShowHint = (meta: ParsedCellMeta, animalId: string) => {
      if (!meta.showName || showHintsByAnimalId.has(animalId)) return;
      showHintsByAnimalId.set(animalId, { showName: meta.showName, showAward: meta.showAward });
    };

  return {
    ts,
    warnings,
    diagnostics,
    workingSpeciesProfiles,
    newSpeciesProfiles,
    speciesDetectedSet,
    ensurePedigreeImportSpecies,
    animalsById,
    existingWorkspaceById,
    matchedExistingByAnimalId,
    likelyMatches,
    animalLookup,
    tagCollisions,
    foldConflicts,
    get duplicateRowCount() { return duplicateRowCount; },
    resolvedRealAnimalIds,
    registerToken,
    csvTables,
    unresolvedParentLinks,
    get csvDateWindowLeftOutCount() { return csvDateWindowLeftOutCount; },
    set csvDateWindowLeftOutCount(v: number) { csvDateWindowLeftOutCount = v; },
    get parentLinksResolved() { return parentLinksResolved; },
    set parentLinksResolved(v: number) { parentLinksResolved = v; },
    get placeholderAncestorsCreated() { return placeholderAncestorsCreated; },
    set placeholderAncestorsCreated(v: number) { placeholderAncestorsCreated = v; },
    pendingCsvParentRows,
    csvPhotoRefs,
    showHintsByAnimalId,
    markShowHint,
    findExistingWorkspaceParent,
    resolveOrInsertAnimal,
    linkParentSafe,
    binaryUnsupportedNames,
    ocrScannerEnabled: options.ocrScannerEnabled === true,
  };
}
