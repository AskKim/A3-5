/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Draws the page header and PDF content operations for the pedigree chart.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Creates `PedigreePageOps` and renders page headers with PDF text operations.
 */

import {
  PageSlice,
  PedigreePageOps,
  PedigreeRenderContext,
  escapePdfLiteral,
  estimateTextWidthPt,
  fmtPt,
  formatPedigreeSheetNotice,
  formatReadableDate,
  toWinAnsi,
  todayDateIso,
  wrapPdfLines,
} from './shared';

export function createPedigreePageOps(
  pageHeight: number,
  inkRgb: [number, number, number],
  cellBorderRgb: [number, number, number]
): PedigreePageOps {
  const ops: string[] = [];
  const pedigreePdfDrawText = (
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

  const pedigreePdfDrawRect = (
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

  const pedigreePdfDrawLine = (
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

  return { ops, drawText: pedigreePdfDrawText, drawRect: pedigreePdfDrawRect, drawLine: pedigreePdfDrawLine, drawImage };
}

export function renderPedigreePageHeader(
  draw: PedigreePageOps,
  ctx: PedigreeRenderContext,
  slice: PageSlice
): { cursorY: number; innerLeft: number; innerWidth: number; frameInset: number } {
  const { drawText, drawRect, drawLine, drawImage } = draw;
  const {
    pageWidth, pageHeight, margin, contentWidth, settings, depth, depthStopMark, isPortrait, isCompactLedger, isShowCert,
    theme, primaryRgb, borderRgb, cellBorderRgb, inkRgb, mutedInkRgb,
    hasLogo, breederLogoJpeg, hasPhoto, subjectPhotoJpeg, subject, subjectFields,
    coi, printOptions,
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
  const rightMeta = `Generated ${formatReadableDate(todayDateIso())} | Wright COI: ${coi.coiPercent.toFixed(2)}% (${coi.risk.label})${pageSuffix}`;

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

  // --- Subject Summary Box (the same full header block on every sheet) ---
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

  // --- Multi-page warning band (header, not small print; empty on a one-sheet pedigree) ---
  const pageNotice = formatPedigreeSheetNotice(slice.totalPages, slice.pageNumber);
  if (pageNotice) {
    const noticeH = isCompactLedger ? 16 : 18;
    const noticeSize = isCompactLedger ? 9.5 : isPortrait ? 10 : 10.5;
    drawRect(innerLeft, cursorY, innerWidth, noticeH, {
      fillRgb: [1, 1, 1],
      strokeRgb: borderRgb,
      lineWidth: 1.1,
    });
    drawText(innerLeft + 8, cursorY + (isCompactLedger ? 11 : 12), pageNotice, 'F2', noticeSize, primaryRgb);
    cursorY += noticeH + 5;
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

