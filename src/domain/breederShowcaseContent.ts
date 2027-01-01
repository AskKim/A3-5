/**
 * PART 1 — FOR HUMANS: HTML builders for the breeder showcase.
 * PART 2 — FOR AI / DEVELOPERS: HTML builders for the breeder showcase.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { escapeSafeHtml } from './inputSanitization';
import { formatReadableDate } from './models';
import { SHOWCASE_BREAKPOINT_PX } from './styleTokens';

interface BreederShowcaseTheme {
  accentHex: string;
  borderHex: string;
  cellBorderHex: string;
  damHex: string;
  inkHex: string;
  mutedInkHex: string;
  primaryHex: string;
  sireHex: string;
}

export function buildBreederShowcaseStyles(theme: BreederShowcaseTheme): string {
  return `
  :root, html, body { color-scheme: light only; background: #ffffff; color: ${theme.inkHex}; margin: 0; padding: 0; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Georgia, serif; padding: 18px; line-height: 1.45; }
  .shell { max-width: 1120px; margin: 0 auto; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; border: 2px solid ${theme.borderHex}; border-radius: 14px; padding: 18px 20px; background: #ffffff; margin-bottom: 16px; }
  .brand-row { display: flex; align-items: center; gap: 14px; min-width: 0; flex: 1; }
  .workspace-logo { max-height: 56px; max-width: 140px; object-fit: contain; border-radius: 8px; border: 1px solid ${theme.cellBorderHex}; padding: 3px; background: #ffffff; flex-shrink: 0; }
  .title-block h1 { margin: 0; font-size: 24px; line-height: 1.15; color: ${theme.primaryHex}; }
  .tagline { margin: 4px 0 0 0; font-size: 13.5px; color: ${theme.mutedInkHex}; }
  .stats-line { margin-top: 6px; font-size: 12px; color: ${theme.mutedInkHex}; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .contact-bar { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
  .contact-chip { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 999px; border: 1px solid ${theme.cellBorderHex}; font-size: 12px; color: ${theme.inkHex}; text-decoration: none; background: #ffffff; }
  .contact-chip.link { border-color: ${theme.primaryHex}; color: ${theme.primaryHex}; font-weight: 600; }
  .contact-chip.link:hover { opacity: 0.82; }
  .header-right { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
  .qr-wrap { border: 1px solid ${theme.cellBorderHex}; border-radius: 8px; padding: 4px; text-align: center; background: #ffffff; }
  .qr-svg { display: block; width: 68px; height: 68px; }
  .qr-label { font-size: 9px; font-family: ui-monospace, monospace; text-transform: uppercase; color: ${theme.mutedInkHex}; margin-top: 2px; }
  .toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 16px; padding: 12px 14px; border: 1px solid ${theme.cellBorderHex}; border-radius: 12px; background: #fafaf8; }
  .toolbar-inputs { display: flex; flex-wrap: wrap; gap: 8px; flex: 1; min-width: 240px; }
  .toolbar-inputs input, .toolbar-inputs select { min-height: 38px; padding: 6px 10px; border-radius: 8px; border: 1px solid ${theme.cellBorderHex}; background: #ffffff; color: ${theme.inkHex}; font-size: 13px; }
  .toolbar-inputs input { flex: 1; min-width: 190px; }
  .toolbar-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .count-label { font-size: 12px; font-family: ui-monospace, monospace; color: ${theme.mutedInkHex}; margin-right: 4px; }
  .view-btn { min-height: 36px; padding: 6px 12px; border-radius: 8px; border: 1px solid ${theme.cellBorderHex}; background: #ffffff; color: ${theme.inkHex}; font-size: 12px; font-weight: 600; cursor: pointer; }
  .view-btn.active { background: ${theme.primaryHex}; color: #ffffff; border-color: ${theme.primaryHex}; }
  .cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 16px; }
  .showcase-card { border: 1.5px solid ${theme.cellBorderHex}; border-radius: 14px; overflow: hidden; background: #ffffff; display: flex; flex-direction: column; break-inside: avoid; }
  .photo-wrap { position: relative; width: 100%; height: 215px; background: #f4f4f1; border-bottom: 1px solid ${theme.cellBorderHex}; overflow: hidden; display: flex; align-items: center; justify-content: center; }
  .animal-photo { width: 100%; height: 100%; object-fit: cover; display: block; }
  .photo-wrap.placeholder span { font-size: 46px; font-weight: 700; color: ${theme.primaryHex}; opacity: 0.4; }
  .card-body { padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; flex: 1; }
  .card-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
  .card-titles { min-width: 0; }
  .eyebrow { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: ${theme.mutedInkHex}; font-weight: 600; }
  .animal-name { margin: 2px 0; font-size: 19px; line-height: 1.2; color: ${theme.primaryHex}; }
  .breed-line { font-size: 12.5px; color: ${theme.mutedInkHex}; }
  .price-col { text-align: right; flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
  .price-tag { font-size: 17px; font-weight: 700; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: ${theme.primaryHex}; white-space: nowrap; }
  .badges-row { display: flex; flex-wrap: wrap; gap: 5px; }
  .badge { font-size: 11px; padding: 2px 8px; border-radius: 999px; border: 1px solid ${theme.cellBorderHex}; background: #ffffff; color: ${theme.inkHex}; font-weight: 600; }
  .badge.male { border-color: ${theme.sireHex}; color: ${theme.sireHex}; }
  .badge.female { border-color: ${theme.damHex}; color: ${theme.damHex}; }
  .badge.avail { border-color: ${theme.primaryHex}; color: ${theme.primaryHex}; }
  .badge.hold, .badge.reserved { border-color: ${theme.accentHex}; color: ${theme.accentHex}; }
  .alert-hold { padding: 7px 10px; border-radius: 8px; border: 1px solid ${theme.accentHex}; background: #fff9f5; font-size: 11.5px; color: ${theme.inkHex}; }
  .sale-notes { margin: 0; font-size: 13px; color: ${theme.inkHex}; }
  .extra-meta { display: flex; flex-direction: column; gap: 3px; font-size: 12px; color: ${theme.inkHex}; }
  .meta-line code { font-family: ui-monospace, Menlo, monospace; font-size: 11px; background: #f4f4f1; padding: 1px 4px; border-radius: 4px; }
  .pedigree-box { border: 1px solid ${theme.cellBorderHex}; border-radius: 10px; padding: 9px 10px; background: #fafaf8; }
  .ped-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.04em; color: ${theme.mutedInkHex}; font-weight: 700; margin-bottom: 6px; }
  .ped-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .ped-branch { border-left: 3px solid ${theme.cellBorderHex}; padding-left: 7px; font-size: 11.5px; }
  .ped-branch.sire { border-left-color: ${theme.sireHex}; }
  .ped-branch.dam { border-left-color: ${theme.damHex}; }
  .ped-role { font-size: 9.5px; text-transform: uppercase; color: ${theme.mutedInkHex}; font-weight: 700; }
  .ped-name { font-weight: 600; color: ${theme.inkHex}; word-break: break-word; }
  .ped-gp { font-size: 10px; color: ${theme.mutedInkHex}; margin-top: 2px; line-height: 1.3; }
  .card-actions { margin-top: auto; padding-top: 4px; }
  .inquire-btn { display: inline-block; width: 100%; text-align: center; padding: 9px 12px; border-radius: 9px; background: ${theme.primaryHex}; color: #ffffff; text-decoration: none; font-size: 12.5px; font-weight: 600; }
  .inquire-btn:hover { opacity: 0.92; }
  .sheet-section { margin-top: 16px; overflow-x: auto; }
  .sheet-heading { font-size: 16px; color: ${theme.primaryHex}; margin: 0 0 8px 0; }
  .stock-table { width: 100%; border-collapse: collapse; font-size: 12px; background: #ffffff; }
  .stock-table th, .stock-table td { border: 1px solid ${theme.cellBorderHex}; padding: 7px 9px; text-align: left; vertical-align: top; }
  .stock-table th { background: #f4f4f1; color: ${theme.primaryHex}; font-size: 11px; text-transform: uppercase; letter-spacing: 0.03em; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .muted { color: ${theme.mutedInkHex}; font-size: 11px; }
  .empty-state { border: 1.5px dashed ${theme.cellBorderHex}; border-radius: 14px; padding: 28px 20px; text-align: center; color: ${theme.mutedInkHex}; }
  .empty-state h2, .empty-state h3 { margin: 0 0 8px 0; color: ${theme.primaryHex}; }
  .hidden-screen { display: none; }
  .hidden-all { display: none; }
  .footer { margin-top: 22px; padding-top: 12px; border-top: 1px solid ${theme.cellBorderHex}; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; font-size: 11px; color: ${theme.mutedInkHex}; }
  @media (max-width: ${SHOWCASE_BREAKPOINT_PX}px) {
    body { padding: 12px; }
    .cards-grid { grid-template-columns: 1fr; }
    .ped-grid { grid-template-columns: 1fr; }
  }
  @media print {
    body { padding: 0; }
    .no-print, .card-actions { display: none !important; }
    .cards-grid { grid-template-columns: 1fr 1fr; gap: 10px; }
    .sheet-print-block { display: block !important; page-break-before: always; }
    .header { border-width: 1px; margin-bottom: 10px; }
  }
`;
}

interface BreederShowcaseFilterBarParams {
  layoutMode: 'showcase_and_sheet' | 'stock_sheet_only';
  animalCount: number;
  speciesNames: string[];
  sexesPresent: string[];
}

export function buildBreederShowcaseFilterBarHtml({
  layoutMode,
  animalCount,
  speciesNames,
  sexesPresent,
}: BreederShowcaseFilterBarParams): string {
  return layoutMode === 'showcase_and_sheet' && animalCount > 0
      ? `<section class="toolbar no-print" aria-label="Filter available livestock">
          <div class="toolbar-inputs">
            <input id="showcase-search" type="search" placeholder="Search name, breed, variety, sire/dam..." aria-label="Search available livestock" />
            ${
              speciesNames.length > 1
                ? `<select id="showcase-species" aria-label="Filter by species">
                    <option value="">All Species (${animalCount})</option>
                    ${speciesNames.map((sp) => `<option value="${escapeSafeHtml(sp.toLowerCase())}">${escapeSafeHtml(sp)}</option>`).join('')}
                  </select>`
                : ''
            }
            ${
              sexesPresent.length > 1
                ? `<select id="showcase-sex" aria-label="Filter by sex">
                    <option value="">All Sexes</option>
                    <option value="male">Males / Bucks / Rams</option>
                    <option value="female">Females / Does / Ewes</option>
                  </select>`
                : ''
            }
          </div>
          <div class="toolbar-actions">
            <span id="showcase-count" class="count-label">Showing ${animalCount} of ${animalCount}</span>
            <button type="button" class="view-btn active" id="btn-view-cards" aria-pressed="true">Catalog Cards</button>
            <button type="button" class="view-btn" id="btn-view-sheet" aria-pressed="false">Stock Sheet</button>
          </div>
        </section>`
      : '';;
}

interface BreederShowcaseCardEntry {
  animal: { name: string; tattoo?: string; species: string; sex: string };
  sexLabel: string;
  breedVariety: string;
  priceText: string;
  weightText: string;
  dobText: string;
  photoUrl: string;
  reservation: { label: string; kind: 'hold' | 'reserved' } | null;
  withdrawal: { isActive: boolean; clearDateIso: string; countdownLabel: string } | undefined;
  sireLine: string;
  damLine: string;
  pgsLine: string;
  pgdLine: string;
  mgsLine: string;
  mgdLine: string;
  coiText: string;
  completenessText: string;
  honors: string[];
  woolLine: string;
  genotypeText: string;
  carrierLine: string;
  saleNotesText: string;
  inquiryHref: string;
  searchBlob: string;
}

export function buildBreederShowcaseCardsHtml(
  entries: BreederShowcaseCardEntry[],
  options: { includePedigreeSummary: boolean; watermark?: string }
): string {
  const { includePedigreeSummary, watermark } = options;
  return entries
    .map((entry) => {
      const a = entry.animal;
      const initialLetter = escapeSafeHtml((a.name || '?').trim().charAt(0).toUpperCase() || '?');
      const statusBadge = entry.reservation
        ? `<span class="badge ${entry.reservation.kind === 'reserved' ? 'reserved' : 'hold'}">${escapeSafeHtml(entry.reservation.label)}</span>`
        : '<span class="badge avail">Available</span>';
      const sexClass = a.sex === 'Male' ? 'male' : a.sex === 'Female' ? 'female' : 'neutral';

      const mediaHtml = entry.photoUrl
        ? `<div class="photo-wrap"><img class="animal-photo" src="${entry.photoUrl}" alt="${escapeSafeHtml(a.name)}" loading="lazy" />${watermark || ''}</div>`
        : `<div class="photo-wrap placeholder" aria-hidden="true"><span>${initialLetter}</span></div>`;

      const pedigreeHtml = includePedigreeSummary
        ? `<div class="pedigree-box">
            <div class="ped-head">
              <span>Lineage Summary</span>
              <span class="mono">COI ${escapeSafeHtml(entry.coiText)} &middot; ${escapeSafeHtml(entry.completenessText)}</span>
            </div>
            <div class="ped-grid">
              <div class="ped-branch sire">
                <div class="ped-role">Sire</div>
                <div class="ped-name">${escapeSafeHtml(entry.sireLine)}</div>
                ${
                  entry.pgsLine !== 'Unknown' || entry.pgdLine !== 'Unknown'
                    ? `<div class="ped-gp">PGS: ${escapeSafeHtml(entry.pgsLine)}<br/>PGD: ${escapeSafeHtml(entry.pgdLine)}</div>`
                    : ''
                }
              </div>
              <div class="ped-branch dam">
                <div class="ped-role">Dam</div>
                <div class="ped-name">${escapeSafeHtml(entry.damLine)}</div>
                ${
                  entry.mgsLine !== 'Unknown' || entry.mgdLine !== 'Unknown'
                    ? `<div class="ped-gp">MGS: ${escapeSafeHtml(entry.mgsLine)}<br/>MGD: ${escapeSafeHtml(entry.mgdLine)}</div>`
                    : ''
                }
              </div>
            </div>
          </div>`
        : '';

      const withdrawalHtml = entry.withdrawal?.isActive
        ? `<div class="alert-hold"><strong>Medication Withdrawal Hold:</strong> Clears ${escapeSafeHtml(formatReadableDate(entry.withdrawal.clearDateIso))} (${escapeSafeHtml(entry.withdrawal.countdownLabel)})</div>`
        : '';

      const disclosuresHtml = [
        entry.honors.length > 0
          ? `<div class="meta-line"><strong>Show &amp; Registry:</strong> ${escapeSafeHtml(entry.honors.join(' · '))}</div>`
          : '',
        entry.woolLine
          ? `<div class="meta-line"><strong>Wool / Fiber:</strong> ${escapeSafeHtml(entry.woolLine)}</div>`
          : '',
        entry.genotypeText
          ? `<div class="meta-line"><strong>Genotype:</strong> <code>${escapeSafeHtml(entry.genotypeText)}</code></div>`
          : '',
        entry.carrierLine
          ? `<div class="meta-line"><strong>Disclosures:</strong> ${escapeSafeHtml(entry.carrierLine)}</div>`
          : '',
      ]
        .filter(Boolean)
        .join('');

      return `<article class="showcase-card" data-species="${escapeSafeHtml(a.species.toLowerCase())}" data-sex="${escapeSafeHtml(a.sex.toLowerCase())}" data-search="${escapeSafeHtml(entry.searchBlob)}">
        ${mediaHtml}
        <div class="card-body">
          <div class="card-top">
            <div class="card-titles">
              <div class="eyebrow">${escapeSafeHtml(a.species)}${a.tattoo ? ` &middot; <span class="mono">#${escapeSafeHtml(a.tattoo)}</span>` : ''}</div>
              <h2 class="animal-name">${escapeSafeHtml(a.name)}</h2>
              <div class="breed-line">${escapeSafeHtml(entry.breedVariety || 'Purebred / Stock')}</div>
            </div>
            <div class="price-col">
              <div class="price-tag">${escapeSafeHtml(entry.priceText)}</div>
              ${statusBadge}
            </div>
          </div>
          <div class="badges-row">
            <span class="badge ${sexClass}">${escapeSafeHtml(entry.sexLabel)}</span>
            ${entry.dobText ? `<span class="badge">DOB ${escapeSafeHtml(entry.dobText)}</span>` : ''}
            ${entry.weightText ? `<span class="badge">Wt ${escapeSafeHtml(entry.weightText)}</span>` : ''}
          </div>
          ${withdrawalHtml}
          ${entry.saleNotesText ? `<p class="sale-notes">${escapeSafeHtml(entry.saleNotesText).replace(/\r?\n/g, '<br/>')}</p>` : ''}
          ${disclosuresHtml ? `<div class="extra-meta">${disclosuresHtml}</div>` : ''}
          ${pedigreeHtml}
          ${
            entry.inquiryHref
              ? `<div class="card-actions"><a class="inquire-btn" href="${escapeSafeHtml(entry.inquiryHref)}">Inquire About ${escapeSafeHtml(a.name)}</a></div>`
              : ''
          }
        </div>
      </article>`;
    })
    .join('\n');
}

interface BreederShowcaseStockRowEntry {
  animal: { name: string; tattoo?: string; species: string; sex: string };
  sexLabel: string;
  breedVariety: string;
  dobText: string;
  weightText: string;
  sireLine: string;
  damLine: string;
  coiText: string;
  priceText: string;
  reservation: { label: string; kind: 'hold' | 'reserved' } | null;
  withdrawal: { isActive: boolean; clearDateIso: string } | undefined;
  searchBlob: string;
}

export function buildBreederShowcaseStockSheetRowsHtml(
  entries: BreederShowcaseStockRowEntry[]
): string {
  return entries
    .map((entry) => {
      const a = entry.animal;
      return `<tr class="sheet-row" data-species="${escapeSafeHtml(a.species.toLowerCase())}" data-sex="${escapeSafeHtml(a.sex.toLowerCase())}" data-search="${escapeSafeHtml(entry.searchBlob)}">
        <td><strong>${escapeSafeHtml(a.name)}</strong>${a.tattoo ? `<br/><span class="mono muted">#${escapeSafeHtml(a.tattoo)}</span>` : ''}</td>
        <td>${escapeSafeHtml(a.species)}${entry.breedVariety ? `<br/><span class="muted">${escapeSafeHtml(entry.breedVariety)}</span>` : ''}</td>
        <td>${escapeSafeHtml(entry.sexLabel)}</td>
        <td class="mono">${escapeSafeHtml(entry.dobText || '—')}${entry.weightText ? `<br/><span class="muted">${escapeSafeHtml(entry.weightText)}</span>` : ''}</td>
        <td><span class="muted">S:</span> ${escapeSafeHtml(entry.sireLine)}<br/><span class="muted">D:</span> ${escapeSafeHtml(entry.damLine)}</td>
        <td class="mono">${escapeSafeHtml(entry.coiText)}</td>
        <td class="mono"><strong>${escapeSafeHtml(entry.priceText)}</strong></td>
        <td>${escapeSafeHtml(entry.reservation ? entry.reservation.label : 'Available')}${entry.withdrawal?.isActive ? `<br/><span class="muted">Hold until ${escapeSafeHtml(formatReadableDate(entry.withdrawal.clearDateIso))}</span>` : ''}</td>
      </tr>`;
    })
    .join('\n');
}

export interface BreederShowcaseBodyHtmlParams {
  animalCount: number;
  anyGenotypeShown: boolean;
  breederDisplay: string;
  contactChips: string[];
  filterBarHtml: string;
  mainContentHtml: string;
  pageTitle: string;
  progressiveScriptHtml: string;
  qrSvg: string;
  qrUrl: string;
  safeLogo: string;
  speciesNames: string[];
  tagline: string;
  todayIso: string;
  workspaceTitle: string;
}

export function buildBreederShowcaseBodyHtml({
  animalCount,
  anyGenotypeShown,
  breederDisplay,
  contactChips,
  filterBarHtml,
  mainContentHtml,
  pageTitle,
  progressiveScriptHtml,
  qrSvg,
  qrUrl,
  safeLogo,
  speciesNames,
  tagline,
  todayIso,
  workspaceTitle,
}: BreederShowcaseBodyHtmlParams): string {
  return `
  <main class="shell">
    <header class="header">
      <div class="brand-row">
        ${safeLogo ? `<img class="workspace-logo" src="${safeLogo}" alt="${escapeSafeHtml(workspaceTitle)} logo" />` : ''}
        <div class="title-block">
          <h1>${escapeSafeHtml(pageTitle)}</h1>
          ${tagline ? `<p class="tagline">${escapeSafeHtml(tagline)}</p>` : ''}
          <div class="stats-line">
            ${animalCount} animal${animalCount === 1 ? '' : 's'} listed${speciesNames.length > 0 ? ` &middot; ${escapeSafeHtml(speciesNames.join(', '))}` : ''} &middot; Updated ${escapeSafeHtml(formatReadableDate(todayIso))}
          </div>
          ${contactChips.length > 0 ? `<div class="contact-bar">${contactChips.join('')}</div>` : ''}
        </div>
      </div>
      ${
        qrSvg
          ? `<div class="header-right"><div class="qr-wrap" data-qr-url="${escapeSafeHtml(qrUrl)}">${qrSvg}<div class="qr-label">Details</div></div></div>`
          : ''
      }
    </header>

    ${filterBarHtml}
    ${mainContentHtml}

    <footer class="footer">
      <span><strong>${escapeSafeHtml(workspaceTitle)}</strong>${breederDisplay ? ` &middot; ${escapeSafeHtml(breederDisplay)}` : ''}</span>
      <span>${anyGenotypeShown ? 'Color genetics/genotype notes are unverified &middot; ' : ''}Zero-server static breeder showcase</span>
    </footer>
  </main>
  ${progressiveScriptHtml}
`;
}
