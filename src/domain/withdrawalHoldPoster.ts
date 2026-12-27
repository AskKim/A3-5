/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds a large-print, black-and-white barn poster of every animal under an
 * active medication withdrawal hold. Each row names the animal, tattoo, cage, medication and the
 * bold CLEAR ON date. A hold with no clear date is never dropped: it prints CLEAR DATE MISSING —
 * HOLD in bold at the top. When there are no holds the poster says so plainly.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure string builder (`withdrawalHoldPoster.ts`), no DOM. Letter landscape, Helvetica, black ink on
 * white, in the same family as `taskListPrint.ts` and `stockSheetPrint.ts`. Active means the clear
 * date is today or later (UTC pure-date math through `Date.UTC` helpers), so a hold stays on the
 * safety board through its CLEAR ON date. Missing clear dates are pinned first, then soonest clear
 * date first. One row per animal; multiple active logs combine their medication names and use the
 * latest clear date, or the missing-date warning if any active log has no clear date.
 */

import { escapeSafeHtml } from '@engine/primitives/index';
import { defaultHtmlMetaTags, renderHtmlDocument } from '@engine/render/htmlDocument';
import { resolveCareLogWithdrawalClearDateIso } from './alerts';
import {
  diffCalendarDaysIso,
  formatReadableDate,
  isAnimalArchived,
  isSameSpecies,
  parseIsoUtcMs,
  todayDateIso,
  type Animal,
  type CareLog,
} from './models';
import { buildPrintFileName } from './printPageBox';

const POSTER_APP_NAME = 'The Free Pedigree Project';
const POSTER_MARGIN_MM = 8;

/** Bold warning printed in place of a clear date when a hold has none. */
export const WITHDRAWAL_HOLD_MISSING_DATE_LABEL = 'CLEAR DATE MISSING — HOLD';

/** One animal's active hold as printed on the barn poster. */
export interface WithdrawalHoldPosterRow {
  readonly animalId: string;
  readonly animalName: string;
  readonly tattoo: string;
  readonly cage: string;
  readonly medication: string;
  /** Effective clear date (`YYYY-MM-DD`), empty when a clear date is missing. */
  readonly clearOnIso: string;
  readonly clearOnLabel: string;
  /** Whole days from today through the clear date; null when the clear date is missing. */
  readonly daysRemaining: number | null;
  readonly missingClearDate: boolean;
  readonly statusLabel: string;
}

export interface WithdrawalHoldPosterInput {
  readonly animals: readonly Animal[];
  readonly careLogs: readonly CareLog[];
  readonly speciesName: string;
  /** Workspace name shown in the poster header and filename. */
  readonly workspaceName?: string;
  /** Calendar date the poster is printed, `YYYY-MM-DD`. Defaults to today. */
  readonly todayIso?: string;
  readonly appName?: string;
}

export interface WithdrawalHoldPosterDocument {
  readonly title: string;
  readonly filename: string;
  readonly html: string;
  readonly rows: readonly WithdrawalHoldPosterRow[];
  readonly printedOnIso: string;
  readonly holdCount: number;
  readonly missingDateCount: number;
  readonly empty: boolean;
}

function medicationLabel(log: CareLog): string {
  const med = typeof log.medicationName === 'string' ? log.medicationName.trim() : '';
  if (med) return med;
  const title = typeof log.title === 'string' ? log.title.trim() : '';
  if (title && title !== 'Health / Vet') return title;
  return 'Medication';
}

function hasWithdrawalIntent(log: CareLog): boolean {
  const days = Number(log.withdrawalDays) || 0;
  const explicit =
    typeof log.withdrawalClearDateIso === 'string' ? log.withdrawalClearDateIso.trim() : '';
  return days > 0 || explicit !== '';
}

/**
 * Filters active withdrawal holds as of `todayIso`, sorts missing clear dates first then soonest
 * clear date first, and formats one printable row per animal.
 */
export function buildWithdrawalHoldPosterRows(
  input: Pick<WithdrawalHoldPosterInput, 'animals' | 'careLogs' | 'speciesName' | 'todayIso'>
): WithdrawalHoldPosterRow[] {
  const requestedToday = (input.todayIso || '').trim();
  const todayIso = parseIsoUtcMs(requestedToday) !== null ? requestedToday : todayDateIso();
  const animalById = new Map(input.animals.map((animal) => [animal.id, animal]));
  const logsByAnimal = new Map<string, CareLog[]>();

  for (const log of input.careLogs) {
    const animal = animalById.get(log.animalId);
    if (!animal) continue;
    if (animal.deletedAtIso || isAnimalArchived(animal)) continue;
    if (input.speciesName && !isSameSpecies(animal.species, input.speciesName)) continue;
    if (!hasWithdrawalIntent(log)) continue;

    const resolvedClearIso = resolveCareLogWithdrawalClearDateIso(log);
    if (resolvedClearIso && parseIsoUtcMs(resolvedClearIso) !== null) {
      const daysRemaining = diffCalendarDaysIso(todayIso, resolvedClearIso);
      if (daysRemaining === null || daysRemaining < 0) continue;
    }
    let bucket = logsByAnimal.get(animal.id);
    if (!bucket) {
      bucket = [];
      logsByAnimal.set(animal.id, bucket);
    }
    bucket.push(log);
  }

  const rows: WithdrawalHoldPosterRow[] = [];
  for (const [animalId, logs] of logsByAnimal.entries()) {
    const animal = animalById.get(animalId);
    if (!animal) continue;

    const entries = logs
      .map((log) => {
        const resolvedClearIso = resolveCareLogWithdrawalClearDateIso(log);
        const clearDateIso =
          parseIsoUtcMs(resolvedClearIso) !== null ? resolvedClearIso : '';
        const days = clearDateIso ? diffCalendarDaysIso(todayIso, clearDateIso) : null;
        return {
          label: medicationLabel(log),
          clearDateIso,
          daysRemaining: days,
          missing: !clearDateIso,
        };
      })
      .sort((a, b) => {
        if (a.missing !== b.missing) return a.missing ? -1 : 1;
        return (b.clearDateIso || '').localeCompare(a.clearDateIso || '');
      });

    const missingClearDate = entries.some((entry) => entry.missing);
    const seenMeds = new Set<string>();
    const medNames: string[] = [];
    for (const entry of entries) {
      const key = entry.label.toLowerCase();
      if (!seenMeds.has(key)) {
        seenMeds.add(key);
        medNames.push(entry.label);
      }
    }

    let clearOnIso = '';
    if (!missingClearDate) {
      clearOnIso = entries.reduce(
        (latest, entry) => (entry.clearDateIso > latest ? entry.clearDateIso : latest),
        ''
      );
    }
    const daysRemaining =
      missingClearDate || !clearOnIso ? null : diffCalendarDaysIso(todayIso, clearOnIso);

    rows.push({
      animalId,
      animalName: (animal.name || '').trim() || 'Unnamed animal',
      tattoo: (animal.tattoo || '').trim(),
      cage: (animal.cageLocation || '').trim(),
      medication: medNames.join(', '),
      clearOnIso,
      clearOnLabel: clearOnIso ? formatReadableDate(clearOnIso) : WITHDRAWAL_HOLD_MISSING_DATE_LABEL,
      daysRemaining,
      missingClearDate,
      statusLabel: missingClearDate ? WITHDRAWAL_HOLD_MISSING_DATE_LABEL : 'HOLD',
    });
  }

  return rows.sort((a, b) => {
    if (a.missingClearDate !== b.missingClearDate) return a.missingClearDate ? -1 : 1;
    if (!a.missingClearDate && a.clearOnIso !== b.clearOnIso) {
      return a.clearOnIso.localeCompare(b.clearOnIso);
    }
    return a.animalName.localeCompare(b.animalName) || a.animalId.localeCompare(b.animalId);
  });
}

function renderPosterRow(row: WithdrawalHoldPosterRow): string {
  const clearCell = row.missingClearDate
    ? `<strong class="missing-date">${escapeSafeHtml(WITHDRAWAL_HOLD_MISSING_DATE_LABEL)}</strong>`
    : `<span class="hold-tag">${escapeSafeHtml(row.statusLabel)}</span><time class="clear-date" datetime="${escapeSafeHtml(
        row.clearOnIso
      )}">${escapeSafeHtml(row.clearOnLabel)}</time>`;

  return `<tr class="${row.missingClearDate ? 'missing-row' : 'hold-row'}" data-animal-id="${escapeSafeHtml(
    row.animalId
  )}">
      <td><div class="animal-name">${escapeSafeHtml(row.animalName)}</div></td>
      <td><div class="cell-text">${escapeSafeHtml(row.tattoo || '—')}</div></td>
      <td><div class="cell-text">${escapeSafeHtml(row.cage || '—')}</div></td>
      <td><div class="med-text">${escapeSafeHtml(row.medication)}</div></td>
      <td>${clearCell}</td>
    </tr>`;
}

/** Builds the printable withdrawal hold wall poster, including its clean empty state. */
export function buildWithdrawalHoldPosterHtml(
  input: WithdrawalHoldPosterInput
): WithdrawalHoldPosterDocument {
  const requestedToday = (input.todayIso || '').trim();
  const printedOnIso = parseIsoUtcMs(requestedToday) !== null ? requestedToday : todayDateIso();
  const appName = (input.appName || POSTER_APP_NAME).trim() || POSTER_APP_NAME;
  const workspaceName = (input.workspaceName || '').trim() || appName;
  const speciesName = (input.speciesName || '').trim() || 'Species';
  const rows = buildWithdrawalHoldPosterRows({
    animals: input.animals,
    careLogs: input.careLogs,
    speciesName,
    todayIso: printedOnIso,
  });
  const printedLabel = formatReadableDate(printedOnIso);
  const missingDateCount = rows.filter((row) => row.missingClearDate).length;
  const title = `Withdrawal Hold Board — ${speciesName}`;
  const countLabel = `${rows.length} active hold${rows.length === 1 ? '' : 's'}${
    missingDateCount > 0 ? ` · ${missingDateCount} missing clear date${missingDateCount === 1 ? '' : 's'} — HOLD` : ''
  }`;

  const bodyContent =
    rows.length > 0
      ? `<table class="poster-table">
      <thead>
        <tr>
          <th scope="col">Animal</th>
          <th scope="col">Tattoo</th>
          <th scope="col">Cage</th>
          <th scope="col">Medication</th>
          <th scope="col">CLEAR ON</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(renderPosterRow).join('\n        ')}
      </tbody>
    </table>`
      : `<p class="empty-message">No active withdrawal holds as of <time datetime="${escapeSafeHtml(
          printedOnIso
        )}">${escapeSafeHtml(printedLabel)}</time></p>`;

  const html = renderHtmlDocument({
    title: escapeSafeHtml(`${title} - ${workspaceName}`),
    styles: `
  @page { size: letter landscape; margin: ${POSTER_MARGIN_MM}mm; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #000000; }
  body { margin: 0; padding: 18px; font-family: Helvetica, Arial, sans-serif; }
  .poster-sheet { width: 100%; max-width: 1040px; margin: 0 auto; background: #ffffff; color: #000000; }
  .poster-header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 12px 18px; border-bottom: 5px solid #000000; padding-bottom: 10px; margin-bottom: 16px; }
  .poster-kicker { font-size: 14px; font-weight: bold; letter-spacing: 0.08em; text-transform: uppercase; margin: 0 0 3px; }
  .poster-title { font-size: 38px; font-weight: bold; line-height: 1.05; margin: 0; overflow-wrap: anywhere; }
  .poster-stamp { font-size: 15px; line-height: 1.4; text-align: right; }
  table.poster-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  table.poster-table th { font-size: 13px; font-weight: bold; letter-spacing: 0.08em; text-transform: uppercase; text-align: left; border-bottom: 3px solid #000000; padding: 0 8px 6px 0; }
  table.poster-table th:nth-child(1) { width: 22%; }
  table.poster-table th:nth-child(2) { width: 13%; }
  table.poster-table th:nth-child(3) { width: 15%; }
  table.poster-table th:nth-child(4) { width: 22%; }
  table.poster-table th:nth-child(5) { width: 28%; }
  table.poster-table tr { break-inside: avoid; page-break-inside: avoid; }
  table.poster-table td { border-bottom: 2px solid #000000; padding: 14px 8px 14px 0; vertical-align: top; }
  tr.missing-row td { border-top: 4px solid #000000; border-bottom: 4px solid #000000; }
  .animal-name { font-size: 30px; font-weight: bold; line-height: 1.1; overflow-wrap: anywhere; }
  .cell-text { font-size: 20px; font-weight: bold; line-height: 1.25; overflow-wrap: anywhere; }
  .med-text { font-size: 22px; font-weight: bold; line-height: 1.2; overflow-wrap: anywhere; }
  .hold-tag { display: inline-block; border: 2px solid #000000; padding: 1px 6px; margin-bottom: 4px; font-size: 14px; font-weight: bold; letter-spacing: 0.06em; }
  .clear-date { display: block; font-size: 32px; font-weight: bold; line-height: 1.1; }
  .missing-date { display: block; border: 3px solid #000000; padding: 6px; font-size: 23px; font-weight: bold; line-height: 1.15; }
  .empty-message { border: 4px solid #000000; padding: 24px; margin: 24px 0; font-size: 32px; font-weight: bold; line-height: 1.25; }
  .poster-footer { border-top: 2px solid #000000; margin-top: 16px; padding-top: 8px; font-size: 14px; overflow-wrap: anywhere; }
`,
    metaTags: defaultHtmlMetaTags({
      orientation: 'landscape',
      extra: ['<meta name="viewport" content="width=device-width, initial-scale=1" />'],
    }),
    body: `<main class="poster-sheet">
    <header class="poster-header">
      <div>
        <p class="poster-kicker">${escapeSafeHtml(workspaceName)} · ${escapeSafeHtml(
          speciesName
        )}</p>
        <h1 class="poster-title">${escapeSafeHtml(title)}</h1>
      </div>
      <div class="poster-stamp">
        <div>Printed <time datetime="${escapeSafeHtml(printedOnIso)}">${escapeSafeHtml(
          printedLabel
        )}</time></div>
        <div>${escapeSafeHtml(countLabel)}</div>
      </div>
    </header>
    ${bodyContent}
    <footer class="poster-footer">Printed from ${escapeSafeHtml(
      appName
    )} on ${escapeSafeHtml(printedLabel)}. Keep this board where helpers can see it.</footer>
  </main>`,
  });

  return {
    title,
    filename: buildPrintFileName(workspaceName, speciesName, 'withdrawal-hold-board', printedOnIso),
    html,
    rows,
    printedOnIso,
    holdCount: rows.length,
    missingDateCount,
    empty: rows.length === 0,
  };
}
