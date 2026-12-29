/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Writes the economics ledger and processing logs as CSV and builds the youth-project report HTML.
 * PART 2 — FOR AI / DEVELOPERS: CSV/HTML output formatters.
 * Split unchanged out of `economicsLedger.ts`.
 */

import {
  escapeCsvCell,
  UTF8_BOM,
  escapeSafeHtml,
  formatCurrencyCents,
  formatReadableDate,
  formatWeight,
  getLedgerCategoryLabel,
  calculateDressOutPercent,
  normalizeCurrencyCode,
  resolveSpeciesWeightUnit,
  renderHtmlDocument,
  defaultHtmlMetaTags,
  LedgerEntry,
  ProcessingLog,
  WeightUnit,
  YouthProjectSummary,
  WorkspaceSettings,
  SpeciesProfile,
  todayDateIso,
} from './shared';

export function formatEconomicsLedgerCsv(
  entries: readonly LedgerEntry[],
  currencyCode = 'USD'
): string {
  const header = [
    'Species',
    'Date',
    'Type',
    'Category',
    'Title',
    'Vendor / Party',
    'Amount',
    'Has Receipt Photo',
    'Linked Animal ID',
    'Linked Breeding ID',
    'Linked Project ID',
    'Notes',
  ];

  const rows = [...entries]
    .sort((a, b) => (b.dateIso || '').localeCompare(a.dateIso || ''))
    .map((e) => [
      e.species,
      e.dateIso,
      e.entryType === 'income' ? 'Income' : 'Expense',
      getLedgerCategoryLabel(e.category),
      e.title,
      e.vendorOrParty,
      formatCurrencyCents(e.amountCents, currencyCode),
      e.receiptPhotoDataUrl || e.receiptPhotoThumbnailDataUrl ? 'Yes' : 'No',
      e.linkedAnimalId || '',
      e.linkedBreedingId || '',
      e.linkedProjectId || '',
      e.notes,
    ]);

  return (
    UTF8_BOM +
    [header, ...rows].map((row) => row.map((cell) => escapeCsvCell(cell)).join(',')).join('\r\n')
  );
}

export function formatProcessingLogsCsv(
  logs: readonly ProcessingLog[],
  weightUnit: WeightUnit = 'lbs_oz',
  currencyCode = 'USD'
): string {
  const header = [
    'Species',
    'Title / Batch',
    'Status',
    'Scheduled Date',
    'Harvest Date',
    'Animal Count',
    'Live Weight',
    'Dressed Weight',
    'Dress-Out %',
    'Pelts Saved',
    'Pelt Grade',
    'Pelt Notes',
    'Processing Cost',
    'Meat Value',
    'Pelt Value',
    'Notes',
  ];

  const rows = [...logs]
    .sort((a, b) =>
      (b.harvestDateIso || b.scheduledDateIso).localeCompare(
        a.harvestDateIso || a.scheduledDateIso
      )
    )
    .map((l) => {
      const pct =
        l.dressOutPercent ?? calculateDressOutPercent(l.liveWeightGrams, l.dressedWeightGrams);
      return [
        l.species,
        l.title,
        l.status,
        l.scheduledDateIso,
        l.harvestDateIso,
        l.animalCount,
        l.liveWeightGrams > 0 ? formatWeight(l.liveWeightGrams, weightUnit) : '',
        l.dressedWeightGrams > 0 ? formatWeight(l.dressedWeightGrams, weightUnit) : '',
        pct !== undefined ? `${pct.toFixed(1)}%` : '',
        l.peltCount,
        l.peltGrade || '',
        l.peltColorNotes,
        l.processingCostCents ? formatCurrencyCents(l.processingCostCents, currencyCode) : '',
        l.meatValueCents ? formatCurrencyCents(l.meatValueCents, currencyCode) : '',
        l.peltValueCents ? formatCurrencyCents(l.peltValueCents, currencyCode) : '',
        l.notes,
      ];
    });

  return (
    UTF8_BOM +
    [header, ...rows].map((row) => row.map((cell) => escapeCsvCell(cell)).join(',')).join('\r\n')
  );
}

export function generateYouthProjectReportHtml(params: {
  summary: YouthProjectSummary;
  settings: WorkspaceSettings;
  speciesProfile?: SpeciesProfile;
  generatedDateIso?: string;
}): string {
  const { summary, settings, speciesProfile } = params;
  const project = summary.project;
  const currency = normalizeCurrencyCode(settings.currencyCode, 'USD');
  const weightUnit = resolveSpeciesWeightUnit(speciesProfile, settings);
  const generatedDate = params.generatedDateIso || todayDateIso();

  const animalRows =
    summary.enrolledAnimals.length > 0
      ? summary.enrolledAnimals
          .map(
            (a) => `<tr>
              <td>${escapeSafeHtml(a.tattoo || '—')}</td>
              <td>${escapeSafeHtml(a.name)}</td>
              <td>${escapeSafeHtml([a.breed, a.variety].filter(Boolean).join(' · ') || '—')}</td>
              <td>${escapeSafeHtml(a.sex)}</td>
              <td>${escapeSafeHtml(a.status)}</td>
              <td class=\"num\">${escapeSafeHtml(formatWeight(a.weightGrams, weightUnit))}</td>
              <td class=\"num\">${escapeSafeHtml(
                a.purchaseCostCents ? formatCurrencyCents(a.purchaseCostCents, currency) : '—'
              )}</td>
              <td class=\"num\">${escapeSafeHtml(
                a.salePriceCents ? formatCurrencyCents(a.salePriceCents, currency) : '—'
              )}</td>
            </tr>`
          )
          .join('')
      : `<tr><td colspan=\"8\" class=\"empty\">No animals enrolled in this project book yet.</td></tr>`;

  const feedRows =
    (project.feedLogs ?? []).length > 0
      ? project.feedLogs
          .map(
            (fl) => `<tr>
              <td>${escapeSafeHtml(formatReadableDate(fl.dateIso))}</td>
              <td>${escapeSafeHtml(fl.feedType)}</td>
              <td class=\"num\">${escapeSafeHtml(`${fl.quantity} ${fl.unit}`)}</td>
              <td class=\"num\">${escapeSafeHtml(formatCurrencyCents(fl.costCents, currency))}</td>
              <td>${escapeSafeHtml(fl.notes || '—')}</td>
            </tr>`
          )
          .join('')
      : `<tr><td colspan=\"5\" class=\"empty\">No feed log entries recorded.</td></tr>`;

  const ledgerRows =
    summary.linkedLedgerEntries.length > 0
      ? summary.linkedLedgerEntries
          .map(
            (le) => `<tr>
              <td>${escapeSafeHtml(formatReadableDate(le.dateIso))}</td>
              <td>${escapeSafeHtml(le.entryType === 'income' ? 'Income' : 'Expense')}</td>
              <td>${escapeSafeHtml(getLedgerCategoryLabel(le.category))}</td>
              <td>${escapeSafeHtml(le.title)}</td>
              <td>${escapeSafeHtml(le.vendorOrParty || '—')}</td>
              <td class=\"num\">${escapeSafeHtml(formatCurrencyCents(le.amountCents, currency))}</td>
            </tr>`
          )
          .join('')
      : `<tr><td colspan=\"6\" class=\"empty\">No project-linked ledger transactions recorded.</td></tr>`;

  return renderHtmlDocument({
    title: `${escapeSafeHtml(project.organization)} Project Book — ${escapeSafeHtml(project.projectTitle)}`,
    styles: `
  @page { size: letter portrait; margin: 0.55in; }
  * { box-sizing: border-box; }
  body { font-family: Georgia, "Times New Roman", serif; color: #1f241f; background: #fff; margin: 0; padding: 20px; font-size: 12px; line-height: 1.45; }
  .sheet { max-width: 820px; margin: 0 auto; }
  .header { border-bottom: 2px solid #2b412e; padding-bottom: 10px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; }
  .org-badge { font-family: system-ui, sans-serif; font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #2b412e; }
  h1 { margin: 2px 0 4px; font-size: 20px; color: #1a211b; }
  .meta-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px 14px; background: #f6f7f5; border: 1px solid #d5dbd3; border-radius: 6px; padding: 10px 12px; margin-bottom: 14px; font-family: system-ui, sans-serif; font-size: 11px; }
  .meta-label { font-size: 9px; text-transform: uppercase; letter-spacing: 0.06em; color: #5b655c; font-weight: 700; }
  .meta-val { font-weight: 600; color: #1f241f; }
  .kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-bottom: 16px; font-family: system-ui, sans-serif; }
  .kpi { border: 1px solid #d5dbd3; border-radius: 6px; padding: 8px 10px; }
  .kpi-label { font-size: 9px; text-transform: uppercase; color: #5b655c; font-weight: 700; }
  .kpi-val { font-size: 14px; font-weight: 700; margin-top: 2px; font-variant-numeric: tabular-nums; }
  h2 { font-family: system-ui, sans-serif; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #2b412e; border-bottom: 1px solid #d5dbd3; padding-bottom: 4px; margin: 16px 0 8px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-family: system-ui, sans-serif; font-size: 11px; }
  th, td { border: 1px solid #d5dbd3; padding: 5px 7px; text-align: left; vertical-align: top; }
  th { background: #eef1ed; font-weight: 700; font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em; color: #364137; }
  td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
  td.empty { text-align: center; color: #6b726c; font-style: italic; padding: 10px; }
  .box { border: 1px solid #d5dbd3; border-radius: 6px; padding: 9px 11px; margin-bottom: 10px; background: #fcfdfc; white-space: pre-wrap; }
  .sigs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 22px; margin-top: 28px; font-family: system-ui, sans-serif; font-size: 10px; color: #4a534b; }
  .sig-line { border-top: 1px solid #364137; padding-top: 4px; margin-top: 26px; }
  @media print { body { padding: 0; } }
`,
    body: `
  <div class=\"sheet\">
    <div class=\"header\">
      <div>
        <div class=\"org-badge\">${escapeSafeHtml(project.organization)} Livestock Project Record Book</div>
        <h1>${escapeSafeHtml(project.projectTitle)}</h1>
        <div>${escapeSafeHtml(settings.workspaceName || 'Workspace')} · ${escapeSafeHtml(project.species)} Project (${escapeSafeHtml(project.projectYear)})</div>
      </div>
      <div style=\"text-align:right; font-family:system-ui,sans-serif; font-size:10px; color:#5b655c;\">
        <div>Status: <strong>${escapeSafeHtml(project.status)}</strong></div>
        <div>Printed: ${escapeSafeHtml(formatReadableDate(generatedDate))}</div>
      </div>
    </div>

    <div class=\"meta-grid\">
      <div><div class=\"meta-label\">Youth Member</div><div class=\"meta-val\">${escapeSafeHtml(project.memberName || '—')}</div></div>
      <div><div class=\"meta-label\">Club / FFA Chapter</div><div class=\"meta-val\">${escapeSafeHtml(project.clubOrChapter || '—')}</div></div>
      <div><div class=\"meta-label\">Leader / Advisor</div><div class=\"meta-val\">${escapeSafeHtml(project.leaderOrAdvisor || '—')}</div></div>
      <div><div class=\"meta-label\">Project Period</div><div class=\"meta-val\">${escapeSafeHtml(formatReadableDate(project.startDateIso))} – ${escapeSafeHtml(project.endDateIso ? formatReadableDate(project.endDateIso) : 'Present')}</div></div>
      <div><div class=\"meta-label\">Starting Inventory</div><div class=\"meta-val\">${escapeSafeHtml(formatCurrencyCents(project.startingInventoryValueCents, currency))}</div></div>
      <div><div class=\"meta-label\">Ending Inventory</div><div class=\"meta-val\">${escapeSafeHtml(formatCurrencyCents(project.endingInventoryValueCents, currency))}</div></div>
    </div>

    <div class=\"kpis\">
      <div class=\"kpi\"><div class=\"kpi-label\">Total Income</div><div class=\"kpi-val\">${escapeSafeHtml(formatCurrencyCents(summary.totalIncomeCents, currency))}</div></div>
      <div class=\"kpi\"><div class=\"kpi-label\">Feed &amp; Expenses</div><div class=\"kpi-val\">${escapeSafeHtml(formatCurrencyCents(summary.totalExpenseCents, currency))}</div></div>
      <div class=\"kpi\"><div class=\"kpi-label\">Inventory Change</div><div class=\"kpi-val\">${escapeSafeHtml(formatCurrencyCents(summary.inventoryDeltaCents, currency))}</div></div>
      <div class=\"kpi\"><div class=\"kpi-label\">Net Project Return</div><div class=\"kpi-val\">${escapeSafeHtml(formatCurrencyCents(summary.netProjectProfitCents, currency))}</div></div>
    </div>

    <h2>1. Enrolled Project Livestock (${summary.enrolledAnimals.length})</h2>
    <table>
      <thead>
        <tr>
          <th>ID</th><th>Name</th><th>Breed &amp; Variety</th><th>Sex</th><th>Status</th>
          <th class=\"num\">Weight</th><th class=\"num\">Purchase Cost</th><th class=\"num\">Sale Price</th>
        </tr>
      </thead>
      <tbody>${animalRows}</tbody>
    </table>

    <h2>2. Project Feed Record Log (${summary.feedLogCount} entries · ${escapeSafeHtml(String(summary.totalFeedQuantity))} total units · ${escapeSafeHtml(formatCurrencyCents(summary.totalFeedLogCostCents, currency))})</h2>
    <table>
      <thead>
        <tr><th>Date</th><th>Feed / Ration</th><th class=\"num\">Quantity</th><th class=\"num\">Cost</th><th>Notes</th></tr>
      </thead>
      <tbody>${feedRows}</tbody>
    </table>

    <h2>3. Project Income &amp; Expense Ledger (${summary.linkedLedgerEntries.length})</h2>
    <table>
      <thead>
        <tr><th>Date</th><th>Type</th><th>Category</th><th>Description</th><th>Vendor / Buyer</th><th class=\"num\">Amount</th></tr>
      </thead>
      <tbody>${ledgerRows}</tbody>
    </table>

    <h2>4. Goals, Skills Gained &amp; Fair / Showmanship Notes</h2>
    <div class=\"box\"><strong>Project Goals &amp; Reflection:</strong>\\n${escapeSafeHtml(project.goalsAndReflection || 'Not recorded')}</div>
    <div class=\"box\"><strong>Fairs, Showmanship &amp; Community Service:</strong>\\n${escapeSafeHtml(project.showAndCommunityNotes || 'Not recorded')}</div>
    ${project.notes ? `<div class=\"box\"><strong>Additional Notes:</strong>\\n${escapeSafeHtml(project.notes)}</div>` : ''}

    <div class=\"sigs\">
      <div class=\"sig-line\">Member Signature &amp; Date</div>
      <div class=\"sig-line\">Parent / Guardian Signature &amp; Date</div>
      <div class=\"sig-line\">Leader / FFA Advisor Signature &amp; Date</div>
    </div>
  </div>
`,
    metaTags: defaultHtmlMetaTags({ viewport: '1', colorScheme: false }),
    charset: 'utf-8',
  });
}
