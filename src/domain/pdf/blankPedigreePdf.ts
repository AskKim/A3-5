/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prints the blank pedigree sheet a breeder fills in by hand.
 * PART 2 — FOR AI / DEVELOPERS: Split out of `pdfExporter.ts` with no change to what prints.
 */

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
  isValidJpegImage,
} from './pdfPrimitives';
import type {
  PdfRasterImage,
} from './pdfPrimitives';

import {
  WorkspaceSettings,
  SpeciesProfile,
} from '../models';
import {
  hexToPdfRgb,
  resolvePedigreePrintTheme,
} from '../pedigreePrintStyles';
import type {
  BlankPedigreeTemplateOptions,
  PedigreePrintOrientation,
} from '../syncAndExports';
import {
  buildDefaultBreederContactLine,
} from '../syncAndExports';
import { describeDocumentDepth, resolveBlankWriteInPedigreeDepth } from '../pedigreeDepthRules';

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
  const documentDepth = resolveBlankWriteInPedigreeDepth(options?.generations, 6);
  const depth: 3 | 4 | 5 | 6 = documentDepth.depth as 3 | 4 | 5 | 6;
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
  const headerSub = `${
    includeFarmHeader
      ? `${depth}-Generation ${speciesLabel ? `${speciesLabel} ` : ''}Blank Pedigree${settings.breederName ? ` | Breeder: ${settings.breederName}` : ''}`
      : `${speciesLabel ? `${speciesLabel} ` : ''}Registry Template | Farm / Breeder: ____________________________`
  }${documentDepth.stopMark ? ` | ${documentDepth.stopMark}` : ''}`;

  drawText(textStartX, cursorY + 14, headerTitle, 'F2', 15, primaryRgb);
  drawText(textStartX, cursorY + 27, headerSub, 'F1', 8.5, mutedInkRgb);
  drawText(textStartX, cursorY + 38, describeDocumentDepth(documentDepth), 'F1', 8, mutedInkRgb);
  if (contactLine) {
    drawText(textStartX, cursorY + 49, contactLine, 'F1', 8, primaryRgb);
  }
  const dateText = 'Date: ______________   COI: ______%';
  const dateW = estimateTextWidthPt(dateText, 8.5, false);
  drawText(innerLeft + innerWidth - dateW, cursorY + 27, dateText, 'F1', 8.5, mutedInkRgb);

  cursorY += contactLine ? 55 : 47;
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

  const clauseText =
    'I hereby certify that this pedigree is correct to the best of my knowledge and belief.';
  const sigText = 'Breeder Signature: ________________________   Date: ____________';
  const sigW = estimateTextWidthPt(sigText, 8, false);
  // PRINT-FOOTER-COLLIDE: same rule as the populated sheet — the signature clears the sentence on
  // the right, or takes its own line when the sentence underneath is too wide for it.
  const sigSideX = Math.max(innerLeft + 260, innerLeft + innerWidth - sigW);
  const sigClearsClause =
    sigSideX >= innerLeft + estimateTextWidthPt(clauseText, 8, false) + 10;
  const contactOffset = contactLine ? 11 : 0;
  const clauseOffset = 11 + contactOffset;
  const signatureOffset = sigClearsClause ? clauseOffset : clauseOffset + 11;
  // PRINT-FOOTER-LIFT: when the signature needs its own line and the bottom margin leaves no room
  // for it, raise the whole footer block so every line stays inside the margin and keeps its 11 pt
  // spacing. Nothing above the rule moves.
  const ruleY = tableBottom + 8;
  const lift = Math.max(0, ruleY + signatureOffset - (innerBottom - 4));
  const footerTop = ruleY - lift;
  drawLine(innerLeft, footerTop, innerLeft + innerWidth, footerTop, cellBorderRgb, 0.6);
  if (contactLine) {
    drawText(innerLeft, footerTop + contactOffset, contactLine, 'F2', 8, primaryRgb);
  }
  drawText(innerLeft, footerTop + clauseOffset, clauseText, 'F1', 8, inkRgb);
  drawText(
    sigClearsClause ? sigSideX : innerLeft,
    footerTop + signatureOffset,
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
