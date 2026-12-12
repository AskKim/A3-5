/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turns the text read from a paper pedigree into records, and places them in a queue for you to check. Where the words sit on the scan, and the queue entry itself, live beside it in `pedigreeOcrLayoutAndPreview.ts`.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Paper Pedigree OCR Parser & Import Review Queue Bridge
 * (`src/domain/importers/pedigreeOcrParser.ts`).
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with zero browser DOM (`window`, `document`, `File`, `Blob`) dependencies.
 *
 * Parses raw OCR text + optional 2D word bounding boxes (from Tesseract.js, Chromium
 * `TextDetector`, or extracted searchable PDF text operators) into an editable 15-slot
 * 3-generation pedigree draft (`Subject` + `Sire`/`Dam` + `PGS`/`PGD`/`MGS`/`MGD` +
 * `SSS`..`DDD`), extracting ancestor names, ear tattoos/IDs, weights, birth dates,
 * varieties/breeds, and ARBA registration / Grand Champion numbers directly into
 * `PlatformImportPreview` for the Import Review Queue.
 *
 * The 2D word-box layout, the line heuristics and the preview builder moved unchanged into
 * `pedigreeOcrLayoutAndPreview.ts`, which imports the slot model and line parser from here, so the
 * two modules form no cycle.
 */

import { sanitizePlainText, sanitizeSingleLineText } from '../inputSanitization';
import { Animal, BiologicalSex, formatWeight, WeightUnit } from '../models';
import { gramsFromPoundsOunces } from '@engine/primitives/weightUnits';
import { normalizeFlexibleDateIso, parseFlexibleWeightToGrams } from '@engine/codecs/archiveAndCsvUtils';

export type PedigreeOcrSlotKey =
  | 'subject'
  | 'sire'
  | 'dam'
  | 'pgs'
  | 'pgd'
  | 'mgs'
  | 'mgd'
  | 'sss'
  | 'ssd'
  | 'sds'
  | 'sdd'
  | 'dss'
  | 'dsd'
  | 'dds'
  | 'ddd';

interface PedigreeOcrSlotDescriptor {
  key: PedigreeOcrSlotKey;
  label: string;
  shortLabel: string;
  generation: 0 | 1 | 2 | 3;
  slotIndex: number;
  defaultSex: BiologicalSex;
  childKey: PedigreeOcrSlotKey | null;
  linkSide: 'sire' | 'dam' | null;
}

export const PEDIGREE_OCR_SLOT_DESCRIPTORS: readonly PedigreeOcrSlotDescriptor[] = [
  {
    key: 'subject',
    label: 'Subject Animal',
    shortLabel: 'Subject',
    generation: 0,
    slotIndex: 0,
    defaultSex: 'Unknown',
    childKey: null,
    linkSide: null,
  },
  {
    key: 'sire',
    label: 'Sire (Father · Gen 1)',
    shortLabel: 'Sire',
    generation: 1,
    slotIndex: 0,
    defaultSex: 'Male',
    childKey: 'subject',
    linkSide: 'sire',
  },
  {
    key: 'dam',
    label: 'Dam (Mother · Gen 1)',
    shortLabel: 'Dam',
    generation: 1,
    slotIndex: 1,
    defaultSex: 'Female',
    childKey: 'subject',
    linkSide: 'dam',
  },
  {
    key: 'pgs',
    label: "Paternal Grandsire (Sire's Sire · Gen 2)",
    shortLabel: 'PGS',
    generation: 2,
    slotIndex: 0,
    defaultSex: 'Male',
    childKey: 'sire',
    linkSide: 'sire',
  },
  {
    key: 'pgd',
    label: "Paternal Granddam (Sire's Dam · Gen 2)",
    shortLabel: 'PGD',
    generation: 2,
    slotIndex: 1,
    defaultSex: 'Female',
    childKey: 'sire',
    linkSide: 'dam',
  },
  {
    key: 'mgs',
    label: "Maternal Grandsire (Dam's Sire · Gen 2)",
    shortLabel: 'MGS',
    generation: 2,
    slotIndex: 2,
    defaultSex: 'Male',
    childKey: 'dam',
    linkSide: 'sire',
  },
  {
    key: 'mgd',
    label: "Maternal Granddam (Dam's Dam · Gen 2)",
    shortLabel: 'MGD',
    generation: 2,
    slotIndex: 3,
    defaultSex: 'Female',
    childKey: 'dam',
    linkSide: 'dam',
  },
  {
    key: 'sss',
    label: "Sire's Sire's Sire (Gen 3)",
    shortLabel: 'SSS',
    generation: 3,
    slotIndex: 0,
    defaultSex: 'Male',
    childKey: 'pgs',
    linkSide: 'sire',
  },
  {
    key: 'ssd',
    label: "Sire's Sire's Dam (Gen 3)",
    shortLabel: 'SSD',
    generation: 3,
    slotIndex: 1,
    defaultSex: 'Female',
    childKey: 'pgs',
    linkSide: 'dam',
  },
  {
    key: 'sds',
    label: "Sire's Dam's Sire (Gen 3)",
    shortLabel: 'SDS',
    generation: 3,
    slotIndex: 2,
    defaultSex: 'Male',
    childKey: 'pgd',
    linkSide: 'sire',
  },
  {
    key: 'sdd',
    label: "Sire's Dam's Dam (Gen 3)",
    shortLabel: 'SDD',
    generation: 3,
    slotIndex: 3,
    defaultSex: 'Female',
    childKey: 'pgd',
    linkSide: 'dam',
  },
  {
    key: 'dss',
    label: "Dam's Sire's Sire (Gen 3)",
    shortLabel: 'DSS',
    generation: 3,
    slotIndex: 4,
    defaultSex: 'Male',
    childKey: 'mgs',
    linkSide: 'sire',
  },
  {
    key: 'dsd',
    label: "Dam's Sire's Dam (Gen 3)",
    shortLabel: 'DSD',
    generation: 3,
    slotIndex: 5,
    defaultSex: 'Female',
    childKey: 'mgs',
    linkSide: 'dam',
  },
  {
    key: 'dds',
    label: "Dam's Dam's Sire (Gen 3)",
    shortLabel: 'DDS',
    generation: 3,
    slotIndex: 6,
    defaultSex: 'Male',
    childKey: 'mgd',
    linkSide: 'sire',
  },
  {
    key: 'ddd',
    label: "Dam's Dam's Dam (Gen 3)",
    shortLabel: 'DDD',
    generation: 3,
    slotIndex: 7,
    defaultSex: 'Female',
    childKey: 'mgd',
    linkSide: 'dam',
  },
];

export interface OcrWordBox {
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  confidence?: number;
}

export interface OcrScannedPageInput {
  pageIndex?: number;
  sourceFileName: string;
  rawText: string;
  imageWidth?: number;
  imageHeight?: number;
  words?: OcrWordBox[];
  confidence?: number;
  engine?: string;
}

export interface PedigreeOcrSlotDraft {
  slotKey: PedigreeOcrSlotKey;
  label: string;
  shortLabel: string;
  generation: 0 | 1 | 2 | 3;
  name: string;
  tattoo: string;
  registrationNumber: string;
  grandChampionNumber: string;
  legsCount: number;
  weightText: string;
  weightGrams: number;
  breed: string;
  variety: string;
  birthDateIso: string;
  genotypeRaw: string;
  sex: BiologicalSex;
  notes: string;
  confidence: number;
  rawSnippet: string;
  included: boolean;
}

export interface PedigreeOcrParseResult {
  slots: PedigreeOcrSlotDraft[];
  detectedSpecies: string;
  detectedBreed: string;
  sanitizedRawText: string;
  layoutMode: 'bounding_box_tree' | 'line_heuristic' | 'manual_empty';
  populatedSlotCount: number;
  warnings: string[];
}

export function createEmptyPedigreeOcrSlots(defaultBreed = ''): PedigreeOcrSlotDraft[] {
  return PEDIGREE_OCR_SLOT_DESCRIPTORS.map((desc) => ({
    slotKey: desc.key,
    label: desc.label,
    shortLabel: desc.shortLabel,
    generation: desc.generation,
    name: '',
    tattoo: '',
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    weightText: '',
    weightGrams: 0,
    breed: defaultBreed,
    variety: '',
    birthDateIso: '',
    genotypeRaw: '',
    sex: desc.defaultSex,
    notes: '',
    confidence: 0,
    rawSnippet: '',
    included: false,
  }));
}

function normalizeSexLoose(
  raw: string | undefined,
  fallback: BiologicalSex = 'Unknown'
): BiologicalSex {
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

export function parseOcrWeightSegment(
  raw: string,
  preferredUnit: WeightUnit = 'lbs_oz'
): { weightGrams: number; weightText: string } {
  const clean = raw.trim();
  if (!clean) return { weightGrams: 0, weightText: '' };

  // Handle ARBA lbs-oz shorthand like "4# 8oz", "4 lb 8 oz", "4 lbs. 8 oz.", "4 lb 8"
  const lbOzBare = clean.match(
    /^(\d+(?:\.\d+)?)\s*(?:#|lbs?\.?|pounds?)\s*(\d+(?:\.\d+)?)\s*(?:oz\.?|ounces?)?$/i
  );
  if (lbOzBare) {
    const lbs = Number(lbOzBare[1]);
    const oz = Number(lbOzBare[2]);
    if (Number.isFinite(lbs) && Number.isFinite(oz) && lbs >= 0 && oz >= 0 && oz < 16) {
      const grams = gramsFromPoundsOunces(lbs, oz);
      return { weightGrams: grams, weightText: formatWeight(grams, preferredUnit) };
    }
  }

  // Handle ARBA dot/dash notation like "4.08#" or "4-8#"
  const dotPound = clean.match(/^(\d{1,2})[-.](\d{1,2})\s*(?:#|lbs?\.?)$/i);
  if (dotPound) {
    const lbs = Number(dotPound[1]);
    const oz = Number(dotPound[2]);
    if (Number.isFinite(lbs) && Number.isFinite(oz) && oz >= 0 && oz < 16) {
      const grams = gramsFromPoundsOunces(lbs, oz);
      return { weightGrams: grams, weightText: formatWeight(grams, preferredUnit) };
    }
  }

  const grams = parseFlexibleWeightToGrams(clean);
  if (grams > 0) {
    return { weightGrams: grams, weightText: formatWeight(grams, preferredUnit) };
  }
  return { weightGrams: 0, weightText: '' };
}

function isUnknownPlaceholderLine(line: string): boolean {
  return /^(?:unknown|none|n\/a|na|-|—|\?|(?:buck|doe|sire|dam|ram|ewe|bull|cow|boar|sow|stallion|mare|male|female)\s*(?:-|—|:)?\s*unknown)$/i.test(
    line.trim()
  );
}

export function isBoilerplatePedigreeLine(line: string): boolean {
  const s = line.trim();
  if (!s) return true;
  if (/^[_=\-|*•·.]{2,}$/.test(s)) return true;
  if (
    /^(?:pedigree(?:\s+certificate)?|certificate\s+of\s+pedigree|official\s+(?:\d+-generation\s+)?pedigree(?:\s*\(.*\))?|parents\s*(?:\(gen\s*1\))?|grandparents\s*(?:\(gen\s*2\))?|great[- ]?grandparents\s*(?:\(gen\s*3\))?|gen(?:eration)?\s*[1-8]|page\s*\d+(?:\s*of\s*\d+)?|arba\s+pedigree|i\s+hereby\s+certify\b.*|breeder\s+signature\s*:.*|notice\s*:\s*color\s+genetics\b.*|printed\s+\d{4}.*|wright\s+coi\s*:.*)$/i.test(
      s
    )
  ) {
    return true;
  }
  return false;
}

const ROLE_PREFIX_REGEX =
  /^(?:subject(?:\s+animal)?|animal|sire'?s\s+sire'?s\s+sire|sire'?s\s+sire'?s\s+dam|sire'?s\s+dam'?s\s+sire|sire'?s\s+dam'?s\s+dam|dam'?s\s+sire'?s\s+sire|dam'?s\s+sire'?s\s+dam|dam'?s\s+dam'?s\s+sire|dam'?s\s+dam'?s\s+dam|sire'?s\s+sire|sire'?s\s+dam|dam'?s\s+sire|dam'?s\s+dam|paternal\s+grand(?:sire|dam)|maternal\s+grand(?:sire|dam)|sire|dam|pgs|pgd|mgs|mgd|sss|ssd|sds|sdd|dss|dsd|dds|ddd)\s*(?:\([^)]*\))?\s*[:\-–—]\s*/i;

/**
 * Extracts structured animal fields (name, ear tattoo/ID, ARBA registration #, GC #,
 * legs, weight, variety, breed, DOB, genotype, sex) from an OCR block's text lines.
 */
export function parsePedigreeSlotLines(
  lines: string[],
  defaultSex: BiologicalSex,
  preferredUnit: WeightUnit = 'lbs_oz'
): {
  name: string;
  tattoo: string;
  registrationNumber: string;
  grandChampionNumber: string;
  legsCount: number;
  weightText: string;
  weightGrams: number;
  breed: string;
  variety: string;
  birthDateIso: string;
  genotypeRaw: string;
  sex: BiologicalSex;
  notes: string;
  isUnknown: boolean;
} {
  const cleanedLines = lines
    .map((l) => sanitizeSingleLineText(l, 260))
    .filter((l) => l.length > 0 && !isBoilerplatePedigreeLine(l));

  if (cleanedLines.length === 0 || cleanedLines.every(isUnknownPlaceholderLine)) {
    return {
      name: '',
      tattoo: '',
      registrationNumber: '',
      grandChampionNumber: '',
      legsCount: 0,
      weightText: '',
      weightGrams: 0,
      breed: '',
      variety: '',
      birthDateIso: '',
      genotypeRaw: '',
      sex: defaultSex,
      notes: '',
      isUnknown: true,
    };
  }

  let name = '';
  let tattoo = '';
  let registrationNumber = '';
  let grandChampionNumber = '';
  let legsCount = 0;
  let weightGrams = 0;
  let weightText = '';
  let breed = '';
  let variety = '';
  let birthDateIso = '';
  let genotypeRaw = '';
  let sex: BiologicalSex = defaultSex;
  const extraParts: string[] = [];

  for (let lineIdx = 0; lineIdx < cleanedLines.length; lineIdx++) {
    let line = cleanedLines[lineIdx];
    if (lineIdx === 0) {
      line = line.replace(ROLE_PREFIX_REGEX, '').trim();
    }

    // Split inline metadata separators (·, |, •, ;) OR multi-label spacing
    const segments = line
      .split(/\s*[·|•;]\s*/)
      .map((t) => t.trim())
      .filter(Boolean);

    for (let segIdx = 0; segIdx < segments.length; segIdx++) {
      let tok = segments[segIdx];

      // Extract inline labeled fields from compound lines like "Ear: OR-101 Reg: 4412A Wt: 4# 8oz"
      const inlineMatches: Array<{ end: number }> = [];
      const inlineFieldRegex =
        /\b(name|animal|ear(?:\s*tag|\s*no\.?|\s*#)?|tattoo\s*(?:\/|\s+)?id|tattoo|tat\.?|id|arba\s*reg(?:\.|istration)?(?:\s*no\.?|\s*#)?|reg(?:\.|istration)?(?:\s*no\.?|\s*#)?|gc(?:\s*no\.?|\s*#)?|grand\s*champ(?:ion)?(?:\s*no\.?|\s*#)?|legs?|wt\.?|weight|dob|born|kindled|whelped|birth\s*date|breed\s*(?:&|and)\s*var(?:iety)?|breed|var(?:iety)?|color|coat|geno(?:type)?|sex)(?:\s*[:#=]\s*|\s+(?=\S))/gi;

      const labelHits: Array<{ key: string; start: number; valStart: number }> = [];
      let m: RegExpExecArray | null;
      while ((m = inlineFieldRegex.exec(tok)) !== null) {
        // Avoid matching short tokens mid-sentence without explicit ':'/'#'/'=' punctuation
        const keyLower = m[1].toLowerCase().trim();
        const hasPunct = /[:#=]/.test(m[0].slice(m[1].length));
        if (m.index > 0 && !hasPunct && /^(?:name|animal|id|ear|gc|color|coat|var|legs?)$/i.test(keyLower)) {
          continue;
        }
        // Avoid splitting "GC: GC-88" inside its own value
        const prevSlice = tok.slice(Math.max(0, m.index - 6), m.index);
        if (/[:#=]\s*$/.test(prevSlice)) {
          continue;
        }
        labelHits.push({
          key: keyLower,
          start: m.index,
          valStart: m.index + m[0].length,
        });
      }
      void inlineMatches;

      if (labelHits.length >= 2) {
        // Leading unlabelled portion before first label is likely the name
        const leadingText = tok.slice(0, labelHits[0].start).trim();
        if (leadingText && !name && lineIdx === 0 && segIdx === 0) {
          name = leadingText.replace(/^(?:name|animal)\s*[:\-]\s*/i, '').trim();
        }
        const subTokens: string[] = [];
        for (let k = 0; k < labelHits.length; k++) {
          const end = k + 1 < labelHits.length ? labelHits[k + 1].start : tok.length;
          const chunk = tok.slice(labelHits[k].start, end).trim();
          if (chunk) subTokens.push(chunk);
        }
        segments.splice(segIdx, 1, ...subTokens);
        tok = segments[segIdx];
      }

      // Explicit "Name:" or "Animal:" label overrides any banner header line
      const explicitNameMatch = tok.match(/^(?:name|animal)\s*[:=\-]\s*(.+)$/i);
      if (explicitNameMatch) {
        const val = sanitizeSingleLineText(explicitNameMatch[1], 140);
        if (val && !isUnknownPlaceholderLine(val)) {
          name = val;
        }
        continue;
      }

      if (
        lineIdx === 0 &&
        segIdx === 0 &&
        !name &&
        !/^(?:name|animal|id|ear(?:\s*tag|\s*no\.?|\s*#)?|tattoo|tat\.?|dob|born|kindled|birth|reg|arba\s*reg|gc|grand\s*champ|legs?|wt|weight|breed|var|variety|color|sex|geno|wright|printed)\b/i.test(
          tok
        )
      ) {
        name = tok.trim();
        continue;
      }

      // Ear tattoo / ID (supports "Tattoo/ID: OC-99" and "ID: OS-10")
      const idMatch = tok.match(
        /^(?:tattoo\s*(?:\/|\s+)?id|ear(?:\s*tag|\s*no\.?|\s*#)?|tattoo|tat\.?|id)(?:\s*[:#=\-]+\s*|\s+)(.+)$/i
      );
      if (idMatch && !tattoo) {
        const val = sanitizeSingleLineText(idMatch[1], 60);
        if (val && !isUnknownPlaceholderLine(val)) tattoo = val;
        continue;
      }

      // ARBA Registration #
      const regMatch = tok.match(
        /^(?:arba\s*)?(?:reg(?:istration)?(?:\s*no\.?|\s*#)?)(?:\s*[:#=\-]+\s*|\s+)(.+)$/i
      );
      if (regMatch && !registrationNumber) {
        const val = sanitizeSingleLineText(regMatch[1], 60);
        if (val && !isUnknownPlaceholderLine(val)) registrationNumber = val;
        continue;
      }

      // Grand Champion #
      const gcMatch = tok.match(
        /^(?:g\.?\s*c\.?|grand\s*champ(?:ion)?(?:\s*no\.?|\s*#)?)(?:\s*[:#=\-]+\s*|\s+)(.+)$/i
      );
      if (gcMatch && !grandChampionNumber) {
        const val = sanitizeSingleLineText(gcMatch[1], 60);
        if (val && !isUnknownPlaceholderLine(val)) grandChampionNumber = val;
        continue;
      }

      // Legs
      const legsLabelMatch = tok.match(/^legs?(?:\s*[:#=\-]+\s*|\s+)(\d{1,2})\b/i);
      const legsTrailingMatch = tok.match(/^(\d{1,2})\s*(?:arba\s*)?legs?\b/i);
      if (legsLabelMatch || legsTrailingMatch) {
        const count = Number((legsLabelMatch || legsTrailingMatch)![1]);
        if (Number.isFinite(count) && count >= 0 && count <= 50) {
          legsCount = Math.max(legsCount, count);
        }
        continue;
      }

      // Birth date
      const dobMatch = tok.match(
        /^(?:dob|born|kindled|whelped|birth(?:\s*date)?)(?:\s*[:=\-]+\s*|\s+)(.+)$/i
      );
      if (dobMatch && !birthDateIso) {
        birthDateIso = normalizeFlexibleDateIso(dobMatch[1]);
        continue;
      }

      // Weight (explicit label)
      const wtMatch = tok.match(/^(?:wt\.?|weight)(?:\s*[:=\-]+\s*|\s+)(.+)$/i);
      if (wtMatch && weightGrams === 0) {
        const parsedWt = parseOcrWeightSegment(wtMatch[1], preferredUnit);
        if (parsedWt.weightGrams > 0) {
          weightGrams = parsedWt.weightGrams;
          weightText = parsedWt.weightText;
          continue;
        }
      }

      // Inline unlabeled weight (e.g. "4# 8oz", "4 lbs 8 oz", "8.5 lbs", "3.2 kg")
      if (
        weightGrams === 0 &&
        /^\d+(?:\.\d+)?\s*(?:#|lbs?\.?|pounds?|oz\.?|ounces?|kg|grams?|gm?)\b/i.test(tok)
      ) {
        const parsedWt = parseOcrWeightSegment(tok, preferredUnit);
        if (parsedWt.weightGrams > 0) {
          weightGrams = parsedWt.weightGrams;
          weightText = parsedWt.weightText;
          continue;
        }
      }

      // Breed & Variety combined (e.g. "Breed & Variety: Holland Lop Broken Tort")
      const breedVarMatch = tok.match(/^breed\s*(?:&|and)\s*var(?:iety)?\s*[:=\-]+\s*(.+)$/i);
      if (breedVarMatch) {
        const val = sanitizeSingleLineText(breedVarMatch[1], 120);
        if (val && !variety) variety = val;
        continue;
      }

      // Breed
      const breedMatch = tok.match(/^breed(?:\s*[:=\-]+\s*|\s+)(.+)$/i);
      if (breedMatch && !breed) {
        breed = sanitizeSingleLineText(breedMatch[1], 100);
        continue;
      }

      // Variety / Color
      const varMatch = tok.match(/^(?:var(?:iety)?|color|coat)(?:\s*[:=\-]+\s*|\s+)(.+)$/i);
      if (varMatch && !variety) {
        variety = sanitizeSingleLineText(varMatch[1], 100);
        continue;
      }

      // Genotype
      const genoMatch = tok.match(/^geno(?:type)?(?:\s*[:=\-]+\s*|\s+)(.+)$/i);
      if (genoMatch && !genotypeRaw) {
        genotypeRaw = sanitizeSingleLineText(genoMatch[1], 120);
        continue;
      }

      // Sex
      const sexMatch = tok.match(/^sex(?:\s*[:=\-]+\s*|\s+)(.+)$/i);
      if (sexMatch) {
        sex = normalizeSexLoose(sexMatch[1], defaultSex);
        continue;
      }

      // Inline unlabeled ARBA date like "03/14/2024" or "2024-03-14"
      if (!birthDateIso && /^(?:\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[/. -]\d{1,2}[/. -]\d{2,4})$/.test(tok)) {
        const iso = normalizeFlexibleDateIso(tok);
        if (iso) {
          birthDateIso = iso;
          continue;
        }
      }

      // Heuristic unlabelled variety on line >= 1 (alphabetic color words like "Broken Tort", "Chestnut Agouti")
      if (
        !variety &&
        lineIdx > 0 &&
        tok.length >= 3 &&
        tok.length <= 42 &&
        !/\d/.test(tok) &&
        !isUnknownPlaceholderLine(tok)
      ) {
        variety = tok;
        continue;
      }

      if (tok && tok !== name) {
        extraParts.push(tok);
      }
    }
  }

  // Extract trailing parenthetical tattoo if embedded in name, e.g. "Oakridge Bramble (OR-101)"
  const parenTag = name.match(/^(.+?)\s*\(([A-Za-z0-9#-]{2,20})\)\s*$/);
  if (parenTag) {
    const tagInsideParens = parenTag[2].trim();
    if (!tattoo) {
      name = parenTag[1].trim();
      tattoo = tagInsideParens;
    } else if (tattoo.toLowerCase() === tagInsideParens.toLowerCase()) {
      name = parenTag[1].trim();
    }
  }

  // Extract inline "Reg # ..." or "Wt ..." appended onto the name line without delimiter
  const inlineRegOnName = name.match(/\b(?:arba\s*)?reg\.?\s*#?\s*([A-Z0-9\-]{3,16})\b/i);
  if (inlineRegOnName && !registrationNumber) {
    registrationNumber = inlineRegOnName[1].trim();
    name = name.replace(inlineRegOnName[0], '').trim();
  }

  const finalName = sanitizeSingleLineText(name || tattoo || '', 140);
  const hasAnyUsefulData = Boolean(
    finalName || tattoo || registrationNumber || grandChampionNumber || weightGrams > 0 || variety
  );

  return {
    name: finalName,
    tattoo,
    registrationNumber,
    grandChampionNumber,
    legsCount,
    weightText,
    weightGrams,
    breed,
    variety,
    birthDateIso,
    genotypeRaw,
    sex,
    notes: extraParts.length > 0 ? sanitizePlainText(extraParts.join(' · '), 500) : '',
    isUnknown: !hasAnyUsefulData,
  };
}
