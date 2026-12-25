/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Works out where each name sits on a scanned paper pedigree, and turns the reviewed slots into the queue you confirm.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pedigree OCR 2D layout, line heuristics and Import Review Queue preview
 * (`src/domain/importers/pedigreeOcrLayoutAndPreview.ts`).
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with zero browser DOM (`window`, `document`, `File`, `Blob`) dependencies.
 *
 * Moved unchanged out of `pedigreeOcrParser.ts`: the word-box fragment builder, the k-means column
 * clustering, the 2D tree and line-heuristic slot fills, `parsePedigreeOcrResult`, and
 * `buildPlatformImportPreviewFromOcrDrafts`. The slot model, the descriptor table and the single-line
 * slot parser stay in `pedigreeOcrParser.ts`; this module imports them, never the reverse.
 */

import { fnv1a32Base36 } from '@engine/primitives/crypto';
import { normalizeFlexibleDateIso } from '@engine/codecs/archiveAndCsvUtils';
import { parseGenotypeString } from '../geneticsEngine';
import { sanitizePlainText, sanitizeSingleLineText, slugifySegment } from '../inputSanitization';
import {
  Animal,
  isSameSpecies,
  nowIsoUtc,
  PREDEFINED_SPECIES_PRESETS,
  resolveSpeciesProfile,
  SpeciesProfile,
  WorkspaceSnapshot,
  WeightUnit,
} from '../models';
import {
  AnimalImportConflict,
  buildAnimalContradictions,
  sampleParentImpactFor,
  findPreexistingAnimalMatch,
  PreexistingAnimalMatch,
} from './conflictResolver';
import { PlatformImportPreview, StagedImportedPhoto } from './importerTypes';
import {
  createEmptyPedigreeOcrSlots,
  isBoilerplatePedigreeLine,
  PEDIGREE_OCR_SLOT_DESCRIPTORS,
  parseOcrWeightSegment,
  parsePedigreeSlotLines,
} from './pedigreeOcrParser';
import type {
  OcrScannedPageInput,
  OcrWordBox,
  PedigreeOcrParseResult,
  PedigreeOcrSlotDraft,
  PedigreeOcrSlotKey,
} from './pedigreeOcrParser';
function deterministicOcrEntityId(species: string, seed: string): string {
  return `ocr-${slugifySegment(species, 'item')}-${fnv1a32Base36(seed.trim().toLowerCase())}`;
}

function detectSpeciesFromOcrText(
  rawText: string,
  fileName: string,
  fallbackSpecies = 'Rabbit'
): string {
  const combined = `${fileName} ${rawText.slice(0, 2500)}`.toLowerCase();
  for (const preset of PREDEFINED_SPECIES_PRESETS) {
    if (combined.includes(preset.name.toLowerCase())) {
      return preset.name;
    }
  }
  if (
    /\b(?:arba|kindling|hutch|holland lop|mini rex|netherland dwarf|lionhead|new zealand|californian|flemish giant|english angora|french angora|satin)\b/.test(
      combined
    )
  ) {
    return 'Rabbit';
  }
  if (/\b(?:cavy|cavies|guinea pig|abyssinian|american cavy|peruvian|silkie|teddy)\b/.test(combined)) {
    return 'Guinea Pig';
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
  return fallbackSpecies || 'Rabbit';
}

interface TextFragment {
  text: string;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  xCenter: number;
  yCenter: number;
  confidence: number;
}

const MAX_OCR_WORDS = 10_000;
const finiteOr = (v: number, fallback: number) => (Number.isFinite(v) ? v : fallback);
const minOf = (xs: number[]) => xs.reduce((m, x) => Math.min(m, x), Infinity);
const maxOf = (xs: number[]) => xs.reduce((m, x) => Math.max(m, x), -Infinity);

function buildLineFragmentsFromWords(
  words: OcrWordBox[],
  pageWidth: number
): TextFragment[] {
  const valid = words
    .slice(0, MAX_OCR_WORDS)
    .map((w) => ({
      text: sanitizeSingleLineText(w.text, 120),
      x0: finiteOr(Number(w.x0), 0),
      y0: finiteOr(Number(w.y0), 0),
      x1: finiteOr(Number(w.x1), 0),
      y1: finiteOr(Number(w.y1), 0),
      confidence:
        typeof w.confidence === 'number' && Number.isFinite(w.confidence)
          ? Math.max(0, Math.min(100, w.confidence))
          : 75,
    }))
    .filter((w) => w.text.length > 0 && w.x1 >= w.x0 && w.y1 >= w.y0);

  if (valid.length === 0) return [];

  const heights = valid
    .map((w) => Math.max(4, w.y1 - w.y0))
    .sort((a, b) => a - b);
  const medianH = heights[Math.floor(heights.length / 2)] || 14;
  const rowTol = Math.max(5, medianH * 0.65);

  const sortedByY = [...valid].sort((a, b) => (a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2);
  const rowBuckets: typeof valid[] = [];
  for (const w of sortedByY) {
    const wy = (w.y0 + w.y1) / 2;
    const bucket = rowBuckets[rowBuckets.length - 1];
    if (bucket) {
      const by =
        bucket.reduce((acc, item) => acc + (item.y0 + item.y1) / 2, 0) / bucket.length;
      if (Math.abs(wy - by) <= rowTol) {
        bucket.push(w);
        continue;
      }
    }
    rowBuckets.push([w]);
  }

  const xGapThreshold = Math.max(medianH * 2.4, pageWidth * 0.038);
  const fragments: TextFragment[] = [];

  for (const row of rowBuckets) {
    row.sort((a, b) => a.x0 - b.x0);
    let currentWords = [row[0]];
    for (let i = 1; i < row.length; i++) {
      const prev = row[i - 1];
      const curr = row[i];
      if (curr.x0 - prev.x1 > xGapThreshold) {
        fragments.push(mergeFragmentWords(currentWords));
        currentWords = [curr];
      } else {
        currentWords.push(curr);
      }
    }
    fragments.push(mergeFragmentWords(currentWords));
  }

  return fragments.filter((f) => !isBoilerplatePedigreeLine(f.text));
}

function mergeFragmentWords(words: Array<{
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  confidence: number;
}>): TextFragment {
  const x0 = minOf(words.map((w) => w.x0));
  const y0 = minOf(words.map((w) => w.y0));
  const x1 = maxOf(words.map((w) => w.x1));
  const y1 = maxOf(words.map((w) => w.y1));
  const avgConf =
    words.reduce((sum, w) => sum + w.confidence, 0) / Math.max(1, words.length);
  return {
    text: words.map((w) => w.text).join(' '),
    x0,
    y0,
    x1,
    y1,
    xCenter: (x0 + x1) / 2,
    yCenter: (y0 + y1) / 2,
    confidence: Math.round(avgConf),
  };
}

function clusterSortedXValues(xs: number[], k: number): { centers: number[]; variance: number } {
  if (xs.length === 0) return { centers: [], variance: 0 };
  const minX = xs[0];
  const maxX = xs[xs.length - 1];
  if (maxX - minX < 20) {
    return { centers: [minX], variance: 0 };
  }
  let centers = Array.from({ length: k }, (_, i) => minX + ((i + 0.5) / k) * (maxX - minX));
  for (let iter = 0; iter < 12; iter++) {
    const groups: number[][] = Array.from({ length: k }, () => []);
    for (const x of xs) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let c = 0; c < k; c++) {
        const d = Math.abs(x - centers[c]);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = c;
        }
      }
      groups[bestIdx].push(x);
    }
    const nextCenters = centers.map((c, idx) =>
      groups[idx].length > 0
        ? groups[idx].reduce((a, b) => a + b, 0) / groups[idx].length
        : c
    );
    centers = nextCenters;
  }
  centers.sort((a, b) => a - b);
  let variance = 0;
  for (const x of xs) {
    let bestDist = Infinity;
    for (const c of centers) {
      bestDist = Math.min(bestDist, Math.abs(x - c));
    }
    variance += bestDist * bestDist;
  }
  return { centers, variance };
}

function tryParse2dBoundingBoxTree(
  words: OcrWordBox[],
  imageWidth: number,
  imageHeight: number,
  preferredUnit: WeightUnit
): {
  slots: PedigreeOcrSlotDraft[];
  populatedCount: number;
  headerLines: string[];
} | null {
  const inferredW = Math.max(finiteOr(imageWidth, 0) || 0, maxOf(words.map((w) => finiteOr(w.x1, 0))), 1000);
  const inferredH = Math.max(finiteOr(imageHeight, 0) || 0, maxOf(words.map((w) => finiteOr(w.y1, 0))), 800);
  const fragments = buildLineFragmentsFromWords(words, inferredW);
  if (fragments.length < 3) return null;

  // Separate potential top header lines (above tree) vs tree columns by testing 3-col vs 4-col fit
  const allMinY = minOf(fragments.map((f) => f.y0));
  const allMaxY = maxOf(fragments.map((f) => f.y1));
  const spanY = Math.max(1, allMaxY - allMinY);

  // Look for multi-column tree fragments (either full height or lower 78% if header subject sits on top)
  const lowerFragments = fragments.filter((f) => f.yCenter >= allMinY + spanY * 0.18);
  const candidatePool = lowerFragments.length >= 4 ? lowerFragments : fragments;
  const xs = candidatePool.map((f) => f.x0).sort((a, b) => a - b);
  if (xs[xs.length - 1] - xs[0] < inferredW * 0.25) {
    return null; // Single-column layout; let line heuristic handle it
  }

  const fit3 = clusterSortedXValues(xs, 3);
  const fit4 = clusterSortedXValues(xs, 4);

  // Check if 4 columns are genuinely distinct (min gap >= 12% of page width and meaningfully lower variance)
  const minGap4 = fit4.centers
    .slice(1)
    .reduce((min, c, i) => Math.min(min, c - fit4.centers[i]), Infinity);
  const minGap3 = fit3.centers
    .slice(1)
    .reduce((min, c, i) => Math.min(min, c - fit3.centers[i]), Infinity);

  // Count how many fragments fall near col 0 in 4-col clustering and whether they span a compact single region
  const col0FragsIn4 = candidatePool.filter(
    (f) => Math.abs(f.x0 - fit4.centers[0]) <= Math.abs(f.x0 - fit4.centers[1])
  );
  const use4Cols =
    minGap4 >= inferredW * 0.12 &&
    fit4.variance < fit3.variance * 0.55 &&
    col0FragsIn4.length >= 1 &&
    col0FragsIn4.length <= 8;

  const colCenters = use4Cols ? fit4.centers : fit3.centers;
  if (!use4Cols && minGap3 < inferredW * 0.12) {
    return null;
  }

  // Decide tree top Y: separate top Subject box / banner lines from 3-column ancestor tree rows
  const isSubjectBannerFragment = (f: TextFragment) =>
    /\b(?:name\s*:|tattoo\s*(?:\/|\s+)?id\s*:|breed\s*(?:&|and)\s*var(?:iety)?\s*:|wright\s+coi\s*:|official\s+\d+-generation)/i.test(
      f.text
    );

  const topMultiRowY = (() => {
    const sorted = [...fragments].sort((a, b) => a.yCenter - b.yCenter);
    // Start after any explicit Subject summary / PDF header banner fragments
    const lastBannerIdx = sorted.reduce(
      (last, f, idx) => (isSubjectBannerFragment(f) ? idx : last),
      -1
    );
    const searchStart = lastBannerIdx >= 0 ? lastBannerIdx + 1 : 0;

    for (let i = searchStart; i < sorted.length; i++) {
      const f = sorted[i];
      // Tree row begins where fragments sit across distinct pedigree columns without spanning across columns
      const hasRightPeer = sorted.some(
        (other, j) =>
          j >= searchStart &&
          other !== f &&
          !isSubjectBannerFragment(other) &&
          Math.abs(other.yCenter - f.yCenter) < spanY * 0.14 &&
          other.x0 - f.x0 > inferredW * 0.22
      );
      if (hasRightPeer) return f.y0;
    }
    return sorted[searchStart]?.y0 ?? allMinY;
  })();

  const headerFrags = use4Cols
    ? []
    : fragments.filter((f) => f.y1 < topMultiRowY - 2 || isSubjectBannerFragment(f));
  const treeFrags = use4Cols
    ? fragments
    : fragments.filter((f) => f.y1 >= topMultiRowY - 2 && !isSubjectBannerFragment(f));

  if (treeFrags.length < 2) return null;

  const treeTopY = minOf(treeFrags.map((f) => f.y0));
  const treeBottomY = maxOf(treeFrags.map((f) => f.y1));
  const treeHeight = Math.max(10, treeBottomY - treeTopY);

  // Assign each tree fragment to nearest column center
  const slotFragments = new Map<PedigreeOcrSlotKey, TextFragment[]>();
  const pushSlotFrag = (key: PedigreeOcrSlotKey, frag: TextFragment) => {
    const arr = slotFragments.get(key) ?? [];
    arr.push(frag);
    slotFragments.set(key, arr);
  };

  if (!use4Cols && headerFrags.length > 0) {
    for (const hf of headerFrags) {
      pushSlotFrag('subject', hf);
    }
  }

  const genKeysByDepth: Record<1 | 2 | 3, PedigreeOcrSlotKey[]> = {
    1: ['sire', 'dam'],
    2: ['pgs', 'pgd', 'mgs', 'mgd'],
    3: ['sss', 'ssd', 'sds', 'sdd', 'dss', 'dsd', 'dds', 'ddd'],
  };

  for (const frag of treeFrags) {
    let colIdx = 0;
    let bestDist = Infinity;
    for (let c = 0; c < colCenters.length; c++) {
      const d = Math.abs(frag.x0 - colCenters[c]);
      if (d < bestDist) {
        bestDist = d;
        colIdx = c;
      }
    }

    if (use4Cols && colIdx === 0) {
      pushSlotFrag('subject', frag);
      continue;
    }

    const genNum = (use4Cols ? colIdx : colIdx + 1) as 1 | 2 | 3;
    const keys = genKeysByDepth[genNum];
    if (!keys) continue;

    const normY = Math.max(0, Math.min(0.9999, (frag.yCenter - treeTopY) / treeHeight));
    const bucketIdx = Math.min(keys.length - 1, Math.floor(normY * keys.length));
    pushSlotFrag(keys[bucketIdx], frag);
  }

  const slots = createEmptyPedigreeOcrSlots('');
  let populatedCount = 0;

  for (const slot of slots) {
    const frags = slotFragments.get(slot.slotKey);
    if (!frags || frags.length === 0) continue;
    frags.sort((a, b) => a.yCenter - b.yCenter || a.x0 - b.x0);
    const lines = frags.map((f) => f.text);
    const desc = PEDIGREE_OCR_SLOT_DESCRIPTORS.find((d) => d.key === slot.slotKey);
    if (!desc) continue;
    const parsed = parsePedigreeSlotLines(lines, desc.defaultSex, preferredUnit);
    if (parsed.isUnknown) continue;

    const avgConf = Math.round(
      frags.reduce((s, f) => s + f.confidence, 0) / Math.max(1, frags.length)
    );
    slot.name = parsed.name;
    slot.tattoo = parsed.tattoo;
    slot.registrationNumber = parsed.registrationNumber;
    slot.grandChampionNumber = parsed.grandChampionNumber;
    slot.legsCount = parsed.legsCount;
    slot.weightText = parsed.weightText;
    slot.weightGrams = parsed.weightGrams;
    slot.breed = parsed.breed;
    slot.variety = parsed.variety;
    slot.birthDateIso = parsed.birthDateIso;
    slot.genotypeRaw = parsed.genotypeRaw;
    slot.sex = parsed.sex;
    slot.notes = parsed.notes;
    slot.confidence = avgConf;
    slot.rawSnippet = lines.join('\n');
    slot.included = true;
    populatedCount++;
  }

  if (populatedCount === 0) return null;

  return {
    slots,
    populatedCount,
    headerLines: headerFrags.map((f) => f.text),
  };
}

const SLOT_LABEL_PATTERNS: Array<{ key: PedigreeOcrSlotKey; pattern: RegExp }> = [
  { key: 'sss', pattern: /^(?:sss|sire'?s\s+sire'?s\s+sire)\b\s*[:\-–—]?\s*(.*)$/i },
  { key: 'ssd', pattern: /^(?:ssd|sire'?s\s+sire'?s\s+dam)\b\s*[:\-–—]?\s*(.*)$/i },
  { key: 'sds', pattern: /^(?:sds|sire'?s\s+dam'?s\s+sire)\b\s*[:\-–—]?\s*(.*)$/i },
  { key: 'sdd', pattern: /^(?:sdd|sire'?s\s+dam'?s\s+dam)\b\s*[:\-–—]?\s*(.*)$/i },
  { key: 'dss', pattern: /^(?:dss|dam'?s\s+sire'?s\s+sire)\b\s*[:\-–—]?\s*(.*)$/i },
  { key: 'dsd', pattern: /^(?:dsd|dam'?s\s+sire'?s\s+dam)\b\s*[:\-–—]?\s*(.*)$/i },
  { key: 'dds', pattern: /^(?:dds|dam'?s\s+dam'?s\s+sire)\b\s*[:\-–—]?\s*(.*)$/i },
  { key: 'ddd', pattern: /^(?:ddd|dam'?s\s+dam'?s\s+dam)\b\s*[:\-–—]?\s*(.*)$/i },
  { key: 'pgs', pattern: /^(?:pgs|sire'?s\s+sire|paternal\s+grandsire)\b\s*[:\-–—]?\s*(.*)$/i },
  { key: 'pgd', pattern: /^(?:pgd|sire'?s\s+dam|paternal\s+granddam)\b\s*[:\-–—]?\s*(.*)$/i },
  { key: 'mgs', pattern: /^(?:mgs|dam'?s\s+sire|maternal\s+grandsire)\b\s*[:\-–—]?\s*(.*)$/i },
  { key: 'mgd', pattern: /^(?:mgd|dam'?s\s+dam|maternal\s+granddam)\b\s*[:\-–—]?\s*(.*)$/i },
  { key: 'sire', pattern: /^(?:sire(?:\s*\(gen\s*1\))?|father)\b\s*[:\-–—]\s*(.*)$/i },
  { key: 'dam', pattern: /^(?:dam(?:\s*\(gen\s*1\))?|mother)\b\s*[:\-–—]\s*(.*)$/i },
  { key: 'subject', pattern: /^(?:subject(?:\s+animal)?|animal)\b\s*[:\-–—]\s*(.*)$/i },
];

function parseLinesHeuristic(
  rawText: string,
  baseConfidence: number,
  preferredUnit: WeightUnit
): { slots: PedigreeOcrSlotDraft[]; populatedCount: number } {
  const slots = createEmptyPedigreeOcrSlots('');
  const byKey = new Map<PedigreeOcrSlotKey, string[]>();

  const rawLines = rawText.replace(/\r\n/g, '\n').split('\n');
  let activeKey: PedigreeOcrSlotKey | null = null;
  let foundExplicitLabels = false;

  for (const rawLine of rawLines) {
    const clean = sanitizeSingleLineText(rawLine, 260);
    if (!clean || isBoilerplatePedigreeLine(clean)) continue;

    let matchedLabel = false;
    for (const spec of SLOT_LABEL_PATTERNS) {
      const m = spec.pattern.exec(clean);
      if (m) {
        foundExplicitLabels = true;
        activeKey = spec.key;
        matchedLabel = true;
        const remainder = (m[1] || '').trim();
        const arr = byKey.get(activeKey) ?? [];
        if (remainder) arr.push(remainder);
        byKey.set(activeKey, arr);
        break;
      }
    }
    if (matchedLabel) continue;

    if (activeKey) {
      const arr = byKey.get(activeKey) ?? [];
      arr.push(clean);
      byKey.set(activeKey, arr);
    }
  }

  // If no explicit Sire/Dam/PGS labels existed, fall back to blank-line-separated blocks in tree order
  if (!foundExplicitLabels) {
    const blocks = rawText
      .replace(/\r\n/g, '\n')
      .split(/\n\s*\n+/)
      .map((blk) =>
        blk
          .split('\n')
          .map((l) => sanitizeSingleLineText(l, 260))
          .filter((l) => l.length > 0 && !isBoilerplatePedigreeLine(l))
      )
      .filter((lines) => lines.length > 0);

    const order: PedigreeOcrSlotKey[] = PEDIGREE_OCR_SLOT_DESCRIPTORS.map((d) => d.key);
    blocks.slice(0, order.length).forEach((lines, idx) => {
      byKey.set(order[idx], lines);
    });
  }

  let populatedCount = 0;
  for (const slot of slots) {
    const lines = byKey.get(slot.slotKey);
    if (!lines || lines.length === 0) continue;
    const desc = PEDIGREE_OCR_SLOT_DESCRIPTORS.find((d) => d.key === slot.slotKey);
    if (!desc) continue;
    const parsed = parsePedigreeSlotLines(lines, desc.defaultSex, preferredUnit);
    if (parsed.isUnknown) continue;

    slot.name = parsed.name;
    slot.tattoo = parsed.tattoo;
    slot.registrationNumber = parsed.registrationNumber;
    slot.grandChampionNumber = parsed.grandChampionNumber;
    slot.legsCount = parsed.legsCount;
    slot.weightText = parsed.weightText;
    slot.weightGrams = parsed.weightGrams;
    slot.breed = parsed.breed;
    slot.variety = parsed.variety;
    slot.birthDateIso = parsed.birthDateIso;
    slot.genotypeRaw = parsed.genotypeRaw;
    slot.sex = parsed.sex;
    slot.notes = parsed.notes;
    slot.confidence = baseConfidence;
    slot.rawSnippet = lines.join('\n');
    slot.included = true;
    populatedCount++;
  }

  return { slots, populatedCount };
}

/**
 * Parses a scanned pedigree page (raw OCR text + optional 2D word bounding boxes) into an
 * editable 15-slot 3-generation pedigree draft ready for the Import Review Queue.
 */
export function parsePedigreeOcrResult(
  input: OcrScannedPageInput,
  options?: {
    fallbackSpecies?: string;
    preferredUnit?: WeightUnit;
  }
): PedigreeOcrParseResult {
  const preferredUnit = options?.preferredUnit ?? 'lbs_oz';
  const sanitizedRawText = sanitizePlainText(input.rawText || '', 30_000)
    .replace(/\r\n/g, '\n')
    .trim();
  const detectedSpecies = detectSpeciesFromOcrText(
    sanitizedRawText,
    input.sourceFileName,
    options?.fallbackSpecies || 'Rabbit'
  );
  const warnings: string[] = [];
  const baseConf =
    typeof input.confidence === 'number' && Number.isFinite(input.confidence)
      ? Math.max(0, Math.min(100, Math.round(input.confidence)))
      : 75;

  const lineRes = sanitizedRawText
    ? parseLinesHeuristic(sanitizedRawText, baseConf, preferredUnit)
    : { slots: createEmptyPedigreeOcrSlots(''), populatedCount: 0 };

  let chosenSlots = lineRes.slots;
  let populatedSlotCount = lineRes.populatedCount;
  let layoutMode: PedigreeOcrParseResult['layoutMode'] =
    populatedSlotCount > 0 ? 'line_heuristic' : 'manual_empty';

  if (input.words && input.words.length > MAX_OCR_WORDS) {
    warnings.push(
      `This scan carried ${input.words.length.toLocaleString('en-US')} OCR words; only the first ${MAX_OCR_WORDS.toLocaleString('en-US')} were read.`
    );
  }
  if (input.words && input.words.length >= 4) {
    const treeRes = tryParse2dBoundingBoxTree(
      input.words,
      input.imageWidth || 1000,
      input.imageHeight || 800,
      preferredUnit
    );
    // Prefer 2D tree layout whenever it extracts >= line heuristic (or >= 2 ancestors)
    if (treeRes && treeRes.populatedCount >= Math.max(2, lineRes.populatedCount)) {
      chosenSlots = treeRes.slots;
      populatedSlotCount = treeRes.populatedCount;
      layoutMode = 'bounding_box_tree';
    }
  }

  // Propagate subject/detected breed down to slots missing an explicit breed
  const detectedBreed =
    chosenSlots.find((s) => s.slotKey === 'subject' && s.breed)?.breed ||
    chosenSlots.find((s) => s.breed)?.breed ||
    '';
  if (detectedBreed) {
    for (const s of chosenSlots) {
      if (s.included && !s.breed) s.breed = detectedBreed;
    }
  }

  if (populatedSlotCount === 0) {
    warnings.push(
      'No pedigree entries could be parsed automatically from this scan. Fill in or edit any slots below before staging into the Import Review Queue.'
    );
  } else if (populatedSlotCount <= 2) {
    warnings.push(
      'Only partial pedigree text was recognized (creases, handwriting, or low contrast). Review and correct any ancestor fields below before merging.'
    );
  }

  return {
    slots: chosenSlots,
    detectedSpecies,
    detectedBreed,
    sanitizedRawText,
    layoutMode,
    populatedSlotCount,
    warnings,
  };
}

/**
 * Converts reviewed/edited OCR pedigree slot drafts directly into a standard `PlatformImportPreview`
 * with deterministic IDs, 3-generation parent linking, preexisting workspace animal matching,
 * and per-field contradiction checks for the Import Review Queue.
 */
export function buildPlatformImportPreviewFromOcrDrafts(params: {
  slots: PedigreeOcrSlotDraft[];
  speciesName: string;
  sourceFileName: string;
  existingSnapshot: WorkspaceSnapshot;
  attachedScanPhoto?: {
    fileName: string;
    mimeHint: string;
    bytes: Uint8Array;
  };
}): PlatformImportPreview {
  const ts = nowIsoUtc();
  const species = sanitizeSingleLineText(params.speciesName || 'Rabbit', 80) || 'Rabbit';
  const cleanSourceName = sanitizeSingleLineText(params.sourceFileName || 'pedigree-scan.jpg', 140);
  const warnings: string[] = [];

  const workingSpeciesProfiles: SpeciesProfile[] = [...params.existingSnapshot.speciesProfiles];
  const newSpeciesProfiles: SpeciesProfile[] = [];
  const existingSp = workingSpeciesProfiles.find((p) => isSameSpecies(p.name, species));
  if (!existingSp) {
    const preset = PREDEFINED_SPECIES_PRESETS.find((p) => isSameSpecies(p.name, species));
    const base = resolveSpeciesProfile(species, []);
    const created: SpeciesProfile = preset
      ? { ...preset, sortOrder: workingSpeciesProfiles.length, createdAt: ts, updatedAt: ts }
      : {
          ...base,
          id: `species-${slugifySegment(species, 'item')}`,
          name: species,
          sortOrder: workingSpeciesProfiles.length,
          createdAt: ts,
          updatedAt: ts,
        };
    workingSpeciesProfiles.push(created);
    newSpeciesProfiles.push(created);
  }

  const activeDrafts = params.slots.filter(
    (s) =>
      s.included &&
      Boolean(
        s.name.trim() ||
          s.tattoo.trim() ||
          s.registrationNumber.trim() ||
          s.grandChampionNumber.trim()
      )
  );

  const animalsById = new Map<string, Animal>();
  const slotToAnimalId = new Map<PedigreeOcrSlotKey, string>();
  const matchedExistingByAnimalId = new Map<string, PreexistingAnimalMatch>();

  for (const draft of activeDrafts) {
    const cleanName = sanitizeSingleLineText(draft.name, 180);
    const cleanTag = sanitizeSingleLineText(draft.tattoo, 80);
    const cleanReg = sanitizeSingleLineText(draft.registrationNumber, 100);
    const cleanGc = sanitizeSingleLineText(draft.grandChampionNumber, 100);
    const cleanVariety = sanitizeSingleLineText(draft.variety, 120);
    const cleanBreed = sanitizeSingleLineText(draft.breed, 120);
    const cleanGeno = sanitizeSingleLineText(draft.genotypeRaw, 200);
    const cleanDob = normalizeFlexibleDateIso(draft.birthDateIso);
    const parsedWt =
      draft.weightGrams > 0
        ? draft.weightGrams
        : parseOcrWeightSegment(draft.weightText).weightGrams;

    const detId = deterministicOcrEntityId(
      species,
      `${cleanTag}|${cleanReg}|${cleanName}|${draft.slotKey}`
    );

    const preexisting = findPreexistingAnimalMatch(params.existingSnapshot.animals, {
      species,
      candidateDeterministicId: detId,
      tattoo: cleanTag,
      registrationNumber: cleanReg,
      name: cleanName,
      birthDateIso: cleanDob,
    });

    const finalId = preexisting ? preexisting.animal.id : detId;
    if (preexisting && !matchedExistingByAnimalId.has(finalId)) {
      matchedExistingByAnimalId.set(finalId, preexisting);
    }

    const existingInBatch = animalsById.get(finalId);
    if (existingInBatch) {
      if (!existingInBatch.tattoo && cleanTag) existingInBatch.tattoo = cleanTag;
      if (!existingInBatch.registrationNumber && cleanReg) existingInBatch.registrationNumber = cleanReg;
      if (!existingInBatch.grandChampionNumber && cleanGc) existingInBatch.grandChampionNumber = cleanGc;
      if (!existingInBatch.variety && cleanVariety) existingInBatch.variety = cleanVariety;
      if (!existingInBatch.breed && cleanBreed) existingInBatch.breed = cleanBreed;
      if (!existingInBatch.birthDateIso && cleanDob) existingInBatch.birthDateIso = cleanDob;
      if (!existingInBatch.weightGrams && parsedWt) existingInBatch.weightGrams = parsedWt;
      slotToAnimalId.set(draft.slotKey, finalId);
      continue;
    }

    const animal: Animal = {
      id: finalId,
      tattoo: cleanTag,
      name: cleanName || cleanTag || cleanReg || `${draft.shortLabel} (Scanned)`,
      species,
      breed: cleanBreed,
      variety: cleanVariety,
      sex: draft.sex,
      status: 'Active',
      archived: false,
      birthDateIso: cleanDob,
      weightGrams: parsedWt,
      genotype: cleanGeno ? parseGenotypeString(cleanGeno, species) : [],
      genotypeRaw: cleanGeno,
      registrationNumber: cleanReg,
      grandChampionNumber: cleanGc,
      legsCount: Math.max(0, Math.round(Number(draft.legsCount) || 0)),
      cageLocation: '',
      breederName: '',
      ownerName: '',
      sireId: '',
      damId: '',
      notes: sanitizePlainText(draft.notes, 2000),
      createdAt: preexisting?.animal.createdAt || ts,
      updatedAt: ts,
    };

    animalsById.set(finalId, animal);
    slotToAnimalId.set(draft.slotKey, finalId);
  }

  let parentLinksResolved = 0;
  for (const desc of PEDIGREE_OCR_SLOT_DESCRIPTORS) {
    if (!desc.childKey || !desc.linkSide) continue;
    const childId = slotToAnimalId.get(desc.childKey);
    const parentId = slotToAnimalId.get(desc.key);
    if (!childId || !parentId || childId === parentId) continue;
    const childAnimal = animalsById.get(childId);
    if (!childAnimal) continue;
    if (desc.linkSide === 'sire' && childAnimal.sireId !== parentId) {
      childAnimal.sireId = parentId;
      parentLinksResolved++;
    } else if (desc.linkSide === 'dam' && childAnimal.damId !== parentId) {
      childAnimal.damId = parentId;
      parentLinksResolved++;
    }
  }

  const allKnownAnimalsById = new Map<string, Animal>();
  for (const ex of params.existingSnapshot.animals) allKnownAnimalsById.set(ex.id, ex);
  for (const inc of animalsById.values()) {
    if (!allKnownAnimalsById.has(inc.id)) allKnownAnimalsById.set(inc.id, inc);
  }

  const conflicts: AnimalImportConflict[] = [];
  for (const [animalId, match] of matchedExistingByAnimalId.entries()) {
    const inc = animalsById.get(animalId);
    if (!inc) continue;
    const contradictions = buildAnimalContradictions(match.animal, inc, {
      preferredUnit: params.existingSnapshot.settings.preferredUnit,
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

  const stagedPhotos: StagedImportedPhoto[] = [];
  const subjectId = slotToAnimalId.get('subject');
  const subjectAnimal = subjectId ? animalsById.get(subjectId) : undefined;
  if (params.attachedScanPhoto && subjectAnimal && params.attachedScanPhoto.bytes.byteLength > 0) {
    stagedPhotos.push({
      id: `ocr-scan-${fnv1a32Base36(`${subjectAnimal.id}:${params.attachedScanPhoto.fileName}`)}`,
      species,
      animalId: subjectAnimal.id,
      animalName: subjectAnimal.name,
      isPrimary: false,
      sortOrder: 99,
      caption: `Scanned Paper Pedigree (${cleanSourceName})`,
      originalFileName: params.attachedScanPhoto.fileName,
      entryPath: params.attachedScanPhoto.fileName,
      mimeHint: params.attachedScanPhoto.mimeHint,
      bytes: params.attachedScanPhoto.bytes,
    });
  }

  const stagedPhotosRawBytes = stagedPhotos.reduce((acc, p) => acc + p.bytes.byteLength, 0);
  const sampleParentImpact = sampleParentImpactFor(
    params.existingSnapshot.animals,
    animalsById.values(),
    animalsById.size > 0 ? [species] : []
  );
  if (sampleParentImpact) warnings.push(sampleParentImpact.warning);

  return {
    platformId: 'ocr-pedigree-scanner',
    platformName: 'Offline Pedigree OCR Scan',
    archiveNames: [cleanSourceName],
    diagnostics: [
      {
        archiveName: cleanSourceName,
        entryPath: cleanSourceName,
        classification: 'animals',
        rowCount: animalsById.size,
        headers: ['Pedigree OCR Review Slots'],
        matchedColumns: ['Name', 'Tattoo / Ear #', 'ARBA Reg #', 'Weight', 'Variety'],
        unmappedColumns: [],
      },
    ],
    stagedPhotos,
    stagedPhotosRawBytes,
    missingPhotoZipRefsCount: 0,
    deferredMediaCount: 0,
    deferredMediaBytes: 0,
    deferredMediaSampleNames: [],
    deferredManifestRowCount: 0,
    animalsWithMultipleImagesCount: 0,
    warnings,
    speciesDetected: animalsById.size > 0 ? [species] : [],
    newSpeciesProfiles,
    animals: Array.from(animalsById.values()),
    matchedExistingAnimalsCount: matchedExistingByAnimalId.size,
    conflicts,
    parentLinksResolved,
    placeholderAncestorsCreated: 0,
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    sampleParentImpact,
    schemaDiagnosticReport: [
      'Importer: Offline Pedigree OCR Scan',
      `Source: ${cleanSourceName}`,
      `Parsed Slots: ${animalsById.size} (${parentLinksResolved} parent links)`,
    ].join('\n'),
  };
}
