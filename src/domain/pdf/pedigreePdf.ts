/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prints the multi-generation pedigree chart: the header, the ancestor table,
 * the footer and the assembled PDF objects.
 * PART 2 — FOR AI / DEVELOPERS: Split out of `pdfExporter.ts` with no change to what prints; the
 * byte identity test `pdfExporterByteIdentity` holds the output.
 */

import { formatCompactCarrierDisclosure } from '../carrierGenetics';
import {
  resolveCrossbreedBreedName,
} from '../crossbreedFractions';
import {
  assemblePdfDocument,
} from './pdfDocument';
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
} from './pdfPrimitives';
import type {
  PdfRasterImage,
} from './pdfPrimitives';
import { fitPdfTextToBox, resolvePrintPageFill } from './printPageFill';
import {
  formatGenotypeArray,
} from '../geneticsEngine';
import {
  Animal,
  WorkspaceSettings,
  formatPedigreeWeight,
  formatReadableDate,
  formatSexForSpecies,
  nowIsoUtc,
  PedigreeGenerationDepth,
  resolveSpeciesProfile,
  resolveSpeciesWeightUnit,
  SpeciesProfile,
} from '../models';
import {
  buildPedigreeSlots,
  buildSpeciesHerdMap,
  calculateAnimalCoi,
  PedigreeSlot,
} from '../pedigreeCalculator';
import { resolveDocumentPedigreeDepth } from '../pedigreeDepthRules';
import {
  hexToPdfRgb,
  resolvePedigreePrintTheme,
} from '../pedigreePrintStyles';
import {
  buildShowHonorParts,
  formatGrandChampionNumber,
} from '../grandChampionLabel';
import {
  computeAnimalShowSummary,
} from '../showResults';
import type {
  PedigreePrintOrientation,
  PedigreePrintOptions,
} from '../syncAndExports';
import {
  AnimalWoolSummary,
  buildWoolHarvestSummaryByAnimalId,
  formatWoolWeightSummary,
  summarizeAnimalWoolHarvests,
} from '../woolFiber';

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
    generations = 4,
    printOptions,
    subjectPhotoJpeg,
    breederLogoJpeg,
  } = params;

  const documentDepth = resolveDocumentPedigreeDepth(generations);
  const depth = documentDepth.depth;
  const woolModuleVisible = printOptions?.woolModuleVisible === true;
  const theme = resolvePedigreePrintTheme(
    !woolModuleVisible && printOptions?.layoutPreset === 'iagarb_angora'
      ? { ...printOptions, layoutPreset: 'classic_standard' as const }
      : printOptions,
    settings.customColors
  );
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
  const woolHarvestList = woolModuleVisible ? printOptions?.woolHarvests ?? [] : [];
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
    pageWidth, pageHeight, margin, contentWidth, settings, herdById, depth, depthStopMark: documentDepth.stopMark, isPortrait, isCompactLedger, isShowCert,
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
  /** Short ruled sentence saying where the drawing stopped; empty when nothing was cut. */
  depthStopMark: string;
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

export function createPedigreePageOps(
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

function renderPedigreePageHeader(
  draw: PedigreePageOps,
  ctx: PedigreeRenderContext,
  slice: PageSlice
): { cursorY: number; innerLeft: number; innerWidth: number; frameInset: number } {
  const { drawText, drawRect, drawLine, drawImage } = draw;
  const {
    pageWidth, pageHeight, margin, contentWidth, settings, depth, depthStopMark, isPortrait, isCompactLedger, isShowCert,
    theme, primaryRgb, accentRgb, borderRgb, cellBorderRgb, inkRgb, mutedInkRgb,
    hasLogo, breederLogoJpeg, hasPhoto, subjectPhotoJpeg, sp, subject, subjectFields,
    coi, subjShow, printOptions,
  } = ctx;
  const woolModuleVisible = printOptions?.woolModuleVisible === true;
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
  const headerBaseHeight = isCompactLedger ? (hasLogo ? 32 : 26) : hasLogo ? 40 : 32;
  let headerHeight = headerBaseHeight;
  const workspaceTitle = settings.workspaceName || 'Pedigree';
  const pageSuffix = slice.totalPages > 1 ? ` | Page ${slice.pageNumber}/${slice.totalPages}` : '';
  const subLeft = `${
    woolModuleVisible && theme.layoutPreset === 'iagarb_angora'
      ? `IAGARB German Angora ${depth}-Generation Wool Pedigree`
      : theme.layoutPreset === 'family_portrait'
      ? `Family Portrait ${depth}-Generation ${subject.species} Pedigree`
      : `Official ${depth}-Generation ${subject.species} Pedigree Certificate`
  }${settings.breederName ? ` | Breeder: ${settings.breederName}` : ''}${
    depthStopMark ? ` | ${depthStopMark}` : ''
  }`;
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
      drawImage('ImLogo', innerLeft, cursorY + (headerBaseHeight - 6 - drawH) / 2, drawW, drawH);
      titleOffsetX = innerLeft + drawW + 10;
    }

    const subtitleY = cursorY + (isCompactLedger ? 23 : 27);
    const subSize = isCompactLedger ? 7.5 : isPortrait ? 8 : 8.5;
    const rightSize = isCompactLedger ? 7.2 : isPortrait ? 7.5 : 8.5;
    const rightW = estimateTextWidthPt(toWinAnsi(rightMeta), rightSize, false);
    const rightX = Math.max(titleOffsetX + 180, innerLeft + innerWidth - rightW);
    // PRINT-FOOTER-COLLIDE: a depth stop mark makes the left line longer than the room the right
    // meta leaves, and a fixed offset printed the two into one run of text. Measure them against
    // each other; when they do not fit side by side the meta takes its own line and the band grows.
    const metaOnOwnLine =
      estimateTextWidthPt(toWinAnsi(subLeft), subSize, false) > rightX - titleOffsetX - 10;
    if (metaOnOwnLine) headerHeight = headerBaseHeight + 9;

    drawText(
      titleOffsetX,
      cursorY + (isCompactLedger ? 12 : 14),
      workspaceTitle,
      'F2',
      isCompactLedger ? 13 : isPortrait ? 14 : 15,
      primaryRgb
    );
    drawText(titleOffsetX, subtitleY, subLeft, 'F1', subSize, mutedInkRgb);
    drawText(
      rightX,
      metaOnOwnLine ? subtitleY + 9 : subtitleY,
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
