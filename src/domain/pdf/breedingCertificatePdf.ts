/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prints the Official Breeding Certificate.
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
import { fitPdfTextToBox, resolvePrintPageFill } from './printPageFill';
import {
  Animal,
  BreedingRecord,
  WorkspaceSettings,
  isDeletedAnimalStub,
  formatBreedingStatusForSpecies,
  formatCurrencyCents,
  formatReadableDate,
  getSpeciesParentLabels,
  normalizeCurrencyCode,
  nowIsoUtc,
  SpeciesProfile,
} from '../models';
import {
  hexToPdfRgb,
  resolvePedigreePrintTheme,
} from '../pedigreePrintStyles';
import type {
  PedigreeColorPresetId,
} from '../pedigreePrintStyles';
import {
  formatCertificateNumber,
  formatCertificateRecordId,
  resolveCertificateWorkspaceName,
  cleanCertificateName,
} from '../alternativeCertificates';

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
  const parentLabels = getSpeciesParentLabels(sp);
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
      : 'Awaiting Kindling';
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
  const recordId = `Record ID: ${formatCertificateRecordId(breeding.id)}`;
  drawText(
    // 11.5 pt: the largest size that still clears the title above and the rule at y=96 below.
    right - estimateTextWidthPt(toWinAnsi(recordId), 11.5, false),
    67,
    recordId,
    'F1',
    11.5,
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
    // A deleted parent still prints: its marker row keeps the name, the id and the numbers.
    const roleLine =
      animal && isDeletedAnimalStub(animal) ? `${roleTitle} — Deleted record` : roleTitle;
    drawText(x + 12, cardTop + 16, roleLine.toUpperCase(), 'F2', 7, mutedInkRgb);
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
    const deleted = Boolean(animal && isDeletedAnimalStub(animal));
    const breedText = [animal?.breed, animal?.variety].filter(Boolean).join(' | ');
    const numberText = [
      formatCertificateNumber(animal?.registrationNumber || '', 'registration'),
      formatCertificateNumber(animal?.grandChampionNumber || '', 'grandChampion'),
    ]
      .filter(Boolean)
      .join(' | ');
    const ownerText = ownerLabel || cleanCertificateName(animal?.ownerName);
    // A deleted parent is finished, not incomplete: print the values the marker kept, and never a
    // blank "Unmarked" or "-" line for a field the delete cleared.
    const meta = deleted
      ? [
          animal?.tattoo ? `ID: ${animal.tattoo}` : '',
          breedText ? `Breed & Variety: ${breedText}` : '',
          numberText ? `Reg # / GC #: ${numberText}` : '',
          animal?.breederName ? `Breeder: ${animal.breederName}` : '',
          ownerText ? `Owner: ${ownerText}` : '',
          `Record ID: ${formatCertificateRecordId(animal?.id ?? '')}`,
        ].filter(Boolean)
      : [
          `ID: ${animal?.tattoo || 'Unmarked'}`,
          `Breed & Variety: ${breedText || '-'}`,
          `Reg # / GC #: ${numberText || 'Unregistered'}`,
          `Breeder: ${animal?.breederName || '-'}`,
          ownerText ? `Owner: ${ownerText}` : '',
        ].filter(Boolean);
    meta.forEach((line, idx) => {
      const wrapped = wrapPdfLines(line, cardW - 24, 8, 1)[0] ?? '';
      drawText(x + 12, metaTop + idx * 13, wrapped, 'F1', 8, inkRgb);
    });
  };
  renderCard(left, parentLabels.sire, sire, breeding.sireName, studOwner, sireRgb);
  renderCard(left + cardW + cardGap, parentLabels.dam, dam, breeding.damName, damOwner, damRgb);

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
