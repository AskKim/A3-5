/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Writes the finished pedigree PDF file bytes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Coordinates pages, layout, page ops and PDF objects into one `Uint8Array`.
 */

import {
  AnimalWoolSummary,
  PT_LETTER_LONG,
  PT_LETTER_SHORT,
  PageSlice,
  PedigreePdfExportParams,
  PedigreePrintOrientation,
  PedigreeRenderContext,
  PedigreeSlot,
  buildPedigreeSheetPlan,
  buildPedigreeSlots,
  buildPedigreeSubjectGenetics,
  buildShowHonorParts,
  buildSpeciesHerdMap,
  buildWoolHarvestSummaryByAnimalId,
  calculateAnimalCoi,
  computeAnimalShowSummary,
  encodeAsciiBytes,
  formatBreedVariety,
  formatLegCount,
  formatPedigreeWeight,
  formatReadableDate,
  formatSexForSpecies,
  formatWoolWeightSummary,
  isValidJpegImage,
  pdfThemeColors,
  resolveDocumentPedigreeDepth,
  resolvePedigreePrintTheme,
  resolvePrintPageFill,
  resolveSpeciesProfile,
  resolveSpeciesWeightUnit,
  summarizeAnimalWoolHarvests,
} from './shared';
import { createPedigreePageOps, renderPedigreePageHeader } from './pageOps';
import { renderPedigreeAncestorTable, renderPedigreePageFooter } from './renderHelpers';
import { assemblePedigreePdfObjects } from './pdfObjects';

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
  const { primaryRgb, accentRgb, sireRgb, damRgb, borderRgb, cellBorderRgb, inkRgb, mutedInkRgb } =
    pdfThemeColors(theme);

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

  const { genotype: subjectGeno, carriers: subjectCarriers } = buildPedigreeSubjectGenetics(
    subject,
    herdById,
    showGenotypes
  );

  // HIDE-CROSSBREED-1: print the stored breed; crossbreed naming is hidden for V3.
  const subjectFields: string[] = [
    `Name: ${subject.name}`,
    `ID: ${subject.tattoo || 'Unmarked'}`,
    `Breed & Variety: ${formatBreedVariety(subject.breed, subject.variety) || 'Unspecified'}`,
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
    const honorWithLegs =
      subjShow.effectiveLegs > 0 && !subjectHonors.legsLabel.includes(formatLegCount(subjShow.effectiveLegs))
        ? `${subjectHonors.legsLabel} · ${formatLegCount(subjShow.effectiveLegs)}`
        : subjectHonors.legsLabel;
    subjectFields.push(`Legs / GC: ${honorWithLegs}`);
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

  const pageSlices: PageSlice[] = buildPedigreeSheetPlan(depth, sp, slotMap);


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

