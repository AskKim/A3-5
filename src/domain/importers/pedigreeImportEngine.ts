/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the scaffolding the spreadsheet/JSON pedigree import shares — the working
 * import state, the parent-link bookkeeping and the preview the importer panel shows.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared engine for the pedigree importer (`src/domain/importers/pedigreeImportEngine.ts`).
 *
 * `csvPedigreeImporter.ts` owns the CSV/TSV/pipe and JSON reader. The mutable import state, the
 * resolved genotype parsing, the ancestor cell parser and `buildPedigreeImportPreview` live here so
 * a stub can drop the reader module without breaking the preview shape.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL: 100% pure TypeScript, zero DOM dependencies.
 */

import { fnv1a32Base36 } from '@engine/primitives/crypto';
import { parseGenotypeString } from '../geneticsEngine';
import { sanitizePlainText, sanitizeSingleLineText, slugifySegment } from '../inputSanitization';
import {
  Animal,
  BiologicalSex,
  SHOW_AWARD_OPTIONS,
  ShowEvent,
  WorkspaceSnapshot,
  ClearedCarrierRecord,
  isAnimalArchived,
  isSampleRecordAnimal,
  isSameSpecies,
  nowIsoUtc,
  PREDEFINED_SPECIES_PRESETS,
  SpeciesProfile,
  WeightUnit,
} from '../models';
import {
  normalizeFlexibleDateIso,
  parseFlexibleWeightToGrams,
} from '@engine/codecs/archiveAndCsvUtils';
import {
  AnimalImportConflict,
  AnimalImportLikelyMatch,
  buildAnimalContradictions,
  mergeSampleParentImpacts,
  sampleParentImpactFor,
  findPreexistingAnimalMatch,
  findSameNameHerdAnimals,
  PreexistingAnimalMatch,
  rowFoldConflict,
  sanitizeImportedPedigreeLinks,
} from './conflictResolver';
import type { CsvTableColumnResolution } from './csvColumnMapper';
import { importDuplicateRowWarning } from './sharedImportReaders';
import { createMissingSpeciesProfile } from './herdBossNormalization';
import type {
  CsvTableMappingSummary,
  DetectedTableDiagnostic,
  ImporterRunOptions,
  PlatformImportPreview,
  UnresolvedParentLink,
} from './importerTypes';

/**
 * Finds a herd animal with the same name in the same species and writes the keeper line that says
 * why it looks like a match: same name, plus agreeing tattoo or birth date. It never merges a row.
 */
function findLikelyNameMatch(
  existingAnimals: Animal[],
  params: { species: string; name?: string; tattoo?: string; birthDateIso?: string }
): string | null {
  const normalizeImportKey = (val: string | undefined | null) => (val || '').trim().toLowerCase();
  const nameNorm = normalizeImportKey(params.name);
  if (!nameNorm) return null;
  const tattooNorm = normalizeImportKey(params.tattoo);
  const dobNorm = normalizeImportKey(params.birthDateIso);
  const sameName = findSameNameHerdAnimals(existingAnimals, params.species, params.name);
  if (sameName.length === 0) return null;
  const best =
    sameName.find(
      (a) =>
        (tattooNorm && normalizeImportKey(a.tattoo) === tattooNorm) ||
        (dobNorm && normalizeImportKey(a.birthDateIso) === dobNorm)
    ) ?? sameName[0];
  const sameTattoo = !!(tattooNorm && normalizeImportKey(best.tattoo) === tattooNorm);
  const sameBirthDate = !!(dobNorm && normalizeImportKey(best.birthDateIso) === dobNorm);
  return `${params.name} matches ${best.name}. Same name${sameTattoo ? ' · tattoo agrees' : ''}${sameBirthDate ? ' · birth date agrees' : ''}${sameName.length > 1 ? ` · ${sameName.length} share this name` : ''}.`;
}

export function pedigreeImportEntityId(prefix: string, species: string, seed: string): string {
  const sSlug = slugifySegment(species, 'item');
  const cleanSeed = seed.trim().toLowerCase();
  return `${prefix}-${sSlug}-${fnv1a32Base36(cleanSeed)}`;
}

export interface ParsedCellMeta {
  name: string;
  tattoo: string;
  variety: string;
  breed: string;
  weightGrams: number;
  birthDateIso: string;
  registrationNumber: string;
  grandChampionNumber: string;
  legsCount: number;
  genotypeRaw: string;
  sex: BiologicalSex;
  notes: string;
  /**
   * A show sheet the chart names in full ("MAC Convention 2024"), kept verbatim so the card that
   * creates the show can use the breeder's own words. Never a stand-in for a leg count.
   */
  showName: string;
  /** The award exactly as the chart wrote it; the card maps it to a code when one matches. */
  showAward: string;
  isUnknown: boolean;
}

/** Labels that introduce a named show on a pedigree chart, e.g. `Show: MAC 2024` or `Show Wins: …`. */
const SHOW_LABEL_RE = /^(?:show\s*(?:wins?|results?)?|legs?\s*(?:at|from)|wins?\s*:?\s*show)\s*:\s*(.+)$/i;

/**
 * Reads a show line into its show name and award text.
 *
 * ARBA writes a show as `Show: MAC Convention 2024 — BOB` or `Show: MAC 2024, 3 legs`. The text left
 * of the award is the show name, the rest is the award as written. A line that only counts legs
 * (`Legs: 3`, `Show: 3 legs`) is not a named show — it stays a plain `level` count — so a number can
 * never invent a show the breeder did not record.
 */
function parseShowLine(rawShowLine: string): { showName: string; showAward: string } | null {
  const text = sanitizeSingleLineText(rawShowLine, 240).trim();
  if (!text || /^(?:\d+\s*legs?|no\s*show|none|n\/a|-)$/i.test(text)) return null;
  if (/^\d+$/.test(text)) return null;
  // A separator ends the show name: a dash, a bar, a comma before a capitalised award, or a comma
  // before an award code in capitals (`MAC 2024, BOB`). `MAC 2024, Best Opp` keeps its whole text.
  const parts = text
    .split(/\s+[—-]\s+|\s*\|\s*|\s*;\s*|,\s*(?=[A-Z])/)
    .map((p) => p.trim())
    .filter(Boolean);
  const awardPart = parts.length > 1 ? parts[parts.length - 1] : '';
  const name = (awardPart ? parts.slice(0, -1).join(' — ') : text).replace(/[,.]?\s*\d+\s*legs?$/i, '').trim();
  if (!name) return null;
  return { showName: name, showAward: awardPart };
}

/** A heading with its value, e.g. `Ear Tag: CP-1`; no such token is ever a name. */
const FIELD_HEADING_RE = /^[A-Za-z][A-Za-z .&'()/-]{0,30}:/;

export function parseAncestorTextLines(
  lines: string[],
  defaultSex: BiologicalSex,
  weightHintUnit?: string
): ParsedCellMeta {
  const joined = lines.join(' · ');
  const isEmptyOrUnknown =
    lines.length === 0 ||
    lines.every((l) =>
      /^(?:unknown|none|n\/a|na|-|—|\?|(?:buck|doe|sire|dam|ram|ewe|bull|cow|boar|sow|stallion|mare|male|female)\s*(?:-|—|:)?\s*unknown)$/i.test(
        l.trim()
      )
    );

  if (isEmptyOrUnknown) {
    return {
      name: '',
      tattoo: '',
      variety: '',
      breed: '',
      weightGrams: 0,
      birthDateIso: '',
      registrationNumber: '',
      grandChampionNumber: '',
      legsCount: 0,
      genotypeRaw: '',
      sex: defaultSex,
      notes: '',
      showName: '',
      showAward: '',
      isUnknown: true,
    };
  }

  // A cell that copies a column heading with its value (`Ear Tag: CP-1`) names nothing: taken as a
  // name it made an animal called "Ear Tag: CP-1". Only a `Name:` value, or an unlabelled first
  // line, is a name; every other heading is read by its own field below.
  let name = '';
  let tattoo = '';
  let variety = '';
  let breed = '';
  let weightGrams = 0;
  let birthDateIso = '';
  let registrationNumber = '';
  let grandChampionNumber = '';
  let legsCount = 0;
  let genotypeRaw = '';
  let sex: BiologicalSex = defaultSex;
  let showName = '';
  let showAward = '';
  const extraParts: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const tokens = lines[i].split(/\s*[·|•;]\s*/).map((t) => t.trim()).filter(Boolean);
    for (let tIdx = 0; tIdx < tokens.length; tIdx++) {
      const tok = tokens[tIdx];
      if (i === 0 && tIdx === 0) {
        const labelledName = tok.match(/^(?:name|animal|sire|dam)\s*:\s*(.+)$/i);
        if (labelledName) {
          name = labelledName[1].trim();
          continue;
        }
        if (!FIELD_HEADING_RE.test(tok)) {
          name = tok;
          continue;
        }
      }

      const idMatch = tok.match(/^(?:id|ear(?:\s*tag|\s*#)?|tattoo|tat\.?)\s*:?\s*(.+)$/i);
      if (idMatch && !tattoo) {
        tattoo = sanitizeSingleLineText(idMatch[1], 60);
        continue;
      }

      const dobMatch = tok.match(/^(?:dob|born|birth(?:\s*date)?)\s*:?\s*(.+)$/i);
      if (dobMatch && !birthDateIso) {
        birthDateIso = normalizeFlexibleDateIso(dobMatch[1]);
        continue;
      }

      const regMatch = tok.match(/^(?:reg(?:istration)?(?:\s*#|\s*no\.?)?)\s*:?\s*(.+)$/i);
      if (regMatch && !registrationNumber) {
        registrationNumber = sanitizeSingleLineText(regMatch[1], 60);
        continue;
      }

      const gcMatch = tok.match(/^(?:gc|grand\s*champ(?:ion)?(?:\s*#)?)\s*:?\s*(.+)$/i);
      if (gcMatch && !grandChampionNumber) {
        grandChampionNumber = sanitizeSingleLineText(gcMatch[1], 60);
        continue;
      }

      const legsMatch = tok.match(/^legs?\s*:?\s*(\d+)$/i);
      if (legsMatch) {
        legsCount = Math.max(0, Number(legsMatch[1]) || 0);
        continue;
      }

      const wtMatch = tok.match(/^(?:wt|weight)\s*:?\s*(.+)$/i);
      if (wtMatch && weightGrams === 0) {
        weightGrams = parseFlexibleWeightToGrams(wtMatch[1], weightHintUnit);
        continue;
      }

      if (
        !weightGrams &&
        /^\d+(?:\.\d+)?\s*(?:lbs?|#|oz|g|gm|grams?|kg)\b/i.test(tok)
      ) {
        weightGrams = parseFlexibleWeightToGrams(tok, weightHintUnit);
        continue;
      }

      const varMatch = tok.match(/^(?:var(?:iety)?|color|coat)\s*:?\s*(.+)$/i);
      if (varMatch && !variety) {
        variety = sanitizeSingleLineText(varMatch[1], 100);
        continue;
      }

      const showMatch = tok.match(SHOW_LABEL_RE);
      if (showMatch && !showName) {
        const show = parseShowLine(showMatch[1]);
        if (show) {
          showName = show.showName;
          showAward = show.showAward;
          continue;
        }
      }

      // A chart may write one `Breed & Variety: New Zealand, Broken Red` line; read both halves instead of
      // letting the whole line become the breed.
      const breedMatch =
        tok.match(/^breed\s*(?:&|and)\s*variety\s*:?\s*(.+)$/i) ??
        tok.match(/^breed\s*:?\s*(.+)$/i);
      if (breedMatch && !breed) {
        const parts = breedMatch[1].split(/\s+-\s+|\s*,\s*/);
        breed = sanitizeSingleLineText(parts[0].trim(), 100);
        if (parts[1] && !variety) variety = sanitizeSingleLineText(parts[1].trim(), 100);
        continue;
      }

      const sexMatch = tok.match(/^sex\s*:?\s*(.+)$/i);
      if (sexMatch) {
        sex = normalizeSexLoose(sexMatch[1], defaultSex);
        continue;
      }

      const genoMatch = tok.match(/^(?:geno(?:type)?)\s*:?\s*(.+)$/i);
      if (genoMatch && !genotypeRaw) {
        genotypeRaw = sanitizeSingleLineText(genoMatch[1], 120);
        continue;
      }

      // Heuristic variety/color if no label and on line >= 1. A `Label: value` token is not a
      // color word, so it must not be borrowed as the variety (`Name: Copper` was doing that).
      if (
        !variety &&
        i > 0 &&
        tok.length >= 3 &&
        tok.length <= 40 &&
        !/\d/.test(tok) &&
        !/^(?:unknown|none)$/i.test(tok) &&
        !FIELD_HEADING_RE.test(tok)
      ) {
        variety = tok;
        continue;
      }

      if (tok && tok !== name) {
        extraParts.push(tok);
      }
    }
  }

  // Extract parenthetical tattoo if embedded in name e.g. "Oakridge Bramble (OR-101)"
  const parenTag = name.match(/^(.+?)\s*\(([A-Za-z0-9#-]{2,20})\)\s*$/);
  if (parenTag && !tattoo) {
    name = parenTag[1].trim();
    tattoo = parenTag[2].trim();
  }

  const displayName = name || tattoo || 'Imported Ancestor';
  return {
    name: sanitizeSingleLineText(displayName, 180),
    tattoo,
    variety,
    breed,
    weightGrams,
    birthDateIso,
    registrationNumber,
    grandChampionNumber,
    legsCount,
    genotypeRaw,
    sex,
    notes: extraParts.length > 0 && joined.length <= 300 ? '' : sanitizePlainText(extraParts.join(' · '), 500),
    showName,
    showAward,
    isUnknown: false,
  };
}

export function normalizeSexLoose(raw: string | undefined, fallback: BiologicalSex = 'Unknown'): BiologicalSex {
  const s = (raw || '').trim().toLowerCase();
  if (!s) return fallback;
  if (
    /^(?:m|male|buck|ram|bull|boar|stallion|stud|rooster|cock|drake|gander|tom|billy|jack|hob|dog|sire)$/.test(
      s
    ) ||
    /\b(?:male|buck|ram|bull|boar|stallion|sire)\b/.test(s)
  ) {
    return 'Male';
  }
  if (
    /^(?:f|female|doe|ewe|cow|heifer|sow|gilt|mare|hen|duck|goose|queen|nanny|jenny|jill|bitch|dam)$/.test(
      s
    ) ||
    /\b(?:female|doe|ewe|cow|heifer|sow|mare|dam)\b/.test(s)
  ) {
    return 'Female';
  }
  return fallback;
}

export function detectSpeciesFromText(
  rawText: string,
  _fileName: string,
  fallbackSpecies: string
): string {
  // The filename is accepted for existing callers but never read (MESSY-2): a species word
  // inside a filename, such as "cat" inside "duplicate-tags.csv", must not pick the species.
  const combined = rawText.slice(0, 2500).toLowerCase();
  for (const preset of PREDEFINED_SPECIES_PRESETS) {
    const pLower = preset.name.toLowerCase();
    if (combined.includes(pLower)) return preset.name;
  }
  if (/\b(?:arba|kindling|hutch|holland lop|mini rex|netherland dwarf|lionhead|new zealand)\b/.test(combined)) {
    return 'Rabbit';
  }
  if (/\b(?:kidding|adga|nigerian dwarf|boer|nubian|lamancha|alpine|saanen|wether)\b/.test(combined)) {
    return 'Goat';
  }
  if (/\b(?:lambing|ewe|ram|suffolk|dorper|katahdin|hampshire)\b/.test(combined)) {
    return 'Sheep';
  }
  if (/\b(?:calving|heifer|bull|steer|angus|hereford|holstein|simmental)\b/.test(combined)) {
    return 'Cattle';
  }
  if (/\b(?:farrowing|boar|sow|gilt|berkshire|duroc|yorkshire|kunekune)\b/.test(combined)) {
    return 'Swine / Pig';
  }
  if (/\b(?:cavy|cavies|guinea pig|abyssinian|american cavy|peruvian|silkie|teddy)\b/.test(combined)) {
    return 'Guinea Pig';
  }
  return fallbackSpecies || 'Rabbit';
}

/** File families the shared pedigree parser reads; each registered importer picks one. */
export type PedigreeImportScope = 'tables' | 'formal-pedigree-html';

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
      },
      seedHint: string,
      defaultBreed = '',
      markAsRealSubject = false,
      countDuplicateRows = false
    ): Animal => {
      const spLower = species.trim().toLowerCase();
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
