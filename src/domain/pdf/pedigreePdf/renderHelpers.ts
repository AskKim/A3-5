/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Draws the pedigree ancestor table and page footer.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the ancestor table rows and footer text onto the pedigree PDF page ops.
 */

import {
  GEN_COLUMN_TITLES,
  PageSlice,
  PedigreeCellLine,
  PedigreePageOps,
  PedigreeRenderContext,
  computeAnimalShowSummary,
  estimateTextWidthPt,
  fitPdfTextToBox,
  formatCompactCarrierDisclosure,
  formatGenotypeArray,
  formatGrandChampionNumber,
  formatLegCount,
  formatPedigreeWeight,
  formatReadableDate,
  formatWoolWeightSummary,
  wrapPdfLines,
} from './shared';
import { layoutPedigreeCellBlock, pedigreeCellNameLineLimit } from './cellLayout';

export function renderPedigreeAncestorTable(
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
    borderRgb, cellBorderRgb, inkRgb, slotMap,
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
      const roleTag = isSire ? 'sire' : 'dam';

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
        formatGrandChampionNumber(animal.grandChampionNumber),
        ancLegs > 0 ? formatLegCount(ancLegs) : '',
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

export function renderPedigreePageFooter(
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
