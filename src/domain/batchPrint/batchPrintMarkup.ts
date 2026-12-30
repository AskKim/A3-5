/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Static HTML/CSS templates and the compact 3-generation table builder extracted from
 * `documents.ts` so its logic stays small to read.
 *
 * PART 1 — FOR HUMANS: Static HTML and CSS templates and the compact three-generation table builder extracted from batch print documents.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */

import { formatCompactCarrierDisclosure } from '../carrierGenetics';
import { formatGenotypeArray } from '../geneticsEngine';
import { formatGrandChampionNumber } from '../grandChampionLabel';
import { escapeSafeHtml as escapeHtml } from '../inputSanitization';
import { Animal, SpeciesProfile, WeightUnit, formatWeight } from '../models';
import { PedigreeSlot, buildPedigreeSlots } from '../pedigreeCalculator';

function printMediaBlock(pageRule: string, printSelectors: string): string {
  return `  @media print {
    body { padding: 0 !important; }
    .batch-page { ${pageRule} }
    ${printSelectors} {
      color-scheme: light only !important;
      background: #ffffff !important;
      background-color: #ffffff !important;
      color: #000000 !important;
    }
    * { -webkit-print-color-adjust: economy !important; print-color-adjust: economy !important; }
  }`;
}

export function cageCardsStyles(): string {
  return `
  @page { size: letter portrait; margin: 0.35in; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #000000; }
  body { font-family: Arial, Helvetica, sans-serif; margin: 0; padding: 10px; }
  .batch-page { width: 7.8in; margin: 0 auto 14px auto; box-sizing: border-box; background: #ffffff; }
  .batch-page:not(:last-child) { break-after: page; page-break-after: always; }
  .cage-grid { display: grid; grid-template-columns: repeat(2, 1fr); grid-template-rows: repeat(4, 2.4in); gap: 0.14in; width: 100%; }
  .cage-card { box-sizing: border-box; border: 2px solid #000000; padding: 7px 9px; background: #ffffff; color: #000000; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden; break-inside: avoid; page-break-inside: avoid; }
  .cage-card.with-cut-lines { outline: 1px dashed #777777; outline-offset: 4px; }
  .cage-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; border-bottom: 1.5px solid #000000; padding-bottom: 3px; margin-bottom: 4px; }
  .cage-tattoo { font-family: "Courier New", monospace; font-size: 16px; font-weight: bold; line-height: 1.1; }
  .cage-loc { font-family: "Courier New", monospace; font-size: 10.5px; font-weight: bold; text-align: right; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cage-body { display: flex; align-items: flex-start; gap: 7px; flex: 1; min-height: 0; }
  .cage-photo { width: 54px; height: 54px; object-fit: cover; border: 1px solid #444444; border-radius: 4px; flex-shrink: 0; }
  .cage-info { flex: 1; min-width: 0; }
  .cage-name { font-size: 13px; font-weight: bold; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cage-row { font-size: 9.8px; margin-top: 2px; display: flex; justify-content: space-between; gap: 6px; }
  .cage-sub { color: #333333; font-family: "Courier New", monospace; font-size: 9px; }
  .cage-parent { font-size: 9.2px; margin-top: 2px; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cage-qr { flex-shrink: 0; display: flex; flex-direction: column; align-items: center; gap: 1px; border: 1px solid #cccccc; padding: 2px; background: #ffffff; }
  .cage-qr-svg { display: block; width: 64px; height: 64px; }
  .cage-qr-cap { font-family: "Courier New", monospace; font-size: 6.5px; font-weight: bold; letter-spacing: 0.05em; text-transform: uppercase; color: #111111; }
  .cage-mono { font-family: "Courier New", monospace; font-size: 9.2px; margin-top: 4px; border-top: 1px solid #cccccc; padding-top: 3px; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cage-carrier { font-size: 8.5px; font-weight: bold; color: #5c2d13; margin-top: 2px; line-height: 1.15; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
${printMediaBlock('margin: 0 !important;', ':root, html, body, .batch-page, .cage-card, .cage-qr')}
`;
}

export function stackedPedigreeStyles(compactMode: boolean): string {
  return `
  @page { size: letter landscape; margin: ${compactMode ? '8mm' : '10mm'}; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #1e241e; }
  body { font-family: Georgia, "Times New Roman", serif; margin: 0; padding: ${compactMode ? '8px' : '14px'}; }
  .batch-page { background: #ffffff; margin: 0 auto 20px auto; max-width: 10.2in; box-sizing: border-box; }
  .batch-page[data-has-next-sheet="true"] { break-after: page; page-break-after: always; }
  .header { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; border-bottom: 2px solid #2d5a3d; padding-bottom: 6px; margin-bottom: 8px; }
  .workspace-title { font-size: 19px; font-weight: bold; color: #1e3f2a; }
  .sub-title { font-size: 11px; color: #434d42; }
  .subject-wrap { border: 1px solid #999999; padding: 8px 12px; margin-bottom: 8px; background: #ffffff; display: flex; align-items: center; gap: 14px; }
  .subject-photo { width: 76px; height: 76px; object-fit: cover; border-radius: 6px; border: 1px solid #8c8678; flex-shrink: 0; }
  .subject-box { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 12px; flex: 1; }
  table.pedigree { width: 100%; border-collapse: collapse; table-layout: fixed; background: #ffffff; }
  table.pedigree thead { display: table-header-group; }
  table.pedigree tr { break-inside: avoid; page-break-inside: avoid; }
  table.pedigree th { background: #ffffff; color: #1e3f2a; font-size: ${compactMode ? '9.5px' : '11.5px'}; padding: ${compactMode ? '3px 4px' : '5px 6px'}; text-align: left; border: 1px solid #2d5a3d; border-bottom: 2px solid #2d5a3d; }
  td.cell { border: 1px solid #b8b3a8; padding: ${compactMode ? '2px 4px' : '5px 7px'}; vertical-align: middle; font-size: ${compactMode ? '8.5px' : '11px'}; line-height: ${compactMode ? '1.15' : '1.3'}; word-break: break-word; background: #ffffff; break-inside: avoid; page-break-inside: avoid; }
  td.sire { border-left: 3px solid #366685; }
  td.dam { border-left: 3px solid #8c3f20; }
  td.empty { color: #555555; font-style: italic; break-inside: avoid; page-break-inside: avoid; }
  .name { font-weight: bold; font-size: ${compactMode ? '9px' : '12px'}; color: #111111; }
  .meta { color: #333333; font-family: "Courier New", monospace; font-size: ${compactMode ? '8px' : '10px'}; }
  .geno { color: #1e3f2a; font-family: "Courier New", monospace; font-size: 9.5px; margin-top: 2px; }
  .carrier { color: #6e3b1b; font-family: Arial, Helvetica, sans-serif; font-size: ${compactMode ? '7.5px' : '9px'}; font-weight: 600; margin-top: 2px; line-height: 1.15; }
  .genetics-notice { margin-top: 6px; font-size: 9.5px; color: #434d42; font-family: Arial, Helvetica, sans-serif; }
  .footer { margin-top: 10px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 5px 14px; font-size: 10.5px; color: #333333; border-top: 1px solid #cccccc; padding-top: 6px; }
  .footer-contact { width: 100%; font-size: 10px; color: #1e3f2a; font-weight: bold; }
${printMediaBlock('margin: 0 !important; max-width: none !important;', ':root, html, body, .batch-page, .header, .subject-wrap, table.pedigree, table.pedigree th, td.cell, .genetics-notice, .footer')}
`;
}

export function miniPedigree4UpStyles(): string {
  return `
  @page { size: letter landscape; margin: 0.25in; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #111111; }
  body { font-family: Georgia, "Times New Roman", serif; margin: 0; padding: 8px; }
  .batch-page { width: 10.5in; margin: 0 auto 14px auto; box-sizing: border-box; background: #ffffff; }
  .batch-page:not(:last-child) { break-after: page; page-break-after: always; }
  .mini-grid { display: grid; grid-template-columns: repeat(2, 1fr); grid-template-rows: repeat(2, 3.84in); gap: 0.16in; width: 100%; }
  .mini-card { box-sizing: border-box; border: 1.5px solid #2d5a3d; padding: 6px 7px; background: #ffffff; display: flex; flex-direction: column; overflow: hidden; break-inside: avoid; page-break-inside: avoid; }
  .mini-card.with-cut-lines { outline: 1px dashed #888888; outline-offset: 4px; }
  .mini-head { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; border-bottom: 1.5px solid #2d5a3d; padding-bottom: 2px; margin-bottom: 4px; }
  .mini-head-left { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mini-workspace { font-size: 10px; font-weight: bold; color: #1e3f2a; }
  .mini-kicker { font-size: 8px; color: #434d42; font-family: Arial, Helvetica, sans-serif; }
  .mini-coi { font-family: "Courier New", monospace; font-size: 8.5px; font-weight: bold; flex-shrink: 0; }
  .mini-subject { display: flex; align-items: center; gap: 7px; margin-bottom: 4px; padding: 3px 5px; border: 1px solid #bbbbbb; background: #ffffff; }
  .mini-photo { width: 38px; height: 38px; object-fit: cover; border-radius: 3px; border: 1px solid #777777; flex-shrink: 0; }
  .mini-subject-text { min-width: 0; flex: 1; }
  .mini-name { font-size: 11px; font-weight: bold; line-height: 1.15; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mini-facts { font-family: Arial, Helvetica, sans-serif; font-size: 8px; color: #333333; line-height: 1.2; margin-top: 1px; }
  .mini-geno { font-family: "Courier New", monospace; font-size: 7.5px; color: #1e3f2a; margin-top: 1px; }
  .mini-table-wrap { flex: 1; min-height: 0; overflow: hidden; }
  table.ped-table { width: 100%; height: 100%; border-collapse: collapse; table-layout: fixed; background: #ffffff; }
  table.ped-table th { font-size: 7.5px; padding: 2px 4px; text-align: left; border: 1px solid #2d5a3d; color: #1e3f2a; font-family: Arial, Helvetica, sans-serif; background: #ffffff; }
  td.ped-cell { border: 1px solid #c2bdb2; padding: 1.5px 3.5px; vertical-align: middle; line-height: 1.12; word-break: break-word; overflow: hidden; background: #ffffff; }
  td.ped-sire { border-left: 2.5px solid #366685; }
  td.ped-dam { border-left: 2.5px solid #8c3f20; }
  td.ped-empty { color: #666666; font-style: italic; }
  .ped-unk { font-size: 7px; }
  .ped-name { font-weight: bold; font-size: 8px; color: #111111; }
  .ped-meta { font-family: "Courier New", monospace; font-size: 7px; color: #333333; }
  .ped-geno { font-family: "Courier New", monospace; font-size: 6.8px; color: #1e3f2a; }
  .ped-carrier { font-family: Arial, Helvetica, sans-serif; font-size: 6.5px; color: #6e3b1b; font-weight: bold; }
  .mini-foot { display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-top: 3px; padding-top: 2px; border-top: 1px solid #cccccc; font-family: Arial, Helvetica, sans-serif; font-size: 7.5px; color: #444444; }
${printMediaBlock('margin: 0 !important;', ':root, html, body, .batch-page, .mini-card, .mini-subject, table.ped-table, table.ped-table th, td.ped-cell')}
`;
}

export function photoCards4x6Styles(isDirect4x6: boolean): string {
  return `
  @page { size: ${isDirect4x6 ? '6in 4in' : 'letter portrait'}; margin: ${isDirect4x6 ? '0.12in' : '0.35in'}; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #111111; }
  body { font-family: Georgia, "Times New Roman", serif; margin: 0; padding: ${isDirect4x6 ? '4px' : '10px'}; }
  .batch-page { width: ${isDirect4x6 ? '5.76in' : '7.8in'}; margin: 0 auto 14px auto; box-sizing: border-box; background: #ffffff; }
  .batch-page:not(:last-child) { break-after: page; page-break-after: always; }
  .photo4x6-stack { display: flex; flex-direction: column; align-items: center; gap: ${isDirect4x6 ? '0' : '0.36in'}; }
  .photo4x6-card { box-sizing: border-box; width: ${isDirect4x6 ? '5.76in' : '6in'}; height: ${isDirect4x6 ? '3.76in' : '4in'}; border: 1.5px solid #2d5a3d; padding: 8px 10px; background: #ffffff; display: flex; flex-direction: column; overflow: hidden; break-inside: avoid; page-break-inside: avoid; }
  .photo4x6-card.with-cut-lines { outline: 1px dashed #888888; outline-offset: 6px; }
  .photo4x6-top { display: flex; align-items: stretch; gap: 10px; border-bottom: 1.5px solid #2d5a3d; padding-bottom: 6px; margin-bottom: 6px; }
  .photo4x6-img { width: 1.22in; height: 1.22in; object-fit: cover; border-radius: 5px; border: 1px solid #777777; flex-shrink: 0; }
  .photo4x6-placeholder { width: 1.22in; height: 1.22in; border-radius: 5px; border: 1px dashed #888888; flex-shrink: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #ffffff; color: #555555; }
  .photo4x6-monogram { font-size: 28px; font-weight: bold; line-height: 1; }
  .photo4x6-ph-label { font-family: Arial, Helvetica, sans-serif; font-size: 8px; margin-top: 3px; text-transform: uppercase; letter-spacing: 0.05em; }
  .photo4x6-summary { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: space-between; }
  .photo4x6-kicker-row { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; font-family: Arial, Helvetica, sans-serif; font-size: 8.5px; color: #434d42; }
  .photo4x6-workspace { font-weight: bold; color: #1e3f2a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .photo4x6-coi { font-family: "Courier New", monospace; font-weight: bold; flex-shrink: 0; }
  .photo4x6-title-row { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-top: 2px; }
  .photo4x6-name { font-size: 14.5px; font-weight: bold; line-height: 1.15; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .photo4x6-tattoo { font-family: "Courier New", monospace; font-size: 12px; font-weight: bold; flex-shrink: 0; }
  .photo4x6-grid { display: flex; flex-wrap: wrap; gap: 2px 10px; font-family: Arial, Helvetica, sans-serif; font-size: 8.8px; color: #222222; margin-top: 3px; line-height: 1.25; }
  .photo4x6-geno { font-family: "Courier New", monospace; font-size: 8.2px; color: #1e3f2a; margin-top: 2px; }
  .photo4x6-carrier { font-family: Arial, Helvetica, sans-serif; font-size: 8px; font-weight: bold; color: #6e3b1b; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .photo4x6-ped { flex: 1; min-height: 0; overflow: hidden; }
  table.ped-table { width: 100%; height: 100%; border-collapse: collapse; table-layout: fixed; background: #ffffff; }
  table.ped-table th { font-size: 8px; padding: 2px 4px; text-align: left; border: 1px solid #2d5a3d; color: #1e3f2a; font-family: Arial, Helvetica, sans-serif; background: #ffffff; }
  td.ped-cell { border: 1px solid #c2bdb2; padding: 1.5px 4px; vertical-align: middle; line-height: 1.12; word-break: break-word; overflow: hidden; background: #ffffff; }
  td.ped-sire { border-left: 2.5px solid #366685; }
  td.ped-dam { border-left: 2.5px solid #8c3f20; }
  td.ped-empty { color: #666666; font-style: italic; }
  .ped-unk { font-size: 7.5px; }
  .ped-name { font-weight: bold; font-size: 8.5px; color: #111111; }
  .ped-meta { font-family: "Courier New", monospace; font-size: 7.2px; color: #333333; }
  .ped-geno { font-family: "Courier New", monospace; font-size: 7px; color: #1e3f2a; }
  .ped-carrier { font-family: Arial, Helvetica, sans-serif; font-size: 6.8px; color: #6e3b1b; font-weight: bold; }
  .photo4x6-foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 4px; padding-top: 3px; border-top: 1px solid #cccccc; font-family: Arial, Helvetica, sans-serif; font-size: 8px; color: #444444; }
${printMediaBlock('margin: 0 auto !important;', ':root, html, body, .batch-page, .photo4x6-card, .photo4x6-placeholder, table.ped-table, table.ped-table th, td.ped-cell')}
`;
}

export function formatWeightIfEnabled(
  weightGrams: number,
  unit: WeightUnit,
  showWeights: boolean
): string {
  if (!showWeights || !weightGrams || weightGrams <= 0) return '';
  return formatWeight(weightGrams, unit);
}

export function buildCompact3GenTableHtml(params: {
  subject: Animal;
  herdById: Map<string, Animal>;
  sp: SpeciesProfile;
  weightUnit: WeightUnit;
  showWeights: boolean;
  showGenotypes: boolean;
  density: 'mini' | 'photo4x6';
}): { tableHtml: string; hasGenotypeOrRufus: boolean } {
  const { subject, herdById, sp, weightUnit, showWeights, showGenotypes, density } = params;
  const slots = buildPedigreeSlots(subject, herdById, 3, sp);
  const slotMap = new Map<string, PedigreeSlot>();
  for (const sl of slots) {
    slotMap.set(`${sl.generation}:${sl.slotIndex}`, sl);
  }

  let hasGenotypeOrRufus = Boolean(subject.rufusLevel);
  const subjectGeno = showGenotypes
    ? subject.genotypeRaw || formatGenotypeArray(subject.genotype)
    : '';
  if (showGenotypes && subjectGeno) {
    hasGenotypeOrRufus = true;
  }

  const renderCell = (gen: number, idx: number, rowspan: number): string => {
    const slot = slotMap.get(`${gen}:${idx}`);
    const a = slot?.animal;
    const roleTag = idx % 2 === 0 ? sp.maleLabel : sp.femaleLabel;
    if (!a) {
      return `<td rowspan="${rowspan}" class="ped-cell ped-empty"><span class="ped-unk">${escapeHtml(roleTag)} &mdash; Unknown</span></td>`;
    }

    const geno = showGenotypes ? a.genotypeRaw || formatGenotypeArray(a.genotype) : '';
    if (showGenotypes && geno && gen <= 2) {
      hasGenotypeOrRufus = true;
    }

    const detailBits: string[] = [];
    if (a.tattoo) detailBits.push(escapeHtml(a.tattoo));
    if (a.variety && (density === 'photo4x6' || gen <= 2)) {
      detailBits.push(escapeHtml(a.variety));
    }
    const wt = formatWeightIfEnabled(a.weightGrams, weightUnit, showWeights);
    if (wt && gen <= 2) {
      detailBits.push(escapeHtml(wt));
    }
    if (a.registrationNumber && gen <= 2) {
      detailBits.push(`Reg ${escapeHtml(a.registrationNumber)}`);
    } else if (formatGrandChampionNumber(a.grandChampionNumber) && gen <= 2) {
      detailBits.push(escapeHtml(formatGrandChampionNumber(a.grandChampionNumber)));
    }

    const carrierLine =
      gen <= 2
        ? formatCompactCarrierDisclosure(a, {
            herdById,
            includeCleared: false,
            ultraCompact: true,
            maxItemsPerGroup: 2,
          })
        : '';

    return `<td rowspan="${rowspan}" class="ped-cell ${idx % 2 === 0 ? 'ped-sire' : 'ped-dam'}">
      <div class="ped-name">${escapeHtml(a.name)}</div>
      ${detailBits.length > 0 ? `<div class="ped-meta">${detailBits.join(' &middot; ')}</div>` : ''}
      ${showGenotypes && gen <= 2 && geno ? `<div class="ped-geno">${escapeHtml(geno)}</div>` : ''}
      ${carrierLine ? `<div class="ped-carrier">${escapeHtml(carrierLine)}</div>` : ''}
    </td>`;
  };

  const rows: string[] = [];
  for (let r = 0; r < 8; r++) {
    const cells: string[] = [];
    for (let g = 1; g <= 3; g++) {
      const span = 1 << (3 - g);
      if (r % span === 0) {
        cells.push(renderCell(g, Math.floor(r / span), span));
      }
    }
    rows.push(`<tr>${cells.join('')}</tr>`);
  }

  const tableHtml = `<table class="ped-table ped-${density}">
    <thead>
      <tr>
        <th>Parents (G1)</th>
        <th>Grandparents (G2)</th>
        <th>Great-Grandparents (G3)</th>
      </tr>
    </thead>
    <tbody>${rows.join('')}</tbody>
  </table>`;

  return { tableHtml, hasGenotypeOrRufus };
}
