/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prints the companion Birth Certificate keepsake.
 * PART 2 — FOR AI / DEVELOPERS: Split out of `pdfExporter.ts` with no change to what prints.
 */

import { createPedigreePageOps } from './pedigreePdf';
import {
  assemblePdfDocument,
} from './pdfDocument';
import {
  PT_LETTER_LONG,
  PT_LETTER_SHORT,
  concatUint8Arrays,
  encodeAsciiBytes,
  estimateTextWidthPt,
  isValidJpegImage,
  toWinAnsi,
  wrapPdfLines,
} from './pdfPrimitives';
import type {
  PdfRasterImage,
} from './pdfPrimitives';
import { resolvePrintPageFill } from './printPageFill';
import {
  Animal,
  WorkspaceSettings,
  formatPedigreeWeight,
  formatReadableDate,
  formatSexForSpecies,
  getSpeciesParentLabels,
  nowIsoUtc,
  resolveSpeciesProfile,
  resolveSpeciesWeightUnit,
  SpeciesProfile,
} from '../models';
import {
  hexToPdfRgb,
  resolvePedigreePrintTheme,
} from '../pedigreePrintStyles';
import type {
  PedigreeColorPresetId,
} from '../pedigreePrintStyles';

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
  const parentLabels = getSpeciesParentLabels(sp);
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
  renderParent(left, parentLabels.father, sire, sireRgb);
  renderParent(left + parentW + 12, parentLabels.mother, dam, damRgb);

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
