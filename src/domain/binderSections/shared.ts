/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared binder code used by more than one section: photo payload pick, multiline HTML escaping, weight unit labels, pedigree table HTML and the printable document stylesheet.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/binderSections.ts` (R10(a), fifth file); the barrel re-exports `escapeHtml` and `renderBinderDocumentStyles`, and the section builders import the shared helpers from here.
 */

import { buildPedigreeSubjectGenetics } from '../carrierGenetics';
import { formatGrandChampionNumber } from '../grandChampionLabel';
import { escapeSafeHtml as escapeHtml, sanitizeSafeRasterImageDataUrl } from '../inputSanitization';
export { escapeHtml };
import type { Animal, AnimalPhoto, SpeciesProfile, WeightUnit, WorkspaceSettings } from '../models';
import { formatReadableDate, formatSexForSpecies, formatWeight } from '../models';
import { renderPedigreeAncestorCell } from '../pedigreeAncestorCell';
import {
  buildPedigreeSlots,
  getPedigreeCompletenessSummary,
} from '../pedigreeCalculator';
import type { CoiAnalysis, PedigreeSlot } from '../pedigreeCalculator';
import { formatLegCount } from '@askkim/pedigree-shows/showResults';
import type { ResolvedBinderPalette } from './types';

/** The photo payload a binder page embeds, honouring the thumbnail choice. */
export function binderPhotoUrl(
  photo: { dataUrl?: string; thumbnailDataUrl?: string },
  preferThumbnails: boolean | undefined
): string {
  const raw = preferThumbnails
    ? photo.thumbnailDataUrl || photo.dataUrl
    : photo.dataUrl || photo.thumbnailDataUrl;
  return raw ? sanitizeSafeRasterImageDataUrl(raw) : '';
}

export function escapeMultilineHtml(raw: string | undefined | null): string {
  return escapeHtml(raw).replace(/\r\n|\r|\n/g, '<br />');
}

export const UNIT_LABELS: Record<WeightUnit, string> = {
  lbs_oz: 'Pounds & Oz',
  lbs_oz_hash: 'Pounds # Oz (7#6)',
  lbs: 'Decimal Pounds (lbs)',
  kg: 'Kilograms (kg)',
  grams: 'Grams (g)',
};

export function renderPedigreeTableHtml(
  subject: Animal,
  herdById: Map<string, Animal>,
  sp: SpeciesProfile,
  settings: WorkspaceSettings,
  effectiveUnit: WeightUnit,
  generations: 3 | 4 | 5 | 6,
  showPhotos: boolean,
  primaryPhoto: AnimalPhoto | undefined,
  coiFor: (subject: Animal) => CoiAnalysis,
  preferThumbnails: boolean | undefined
): string {
  const slots = buildPedigreeSlots(subject, herdById, generations, sp);
  const coi = coiFor(subject);
  const completeness = getPedigreeCompletenessSummary(coi);
  const slotMap = new Map<string, PedigreeSlot>();
  for (const sl of slots) {
    slotMap.set(`${sl.generation}:${sl.slotIndex}`, sl);
  }
  const compactMode = generations >= 5;

  let anyAncestorGeno = false;

  const totalRows = 1 << generations;
  const rows: string[] = [];
  for (let r = 0; r < totalRows; r++) {
    const cells: string[] = [];
    for (let g = 1; g <= generations; g++) {
      const span = 1 << (generations - g);
      if (r % span === 0) {
        const slotIdx = Math.floor(r / span);
        const cell = renderPedigreeAncestorCell({
          style: 'binder',
          gen: g,
          idx: slotIdx,
          rowspan: span,
          slotMap,
          sp,
          compactMode,
          showGenotypes: true,
          showWeights: true,
          effectiveWeightUnit: effectiveUnit,
          herdById,
        });
        if (cell.showsGenotype) anyAncestorGeno = true;
        cells.push(cell.html);
      }
    }
    rows.push(`<tr>${cells.join('')}</tr>`);
  }

  const genHeaders = [
    '<th>Parents (Gen 1)</th>',
    '<th>Grandparents (Gen 2)</th>',
    '<th>Great-Grandparents (Gen 3)</th>',
  ];
  if (generations >= 4) genHeaders.push('<th>Gen 4</th>');
  if (generations >= 5) genHeaders.push('<th>Gen 5</th>');
  if (generations >= 6) genHeaders.push('<th>Gen 6</th>');

  const safePrimary =
    showPhotos && primaryPhoto ? binderPhotoUrl(primaryPhoto, preferThumbnails) : '';
  const { genotype: subjectGeno, carriers: subjectCarriers } = buildPedigreeSubjectGenetics(
    subject,
    herdById,
    true
  );

  const sharedAncestorsHtml =
    coi.sharedAncestors.length > 0
      ? `<div class="sub-card">
          <div class="sub-card-title">Linebreeding &amp; Shared Ancestor Contributions</div>
          <table class="data-table compact">
            <thead>
              <tr>
                <th>Common Ancestor</th>
                <th>ID</th>
                <th>Sire Line</th>
                <th>Dam Line</th>
                <th>COI Contribution</th>
              </tr>
            </thead>
            <tbody>
              ${coi.sharedAncestors
                .slice(0, 8)
                .map(
                  (item) => `<tr>
                    <td><strong>${escapeHtml(item.ancestor.name)}</strong></td>
                    <td class="mono">${escapeHtml(item.ancestor.tattoo || '—')}</td>
                    <td class="mono">${item.sireAppearances}x</td>
                    <td class="mono">${item.damAppearances}x</td>
                    <td class="mono">${item.coiContributionPercent.toFixed(2)}%</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>`
      : '';

  return `<div class="binder-sheet">
    <div class="sheet-banner">
      <div>
        <div class="sheet-kicker">PEDIGREE SHEET &middot; ${generations}-GENERATION LINEAGE</div>
        <h3 class="sheet-title">${escapeHtml(subject.name)}${subject.tattoo ? ` <span class="mono muted">(${escapeHtml(subject.tattoo)})</span>` : ''}</h3>
      </div>
      <div class="sheet-meta-right">
        <div><strong>Wright COI:</strong> <span class="mono">${coi.coiPercent.toFixed(2)}%</span> (${escapeHtml(coi.risk.label)})</div>
        <div><strong>3-Gen Completeness:</strong> <span class="mono">${completeness.known3Gen}/${completeness.max3Gen} (${completeness.percent3Gen}%)</span></div>
      </div>
    </div>

    <div class="subject-strip">
      ${safePrimary ? `<img class="subject-thumb" src="${safePrimary}" alt="${escapeHtml(subject.name)}" />` : ''}
      <div class="subject-facts">
        <div><strong>Breed &amp; Variety:</strong> ${escapeHtml([subject.breed, subject.variety].filter(Boolean).join(' — ') || 'Not specified')}</div>
        <div><strong>Sex:</strong> ${escapeHtml(formatSexForSpecies(subject.sex, sp))}</div>
        <div><strong>DOB:</strong> ${escapeHtml(formatReadableDate(subject.birthDateIso))}</div>
        <div><strong>Weight:</strong> ${escapeHtml(formatWeight(subject.weightGrams, effectiveUnit))}</div>
        <div><strong>Reg #:</strong> <span class="mono">${escapeHtml(subject.registrationNumber || 'Unregistered')}</span></div>
        ${formatGrandChampionNumber(subject.grandChampionNumber) ? `<div><strong>Grand Champion:</strong> <span class="mono">${escapeHtml(formatGrandChampionNumber(subject.grandChampionNumber))}</span></div>` : ''}
        ${subject.legsCount > 0 ? `<div><strong>Legs:</strong> <span class="mono">${escapeHtml(formatLegCount(subject.legsCount))}</span></div>` : ''}
        ${subject.rufusLevel ? `<div><strong>Rufus Intensity:</strong> ${escapeHtml(subject.rufusLevel)}</div>` : ''}
        ${subjectGeno ? `<div><strong>Genotype:</strong> <code class="mono">${escapeHtml(subjectGeno)}</code></div>` : ''}
        ${subjectCarriers ? `<div><strong>Carrier Disclosures:</strong> ${escapeHtml(subjectCarriers)}</div>` : ''}
      </div>
    </div>

    <table class="ped-table ${compactMode ? 'ped-compact' : ''}">
      <thead><tr>${genHeaders.join('')}</tr></thead>
      <tbody>${rows.join('')}</tbody>
    </table>

    ${
      subjectGeno || anyAncestorGeno || subject.rufusLevel
        ? `<p class="small muted" style="margin-top:6px;">Notice: Color genetics, Rufus intensity &amp; genotype calculation is under development and incomplete (unverified).</p>`
        : ''
    }

    ${sharedAncestorsHtml}
  </div>`;
}

/** The printable document stylesheet, driven by the resolved palette. */
export function renderBinderDocumentStyles(palette: ResolvedBinderPalette): string {
  return `
  @page { size: letter portrait; margin: 12mm; }
  :root, html, body {
    color-scheme: light only;
    background: #ffffff;
    background-color: #ffffff;
    color: ${palette.ink};
    margin: 0;
    padding: 0;
  }
  body {
    font-family: Georgia, "Times New Roman", serif;
    font-size: 11.5px;
    line-height: 1.42;
    padding: 16px;
  }
  * { box-sizing: border-box; }
  .mono { font-family: "Courier New", Courier, monospace; font-variant-numeric: tabular-nums; }
  .muted { color: ${palette.mutedInk}; }
  .small { font-size: 10px; }

  .binder-page, .binder-sheet {
    background: #ffffff;
    background-color: #ffffff;
    page-break-after: always;
    break-after: page;
    padding-bottom: 10px;
  }
  .binder-sheet:last-child, .animal-dossier:last-child .binder-sheet:last-child {
    page-break-after: auto;
    break-after: auto;
  }

  /* Cover Page */
  .cover-page {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-height: 9.3in;
    border: 2px solid ${palette.border};
    padding: 24px 26px;
    background: #ffffff;
  }
  .cover-eyebrow {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 10.5px;
    letter-spacing: 0.14em;
    font-weight: bold;
    color: ${palette.accent};
    text-transform: uppercase;
    margin-bottom: 6px;
  }
  .cover-title {
    font-size: 30px;
    line-height: 1.15;
    margin: 0 0 8px 0;
    color: ${palette.primary};
    border-bottom: 2.5px solid ${palette.primary};
    padding-bottom: 10px;
  }
  .cover-subtitle {
    font-size: 12.5px;
    color: ${palette.mutedInk};
    margin: 10px 0 0 0;
    max-width: 660px;
  }
  .cover-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
    margin: 18px 0;
  }
  .info-box, .sub-card, .certification-box {
    background: #ffffff;
    background-color: #ffffff;
    border: 1px solid ${palette.hairline};
    border-top: 2.5px solid ${palette.primary};
    padding: 10px 12px;
    margin-bottom: 10px;
    break-inside: avoid;
  }
  .certification-box {
    border-top: 2.5px solid ${palette.accent};
    margin-top: 8px;
  }
  .box-title, .sub-card-title {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 11px;
    font-weight: bold;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: ${palette.primary};
    border-bottom: 1px solid ${palette.hairline};
    padding-bottom: 4px;
    margin-bottom: 8px;
  }
  .kv-list {
    margin: 0;
    padding: 0;
  }
  .kv-list > div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 3px 0;
    border-bottom: 1px dotted ${palette.hairline};
    font-size: 11px;
  }
  .kv-list > div:last-child { border-bottom: none; }
  .kv-list dt { font-weight: bold; color: ${palette.mutedInk}; min-width: 130px; }
  .kv-list dd { margin: 0; text-align: right; color: ${palette.ink}; }

  .cert-statement { font-size: 11.5px; margin: 4px 0 10px 0; font-style: italic; }
  .cert-contact { font-size: 11px; margin: 0 0 10px 0; color: ${palette.primary}; }
  .sig-grid {
    display: grid;
    grid-template-columns: 1.2fr 1.4fr 0.9fr;
    gap: 16px;
    margin-top: 18px;
  }
  .sig-buyer { margin-top: 22px; }
  .sig-field { display: flex; flex-direction: column; }
  .sig-line {
    border-bottom: 1px solid ${palette.ink};
    height: 22px;
    margin-bottom: 4px;
  }
  .sig-label {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 9.5px;
    color: ${palette.mutedInk};
  }
  .page-foot {
    display: flex;
    justify-content: space-between;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 9.5px;
    color: ${palette.mutedInk};
    border-top: 1px solid ${palette.hairline};
    padding-top: 6px;
    margin-top: 10px;
  }

  /* Sheet Headers & Layout */
  .sheet-banner {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 12px;
    border-bottom: 2px solid ${palette.primary};
    padding-bottom: 6px;
    margin-bottom: 10px;
  }
  .sheet-kicker {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 9.5px;
    letter-spacing: 0.1em;
    font-weight: bold;
    color: ${palette.accent};
    text-transform: uppercase;
  }
  .sheet-title {
    font-size: 19px;
    margin: 2px 0 0 0;
    color: ${palette.primary};
  }
  .sheet-meta-right {
    text-align: right;
    font-size: 10.5px;
    color: ${palette.mutedInk};
    white-space: nowrap;
  }
  .two-col-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }

  /* Subject Strip & Pedigree Table */
  .subject-strip {
    display: flex;
    align-items: center;
    gap: 12px;
    border: 1px solid ${palette.hairline};
    border-left: 3.5px solid ${palette.primary};
    background: #ffffff;
    padding: 8px 10px;
    margin-bottom: 10px;
  }
  .subject-thumb {
    width: 68px;
    height: 68px;
    object-fit: cover;
    border: 1px solid ${palette.hairline};
    border-radius: 4px;
    flex-shrink: 0;
  }
  .subject-facts {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
    font-size: 11px;
    flex: 1;
  }
  table.ped-table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    background: #ffffff;
    margin-bottom: 10px;
  }
  table.ped-table thead { display: table-header-group; }
  table.ped-table tr { break-inside: avoid; page-break-inside: avoid; }
  table.ped-table th {
    background: #ffffff;
    color: ${palette.primary};
    font-family: Arial, Helvetica, sans-serif;
    font-size: 10px;
    text-align: left;
    padding: 4px 6px;
    border: 1px solid ${palette.hairline};
    border-bottom: 2px solid ${palette.primary};
  }
  td.ped-cell {
    background: #ffffff;
    border: 1px solid ${palette.hairline};
    padding: 4px 6px;
    vertical-align: middle;
    font-size: 10px;
    line-height: 1.25;
    word-break: break-word;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  td.ped-sire { border-left: 3px solid ${palette.male}; }
  td.ped-dam { border-left: 3px solid ${palette.female}; }
  td.ped-empty { color: ${palette.mutedInk}; font-style: italic; }
  table.ped-compact td.ped-cell { padding: 2px 4px; font-size: 8.5px; line-height: 1.15; }
  .ped-name { font-weight: bold; color: ${palette.ink}; }
  .ped-meta { font-family: "Courier New", monospace; font-size: 9px; color: ${palette.mutedInk}; }
  .ped-reg { color: ${palette.accent}; }
  .ped-geno { font-family: "Courier New", monospace; font-size: 8.5px; color: ${palette.primary}; }
  .ped-carrier { font-family: Arial, Helvetica, sans-serif; font-size: 8.2px; font-weight: bold; color: ${palette.accent}; margin-top: 1.5px; line-height: 1.15; }

  /* Data Tables */
  table.data-table {
    width: 100%;
    border-collapse: collapse;
    background: #ffffff;
    font-size: 10.5px;
  }
  table.data-table.compact { font-size: 10px; }
  table.data-table thead { display: table-header-group; }
  table.data-table tr, table.data-table th, table.data-table td { break-inside: avoid; page-break-inside: avoid; }
  table.data-table th {
    background: #ffffff;
    color: ${palette.primary};
    font-family: Arial, Helvetica, sans-serif;
    font-size: 9.5px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    text-align: left;
    padding: 5px 6px;
    border-bottom: 1.5px solid ${palette.primary};
    border-top: 1px solid ${palette.hairline};
  }
  table.data-table td {
    background: #ffffff;
    padding: 5px 6px;
    border-bottom: 1px solid ${palette.hairline};
    vertical-align: top;
  }
  .reg-summary-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    font-size: 11px;
    padding-bottom: 6px;
    margin-bottom: 6px;
    border-bottom: 1px solid ${palette.hairline};
  }
  .prose-note {
    font-size: 11px;
    line-height: 1.5;
    padding: 4px 2px;
    white-space: normal;
    word-break: break-word;
  }
  .empty-msg {
    font-size: 10.5px;
    color: ${palette.mutedInk};
    font-style: italic;
    margin: 2px 0;
  }

  /* Photo Gallery Grid */
  .photo-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }
  .photo-card {
    margin: 0;
    border: 1px solid ${palette.hairline};
    background: #ffffff;
    padding: 6px;
    break-inside: avoid;
  }
  .photo-card img {
    width: 100%;
    height: 165px;
    object-fit: contain;
    background: #ffffff;
    border-bottom: 1px solid ${palette.hairline};
    margin-bottom: 5px;
  }
  .photo-label {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 9.5px;
    font-weight: bold;
    color: ${palette.primary};
    margin-bottom: 2px;
  }
  .photo-caption {
    font-size: 10.5px;
    color: ${palette.ink};
    word-break: break-word;
  }

  @media print {
    :root, html, body, .binder-page, .binder-sheet, .cover-page, .info-box, .sub-card, .certification-box, .subject-strip, table.ped-table, table.ped-table th, td.ped-cell, table.data-table, table.data-table th, table.data-table td, .photo-card, .photo-card img {
      color-scheme: light only !important;
      background: #ffffff !important;
      background-color: #ffffff !important;
      box-shadow: none !important;
    }
    ${
      palette.mode === 'ink_saver'
        ? `:root, html, body, * {
             color: #000000 !important;
             -webkit-print-color-adjust: economy !important;
             print-color-adjust: economy !important;
           }`
        : `* {
             -webkit-print-color-adjust: exact;
             print-color-adjust: exact;
           }`
    }
  }
`;
}
