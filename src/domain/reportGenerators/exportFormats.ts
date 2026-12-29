/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The CSV and printable-HTML forms of a report, split off from the code that decides what goes in one.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Verbatim move out of `src/domain/reportGenerators.ts`; `reportGenerators.ts` re-exports these
 * three functions, so `exportReportToCsv`, `buildReportFileName` and `buildPrintableReportHtml`
 * keep their names, signatures and import path.
 *
 * The paper rules (`color-scheme: light only`, white background, economy print colours) are not
 * cosmetic: they match the pedigree and cage-card prints, so keep them when editing the styles.
 */

import { escapeSafeHtml, slugifySegment } from '@engine/primitives/sanitization';
import { escapeCsvCell, UTF8_BOM } from '../csvExport';
import { formatReadableDate, todayDateIso, WorkspaceSettings } from '../models';
import { defaultHtmlMetaTags, renderHtmlDocument } from '@engine/render/htmlDocument';
import type { GeneratedReport } from './reportTypes';

const escapeHtml = escapeSafeHtml;

export function exportReportToCsv(report: GeneratedReport): string {
  const headerLine = report.columns.map((c) => escapeCsvCell(c.label)).join(',');
  const rowLines = report.rows.map((row) =>
    report.columns.map((c) => escapeCsvCell(row.cells[c.key] ?? '')).join(',')
  );
  return `${UTF8_BOM}${[headerLine, ...rowLines].join('\r\n')}`;
}

/**
 * Builds a clean, dated export filename for a generated report CSV or HTML print file.
 */
export function buildReportFileName(
  report: GeneratedReport,
  ext: 'csv' | 'htm',
  workspaceName?: string
): string {
  const trimmed = (workspaceName || '').trim();
  const isDefault = !trimmed || trimmed.toLowerCase() === 'my workspace';
  const workspaceSlug = isDefault ? 'pedigree' : slugifySegment(trimmed, 'pedigree');
  const spSlug = slugifySegment(report.speciesName, 'species');
  const repSlug = slugifySegment(report.reportId, 'report');
  const stamp = report.generatedAtDateIso || todayDateIso();
  return `${workspaceSlug}-${spSlug}-${repSlug}-${stamp}.${ext}`;
}

/**
 * Builds a clean, standalone printable `.HTM` document for `PrintPreviewModal` and PDF export.
 * Enforces white paper print rules (`color-scheme: light only`, `#ffffff` background) matching
 * the app's pedigree & cage-card print standards.
 */
export function buildPrintableReportHtml(
  report: GeneratedReport,
  settings: Pick<WorkspaceSettings, 'workspaceName' | 'breederName'>
): string {
  const workspaceTitle = (settings.workspaceName || '').trim() || 'Pedigree';
  const breeder = (settings.breederName || '').trim();

  const summaryHtml =
    report.summaryMetrics.length > 0
      ? `<div class="metrics">
          ${report.summaryMetrics
            .map(
              (m) => `<div class="metric">
                <div class="metric-label">${escapeHtml(m.label)}</div>
                <div class="metric-val">${escapeHtml(m.value)}</div>
              </div>`
            )
            .join('')}
        </div>`
      : '';

  const tableHtml =
    report.rows.length > 0
      ? `<table>
          <thead>
            <tr>
              ${report.columns
                .map(
                  (col) =>
                    `<th class="${col.align === 'right' ? 'num' : ''}">${escapeHtml(col.label)}</th>`
                )
                .join('')}
            </tr>
          </thead>
          <tbody>
            ${report.rows
              .map(
                (row) => `<tr class="tone-${escapeHtml(row.highlightTone || 'normal')}">
                  ${report.columns
                    .map(
                      (col) =>
                        `<td class="${col.align === 'right' ? 'num' : ''}">${escapeHtml(
                          row.cells[col.key] ?? ''
                        )}</td>`
                    )
                    .join('')}
                </tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : `<div class="empty">${escapeHtml(report.emptyMessage)}</div>`;

  return renderHtmlDocument({
    title: `${escapeHtml(report.speciesName)} — ${escapeHtml(report.title)}`,
    styles: `
  @page { size: landscape; margin: 10mm; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #1e241e; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 16px; font-size: 12px; }
  .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #2d5a3d; padding-bottom: 8px; margin-bottom: 12px; gap: 16px; break-inside: avoid; page-break-inside: avoid; }
  .title { font-family: Georgia, "Times New Roman", serif; font-size: 20px; font-weight: bold; color: #1e3f2a; margin: 0 0 2px; }
  .sub { font-size: 11px; color: #4a534a; }
  .meta-right { text-align: right; font-size: 11px; color: #4a534a; }
  .metrics { display: flex; flex-wrap: wrap; gap: 10px 24px; padding: 8px 12px; border: 1px solid #d5d0c5; border-radius: 6px; margin-bottom: 12px; background: #faf9f6; break-inside: avoid; page-break-inside: avoid; }
  .metric-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em; color: #5b635b; }
  .metric-val { font-size: 14px; font-weight: 700; font-variant-numeric: tabular-nums; color: #1e241e; }
  table { width: 100%; border-collapse: collapse; background: #ffffff; }
  thead { display: table-header-group; }
  tr, th, td { break-inside: avoid; page-break-inside: avoid; }
  th { background: #f4f2ec; color: #1e3f2a; font-size: 11px; font-weight: 700; text-align: left; padding: 6px 8px; border: 1px solid #c9c3b6; border-bottom: 2px solid #2d5a3d; }
  td { padding: 5px 8px; border: 1px solid #d9d4c8; font-size: 11px; vertical-align: top; }
  tbody tr:nth-child(even) { background: #fbfaf7; }
  th.num, td.num { text-align: right; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; white-space: nowrap; }
  tr.tone-warning td:first-child { border-left: 3px solid #b86b2b; }
  tr.tone-danger td:first-child { border-left: 3px solid #9f2d2d; }
  tr.tone-success td:first-child { border-left: 3px solid #2d5a3d; }
  .empty { padding: 20px; border: 1px dashed #c9c3b6; border-radius: 6px; text-align: center; color: #5b635b; }
  @media print {
    :root, html, body, .metrics, table, th, td, tbody tr {
      color-scheme: light only !important;
      background: #ffffff !important;
      color: #000000 !important;
    }
    * { -webkit-print-color-adjust: economy !important; print-color-adjust: economy !important; }
  }
`,
    body: `
  <div class="header">
    <div>
      <div class="title">${escapeHtml(report.title)}</div>
      <div class="sub">${escapeHtml(workspaceTitle)}${breeder ? ` &middot; Breeder: ${escapeHtml(breeder)}` : ''} &middot; ${escapeHtml(report.speciesName)} Only &middot; ${escapeHtml(report.category)} &middot; Sex &amp; Age: ${escapeHtml(report.audienceFilter)}${report.scopeNote ? ` &middot; ${escapeHtml(report.scopeNote)}` : ''}</div>
    </div>
    <div class="meta-right">
      <div>Category: ${escapeHtml(report.category)}</div>
      <div>Generated: ${escapeHtml(formatReadableDate(report.generatedAtDateIso))} &middot; Rows: ${report.rows.length}</div>
    </div>
  </div>
  ${summaryHtml}
  ${tableHtml}
`,
    metaTags: defaultHtmlMetaTags(),
  });
}
