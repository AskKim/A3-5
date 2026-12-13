/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Writes a real PDF file directly, with no outside library, so pedigrees print sharp and stay searchable.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript 100% Offline PDF 1.4 Generator (`src/domain/pdfExporter.ts`).
 *
 * Produces vector-sharp, searchable, standards-compliant PDF 1.4 binaries (`Uint8Array`)
 * for multi-generation ARBA/Evans-style pedigrees with zero external dependencies and
 * zero browser DOM (`window`, `document`) calls.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * Runs identically in Web Workers, Node/Vitest, PWA main thread, and React Native / Expo.
 * Raster images (optional breeder logo & subject portrait) are accepted as pre-encoded
 * baseline JPEG payloads (`PdfRasterImage`) and embedded natively via PDF `/DCTDecode`.
 */

import { formatCompactCarrierDisclosure } from './carrierGenetics';
import { resolveCrossbreedBreedName } from './crossbreedFractions';
import { assemblePdfDocument } from './pdf/pdfDocument';
import {
  GEN_COLUMN_TITLES,
  PT_LETTER_LONG,
  PT_LETTER_SHORT,
  concatUint8Arrays,
  encodeAsciiBytes,
  escapePdfLiteral,
  estimateTextWidthPt,
  fmtPt,
  formatAncestorLabel,
  isValidJpegImage,
  toWinAnsi,
  wrapPdfLines,
} from './pdf/pdfPrimitives';
import type { PdfRasterImage } from './pdf/pdfPrimitives';
export type { PdfRasterImage };
import { formatGenotypeArray } from './geneticsEngine';
import {
  Animal,
  BreedingRecord,
  WorkspaceSettings,
  formatBreedingStatusForSpecies,
  formatCurrencyCents,
  formatPedigreeWeight,
  formatReadableDate,
  formatSexForSpecies,
  normalizeCurrencyCode,
  normalizePedigreeGenerationDepth,
  nowIsoUtc,
  PedigreeGenerationDepth,
  resolveSpeciesProfile,
  resolveSpeciesWeightUnit,
  SpeciesProfile,
} from './models';
import {
  buildPedigreeSlots,
  buildSpeciesHerdMap,
  calculateAnimalCoi,
  PedigreeSlot,
} from './pedigreeCalculator';
import { hexToPdfRgb, resolvePedigreePrintTheme } from './pedigreePrintStyles';
import type { PedigreeColorPresetId } from './pedigreePrintStyles';
import { formatCertificateNumber, resolveCertificateWorkspaceName } from './alternativeCertificates';
import { buildShowHonorParts, formatGrandChampionNumber } from './grandChampionLabel';
import { computeAnimalShowSummary } from './showResults';
import type {
  BlankPedigreeTemplateOptions,
  PedigreePrintOrientation,
  PedigreePrintOptions,
} from './syncAndExports';
import { buildDefaultBreederContactLine } from './syncAndExports';
import {
  AnimalWoolSummary,
  buildWoolHarvestSummaryByAnimalId,
  formatWoolWeightSummary,
  summarizeAnimalWoolHarvests,
} from './woolFiber';

export interface PedigreePdfExportParams {
  subject: Animal;
  allAnimals: Animal[];
  speciesProfiles: SpeciesProfile[];
  settings: WorkspaceSettings;
  generations?: PedigreeGenerationDepth;
  printOptions?: PedigreePrintOptions;
  subjectPhotoJpeg?: PdfRasterImage;
  breederLogoJpeg?: PdfRasterImage;
}

/**
 * Builds a clean, vector-text + optional JPEG-image US Letter PDF (`Uint8Array`)
 * for 3–8 generation ARBA/Evans pedigrees.
 * - 3–5 Generations: Single-page US Letter certificate.
 * - 6–7 Generations: 2-page US Letter chart (Sire's Line, Dam's Line). Six generations used to
 *   share one sheet, which left a 6th-generation cell about 8 pt tall and cut a long name with an
 *   ellipsis; the second sheet keeps every name whole.
 * - 8 Generations: 4-page US Letter chart (one quadrant per Gen-2 Grandparent, Gen 3–8).
 */
export function buildPedigreePdfBytes(params: PedigreePdfExportParams): Uint8Array {
  const {
    subject,
    allAnimals,
    speciesProfiles,
    settings,
    generations = 3,
    printOptions,
    subjectPhotoJpeg,
    breederLogoJpeg,
  } = params;

  const depth = normalizePedigreeGenerationDepth(generations, 3);
  const theme = resolvePedigreePrintTheme(printOptions, settings.customColors);
  const primaryRgb = hexToPdfRgb(theme.primaryHex);
  const accentRgb = hexToPdfRgb(theme.accentHex);
  const sireRgb = hexToPdfRgb(theme.sireHex);
  const damRgb = hexToPdfRgb(theme.damHex);
  const borderRgb = hexToPdfRgb(theme.borderHex);
  const cellBorderRgb = hexToPdfRgb(theme.cellBorderHex);
  const inkRgb = hexToPdfRgb(theme.inkHex);
  const mutedInkRgb = hexToPdfRgb(theme.mutedInkHex);

  const orientation: PedigreePrintOrientation =
    printOptions?.orientation === 'portrait' ? 'portrait' : 'landscape';
  const isPortrait = orientation === 'portrait';
  const isCompactLedger = theme.layoutPreset === 'compact_ledger';
  const isShowCert = theme.layoutPreset === 'show_certificate';

  const pageWidth = isPortrait ? PT_LETTER_SHORT : PT_LETTER_LONG;
  const pageHeight = isPortrait ? PT_LETTER_LONG : PT_LETTER_SHORT;
  const margin = depth >= 5 || isCompactLedger ? 24 : isPortrait ? 28 : 32;
  const contentWidth = pageWidth - margin * 2;

  const sp = resolveSpeciesProfile(subject.species, speciesProfiles);
  const herdById = buildSpeciesHerdMap(allAnimals, subject.species);
  const slots = buildPedigreeSlots(subject, herdById, depth, sp);
  const coi = calculateAnimalCoi(subject, herdById);

  const showWeights = printOptions?.showWeights ?? true;
  const arbaLbsOzDotNotation = Boolean(printOptions?.arbaLbsOzDotNotation);
  const showGenotypes = printOptions?.showGenotypes ?? true;
  const showBreederFooter = printOptions?.showBreederFooter ?? true;
  const breederContactLine = (printOptions?.breederContactLine || '').trim();
  const showBreederLogo = printOptions?.showBreederLogo ?? true;
  const effectiveWeightUnit = resolveSpeciesWeightUnit(sp, settings);

  const slotMap = new Map<string, PedigreeSlot>();
  for (const sl of slots) {
    slotMap.set(`${sl.generation}:${sl.slotIndex}`, sl);
  }

  const hasLogo = showBreederLogo && isValidJpegImage(breederLogoJpeg);
  const hasPhoto = isValidJpegImage(subjectPhotoJpeg);

  const subjectGeno = showGenotypes
    ? subject.genotypeRaw || formatGenotypeArray(subject.genotype)
    : '';
  const subjectCarriers = formatCompactCarrierDisclosure(subject, {
    herdById,
    includeLineage: true,
    includeCleared: true,
  });

  // Follow the species' crossbreed naming, so the PDF lists the same breed name the app shows.
  const subjectBreedName = resolveCrossbreedBreedName(
    subject,
    Array.from(herdById.values()),
    sp
  );
  const subjectFields: string[] = [
    `Name: ${subject.name}`,
    `Tattoo/ID: ${subject.tattoo || 'Unmarked'}`,
    `Breed & Variety: ${[subjectBreedName, subject.variety].filter(Boolean).join(' ') || 'Unspecified'}`,
    `Sex: ${formatSexForSpecies(subject.sex, sp)}`,
    `DOB: ${formatReadableDate(subject.birthDateIso)}`,
  ];
  if (showWeights) {
    subjectFields.push(
      `Weight: ${formatPedigreeWeight(subject.weightGrams, effectiveWeightUnit, arbaLbsOzDotNotation)}`
    );
  }
  if (subject.registrationNumber) subjectFields.push(`Reg #: ${subject.registrationNumber}`);
  const subjShow = computeAnimalShowSummary(
    subject,
    printOptions?.shows ?? [],
    printOptions?.careLogs ?? []
  );
  const subjectHonors = buildShowHonorParts({
    grandChampionNumber: subject.grandChampionNumber,
    shortLabel: subjShow.gcProgress.shortLabel,
  });
  if (subjectHonors.gcField) subjectFields.push(subjectHonors.gcField);
  if (
    (subjShow.effectiveLegs > 0 || subjShow.showsEntered > 0 || subjectHonors.grandChampionNumber) &&
    subjectHonors.legsField
  ) {
    subjectFields.push(subjectHonors.legsField);
  }
  if (subjShow.awardsSummaryText) {
    subjectFields.push(`Show Wins: ${subjShow.awardsSummaryText}`);
  }
  if (subjShow.totalPoints > 0) {
    subjectFields.push(`Show Points: ${subjShow.totalPoints}`);
  }
  if (subject.rufusLevel) subjectFields.push(`Rufus: ${subject.rufusLevel}`);
  const woolHarvestList = printOptions?.woolHarvests ?? [];
  const woolSummaryByAnimalId =
    woolHarvestList.length > 0
      ? buildWoolHarvestSummaryByAnimalId(woolHarvestList)
      : new Map<string, AnimalWoolSummary>();
  const subjectWool =
    woolHarvestList.length > 0 ? summarizeAnimalWoolHarvests(woolHarvestList, subject.id) : null;
  const subjectWoolLine = subjectWool ? formatWoolWeightSummary(subjectWool) : '';
  if (subjectWoolLine) subjectFields.push(`Wool / Fiber: ${subjectWoolLine}`);
  if (showGenotypes && subjectGeno) subjectFields.push(`Genotype: ${subjectGeno}`);
  if (subjectCarriers) subjectFields.push(`Carriers: ${subjectCarriers}`);

  const hasNotice =
    (showGenotypes &&
      (Boolean(subjectGeno) ||
        slots.some((sl) => Boolean(sl.animal && (sl.animal.genotypeRaw || sl.animal.genotype.length))))) ||
    Boolean(subject.rufusLevel);

  const pageSlices: PageSlice[] = [];
  if (depth <= 5) {
    pageSlices.push({
      rootGen: 0,
      rootSlotIdx: 0,
      branchBanner: '',
      pageNumber: 1,
      totalPages: 1,
    });
  } else if (depth <= 7) {
    const sire = slotMap.get('1:0')?.animal;
    const dam = slotMap.get('1:1')?.animal;
    pageSlices.push(
      {
        rootGen: 1,
        rootSlotIdx: 0,
        branchBanner: `Sheet 1 of 2 | ${sp.maleLabel}'s Ancestry Line (Gen 2-${depth}): ${formatAncestorLabel(sire, sp.maleLabel)}`,
        pageNumber: 1,
        totalPages: 2,
      },
      {
        rootGen: 1,
        rootSlotIdx: 1,
        branchBanner: `Sheet 2 of 2 | ${sp.femaleLabel}'s Ancestry Line (Gen 2-${depth}): ${formatAncestorLabel(dam, sp.femaleLabel)}`,
        pageNumber: 2,
        totalPages: 2,
      }
    );
  } else {
    const quadrantConfigs: Array<{ idx: number; label: string }> = [
      { idx: 0, label: `Paternal Grandsire Line (${sp.maleLabel}'s ${sp.maleLabel})` },
      { idx: 1, label: `Paternal Granddam Line (${sp.maleLabel}'s ${sp.femaleLabel})` },
      { idx: 2, label: `Maternal Grandsire Line (${sp.femaleLabel}'s ${sp.maleLabel})` },
      { idx: 3, label: `Maternal Granddam Line (${sp.femaleLabel}'s ${sp.femaleLabel})` },
    ];
    quadrantConfigs.forEach((quad, qIdx) => {
      const parentSlot = slotMap.get(`1:${quad.idx >> 1}`)?.animal;
      const gpSlot = slotMap.get(`2:${quad.idx}`)?.animal;
      const parentTag = quad.idx < 2 ? sp.maleLabel : sp.femaleLabel;
      pageSlices.push({
        rootGen: 2,
        rootSlotIdx: quad.idx,
        branchBanner: `Sheet ${qIdx + 1} of 4 | ${quad.label}: ${formatAncestorLabel(parentSlot, parentTag)} -> ${formatAncestorLabel(gpSlot, 'Gen 2')} (Gen 3-8)`,
        pageNumber: qIdx + 1,
        totalPages: 4,
      });
    });
  }


  const renderCtx: PedigreeRenderContext = {
    pageWidth, pageHeight, margin, contentWidth, settings, herdById, depth, isPortrait, isCompactLedger, isShowCert,
    theme, primaryRgb, accentRgb, sireRgb, damRgb, borderRgb, cellBorderRgb,
    inkRgb, mutedInkRgb, hasLogo, breederLogoJpeg, hasPhoto, subjectPhotoJpeg,
    sp, subject, subjectFields, coi, subjShow, slotMap,
    showWeights, arbaLbsOzDotNotation, effectiveWeightUnit, showGenotypes,
    woolSummaryByAnimalId, hasNotice, showBreederFooter, breederContactLine, printOptions,
  };

  const renderPageStream = (slice: PageSlice): Uint8Array => {
    const draw = createPedigreePageOps(pageHeight, inkRgb, cellBorderRgb);
    const { cursorY, innerLeft, innerWidth, frameInset } = renderPedigreePageHeader(draw, renderCtx, slice);
    const showFooterOnThisPage = showBreederFooter && (slice.totalPages === 1 || slice.pageNumber === slice.totalPages);
    const noticeHeight = hasNotice ? 14 : 0;
    const footerHeight = showFooterOnThisPage ? (breederContactLine ? 38 : 26) : 0;
    const bottomReserved =
      margin +
      frameInset * 0.5 +
      noticeHeight +
      footerHeight +
      (noticeHeight || footerHeight ? 8 : 0);
    const tableTopY = cursorY;
    const displayGenStart = slice.rootGen + 1;
    const displayColCount = depth - slice.rootGen;
    const tableHeaderH = depth >= 5 || isCompactLedger ? 16 : 20;
    // PRINT-FILL: the ancestor table takes the whole band between the header rule and the space
    // reserved for the notice and the breeder footer, measured by the same shared rule the
    // certificate uses, so neither sheet leaves a band of blank paper under its last line.
    const availableTableBodyH = resolvePrintPageFill({
      topY: tableTopY + tableHeaderH,
      bottomY: pageHeight - bottomReserved,
      contentHeights: [],
      minGap: 160,
    }).gap;
    const bodyTopY = renderPedigreeAncestorTable(draw, renderCtx, slice, {
      tableTopY, tableHeaderH, availableTableBodyH, innerLeft, innerWidth, displayGenStart, displayColCount,
    });
    renderPedigreePageFooter(draw, renderCtx, {
      innerLeft,
      innerWidth,
      footerY: bodyTopY + availableTableBodyH + 10,
      showFooterOnThisPage,
    });
    return encodeAsciiBytes(draw.ops.join('\n'));
  };

  const pageContentStreams = pageSlices.map((slice) => renderPageStream(slice));
  return assemblePedigreePdfObjects({
    pageSlices, pageContentStreams, pageWidth, pageHeight,
    hasLogo, breederLogoJpeg, hasPhoto, subjectPhotoJpeg,
  });
}

interface PageSlice {
  rootGen: number;
  rootSlotIdx: number;
  branchBanner: string;
  pageNumber: number;
  totalPages: number;
}

interface PedigreeRenderContext {
  pageWidth: number;
  pageHeight: number;
  margin: number;
  contentWidth: number;
  settings: WorkspaceSettings;
  herdById: Map<string, Animal>;
  depth: number;
  isPortrait: boolean;
  isCompactLedger: boolean;
  isShowCert: boolean;
  theme: ReturnType<typeof resolvePedigreePrintTheme>;
  primaryRgb: [number, number, number];
  accentRgb: [number, number, number];
  sireRgb: [number, number, number];
  damRgb: [number, number, number];
  borderRgb: [number, number, number];
  cellBorderRgb: [number, number, number];
  inkRgb: [number, number, number];
  mutedInkRgb: [number, number, number];
  hasLogo: boolean;
  breederLogoJpeg?: PdfRasterImage;
  hasPhoto: boolean;
  subjectPhotoJpeg?: PdfRasterImage;
  sp: ReturnType<typeof resolveSpeciesProfile>;
  subject: Animal;
  subjectFields: string[];
  coi: ReturnType<typeof calculateAnimalCoi>;
  subjShow: ReturnType<typeof computeAnimalShowSummary>;
  slotMap: Map<string, PedigreeSlot>;
  showWeights: boolean;
  arbaLbsOzDotNotation: boolean;
  effectiveWeightUnit: ReturnType<typeof resolveSpeciesWeightUnit>;
  showGenotypes: boolean;
  woolSummaryByAnimalId: Map<string, AnimalWoolSummary>;
  hasNotice: boolean;
  showBreederFooter: boolean;
  breederContactLine: string;
  printOptions?: PedigreePrintOptions;
}
interface PedigreePageOps {
  ops: string[];
  drawText: (
    x: number,
    yTop: number,
    text: string,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    rgb?: [number, number, number]
  ) => void;
  drawRect: (
    x: number,
    yTop: number,
    w: number,
    h: number,
    opts?: {
      fillRgb?: [number, number, number];
      strokeRgb?: [number, number, number];
      lineWidth?: number;
    }
  ) => void;
  drawLine: (
    x1: number,
    y1Top: number,
    x2: number,
    y2Top: number,
    rgb: [number, number, number],
    lineWidth?: number
  ) => void;
  drawImage: (name: string, x: number, yTop: number, w: number, h: number) => void;
}

function createPedigreePageOps(
  pageHeight: number,
  inkRgb: [number, number, number],
  cellBorderRgb: [number, number, number]
): PedigreePageOps {
  const ops: string[] = [];
  const drawText = (
    x: number,
    yTop: number,
    text: string,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    rgb: [number, number, number] = inkRgb
  ) => {
    const clean = escapePdfLiteral(text);
    if (!clean) return;
    const pdfY = pageHeight - yTop;
    ops.push(
      `BT /${font} ${fmtPt(size)} Tf ${rgb.map((v) => v.toFixed(3)).join(' ')} rg 1 0 0 1 ${fmtPt(x)} ${fmtPt(pdfY)} Tm (${clean}) Tj ET`
    );
  };

  const drawRect = (
    x: number,
    yTop: number,
    w: number,
    h: number,
    opts?: {
      fillRgb?: [number, number, number];
      strokeRgb?: [number, number, number];
      lineWidth?: number;
    }
  ) => {
    const pdfBottom = pageHeight - (yTop + h);
    ops.push('q');
    if (opts?.lineWidth !== undefined) {
      ops.push(`${fmtPt(opts.lineWidth)} w`);
    }
    if (opts?.fillRgb) {
      ops.push(`${opts.fillRgb.map((v) => v.toFixed(3)).join(' ')} rg`);
    }
    if (opts?.strokeRgb) {
      ops.push(`${opts.strokeRgb.map((v) => v.toFixed(3)).join(' ')} RG`);
    }
    ops.push(`${fmtPt(x)} ${fmtPt(pdfBottom)} ${fmtPt(w)} ${fmtPt(h)} re`);
    if (opts?.fillRgb && opts?.strokeRgb) {
      ops.push('B');
    } else if (opts?.fillRgb) {
      ops.push('f');
    } else {
      ops.push('S');
    }
    ops.push('Q');
  };

  const drawLine = (
    x1: number,
    yTop1: number,
    x2: number,
    yTop2: number,
    rgb: [number, number, number] = cellBorderRgb,
    lineWidth = 0.75
  ) => {
    ops.push('q');
    ops.push(`${fmtPt(lineWidth)} w`);
    ops.push(`${rgb.map((v) => v.toFixed(3)).join(' ')} RG`);
    ops.push(`${fmtPt(x1)} ${fmtPt(pageHeight - yTop1)} m ${fmtPt(x2)} ${fmtPt(pageHeight - yTop2)} l S`);
    ops.push('Q');
  };

  const drawImage = (
    name: string,
    x: number,
    yTop: number,
    w: number,
    h: number
  ) => {
    const pdfBottom = pageHeight - (yTop + h);
    ops.push(`q ${fmtPt(w)} 0 0 ${fmtPt(h)} ${fmtPt(x)} ${fmtPt(pdfBottom)} cm /${name} Do Q`);
  };

  return { ops, drawText, drawRect, drawLine, drawImage };
}

/**
 * The goal the two shared print rules below serve.
 *
 * DEFECT "PRINT-FILL": the printed certificate drew its blocks downward with fixed heights and
 * stopped wherever the text ended (`Math.min(cursorY, 690)`), so a certificate with no notes left
 * the bottom third of a portrait Letter sheet blank. A keeper's first print is the paper itself, so
 * the fix belongs here, once, and not in each template: the fixed blocks keep their measured
 * height and the one flexible gap grows until the closing block sits on the page's bottom band.
 *
 * DEFECT "PRINT-SHRINK": a name wider than its box was cut with an ellipsis by `wrapPdfLines`.
 * Kim's ruling is that Helvetica stays and a long name shrinks to fit, so `fitPdfTextToBox` steps
 * the size down to the smallest legible one before it ever wraps, and only a value that still
 * cannot fit at that floor is shortened. Where a value is missing, the blank or the plain word the
 * caller already prints stays: nothing here invents a field.
 */
export interface PdfTextFit {
  /** The Helvetica size the lines are drawn at, between the requested size and the floor. */
  size: number;
  lines: string[];
  /** True only when the text still did not fit at the floor and `wrapPdfLines` clipped it. */
  truncated: boolean;
}

/**
 * Fits a whole string inside a box without cutting it: the largest size from `maxSizePt` down to
 * `minSizePt` (0.25 pt steps) at which `wrapPdfLines` returns every line inside `maxWidthPt` with
 * no ellipsis. An empty value returns no lines, so a blank field stays blank.
 */
export function fitPdfTextToBox(
  text: string | null | undefined,
  maxWidthPt: number,
  maxSizePt: number,
  minSizePt = 6,
  isBold = false,
  maxLines = 1
): PdfTextFit {
  const clean = toWinAnsi((text ?? '').trim());
  const floor = Math.max(1, Math.min(minSizePt, maxSizePt));
  if (!clean) return { size: maxSizePt, lines: [], truncated: false };
  const fitsAt = (size: number): string[] | null => {
    if (maxWidthPt <= 8 || maxLines <= 0) return null;
    const lines = wrapPdfLines(clean, maxWidthPt, size, maxLines, isBold);
    if (lines.length === 0) return null;
    const whole =
      !lines.some((line) => line.endsWith('...')) &&
      lines.every((line) => estimateTextWidthPt(line, size, isBold) <= maxWidthPt);
    return whole ? lines : null;
  };
  for (let size = maxSizePt; size > floor; size = Math.max(floor, Number((size - 0.25).toFixed(2)))) {
    const lines = fitsAt(size);
    if (lines) return { size, lines, truncated: false };
  }
  const floorLines = wrapPdfLines(clean, maxWidthPt, floor, maxLines, isBold);
  return {
    size: floor,
    lines: floorLines,
    truncated: floorLines.length === 0 || floorLines.some((line) => line.endsWith('...')),
  };
}

export interface PrintPageFill {
  /** The one flexible gap, grown so the last measured block ends on the bottom band. */
  gap: number;
  /** Top edge of each measured block, in the same order they were given. */
  starts: number[];
  /** False when the blocks and the minimum gap cannot fit the band: the caller must clamp. */
  fits: boolean;
}

/**
 * Places the tail of a printed sheet: one measured block (or a run of them) is pushed down so its
 * last pixel lands on `bottomY`, and the leftover room becomes the single flexible gap above it.
 * The block heights are never stretched: only the gap moves, and a minimum gap keeps the layout
 * from collapsing when the page is already full.
 */
export function resolvePrintPageFill(params: {
  topY: number;
  bottomY: number;
  contentHeights: readonly number[];
  minGap?: number;
}): PrintPageFill {
  const { topY, bottomY, contentHeights } = params;
  const minGap = Math.max(0, params.minGap ?? 0);
  const contentHeight = contentHeights.reduce((sum, height) => sum + Math.max(0, height), 0);
  const available = bottomY - topY - contentHeight;
  const gap = Math.max(minGap, available);
  const starts: number[] = [];
  let cursor = topY + gap;
  for (const height of contentHeights) {
    starts.push(cursor);
    cursor += Math.max(0, height);
  }
  return { gap, starts, fits: available >= minGap };
}

function renderPedigreePageHeader(
  draw: PedigreePageOps,
  ctx: PedigreeRenderContext,
  slice: PageSlice
): { cursorY: number; innerLeft: number; innerWidth: number; frameInset: number } {
  const { drawText, drawRect, drawLine, drawImage } = draw;
  const {
    pageWidth, pageHeight, margin, contentWidth, settings, depth, isPortrait, isCompactLedger, isShowCert,
    theme, primaryRgb, accentRgb, borderRgb, cellBorderRgb, inkRgb, mutedInkRgb,
    hasLogo, breederLogoJpeg, hasPhoto, subjectPhotoJpeg, sp, subject, subjectFields,
    coi, subjShow, printOptions,
  } = ctx;
  // White page backdrop
  drawRect(0, 0, pageWidth, pageHeight, { fillRgb: [1, 1, 1] });

  // Outer frame for double_frame or modern_rounded
  const frameInset = theme.borderStyle === 'double_frame' ? 8 : 0;
  if (theme.borderStyle === 'double_frame') {
    const outerPad = Math.max(8, margin - 8);
    drawRect(outerPad, outerPad, pageWidth - outerPad * 2, pageHeight - outerPad * 2, {
      strokeRgb: borderRgb,
      lineWidth: 1.4,
    });
    drawRect(outerPad + 3, outerPad + 3, pageWidth - (outerPad + 3) * 2, pageHeight - (outerPad + 3) * 2, {
      strokeRgb: borderRgb,
      lineWidth: 0.65,
    });
  } else if (theme.borderStyle === 'modern_rounded') {
    const outerPad = Math.max(10, margin - 6);
    drawRect(outerPad, outerPad, pageWidth - outerPad * 2, pageHeight - outerPad * 2, {
      strokeRgb: borderRgb,
      lineWidth: 1.0,
    });
  }

  const innerLeft = margin + frameInset * 0.5;
  const innerWidth = contentWidth - frameInset;
  let cursorY = margin + frameInset * 0.5;

  // --- Header Band ---
  const headerHeight = isCompactLedger ? (hasLogo ? 32 : 26) : hasLogo ? 40 : 32;
  const workspaceTitle = settings.workspaceName || 'Pedigree';
  const pageSuffix = slice.totalPages > 1 ? ` | Page ${slice.pageNumber}/${slice.totalPages}` : '';
  const subLeft = `${
    theme.layoutPreset === 'iagarb_angora'
      ? `IAGARB German Angora ${depth}-Generation Wool Pedigree`
      : theme.layoutPreset === 'family_portrait'
      ? `Family Portrait ${depth}-Generation ${subject.species} Pedigree`
      : `Official ${depth}-Generation ${subject.species} Pedigree Certificate`
  }${settings.breederName ? ` | Breeder: ${settings.breederName}` : ''}`;
  const rightMeta = `Generated ${formatReadableDate(nowIsoUtc().slice(0, 10))} | Wright COI: ${coi.coiPercent.toFixed(2)}% (${coi.risk.label})${pageSuffix}`;

  if (isShowCert && !hasLogo) {
    const titleSize = isPortrait ? 15 : 16.5;
    const titleW = estimateTextWidthPt(toWinAnsi(workspaceTitle), titleSize, true);
    drawText(innerLeft + Math.max(0, (innerWidth - titleW) / 2), cursorY + 13, workspaceTitle, 'F2', titleSize, primaryRgb);
    const centeredSub = `${subLeft}  |  ${rightMeta}`;
    const subSize = isPortrait ? 7.5 : 8.2;
    const subW = estimateTextWidthPt(toWinAnsi(centeredSub), subSize, false);
    drawText(innerLeft + Math.max(0, (innerWidth - subW) / 2), cursorY + 26, centeredSub, 'F1', subSize, mutedInkRgb);
  } else {
    let titleOffsetX = innerLeft;
    if (hasLogo && breederLogoJpeg) {
      const maxLogoH = isCompactLedger ? 26 : 34;
      const maxLogoW = isCompactLedger ? 76 : 92;
      const scale = Math.min(maxLogoW / breederLogoJpeg.width, maxLogoH / breederLogoJpeg.height);
      const drawW = Math.max(12, breederLogoJpeg.width * scale);
      const drawH = Math.max(12, breederLogoJpeg.height * scale);
      drawImage('ImLogo', innerLeft, cursorY + (headerHeight - 6 - drawH) / 2, drawW, drawH);
      titleOffsetX = innerLeft + drawW + 10;
    }

    drawText(
      titleOffsetX,
      cursorY + (isCompactLedger ? 12 : 14),
      workspaceTitle,
      'F2',
      isCompactLedger ? 13 : isPortrait ? 14 : 15,
      primaryRgb
    );
    drawText(
      titleOffsetX,
      cursorY + (isCompactLedger ? 23 : 27),
      subLeft,
      'F1',
      isCompactLedger ? 7.5 : isPortrait ? 8 : 8.5,
      mutedInkRgb
    );
    const rightSize = isCompactLedger ? 7.2 : isPortrait ? 7.5 : 8.5;
    const rightW = estimateTextWidthPt(toWinAnsi(rightMeta), rightSize, false);
    drawText(
      Math.max(titleOffsetX + 180, innerLeft + innerWidth - rightW),
      cursorY + (isCompactLedger ? 23 : 27),
      rightMeta,
      'F1',
      rightSize,
      mutedInkRgb
    );
  }

  cursorY += headerHeight;
  drawLine(
    innerLeft,
    cursorY,
    innerLeft + innerWidth,
    cursorY,
    borderRgb,
    theme.borderStyle === 'minimal_lines' ? 0.8 : 1.5
  );
  cursorY += isCompactLedger ? 5 : 8;

  // --- Subject Summary Box (Full on Page 1 or 3-6G, Compact on Pages 2-4 of 7-8G) ---
  const isContinuationPage = slice.pageNumber > 1;
  if (isContinuationPage) {
    const compactText = `${subject.name}${subject.tattoo ? ` (${subject.tattoo})` : ''} | ${[subject.breed, subject.variety].filter(Boolean).join(' ')} | ${formatSexForSpecies(subject.sex, sp)} | Wright COI: ${coi.coiPercent.toFixed(2)}%`;
    drawRect(innerLeft, cursorY, innerWidth, 18, {
      fillRgb: [1, 1, 1],
      strokeRgb: theme.borderStyle === 'minimal_lines' ? cellBorderRgb : borderRgb,
      lineWidth: 0.65,
    });
    drawText(innerLeft + 6, cursorY + 12, compactText, 'F2', 8, inkRgb);
    cursorY += 22;
  } else {
    const photoBoxSize = hasPhoto ? (isCompactLedger ? 40 : isPortrait ? 52 : 58) : 0;
    const subjectTextX = innerLeft + 8 + (hasPhoto ? photoBoxSize + 10 : 0);
    const subjectTextWidth = innerWidth - 16 - (hasPhoto ? photoBoxSize + 10 : 0);
    const subjectFontSize = isCompactLedger ? 7.5 : isPortrait ? 8 : 8.5;
    const subjectLineHeight = isCompactLedger ? 9.5 : 11;
    const subjectLines = wrapPdfLines(
      subjectFields.join('   |   '),
      subjectTextWidth,
      subjectFontSize,
      isCompactLedger ? 3 : 5
    );
    const subjectBoxH = Math.max(
      hasPhoto ? photoBoxSize + 10 : isCompactLedger ? 26 : 34,
      subjectLines.length * subjectLineHeight + (isCompactLedger ? 8 : 12)
    );

    drawRect(innerLeft, cursorY, innerWidth, subjectBoxH, {
      fillRgb: [1, 1, 1],
      strokeRgb: theme.borderStyle === 'minimal_lines' ? cellBorderRgb : borderRgb,
      lineWidth: theme.borderStyle === 'minimal_lines' ? 0.6 : 0.85,
    });

    if (hasPhoto && subjectPhotoJpeg) {
      const scale = Math.min(photoBoxSize / subjectPhotoJpeg.width, photoBoxSize / subjectPhotoJpeg.height);
      const drawW = Math.max(12, subjectPhotoJpeg.width * scale);
      const drawH = Math.max(12, subjectPhotoJpeg.height * scale);
      const px = innerLeft + 8 + (photoBoxSize - drawW) / 2;
      const py = cursorY + (subjectBoxH - drawH) / 2;
      drawImage('ImPhoto', px, py, drawW, drawH);
    }

    subjectLines.forEach((line, idx) => {
      drawText(subjectTextX, cursorY + (isCompactLedger ? 10 : 13) + idx * subjectLineHeight, line, 'F1', subjectFontSize, inkRgb);
    });

    cursorY += subjectBoxH + (isCompactLedger ? 5 : 8);
  }

  if (slice.branchBanner) {
    drawRect(innerLeft, cursorY, innerWidth, 16, {
      fillRgb: [1, 1, 1],
      strokeRgb: borderRgb,
      lineWidth: 0.75,
    });
    drawText(innerLeft + 6, cursorY + 11, slice.branchBanner, 'F2', 7.8, primaryRgb);
    cursorY += 20;
  }

  return { cursorY, innerLeft, innerWidth, frameInset };
}

export interface PedigreeCellLine {
  text: string;
  font: 'F1' | 'F2' | 'F3';
  size: number;
  rgb: [number, number, number];
}

export interface PedigreeCellBlock {
  lines: PedigreeCellLine[];
  lineStep: number;
  totalBlockH: number;
  startY: number;
  /** The baseline of the last line: the lowest ink in the cell, so it must stay above the border. */
  lastBaselineY: number;
}

/** A name gets a second line only in a cell tall enough for three lines. */
export function pedigreeCellNameLineLimit(cellH: number, lineStep: number): 1 | 2 {
  return cellH >= 38 && cellH >= 3 * lineStep ? 2 : 1;
}

/**
 * Fills one ancestor cell from priority-ordered line groups, highest priority first. The cell keeps
 * as many whole groups as its height allows and drops the rest from the bottom of the list, so the
 * lowest-priority fact is the first casualty. The name group may be clipped to one line in a cell too
 * short to hold it whole.
 */
export function fitPedigreeCellLines(
  groups: ReadonlyArray<ReadonlyArray<PedigreeCellLine>>,
  cellH: number,
  lineStep: number
): PedigreeCellLine[] {
  // `cellH - 1` is the last baseline the cell can hold, so a line that ends exactly there is kept.
  // The old `cellH - 2` dropped the second name line in a 13.5 pt six-generation cell.
  const maxFitLines = Math.max(1, Math.floor((cellH - 1) / lineStep));
  const visible: PedigreeCellLine[] = [];
  for (const group of groups) {
    const remaining = maxFitLines - visible.length;
    if (remaining <= 0) break;
    if (group.length <= remaining) {
      visible.push(...group);
      continue;
    }
    if (visible.length === 0) visible.push(...group.slice(0, remaining));
    break;
  }
  return visible;
}

/**
 * Places a filled cell block so its last line stays inside the cell: the first line is centred when
 * the block fits, and clamped upward so `startY + totalBlockH` never passes `cy + cellH - 1`.
 */
export function layoutPedigreeCellBlock(
  groups: ReadonlyArray<ReadonlyArray<PedigreeCellLine>>,
  cellH: number,
  nameSize: number,
  lineStep: number,
  cy = 0
): PedigreeCellBlock {
  const lines = fitPedigreeCellLines(groups, cellH, lineStep);
  const totalBlockH = lines.length * lineStep;
  const desiredStart =
    cellH < 9
      ? cy + Math.min(cellH - 1.2, cellH / 2 + nameSize * 0.35)
      : cy + Math.max(nameSize + 0.8, (cellH - totalBlockH) / 2 + nameSize * 0.8);
  // Glyphs sit above their baseline, so the last line's baseline is the lowest ink. Clamp that line
  // to `cy + cellH - 1`: a wrapped name plus meta lines used to run past the bottom border here.
  const lastBaselineY = Math.min(desiredStart + (lines.length - 1) * lineStep, cy + cellH - 1);
  const startY = Math.max(cy, lastBaselineY - (lines.length - 1) * lineStep);
  return { lines, lineStep, totalBlockH, startY, lastBaselineY };
}

function renderPedigreeAncestorTable(
  draw: PedigreePageOps,
  ctx: PedigreeRenderContext,
  slice: PageSlice,
  layout: {
    tableTopY: number;
    tableHeaderH: number;
    availableTableBodyH: number;
    innerLeft: number;
    innerWidth: number;
    displayGenStart: number;
    displayColCount: number;
  }
): number {
  const { drawText, drawRect, drawLine } = draw;
  const {
    depth, isPortrait, isCompactLedger, theme, primaryRgb, accentRgb, sireRgb, damRgb, herdById, printOptions,
    borderRgb, cellBorderRgb, inkRgb, mutedInkRgb, sp, slotMap,
    showWeights, arbaLbsOzDotNotation, effectiveWeightUnit, showGenotypes,
    woolSummaryByAnimalId,
  } = ctx;
  const { tableTopY, tableHeaderH, availableTableBodyH, innerLeft, innerWidth, displayGenStart, displayColCount } = layout;
  // --- Generation Column Headers ---
  const colW = innerWidth / displayColCount;
  const headerFontSize = depth >= 5 || isPortrait || isCompactLedger ? 7.3 : 8.5;

  for (let c = 0; c < displayColCount; c++) {
    const g = displayGenStart + c;
    const gx = innerLeft + c * colW;
    drawRect(gx, tableTopY, colW, tableHeaderH, {
      fillRgb: [1, 1, 1],
      strokeRgb: borderRgb,
      lineWidth: theme.borderStyle === 'minimal_lines' ? 0.65 : 0.9,
    });
    drawText(
      gx + 4,
      tableTopY + tableHeaderH - 5,
      GEN_COLUMN_TITLES[g - 1] || `Gen ${g}`,
      'F2',
      headerFontSize,
      primaryRgb
    );
  }

  // --- Ancestor Matrix Cells ---
  const bodyTopY = tableTopY + tableHeaderH;
  const compactMode = depth >= 5 || isCompactLedger;
  const cellBorderWidth = theme.borderStyle === 'minimal_lines' ? 0.35 : 0.55;

  for (let c = 0; c < displayColCount; c++) {
    const g = displayGenStart + c;
    const relDepth = g - slice.rootGen; // 1..displayColCount
    const localSlotCount = 1 << relDepth;
    const cellH = availableTableBodyH / localSlotCount;
    const gx = innerLeft + c * colW;
    const padX = compactMode ? 3.5 : 5;
    const innerCellW = Math.max(18, colW - padX * 2);

    const nameSize =
      cellH < 8
        ? 4.6
        : cellH < 12
        ? 5.2
        : cellH < 20
        ? 6.2
        : cellH < 36
        ? 7.2
        : isPortrait && depth >= 4
        ? 7.6
        : 8.5;
    const metaSize = Math.max(4.4, nameSize - 1.1);
    let lineStep = Math.max(5.5, metaSize + 1.6);

    for (let localIdx = 0; localIdx < localSlotCount; localIdx++) {
      const globalSlotIdx = (slice.rootSlotIdx << relDepth) + localIdx;
      const cy = bodyTopY + localIdx * cellH;
      const slot = slotMap.get(`${g}:${globalSlotIdx}`);
      const animal = slot?.animal;
      const isSire = globalSlotIdx % 2 === 0;
      const roleTag = isSire ? sp.maleLabel : sp.femaleLabel;

      drawRect(gx, cy, colW, cellH, {
        fillRgb: [1, 1, 1],
        strokeRgb: cellBorderRgb,
        lineWidth: cellBorderWidth,
      });

      if (!animal) {
        if (cellH >= 6.4) {
          drawText(
            gx + padX,
            cy + Math.min(cellH - 1.5, cellH / 2 + metaSize * 0.35),
            `${roleTag} - Unknown`,
            'F1',
            Math.min(metaSize, cellH * 0.68),
            [0.38, 0.38, 0.38]
          );
        }
        continue;
      }

      drawLine(
        gx + 1.1,
        cy + 0.4,
        gx + 1.1,
        cy + cellH - 0.4,
        isSire ? sireRgb : damRgb,
        cellH < 9 ? 1.4 : 2.0
      );

      // A compact cell (5+ generations) may wrap the name to two lines when both fit, because a
      // cut name is worse than a dropped ID line. Taller cells keep the stricter three-line rule.
      let nameLineLimit =
        compactMode && cellH >= 2 * lineStep + 1
          ? 2
          : pedigreeCellNameLineLimit(cellH, lineStep);
      if (compactMode && nameLineLimit === 1 && cellH >= 12) {
        // Tighten the leading to the cell instead of cutting the name: a 6th-generation cell is
        // about 13.5 pt tall, and two 6.2 pt lines need 12.5 pt of it.
        const tightened = Math.max(5.5, (cellH - 1) / 2);
        if (tightened < lineStep) {
          lineStep = tightened;
          nameLineLimit = 2;
        }
      }
      const inlineTattoo = cellH < 13 && animal.tattoo ? `${animal.name} (${animal.tattoo})` : animal.name;
      // PRINT-CELL-CLIP: a cell with room for more than two lines may use them for the name. The
      // two-line cap made a 150-character registered name run out of room and fall back to "…",
      // which Kim's ruling forbids; the cap is now what the cell can actually hold (max four
      // lines), so the shrink always has somewhere to land.
      const cellNameLines = compactMode
        ? nameLineLimit
        : Math.max(
            pedigreeCellNameLineLimit(cellH, lineStep),
            Math.min(4, Math.floor((cellH - 1) / Math.max(lineStep, 1)))
          );
      // PRINT-SHRINK: a long ancestor name shrinks to fit its cell instead of printing an
      // ellipsis. The floor stays above the smallest generation's legible size.
      const nameFit = fitPdfTextToBox(
        inlineTattoo,
        innerCellW,
        nameSize,
        Math.min(nameSize, 5.2),
        true,
        cellNameLines
      );
      const nameDrawSize = nameFit.size;
      const nameWrapped = nameFit.lines;

      const metaParts = [
        animal.tattoo ? `ID: ${animal.tattoo}` : '',
        !compactMode && animal.variety ? animal.variety : '',
        showWeights && !compactMode && animal.weightGrams > 0
          ? formatPedigreeWeight(animal.weightGrams, effectiveWeightUnit, arbaLbsOzDotNotation)
          : '',
      ].filter(Boolean);

      const ancShowSummary =
        (printOptions?.shows?.length || 0) > 0 || (printOptions?.careLogs?.length || 0) > 0
          ? computeAnimalShowSummary(animal, printOptions?.shows ?? [], printOptions?.careLogs ?? [])
          : null;
      const ancLegs = ancShowSummary ? ancShowSummary.effectiveLegs : animal.legsCount;
      const regParts = [
        animal.registrationNumber ? `Reg: ${animal.registrationNumber}` : '',
        animal.grandChampionNumber
          ? `GC: ${formatGrandChampionNumber(animal.grandChampionNumber)}`
          : '',
        ancLegs > 0 ? `Legs: ${ancLegs}` : '',
        ancShowSummary?.awardsSummaryText ? ancShowSummary.awardsSummaryText : '',
      ].filter(Boolean);
      const ancWool = woolSummaryByAnimalId.get(animal.id);
      const ancWoolText =
        ancWool && (ancWool.harvestCount > 0 || ancWool.highestIagarbScore)
          ? formatWoolWeightSummary(ancWool, { compact: true })
          : '';
      const geno = showGenotypes ? animal.genotypeRaw || formatGenotypeArray(animal.genotype) : '';
      const carrierText = formatCompactCarrierDisclosure(animal, {
        herdById,
        includeCleared: true,
        ultraCompact: compactMode,
        maxItemsPerGroup: compactMode ? 1 : 3,
      });
      // Priority order matches the `.HTM` sheet: name, ID/variety/weight, DOB, Reg/GC/Legs, wool,
      // genotype, carrier. A cell that cannot hold every fact now drops the lowest-priority tail
      // instead of dropping Reg # and Legs first, which is what the old cell-height gates did.
      const lineGroups: PedigreeCellLine[][] = [
        nameWrapped.map((text) => ({ text, font: 'F2', size: nameDrawSize, rgb: inkRgb })),
        metaParts.length > 0
          ? wrapPdfLines(metaParts.join(' | '), innerCellW, metaSize, 1).map((text) => ({
              text,
              font: 'F3',
              size: metaSize,
              rgb: [0.2, 0.2, 0.2],
            }))
          : [],
        !compactMode && animal.birthDateIso
          ? [
              {
                text: `DOB: ${formatReadableDate(animal.birthDateIso)}`,
                font: 'F3',
                size: metaSize,
                rgb: [0.24, 0.24, 0.24],
              },
            ]
          : [],
        !compactMode && regParts.length > 0
          ? wrapPdfLines(regParts.join(' | '), innerCellW, metaSize, 1).map((text) => ({
              text,
              font: 'F3',
              size: metaSize,
              rgb: [0.24, 0.24, 0.24],
            }))
          : [],
        !compactMode && ancWoolText
          ? wrapPdfLines(ancWoolText, innerCellW, metaSize, 1).map((text) => ({
              text,
              font: 'F3',
              size: metaSize,
              rgb: primaryRgb,
            }))
          : [],
        showGenotypes && !compactMode && geno
          ? wrapPdfLines(geno, innerCellW, metaSize, 1).map((text) => ({
              text,
              font: 'F3',
              size: metaSize,
              rgb: primaryRgb,
            }))
          : [],
        carrierText
          ? wrapPdfLines(carrierText, innerCellW, metaSize, 1).map((text) => ({
              text,
              font: 'F1',
              size: metaSize,
              rgb: accentRgb,
            }))
          : [],
      ];
      const { lines: visibleLines, startY } = layoutPedigreeCellBlock(
        lineGroups,
        cellH,
        nameDrawSize,
        lineStep,
        cy
      );

      visibleLines.forEach((item, lIdx) => {
        drawText(innerLeft + c * colW + padX + 1.5, startY + lIdx * lineStep, item.text, item.font, item.size, item.rgb);
      });
    }
  }

  return bodyTopY;
}

function renderPedigreePageFooter(
  draw: PedigreePageOps,
  ctx: PedigreeRenderContext,
  layout: {
    innerLeft: number;
    innerWidth: number;
    footerY: number;
    showFooterOnThisPage: boolean;
  }
): void {
  const { drawText, drawLine } = draw;
  const { hasNotice, breederContactLine, primaryRgb, cellBorderRgb, inkRgb, mutedInkRgb } = ctx;
  let { footerY } = layout;
  const { innerLeft, innerWidth, showFooterOnThisPage } = layout;
  // --- Bottom Notice & Breeder Certification Footer ---
  if (hasNotice) {
    drawText(
      innerLeft,
      footerY,
      'Notice: Color genetics, Rufus intensity & genotype calculation is under development and incomplete (unverified).',
      'F1',
      7.5,
      mutedInkRgb
    );
    footerY += 12;
  }

  if (showFooterOnThisPage) {
    drawLine(innerLeft, footerY, innerLeft + innerWidth, footerY, cellBorderRgb, 0.6);
    footerY += 11;
    if (breederContactLine) {
      drawText(innerLeft, footerY, breederContactLine, 'F2', 8, primaryRgb);
      footerY += 11;
    }
    const clauseText =
      'I hereby certify that this pedigree is correct to the best of my knowledge and belief.';
    drawText(innerLeft, footerY, clauseText, 'F1', 8, inkRgb);
    const sigText = 'Breeder Signature: ________________________   Date: ____________';
    const sigW = estimateTextWidthPt(sigText, 8, false);
    // PRINT-FOOTER-COLLIDE: the signature line used to be pinned to a 260 pt offset on the same
    // baseline as the certification sentence, so the two printed into one run of text
    // ("… beliefBreeder Signature: …"). It keeps the right-hand spot when it clears the sentence
    // and drops to its own line under it when it does not.
    const sigSideX = Math.max(innerLeft + 260, innerLeft + innerWidth - sigW);
    const sigClearsClause =
      sigSideX >= innerLeft + estimateTextWidthPt(clauseText, 8, false) + 10;
    drawText(
      sigClearsClause ? sigSideX : innerLeft,
      sigClearsClause ? footerY : Math.min(footerY + 11, ctx.pageHeight - 16),
      sigText,
      'F1',
      8,
      inkRgb
    );
  }
}

function assemblePedigreePdfObjects(params: {
  pageSlices: PageSlice[];
  pageContentStreams: Uint8Array[];
  pageWidth: number;
  pageHeight: number;
  hasLogo: boolean;
  breederLogoJpeg?: PdfRasterImage;
  hasPhoto: boolean;
  subjectPhotoJpeg?: PdfRasterImage;
}): Uint8Array {
  const {
    pageSlices,
    pageContentStreams,
    pageWidth,
    pageHeight,
    hasLogo,
    breederLogoJpeg,
    hasPhoto,
    subjectPhotoJpeg,
  } = params;
  const xObjectEntries: string[] = [];
  let nextObjId = 8;
  const imageObjects: Array<{ id: number; bytes: Uint8Array }> = [];

  const pushJpegXObject = (name: string, img: PdfRasterImage) => {
    const id = nextObjId++;
    xObjectEntries.push(`/${name} ${id} 0 R`);
    const header = encodeAsciiBytes(
      `<< /Type /XObject /Subtype /Image /Width ${Math.round(img.width)} /Height ${Math.round(img.height)} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.bytes.byteLength} >>\nstream\n`
    );
    const footer = encodeAsciiBytes(`\nendstream`);
    imageObjects.push({ id, bytes: concatUint8Arrays([header, img.bytes, footer]) });
  };

  if (hasLogo && breederLogoJpeg) {
    pushJpegXObject('ImLogo', breederLogoJpeg);
  }
  if (hasPhoto && subjectPhotoJpeg) {
    pushJpegXObject('ImPhoto', subjectPhotoJpeg);
  }

  const xObjDict = xObjectEntries.length > 0 ? ` /XObject << ${xObjectEntries.join(' ')} >>` : '';
  const extraPageObjects: Array<{ id: number; bytes: Uint8Array }> = [];
  const kidPageIds: number[] = [3];

  for (let pIdx = 1; pIdx < pageSlices.length; pIdx++) {
    const pageObjId = nextObjId++;
    const contentObjId = nextObjId++;
    kidPageIds.push(pageObjId);

    const streamBytes = pageContentStreams[pIdx];
    extraPageObjects.push({
      id: pageObjId,
      bytes: encodeAsciiBytes(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >>${xObjDict} >> /Contents ${contentObjId} 0 R >>`
      ),
    });
    extraPageObjects.push({
      id: contentObjId,
      bytes: concatUint8Arrays([
        encodeAsciiBytes(`<< /Length ${streamBytes.byteLength} >>\nstream\n`),
        streamBytes,
        encodeAsciiBytes('\nendstream'),
      ]),
    });
  }

  const firstPageBytes = pageContentStreams[0];
  const objects: Array<{ id: number; bytes: Uint8Array }> = [
    {
      id: 1,
      bytes: encodeAsciiBytes('<< /Type /Catalog /Pages 2 0 R >>'),
    },
    {
      id: 2,
      bytes: encodeAsciiBytes(
        `<< /Type /Pages /Kids [${kidPageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${kidPageIds.length} >>`
      ),
    },
    {
      id: 3,
      bytes: encodeAsciiBytes(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >>${xObjDict} >> /Contents 7 0 R >>`
      ),
    },
    {
      id: 4,
      bytes: encodeAsciiBytes('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'),
    },
    {
      id: 5,
      bytes: encodeAsciiBytes('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'),
    },
    {
      id: 6,
      bytes: encodeAsciiBytes('<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>'),
    },
    {
      id: 7,
      bytes: concatUint8Arrays([
        encodeAsciiBytes(`<< /Length ${firstPageBytes.byteLength} >>\nstream\n`),
        firstPageBytes,
        encodeAsciiBytes('\nendstream'),
      ]),
    },
    ...imageObjects,
    ...extraPageObjects,
  ];

  return assemblePdfDocument(objects);

}


export interface BreedingCertificatePdfOptions {
  colorPreset?: PedigreeColorPresetId;
  showBreederLogo?: boolean;
  breederLogoDataUrl?: string;
  breederContactLine?: string;
  serviceNotes?: string;
  studOwnerName?: string;
  damOwnerName?: string;
}

export interface BreedingCertificatePdfParams {
  breeding: BreedingRecord;
  sire?: Animal;
  dam?: Animal;
  speciesProfile: SpeciesProfile;
  settings: WorkspaceSettings;
  options?: BreedingCertificatePdfOptions;
  breederLogoJpeg?: PdfRasterImage;
}

/**
 * Prints the Breeding Certificate from its own fields, in the same order and the same two boxes the
 * screen preview shows: header, Sire and Dam cards, the nine facts, the notes, the certification
 * sentence and the two signature lines. It used to reflow the preview's HTML into one column of
 * labels, which is why the printed page read "Sire (Buck)" on one line and the name on the next.
 */
export function buildBreedingCertificatePdfBytes(
  params: BreedingCertificatePdfParams
): Uint8Array {
  const { breeding, sire, dam, speciesProfile: sp, settings, options } = params;
  const theme = resolvePedigreePrintTheme(
    { colorPreset: options?.colorPreset ?? 'classic_sage' },
    settings.customColors
  );
  const primaryRgb = hexToPdfRgb(theme.primaryHex);
  const borderRgb = hexToPdfRgb(theme.borderHex);
  const cellBorderRgb = hexToPdfRgb(theme.cellBorderHex);
  const inkRgb = hexToPdfRgb(theme.inkHex);
  const mutedInkRgb = hexToPdfRgb(theme.mutedInkHex);
  const sireRgb = hexToPdfRgb(theme.sireHex);
  const damRgb = hexToPdfRgb(theme.damHex);

  const pageWidth = PT_LETTER_SHORT;
  const pageHeight = PT_LETTER_LONG;
  const draw = createPedigreePageOps(pageHeight, inkRgb, cellBorderRgb);
  const { drawText, drawRect, drawLine, drawImage } = draw;

  const workspaceName = resolveCertificateWorkspaceName(settings);
  const contactLine = (options?.breederContactLine || '').trim();
  const studOwner =
    (options?.studOwnerName || '').trim() || (sire?.ownerName || '').trim() || workspaceName;
  const damOwner =
    (options?.damOwnerName || '').trim() || (dam?.ownerName || '').trim() || workspaceName;
  const notes = (options?.serviceNotes ?? breeding.notes ?? '').trim();
  const currency = normalizeCurrencyCode(settings.currencyCode, 'USD');
  const serviceFeeDisplay =
    breeding.serviceFeeCents && breeding.serviceFeeCents > 0
      ? `${formatCurrencyCents(breeding.serviceFeeCents, currency)}${
          breeding.serviceFeeDirection === 'earned'
            ? ' (Stud Fee Received)'
            : breeding.serviceFeeDirection === 'paid'
            ? ' (Stud Fee Paid)'
            : ''
        }`
      : 'None / On-Site Pairing';
  const statusDisplay = formatBreedingStatusForSpecies(breeding.status, sp);
  const outcomeDisplay =
    breeding.actualBirthDateIso || breeding.liveCount > 0 || breeding.stillbornCount > 0
      ? `${breeding.liveCount} Live | ${breeding.stillbornCount} Stillborn | ${breeding.weanedCount} Weaned`
      : 'Awaiting Litter Outcome';
  const birthEvent = sp.birthEventLabel;

  drawRect(0, 0, pageWidth, pageHeight, { fillRgb: [1, 1, 1] });
  drawRect(24, 24, pageWidth - 48, pageHeight - 48, { strokeRgb: borderRgb, lineWidth: 1.6 });
  drawRect(28, 28, pageWidth - 56, pageHeight - 56, { strokeRgb: borderRgb, lineWidth: 0.7 });

  const left = 46;
  const width = pageWidth - left * 2;
  const right = left + width;

  let titleX = left;
  const logo = params.breederLogoJpeg;
  const showLogo = (options?.showBreederLogo ?? true) && isValidJpegImage(logo);
  if (showLogo && logo) {
    const scale = Math.min(44 / logo.width, 44 / logo.height);
    const drawW = Math.max(12, logo.width * scale);
    const drawH = Math.max(12, logo.height * scale);
    drawImage('ImLogo', left, 52 + (44 - drawH) / 2, drawW, drawH);
    titleX = left + drawW + 12;
  }
  drawText(titleX, 68, 'Official Breeding Certificate', 'F2', 18, primaryRgb);
  drawText(
    titleX,
    84,
    `${workspaceName} | ${sp.name} Service Record`,
    'F1',
    8.5,
    mutedInkRgb
  );
  const recordId = `Record ID: ${(breeding.id ?? '').trim() || 'Unknown'}`;
  drawText(
    right - estimateTextWidthPt(toWinAnsi(recordId), 7.5, false),
    68,
    recordId,
    'F1',
    7.5,
    mutedInkRgb
  );
  drawLine(left, 96, right, 96, borderRgb, 1.4);

  // --- Sire and Dam cards, side by side, the same order as the preview ---
  const cardGap = 12;
  const cardW = (width - cardGap) / 2;
  const cardH = 150;
  const cardTop = 108;
  const renderCard = (
    x: number,
    roleTitle: string,
    animal: Animal | undefined,
    fallbackName: string,
    ownerLabel: string,
    accentRgb: [number, number, number]
  ) => {
    drawRect(x, cardTop, cardW, cardH, { strokeRgb: cellBorderRgb, lineWidth: 0.8 });
    drawRect(x, cardTop, 4, cardH, { fillRgb: accentRgb });
    drawText(x + 12, cardTop + 16, roleTitle.toUpperCase(), 'F2', 7, mutedInkRgb);
    // PRINT-SHRINK: a long registered name shrinks to fit the card instead of printing an
    // ellipsis, and an empty name is never replaced by an invented one.
    const rawName = animal?.name || fallbackName || 'Unknown';
    const nameFit = fitPdfTextToBox(rawName, cardW - 24, 12.5, 6.5, true, 3);
    const nameSize = nameFit.size;
    const nameStep = Math.max(9, nameSize * 1.12);
    const nameLines = nameFit.lines;
    nameLines.forEach((line, idx) =>
      drawText(x + 12, cardTop + 34 + idx * nameStep, line, 'F2', nameSize, primaryRgb)
    );
    const metaTop = cardTop + 34 + nameLines.length * nameStep + 4;
    const meta = [
      `Tattoo / ID: ${animal?.tattoo || 'Unmarked'}`,
      `Breed & Variety: ${[animal?.breed, animal?.variety].filter(Boolean).join(' | ') || '-'}`,
      `Reg # / GC #: ${
        [
          formatCertificateNumber(animal?.registrationNumber || '', 'registration'),
          formatCertificateNumber(animal?.grandChampionNumber || '', 'grandChampion'),
        ]
          .filter(Boolean)
          .join(' | ') || 'Unregistered'
      }`,
      `Breeder: ${animal?.breederName || '-'}`,
      `Owner: ${ownerLabel || animal?.ownerName || '-'}`,
    ];
    meta.forEach((line, idx) => {
      const wrapped = wrapPdfLines(line, cardW - 24, 8, 1)[0] ?? '';
      drawText(x + 12, metaTop + idx * 13, wrapped, 'F1', 8, inkRgb);
    });
  };
  renderCard(left, `Sire (${sp.maleLabel})`, sire, breeding.sireName, studOwner, sireRgb);
  renderCard(left + cardW + cardGap, `Dam (${sp.femaleLabel})`, dam, breeding.damName, damOwner, damRgb);

  // --- Nine facts, three across, in the preview's order ---
  const factsTop = cardTop + cardH + 14;
  // 38 pt per row holds a two-line value: "2 Live | 0 Stillborn | 0 Weaned" is wider than one cell.
  const factsH = 114;
  const factCols = 3;
  const factRows = 3;
  const factW = width / factCols;
  const factH = factsH / factRows;
  drawRect(left, factsTop, width, factsH, { strokeRgb: cellBorderRgb, lineWidth: 0.8 });
  const facts: Array<[string, string]> = [
    ['Service / Bred Date', formatReadableDate(breeding.bredDateIso)],
    ['Expected Due Date', formatReadableDate(breeding.expectedDueDateIso)],
    [`Actual ${birthEvent} Date`, breeding.actualBirthDateIso ? formatReadableDate(breeding.actualBirthDateIso) : 'Pending / Not Recorded'],
    ['Breeding Status', statusDisplay],
    ['Projected Pairing COI', `${(breeding.projectedCoiPercent || 0).toFixed(2)}%`],
    ['Stud / Service Fee', serviceFeeDisplay],
    ['Offspring Outcome', outcomeDisplay],
    ['Gestation Window', `${sp.gestationDays} days`],
    ['Wean Target', `${sp.weanDaysAfterBirth} days post-${birthEvent.toLowerCase()}`],
  ];
  facts.forEach(([label, value], idx) => {
    const col = idx % factCols;
    const row = Math.floor(idx / factCols);
    const fx = left + col * factW;
    const fy = factsTop + row * factH;
    if (col > 0) drawLine(fx, fy, fx, fy + factH, cellBorderRgb, 0.5);
    if (row > 0) drawLine(fx, fy, fx + factW, fy, cellBorderRgb, 0.5);
    drawText(fx + 8, fy + 13, label.toUpperCase(), 'F2', 6.6, mutedInkRgb);
    // PRINT-SHRINK: a factual value shrinks to fit its cell rather than losing its tail.
    const valueFit = fitPdfTextToBox(value, factW - 16, 9, 6, true, 2);
    valueFit.lines.forEach((line, lineIdx) =>
      drawText(fx + 8, fy + 25 + lineIdx * 10, line, 'F2', valueFit.size, inkRgb)
    );
  });

  let cursorY = factsTop + factsH + 14;
  if (notes) {
    const noteLines = wrapPdfLines(notes, width - 24, 8.5, 3);
    const noteH = Math.max(30, 18 + noteLines.length * 11);
    drawRect(left, cursorY, width, noteH, { strokeRgb: cellBorderRgb, lineWidth: 0.8 });
    drawText(left + 10, cursorY + 13, 'SERVICE & PAIRING NOTES', 'F2', 6.6, mutedInkRgb);
    noteLines.forEach((line, idx) =>
      drawText(left + 10, cursorY + 25 + idx * 11, line, 'F1', 8.5, inkRgb)
    );
    cursorY += noteH + 14;
  }

  const clause = `I hereby certify that the ${sp.femaleLabel.toLowerCase()} identified above was bred to the ${sp.maleLabel.toLowerCase()} listed above on ${formatReadableDate(breeding.bredDateIso)}, and that the registration, tattoo, and parentage details recorded on this certificate are accurate to the best of my knowledge.`;
  const clauseLines = fitPdfTextToBox(clause, width, 8.8, 7.5, false, 5).lines;
  // PRINT-FILL: the closing clause and the two signature lines are one measured block, placed on
  // the sheet's bottom band through the shared rule. The gap above it takes the leftover room, so a
  // short certificate with no notes fills the page instead of ending a third of the way down.
  const signatureBandBottom = 714;
  const tailHeight = 10 + clauseLines.length * 12 + 24 + 14;
  const tail = resolvePrintPageFill({
    topY: cursorY,
    bottomY: signatureBandBottom,
    contentHeights: [tailHeight],
    minGap: 14,
  });
  const clauseTop = tail.starts[0];
  clauseLines.forEach((line, idx) =>
    drawText(left, clauseTop + 10 + idx * 12, line, 'F1', 8.8, inkRgb)
  );

  // --- Two signature lines, right under the clause as the preview shows them, never past the footer ---
  const sigY = Math.min(clauseTop + 10 + clauseLines.length * 12 + 24, signatureBandBottom - 14);
  const sigW = (width - 24) / 2;
  drawLine(left, sigY, left + sigW, sigY, inkRgb, 0.7);
  drawLine(left + sigW + 24, sigY, right, sigY, inkRgb, 0.7);
  drawText(
    left,
    sigY + 12,
    `${sp.maleLabel} / Stud Owner Signature (${studOwner || 'Authorized Breeder'})   Date: ____________`,
    'F1',
    7.5,
    mutedInkRgb
  );
  drawText(
    left + sigW + 24,
    sigY + 12,
    `${sp.femaleLabel} Owner / Witness Signature (${damOwner || 'Owner'})   Date: ____________`,
    'F1',
    7.5,
    mutedInkRgb
  );

  drawLine(left, 726, right, 726, cellBorderRgb, 0.6);
  drawText(left, 738, contactLine || workspaceName, 'F1', 8, mutedInkRgb);
  const issued = `Issued ${formatReadableDate(nowIsoUtc().slice(0, 10))}`;
  drawText(right - estimateTextWidthPt(toWinAnsi(issued), 8, false), 738, issued, 'F1', 8, mutedInkRgb);

  const stream = encodeAsciiBytes(draw.ops.join('\n'));
  const xObjects: string[] = [];
  const imageObjects: Array<{ id: number; bytes: Uint8Array }> = [];
  if (showLogo && logo) {
    const id = 8;
    xObjects.push(`/ImLogo ${id} 0 R`);
    imageObjects.push({
      id,
      bytes: concatUint8Arrays([
        encodeAsciiBytes(
          `<< /Type /XObject /Subtype /Image /Width ${Math.round(logo.width)} /Height ${Math.round(logo.height)} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.bytes.byteLength} >>\nstream\n`
        ),
        logo.bytes,
        encodeAsciiBytes('\nendstream'),
      ]),
    });
  }
  const xObjDict = xObjects.length > 0 ? ` /XObject << ${xObjects.join(' ')} >>` : '';
  const objects: Array<{ id: number; bytes: Uint8Array }> = [
    { id: 1, bytes: encodeAsciiBytes('<< /Type /Catalog /Pages 2 0 R >>') },
    { id: 2, bytes: encodeAsciiBytes('<< /Type /Pages /Kids [3 0 R] /Count 1 >>') },
    {
      id: 3,
      bytes: encodeAsciiBytes(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >>${xObjDict} >> /Contents 7 0 R >>`
      ),
    },
    { id: 4, bytes: encodeAsciiBytes('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>') },
    { id: 5, bytes: encodeAsciiBytes('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>') },
    { id: 6, bytes: encodeAsciiBytes('<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>') },
    {
      id: 7,
      bytes: concatUint8Arrays([
        encodeAsciiBytes(`<< /Length ${stream.byteLength} >>\nstream\n`),
        stream,
        encodeAsciiBytes('\nendstream'),
      ]),
    },
    ...imageObjects,
  ];
  return assemblePdfDocument(objects);
}

/**
 * What the pet Birth Certificate keepsake draws beyond the animal's own record. The photo arrives
 * pre-encoded, as the certificate and pedigree builders take theirs.
 */
export interface PetBirthCertificatePdfOptions {
  colorPreset?: PedigreeColorPresetId;
  companionFamilyName?: string;
  keepsakeMessage?: string;
  portraitJpeg?: PdfRasterImage;
}

export interface PetBirthCertificatePdfParams {
  animal: Animal;
  allAnimals: Animal[];
  speciesProfiles: SpeciesProfile[];
  settings: WorkspaceSettings;
  options?: PetBirthCertificatePdfOptions;
}

/**
 * Prints the pet Birth Certificate from its own fields, in the same order and the same two nested
 * boxes the keepsake preview shows: the banner, the name and the sentence, the six facts, the sire
 * and dam boxes, the companion line, the keepsake message and the issue line. It is a landscape
 * Letter sheet like the preview, and its text takes the same WinAnsi narrowing and wrapping as the
 * breeding certificate, so an accented name prints the same way on both.
 */
export function buildPetBirthCertificatePdfBytes(
  params: PetBirthCertificatePdfParams
): Uint8Array {
  const { animal, allAnimals, speciesProfiles, settings, options } = params;
  const sp = resolveSpeciesProfile(animal.species, speciesProfiles);
  const theme = resolvePedigreePrintTheme(
    { colorPreset: options?.colorPreset ?? 'classic_sage' },
    settings.customColors
  );
  const primaryRgb = hexToPdfRgb(theme.primaryHex);
  const accentRgb = hexToPdfRgb(theme.accentHex);
  const borderRgb = hexToPdfRgb(theme.borderHex);
  const cellBorderRgb = hexToPdfRgb(theme.cellBorderHex);
  const inkRgb = hexToPdfRgb(theme.inkHex);
  const mutedInkRgb = hexToPdfRgb(theme.mutedInkHex);
  const sireRgb = hexToPdfRgb(theme.sireHex);
  const damRgb = hexToPdfRgb(theme.damHex);

  const pageWidth = PT_LETTER_LONG;
  const pageHeight = PT_LETTER_SHORT;
  const draw = createPedigreePageOps(pageHeight, inkRgb, cellBorderRgb);
  const { drawText, drawRect, drawLine, drawImage } = draw;

  drawRect(0, 0, pageWidth, pageHeight, { fillRgb: [1, 1, 1] });
  // Two nested boxes, the double frame and the inner rule the keepsake preview shows.
  drawRect(28, 28, pageWidth - 56, pageHeight - 56, { strokeRgb: borderRgb, lineWidth: 1.6 });
  drawRect(32, 32, pageWidth - 64, pageHeight - 64, { strokeRgb: borderRgb, lineWidth: 0.6 });
  drawRect(46, 46, pageWidth - 92, pageHeight - 92, { strokeRgb: cellBorderRgb, lineWidth: 0.6 });

  const left = 64;
  const width = pageWidth - left * 2;
  const drawCentered = (
    yTop: number,
    text: string,
    font: 'F1' | 'F2',
    size: number,
    rgb: [number, number, number]
  ) => {
    const textWidth = estimateTextWidthPt(toWinAnsi(text), size, font === 'F2');
    drawText(left + Math.max(0, (width - textWidth) / 2), yTop, text, font, size, rgb);
  };

  drawCentered(70, 'COMPANION LIVESTOCK KEEPSAKE', 'F2', 7, accentRgb);
  drawCentered(96, 'Certificate of Birth', 'F2', 24, primaryRgb);
  drawCentered(112, `Official Companion ${sp.name} Birth Record`, 'F1', 9, mutedInkRgb);
  drawLine(left, 122, left + width, 122, borderRgb, 1);

  // --- Name, portrait and the sentence, as the preview places them ---
  const portrait = options?.portraitJpeg;
  let heroX = left;
  if (isValidJpegImage(portrait) && portrait) {
    const scale = Math.min(92 / portrait.width, 92 / portrait.height);
    const drawW = Math.max(24, portrait.width * scale);
    const drawH = Math.max(24, portrait.height * scale);
    drawImage('ImPhoto', left, 138, drawW, drawH);
    drawRect(left, 138, drawW, drawH, { strokeRgb: borderRgb, lineWidth: 0.8 });
    heroX = left + drawW + 18;
  }
  const heroW = left + width - heroX;
  const knownName = (animal.name || '').trim() || 'Unnamed Companion';
  const nameLines = wrapPdfLines(knownName, heroW, 20, 2, true);
  nameLines.forEach((line, idx) => drawText(heroX, 160 + idx * 22, line, 'F2', 20, primaryRgb));
  const sire = animal.sireId
    ? allAnimals.find(
        (candidate) =>
          candidate.id === animal.sireId &&
          candidate.species.toLowerCase() === animal.species.toLowerCase()
      )
    : undefined;
  const dam = animal.damId
    ? allAnimals.find(
        (candidate) =>
          candidate.id === animal.damId &&
          candidate.species.toLowerCase() === animal.species.toLowerCase()
      )
    : undefined;
  const sexDisplay = formatSexForSpecies(animal.sex, sp);
  const breedDisplay =
    [animal.variety, animal.breed || sp.name].filter(Boolean).join(' ') || sp.name;
  const sentence = `This certifies the birth of ${knownName}, a ${breedDisplay} (${sexDisplay}), born on ${formatReadableDate(animal.birthDateIso)}.`;
  wrapPdfLines(sentence, heroW, 9, 3).forEach((line, idx) =>
    drawText(heroX, 160 + nameLines.length * 22 + 4 + idx * 11, line, 'F1', 9, inkRgb)
  );

  // --- Six facts, three across and two down ---
  const factsTop = 244;
  const factsH = 64;
  const facts: Array<[string, string]> = [
    ['Birth Date', formatReadableDate(animal.birthDateIso)],
    ['Breed & Coat Variety', [animal.breed, animal.variety].filter(Boolean).join(' \u00B7 ') || sp.name],
    ['Sex', sexDisplay],
    ['Identification / Ear ID', animal.tattoo || 'Companion Pet (Unmarked)'],
    ['Species', sp.name],
    [
      'Recorded Weight',
      animal.weightGrams > 0
        ? formatPedigreeWeight(animal.weightGrams, resolveSpeciesWeightUnit(sp, settings))
        : 'Not Recorded',
    ],
  ];
  drawRect(left, factsTop, width, factsH, { strokeRgb: cellBorderRgb, lineWidth: 0.6 });
  const factW = width / 3;
  const factH = factsH / 2;
  facts.forEach(([label, value], idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const fx = left + col * factW;
    const fy = factsTop + row * factH;
    if (col > 0) drawLine(fx, fy, fx, fy + factH, cellBorderRgb, 0.4);
    if (row > 0) drawLine(fx, fy, fx + factW, fy, cellBorderRgb, 0.4);
    drawText(fx + 9, fy + 13, label.toUpperCase(), 'F2', 6.4, mutedInkRgb);
    wrapPdfLines(value, factW - 18, 9.5, 2, true).forEach((line, lineIdx) =>
      drawText(fx + 9, fy + 26 + lineIdx * 11, line, 'F2', 9.5, inkRgb)
    );
  });

  // --- Sire and dam, side by side ---
  const parentTop = factsTop + factsH + 12;
  const parentH = 52;
  const parentW = (width - 12) / 2;
  const renderParent = (
    x: number,
    role: string,
    animal: Animal | undefined,
    accentRgb: [number, number, number]
  ) => {
    drawRect(x, parentTop, parentW, parentH, { strokeRgb: cellBorderRgb, lineWidth: 0.6 });
    drawRect(x, parentTop, 4, parentH, { fillRgb: accentRgb });
    drawText(x + 12, parentTop + 15, role.toUpperCase(), 'F2', 6.6, mutedInkRgb);
    const name = animal ? `${animal.name}${animal.variety ? ` (${animal.variety})` : ''}` : 'Not Listed';
    wrapPdfLines(name, parentW - 24, 11, 2, true).forEach((line, idx) =>
      drawText(x + 12, parentTop + 31 + idx * 12, line, 'F2', 11, inkRgb)
    );
  };
  renderParent(left, `Father (${sp.maleLabel})`, sire, sireRgb);
  renderParent(left + parentW + 12, `Mother (${sp.femaleLabel})`, dam, damRgb);

  // --- Who keeps it, the keepsake note and the issue line ---
  const companionHome = (options?.companionFamilyName || animal.buyerName || '').trim();
  const keepsake =
    (options?.keepsakeMessage ||
      `Presented as a keepsake companion birth record for ${knownName}. May you share many happy, healthy years together.`).trim();
  const keepsakeLines = wrapPdfLines(keepsake, width - 96, 9.5, 3);
  // PRINT-FILL: the closing keepsake block is measured and placed on the sheet's bottom band by the
  // same shared rule as the pedigree and the breeding certificate, so the keepsake fills its paper.
  const tailHeight = (companionHome ? 24 : 0) + keepsakeLines.length * 12 + 30;
  const tail = resolvePrintPageFill({
    topY: parentTop + parentH + 14,
    bottomY: 540,
    contentHeights: [tailHeight],
    minGap: 12,
  });
  let tailY = tail.starts[0];
  if (companionHome) {
    drawCentered(tailY + 12, `Welcomed Home By: ${companionHome}`, 'F2', 12, primaryRgb);
    tailY += 24;
  }
  keepsakeLines.forEach((line, idx) =>
    drawCentered(tailY + 12 + idx * 12, line, 'F1', 9.5, mutedInkRgb)
  );
  const issueRuleY = tailY + 12 + keepsakeLines.length * 12 + 16;
  drawLine(left + 120, issueRuleY, left + width - 120, issueRuleY, cellBorderRgb, 0.6);
  drawCentered(
    issueRuleY + 16,
    `Companion Birth Record Issued ${formatReadableDate(nowIsoUtc().slice(0, 10))}`,
    'F1',
    7.5,
    mutedInkRgb
  );

  const stream = encodeAsciiBytes(draw.ops.join('\n'));
  const xObjects: string[] = [];
  const imageObjects: Array<{ id: number; bytes: Uint8Array }> = [];
  if (isValidJpegImage(portrait) && portrait) {
    const id = 8;
    xObjects.push(`/ImPhoto ${id} 0 R`);
    imageObjects.push({
      id,
      bytes: concatUint8Arrays([
        encodeAsciiBytes(
          `<< /Type /XObject /Subtype /Image /Width ${Math.round(portrait.width)} /Height ${Math.round(portrait.height)} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${portrait.bytes.byteLength} >>\nstream\n`
        ),
        portrait.bytes,
        encodeAsciiBytes('\nendstream'),
      ]),
    });
  }
  const xObjDict = xObjects.length > 0 ? ` /XObject << ${xObjects.join(' ')} >>` : '';
  const objects: Array<{ id: number; bytes: Uint8Array }> = [
    { id: 1, bytes: encodeAsciiBytes('<< /Type /Catalog /Pages 2 0 R >>') },
    { id: 2, bytes: encodeAsciiBytes('<< /Type /Pages /Kids [3 0 R] /Count 1 >>') },
    {
      id: 3,
      bytes: encodeAsciiBytes(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >>${xObjDict} >> /Contents 7 0 R >>`
      ),
    },
    { id: 4, bytes: encodeAsciiBytes('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>') },
    { id: 5, bytes: encodeAsciiBytes('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>') },
    { id: 6, bytes: encodeAsciiBytes('<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>') },
    {
      id: 7,
      bytes: concatUint8Arrays([
        encodeAsciiBytes(`<< /Length ${stream.byteLength} >>\nstream\n`),
        stream,
        encodeAsciiBytes('\nendstream'),
      ]),
    },
    ...imageObjects,
  ];

  return assemblePdfDocument(objects);
}

export type PdfDocumentOrientation = 'portrait' | 'landscape';

export interface HtmlDocumentPdfOptions {
  /** A self-contained HTML document, as the printable `.HTM` generators produce. */
  htmlContent: string;
  /** Letter orientation, read from the document's own `@page` rule by the caller. */
  pageOrientation?: PdfDocumentOrientation;
  /** Document title drawn at the top of the first page. */
  title?: string;
}

/** A document the PDF writer cannot print, with a code the caller can show. */
// Printed-text limits travel with the exporter that enforces them, so a caller that can build a PDF
// can also ask what that PDF would lose, without a second module in the bundle graph.
export {
  collectCertificatePrintIssues,
  collectPedigreePrintIssues,
  collectPetBirthCertificatePrintIssues,
  describePdfPrintCharacters,
  describePdfPrintLoss,
  type PdfPrintIssue,
  type PdfPrintIssueKind,
} from './pdfPrintability';

export class PdfDocumentError extends Error {
  readonly code: 'empty-html' | 'no-readable-text';

  constructor(code: PdfDocumentError['code'], message: string) {
    super(message);
    this.name = 'PdfDocumentError';
    this.code = code;
  }
}

const HTML_ENTITIES: Record<string, string> = {
  nbsp: ' ',
  middot: '\u00B7',
  mdash: '\u2014',
  ndash: '\u2013',
  times: '\u00D7',
  quot: '"',
  apos: "'",
  lt: '<',
  gt: '>',
  amp: '&',
};

function decodeHtmlEntities(raw: string): string {
  return raw.replace(/&(#[xX]?[0-9a-fA-F]+|[a-z]+);/g, (match, key: string) => {
    const lower = key.toLowerCase();
    if (lower.startsWith('#')) {
      const codePoint = lower[1] === 'x' ? parseInt(lower.slice(2), 16) : Number(lower.slice(1));
      return Number.isFinite(codePoint) && codePoint > 0 ? String.fromCodePoint(codePoint) : match;
    }
    return HTML_ENTITIES[lower] ?? match;
  });
}

const HTML_BLOCK_END =
  /<\/(?:p|div|h[1-6]|li|tr|section|article|header|footer|table|ul|ol|blockquote|figure)>/gi;

/**
 * The readable text of an HTML document, one entry per block. Styles, scripts and tags are removed,
 * entities are decoded and the text is narrowed to the PDF font's WinAnsi range, so the page stays
 * selectable vector text instead of a screenshot and accented names keep their letters.
 */
export function extractHtmlDocumentTextLines(htmlContent: string): string[] {
  const text = (htmlContent ?? '')
    .replace(/<(style|script|head)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(HTML_BLOCK_END, '\n')
    .replace(/<\/(?:td|th)>/gi, '  ')
    .replace(/<[^>]*>/g, ' ');
  // A tag boundary leaves a space before its following punctuation (`2026 , and`).
  return decodeHtmlEntities(text)
    .split('\n')
    .map((line) => toWinAnsi(line).replace(/\s+([,.;:])/g, '$1'))
    .filter((line) => line.length > 0);
}

/**
 * Builds a selectable vector-text PDF from an arbitrary HTML document (the breeding certificate is
 * one). This module cannot lay out arbitrary CSS, so the document's text is reflowed into a Letter
 * page with the same text/font helpers the pedigrees use, and long documents paginate instead of
 * clipping. An empty or textless document throws `PdfDocumentError` rather than writing 0 bytes.
 */
export function buildHtmlDocumentPdfBytes(options: HtmlDocumentPdfOptions): Uint8Array {
  if (!options.htmlContent || !options.htmlContent.trim()) {
    throw new PdfDocumentError('empty-html', 'The document has no HTML to convert.');
  }
  const lines = extractHtmlDocumentTextLines(options.htmlContent);
  if (lines.length === 0) {
    throw new PdfDocumentError('no-readable-text', 'The document has no readable text to print.');
  }

  const [pageWidth, pageHeight] =
    options.pageOrientation === 'landscape'
      ? [PT_LETTER_LONG, PT_LETTER_SHORT]
      : [PT_LETTER_SHORT, PT_LETTER_LONG];
  const margin = 48;
  const bodySize = 10;
  const leading = 13;
  const contentWidth = pageWidth - margin * 2;
  const title = toWinAnsi(options.title ?? '');
  const titleLines = title ? wrapPdfLines(title, contentWidth, 16, 2, true) : [];
  const wrappedLines = lines.flatMap((line) => wrapPdfLines(line, contentWidth, bodySize, 10_000));
  const firstLineTop = margin + (titleLines.length ? titleLines.length * 20 + 12 : 10);
  const perPage = Math.max(1, Math.floor((pageHeight - margin - 26 - firstLineTop) / leading));
  const pageCount = Math.max(1, Math.ceil(wrappedLines.length / perPage));
  const ink = [0.12, 0.12, 0.12] as const;
  const muted = [0.42, 0.42, 0.42] as const;

  const pageStreams: Uint8Array[] = [];
  for (let pageIndex = 0; pageIndex < pageCount; pageIndex++) {
    const ops: string[] = [];
    let cursorY = margin;
    const drawText = (
      x: number,
      yTop: number,
      line: string,
      font: 'F1' | 'F2',
      fontSize: number,
      color: readonly number[]
    ) => {
      const clean = escapePdfLiteral(line);
      if (clean) {
        ops.push(
          `BT /${font} ${fmtPt(fontSize)} Tf ${color.map((v) => v.toFixed(3)).join(' ')} rg 1 0 0 1 ${fmtPt(x)} ${fmtPt(pageHeight - yTop)} Tm (${clean}) Tj ET`
        );
      }
    };

    for (const titleLine of titleLines) {
      cursorY += 20;
      drawText(margin, cursorY, titleLine, 'F2', 16, ink);
    }
    for (const line of wrappedLines.slice(pageIndex * perPage, (pageIndex + 1) * perPage)) {
      cursorY += leading;
      drawText(margin, cursorY, line, 'F1', bodySize, ink);
    }
    const footer = `Page ${pageIndex + 1} of ${pageCount}`;
    drawText(
      pageWidth - margin - estimateTextWidthPt(footer, 9, false),
      pageHeight - margin + 10,
      footer,
      'F1',
      9,
      muted
    );
    pageStreams.push(encodeAsciiBytes(ops.join('\n')));
  }

  const fontBaseId = 3 + pageCount * 2;
  const objects: Array<{ id: number; bytes: Uint8Array }> = [
    { id: 1, bytes: encodeAsciiBytes('<< /Type /Catalog /Pages 2 0 R >>') },
    {
      id: 2,
      bytes: encodeAsciiBytes(
        `<< /Type /Pages /Kids [${pageStreams.map((_, i) => `${3 + i * 2} 0 R`).join(' ')}] /Count ${pageCount} >>`
      ),
    },
  ];
  pageStreams.forEach((stream, index) => {
    const pageId = 3 + index * 2;
    objects.push(
      {
        id: pageId,
        bytes: encodeAsciiBytes(
          `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 ${fontBaseId} 0 R /F2 ${fontBaseId + 1} 0 R >> >> /Contents ${pageId + 1} 0 R >>`
        ),
      },
      {
        id: pageId + 1,
        bytes: concatUint8Arrays([
          encodeAsciiBytes(`<< /Length ${stream.byteLength} >>\nstream\n`),
          stream,
          encodeAsciiBytes('\nendstream'),
        ]),
      }
    );
  });
  objects.push(
    {
      id: fontBaseId,
      bytes: encodeAsciiBytes(
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
      ),
    },
    {
      id: fontBaseId + 1,
      bytes: encodeAsciiBytes(
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
      ),
    }
  );
  return assemblePdfDocument(objects);
}

export interface BlankPedigreePdfExportParams {
  settings: WorkspaceSettings;
  speciesProfile?: SpeciesProfile;
  options?: BlankPedigreeTemplateOptions;
  breederLogoJpeg?: PdfRasterImage;
}

/**
 * Builds a crisp vector US Letter PDF (`Uint8Array`) for a blank 3–6 generation write-in
 * pedigree certificate with configurable generations and optional Farm/Breeder header.
 */
export function buildBlankPedigreePdfBytes(params: BlankPedigreePdfExportParams): Uint8Array {
  const { settings, speciesProfile, options, breederLogoJpeg } = params;
  const rawDepth = normalizePedigreeGenerationDepth(options?.generations, 3);
  const depth: 3 | 4 | 5 | 6 = rawDepth >= 6 ? 6 : rawDepth <= 3 ? 3 : (rawDepth as 4 | 5);
  const includeFarmHeader = options?.includeFarmHeader ?? true;
  const orientation: PedigreePrintOrientation =
    options?.orientation === 'portrait' ? 'portrait' : 'landscape';
  const isPortrait = orientation === 'portrait';

  const theme = resolvePedigreePrintTheme(
    {
      colorPreset: options?.colorPreset ?? 'classic_sage',
      borderStyle: options?.borderStyle ?? 'classic_rule',
      layoutPreset: 'classic_standard',
    },
    settings.customColors
  );
  const primaryRgb = hexToPdfRgb(theme.primaryHex);
  const sireRgb = hexToPdfRgb(theme.sireHex);
  const damRgb = hexToPdfRgb(theme.damHex);
  const borderRgb = hexToPdfRgb(theme.borderHex);
  const cellBorderRgb = hexToPdfRgb(theme.cellBorderHex);
  const inkRgb = hexToPdfRgb(theme.inkHex);
  const mutedInkRgb = hexToPdfRgb(theme.mutedInkHex);

  const pageWidth = isPortrait ? PT_LETTER_SHORT : PT_LETTER_LONG;
  const pageHeight = isPortrait ? PT_LETTER_LONG : PT_LETTER_SHORT;
  const margin = depth >= 5 ? 24 : isPortrait ? 28 : 30;
  const innerPad = theme.borderStyle === 'classic_rule' ? 0 : 8;
  const innerLeft = margin + innerPad;
  const innerTop = margin + innerPad;
  const innerWidth = pageWidth - margin * 2 - innerPad * 2;
  const innerBottom = pageHeight - margin - innerPad;

  const hasLogo = includeFarmHeader && (options?.showBreederLogo ?? true) && isValidJpegImage(breederLogoJpeg);
  const speciesLabel = (options?.speciesName || speciesProfile?.name || '').trim();
  const maleLabel = speciesProfile?.maleLabel || 'Sire';
  const femaleLabel = speciesProfile?.femaleLabel || 'Dam';
  const contactLine = includeFarmHeader
    ? (options?.breederContactLine || buildDefaultBreederContactLine(settings)).trim()
    : '';

  const ops: string[] = [];
  const drawText = (
    x: number,
    yTop: number,
    text: string,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    rgb: [number, number, number] = inkRgb
  ) => {
    const clean = escapePdfLiteral(text);
    if (!clean) return;
    ops.push(
      `BT /${font} ${fmtPt(size)} Tf ${rgb.map((v) => v.toFixed(3)).join(' ')} rg 1 0 0 1 ${fmtPt(x)} ${fmtPt(pageHeight - yTop)} Tm (${clean}) Tj ET`
    );
  };
  const drawRect = (
    x: number,
    yTop: number,
    w: number,
    h: number,
    opts?: { strokeRgb?: [number, number, number]; lineWidth?: number }
  ) => {
    ops.push('q');
    if (opts?.lineWidth !== undefined) ops.push(`${fmtPt(opts.lineWidth)} w`);
    if (opts?.strokeRgb) ops.push(`${opts.strokeRgb.map((v) => v.toFixed(3)).join(' ')} RG`);
    ops.push(`${fmtPt(x)} ${fmtPt(pageHeight - (yTop + h))} ${fmtPt(w)} ${fmtPt(h)} re S Q`);
  };
  const drawLine = (
    x1: number,
    yTop1: number,
    x2: number,
    yTop2: number,
    rgb: [number, number, number] = cellBorderRgb,
    lineWidth = 0.75
  ) => {
    ops.push(
      `q ${fmtPt(lineWidth)} w ${rgb.map((v) => v.toFixed(3)).join(' ')} RG ${fmtPt(x1)} ${fmtPt(pageHeight - yTop1)} m ${fmtPt(x2)} ${fmtPt(pageHeight - yTop2)} l S Q`
    );
  };

  if (theme.borderStyle === 'double_frame') {
    drawRect(margin, margin, pageWidth - margin * 2, pageHeight - margin * 2, {
      strokeRgb: borderRgb,
      lineWidth: 1.5,
    });
    drawRect(margin + 3.5, margin + 3.5, pageWidth - (margin + 3.5) * 2, pageHeight - (margin + 3.5) * 2, {
      strokeRgb: borderRgb,
      lineWidth: 0.75,
    });
  } else if (theme.borderStyle === 'modern_rounded') {
    drawRect(margin, margin, pageWidth - margin * 2, pageHeight - margin * 2, {
      strokeRgb: borderRgb,
      lineWidth: 1.1,
    });
  }

  let cursorY = innerTop;
  let textStartX = innerLeft;
  if (hasLogo && breederLogoJpeg) {
    const logoH = 34;
    const logoW = Math.min(84, Math.max(24, (breederLogoJpeg.width / breederLogoJpeg.height) * logoH));
    ops.push(
      `q ${fmtPt(logoW)} 0 0 ${fmtPt(logoH)} ${fmtPt(innerLeft)} ${fmtPt(pageHeight - (cursorY + logoH))} cm /ImLogo Do Q`
    );
    textStartX += logoW + 10;
  }

  const headerTitle = includeFarmHeader
    ? settings.workspaceName || 'Blank Pedigree Certificate'
    : `${depth}-Generation Blank Pedigree Form`;
  const headerSub = includeFarmHeader
    ? `${depth}-Generation ${speciesLabel ? `${speciesLabel} ` : ''}Blank Pedigree${settings.breederName ? ` | Breeder: ${settings.breederName}` : ''}`
    : `${speciesLabel ? `${speciesLabel} ` : ''}Registry Template | Farm / Breeder: ____________________________`;

  drawText(textStartX, cursorY + 14, headerTitle, 'F2', 15, primaryRgb);
  drawText(textStartX, cursorY + 27, headerSub, 'F1', 8.5, mutedInkRgb);
  if (contactLine) {
    drawText(textStartX, cursorY + 38, contactLine, 'F1', 8, primaryRgb);
  }
  const dateText = 'Date: ______________   COI: ______%';
  const dateW = estimateTextWidthPt(dateText, 8.5, false);
  drawText(innerLeft + innerWidth - dateW, cursorY + 27, dateText, 'F1', 8.5, mutedInkRgb);

  cursorY += contactLine ? 44 : 36;
  drawLine(innerLeft, cursorY, innerLeft + innerWidth, cursorY, borderRgb, 1.3);
  cursorY += 8;

  // Subject write-in box
  const subjBoxH = 54;
  drawRect(innerLeft, cursorY, innerWidth, subjBoxH, { strokeRgb: borderRgb, lineWidth: 0.9 });
  const subjLabels = [
    'Name:',
    'Tattoo / Ear #:',
    'Breed & Variety:',
    'Sex:',
    'DOB:',
    'Weight:',
    'Reg #:',
    'GC # / Legs:',
    'Genotype / Notes:',
  ];
  const colW = innerWidth / 3;
  subjLabels.forEach((lbl, idx) => {
    const row = Math.floor(idx / 3);
    const col = idx % 3;
    const fx = innerLeft + col * colW + 8;
    const fy = cursorY + 14 + row * 16;
    drawText(fx, fy, lbl, 'F2', 8, primaryRgb);
    const lblW = estimateTextWidthPt(lbl, 8, true);
    drawLine(fx + lblW + 4, fy + 2, innerLeft + (col + 1) * colW - 10, fy + 2, cellBorderRgb, 0.6);
  });
  cursorY += subjBoxH + 8;

  const footerH = contactLine ? 34 : 24;
  const tableBottom = innerBottom - footerH - 4;
  const headerRowH = 16;
  const gridTop = cursorY + headerRowH;
  const gridHeight = Math.max(120, tableBottom - gridTop);
  const genColW = innerWidth / depth;

  for (let g = 1; g <= depth; g++) {
    const colX = innerLeft + (g - 1) * genColW;
    drawRect(colX, cursorY, genColW, headerRowH, { strokeRgb: cellBorderRgb, lineWidth: 0.7 });
    drawText(colX + 4, cursorY + 11, GEN_COLUMN_TITLES[g - 1] || `Gen ${g}`, 'F2', depth >= 5 ? 7.5 : 8.5, primaryRgb);

    const cellCount = 1 << g;
    const cellH = gridHeight / cellCount;
    for (let idx = 0; idx < cellCount; idx++) {
      const cy = gridTop + idx * cellH;
      const isSire = idx % 2 === 0;
      drawRect(colX, cy, genColW, cellH, { strokeRgb: cellBorderRgb, lineWidth: 0.6 });
      drawLine(colX + 1.5, cy + 1, colX + 1.5, cy + cellH - 1, isSire ? sireRgb : damRgb, 2.2);

      const roleText = `${isSire ? maleLabel : femaleLabel}:`;
      const fontSize = depth >= 6 ? 6.2 : depth === 5 ? 6.8 : 8;
      const lineY1 = cy + Math.min(cellH * 0.45, fontSize + 5);
      drawText(colX + 5, lineY1, roleText, 'F2', fontSize, inkRgb);
      const roleW = estimateTextWidthPt(roleText, fontSize, true);
      drawLine(colX + 7 + roleW, lineY1 + 1.5, colX + genColW - 5, lineY1 + 1.5, cellBorderRgb, 0.45);
      if (cellH >= 24 && depth <= 5) {
        const lineY2 = lineY1 + Math.min(cellH * 0.35, 11);
        drawText(colX + 5, lineY2, 'ID/Reg:', 'F1', fontSize - 0.5, mutedInkRgb);
        drawLine(colX + 28, lineY2 + 1.5, colX + genColW - 5, lineY2 + 1.5, cellBorderRgb, 0.45);
      }
    }
  }

  let footerY = tableBottom + 8;
  drawLine(innerLeft, footerY, innerLeft + innerWidth, footerY, cellBorderRgb, 0.6);
  footerY += 11;
  if (contactLine) {
    drawText(innerLeft, footerY, contactLine, 'F2', 8, primaryRgb);
    footerY += 11;
  }
  const clauseText =
    'I hereby certify that this pedigree is correct to the best of my knowledge and belief.';
  drawText(innerLeft, footerY, clauseText, 'F1', 8, inkRgb);
  const sigText = 'Breeder Signature: ________________________   Date: ____________';
  const sigW = estimateTextWidthPt(sigText, 8, false);
  // PRINT-FOOTER-COLLIDE: same rule as the populated sheet — the signature clears the sentence on
  // the right, or takes its own line when the sentence underneath is too wide for it.
  const sigSideX = Math.max(innerLeft + 260, innerLeft + innerWidth - sigW);
  const sigClearsClause =
    sigSideX >= innerLeft + estimateTextWidthPt(clauseText, 8, false) + 10;
  drawText(
    sigClearsClause ? sigSideX : innerLeft,
    sigClearsClause ? footerY : Math.min(footerY + 11, innerBottom - 4),
    sigText,
    'F1',
    8,
    inkRgb
  );

  const streamBytes = encodeAsciiBytes(ops.join('\n'));
  const xObjEntries: string[] = [];
  const extraObjs: Array<{ id: number; bytes: Uint8Array }> = [];
  if (hasLogo && breederLogoJpeg) {
    xObjEntries.push('/ImLogo 8 0 R');
    const h = encodeAsciiBytes(
      `<< /Type /XObject /Subtype /Image /Width ${Math.round(breederLogoJpeg.width)} /Height ${Math.round(breederLogoJpeg.height)} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${breederLogoJpeg.bytes.byteLength} >>\nstream\n`
    );
    extraObjs.push({ id: 8, bytes: concatUint8Arrays([h, breederLogoJpeg.bytes, encodeAsciiBytes('\nendstream')]) });
  }
  const xObjDict = xObjEntries.length > 0 ? ` /XObject << ${xObjEntries.join(' ')} >>` : '';

  const objects: Array<{ id: number; bytes: Uint8Array }> = [
    { id: 1, bytes: encodeAsciiBytes('<< /Type /Catalog /Pages 2 0 R >>') },
    { id: 2, bytes: encodeAsciiBytes('<< /Type /Pages /Kids [3 0 R] /Count 1 >>') },
    {
      id: 3,
      bytes: encodeAsciiBytes(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >>${xObjDict} >> /Contents 7 0 R >>`
      ),
    },
    { id: 4, bytes: encodeAsciiBytes('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>') },
    { id: 5, bytes: encodeAsciiBytes('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>') },
    { id: 6, bytes: encodeAsciiBytes('<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>') },
    {
      id: 7,
      bytes: concatUint8Arrays([
        encodeAsciiBytes(`<< /Length ${streamBytes.byteLength} >>\nstream\n`),
        streamBytes,
        encodeAsciiBytes('\nendstream'),
      ]),
    },
    ...extraObjs,
  ];

  return assemblePdfDocument(objects);
}
