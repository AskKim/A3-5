/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads pedigree text: finds a likely same-name animal in the herd, turns ancestor cell lines into fields, and guesses sex and species from loose wording.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pedigree text helpers: `findLikelyNameMatch` writes the keeper match sentence without merging; `parseAncestorTextLines` splits show name and award, headings, dates and weights; `normalizeSexLoose` and `detectSpeciesFromText` handle loose values.
 */

import type { ParsedCellMeta } from './types';
import {
  Animal,
  BiologicalSex,
  PREDEFINED_SPECIES_PRESETS,
  findSameNameHerdAnimals,
  normalizeFlexibleDateIso,
  parseFlexibleWeightToGrams,
  sanitizePlainText,
  sanitizeSingleLineText,
} from './shared';

/**
 * Finds a herd animal with the same name in the same species and writes the keeper line that says
 * why it looks like a match: same name, plus agreeing tattoo or birth date. It never merges a row.
 */
export function findLikelyNameMatch(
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
    name: sanitizeSingleLineText(displayName, 2e4),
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
