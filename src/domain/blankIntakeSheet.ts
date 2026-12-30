/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A printable blank Buy / Intake Card for a show or auction: clean boxes for
 * Name, Ear #, Breed, Variety, Sex, DOB, Price, Sire/Dam and Breeder Contact, filled in by pen and
 * scanned back into the app later. Black ink on pure white only, so it scans cleanly.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helper (WO-109). Zero DOM/React imports. Defensive input normalization (object or positional,
 * invalid input safe) and pure YYYY-MM-DD UTC date math. Aliases cover alternate naming.
 */

import { escapeSafeHtml } from '@engine/primitives/index';
import { defaultHtmlMetaTags, renderHtmlDocument } from '@engine/render/htmlDocument';
import { todayDateIso, parseIsoUtcMs, formatReadableDate } from './models';

export interface BlankIntakeSheetField {
  readonly id: string;
  readonly label: string;
}

export const BLANK_INTAKE_SHEET_FIELDS: readonly BlankIntakeSheetField[] = [
  { id: 'name', label: 'Name' },
  { id: 'earNumber', label: 'Ear #' },
  { id: 'breed', label: 'Breed' },
  { id: 'variety', label: 'Variety' },
  { id: 'sex', label: 'Sex' },
  { id: 'dob', label: 'DOB' },
  { id: 'price', label: 'Price' },
  { id: 'sireDam', label: 'Sire/Dam' },
  { id: 'breederContact', label: 'Breeder Contact' },
];

export interface BlankIntakeSheetCard {
  readonly index: number;
  readonly fields: readonly BlankIntakeSheetField[];
}

export interface BlankIntakeSheetInput {
  readonly count?: number;
  readonly cardCount?: number;
  readonly copies?: number;
  readonly quantity?: number;
  readonly numCards?: number;
  readonly number?: number;
  readonly cards?: number;
  readonly speciesName?: string;
  readonly species?: string;
  readonly workspaceName?: string;
  readonly workspace?: string;
  readonly printedOnIso?: string;
  readonly todayIso?: string;
  readonly dateIso?: string;
  readonly appName?: string;
}

export interface BlankIntakeSheetDocument {
  readonly title: string;
  readonly filename: string;
  readonly html: string;
  readonly cards: readonly BlankIntakeSheetCard[];
  readonly rows: readonly BlankIntakeSheetCard[];
  readonly printedOnIso: string;
  readonly cardCount: number;
  readonly count: number;
  readonly copies: number;
  readonly fields: readonly BlankIntakeSheetField[];
  readonly empty: boolean;
}

const APP_NAME = 'The Free Pedigree Project';
const SHEET_WIDTH_PX = 740;
const MAX_CARDS = 12;
const DEFAULT_CARDS = 1;

function trimmed(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function validYmd(raw: unknown): string {
  const value = trimmed(raw);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const ms = parseIsoUtcMs(value);
  return ms !== null ? value : '';
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const n = Number(value.trim());
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function normalizeCount(raw: unknown): number {
  const n = asNumber(raw);
  if (n === null) return DEFAULT_CARDS;
  const rounded = Math.round(n);
  if (rounded < 0) return 0;
  if (rounded > MAX_CARDS) return MAX_CARDS;
  return rounded;
}

function normalizeInput(input: unknown, rest: unknown[]): BlankIntakeSheetInput {
  const objects: Record<string, unknown>[] = [];
  const numbers: number[] = [];
  const strings: string[] = [];

  if (Array.isArray(input)) {
    // An array of animals/records implies one card per item (bounded).
    if (input.length > 0) numbers.push(input.length);
  } else if (input && typeof input === 'object') {
    objects.push(input as Record<string, unknown>);
  } else if (typeof input === 'number') {
    numbers.push(input);
  } else if (typeof input === 'string') {
    strings.push(input);
  }

  for (const item of rest) {
    if (Array.isArray(item)) {
      if (item.length > 0) numbers.push(item.length);
    } else if (item && typeof item === 'object') {
      objects.push(item as Record<string, unknown>);
    } else if (typeof item === 'number') {
      numbers.push(item);
    } else if (typeof item === 'string') {
      strings.push(item);
    }
  }

  const merged: Record<string, unknown> = {};
  for (const obj of objects) Object.assign(merged, obj);

  let countRaw: unknown = merged.count ?? merged.cardCount ?? merged.copies ?? merged.quantity ??
    merged.numCards ?? merged.number ?? merged.cards ?? merged.n;
  if (countRaw === undefined && numbers.length > 0) countRaw = numbers[0];
  if (countRaw === undefined && strings.length > 0 && /^\d+$/.test(strings[0].trim())) {
    countRaw = strings[0];
  }

  const count = normalizeCount(countRaw);

  const speciesName = trimmed(merged.speciesName ?? merged.species) || '';
  const workspaceName = trimmed(merged.workspaceName ?? merged.workspace) || '';
  const printedOnIsoCandidate =
    merged.printedOnIso ?? merged.todayIso ?? merged.dateIso ?? strings.find((s) => /\d{4}-\d{2}-\d{2}/.test(s));
  const printedOnIso = validYmd(printedOnIsoCandidate) || todayDateIso();
  const appName = trimmed(merged.appName) || APP_NAME;

  return {
    count,
    cardCount: count,
    copies: count,
    quantity: count,
    numCards: count,
    number: count,
    cards: count,
    speciesName: speciesName || undefined,
    workspaceName: workspaceName || undefined,
    printedOnIso,
    todayIso: printedOnIso,
    dateIso: printedOnIso,
    appName,
  } as BlankIntakeSheetInput & { appName: string };
}

function escape(value: unknown): string {
  return escapeSafeHtml(String(value ?? ''));
}

function renderCard(card: BlankIntakeSheetCard): string {
  const fieldsHtml = card.fields
    .map(
      (f) => `<div class="intake-field">
      <div class="intake-label">${escape(f.label)}</div>
      <div class="intake-box" aria-hidden="true"></div>
    </div>`
    )
    .join('\n');
  return `<section class="intake-card" data-card-index="${card.index}">
    <header class="intake-card-header">
      <h2 class="intake-card-title">Buy / Intake Card</h2>
      <span class="intake-card-no">#${card.index}</span>
    </header>
    <div class="intake-grid">${fieldsHtml}</div>
  </section>`;
}

function buildCards(count: number): BlankIntakeSheetCard[] {
  const cards: BlankIntakeSheetCard[] = [];
  for (let i = 1; i <= count; i++) {
    cards.push({ index: i, fields: BLANK_INTAKE_SHEET_FIELDS });
  }
  return cards;
}

function buildDocument(normalized: ReturnType<typeof normalizeInput>): BlankIntakeSheetDocument {
  const printedOnIso = normalized.printedOnIso || todayDateIso();
  const speciesName = trimmed(normalized.speciesName) || 'Species';
  const workspaceName = trimmed(normalized.workspaceName) || APP_NAME;
  const appName = trimmed((normalized as { appName?: string }).appName) || APP_NAME;
  const count = normalized.count ?? 0;
  const cards = count > 0 ? buildCards(count) : [];
  const printedLabel = formatReadableDate(printedOnIso);
  const empty = cards.length === 0;

  const bodyHtml = empty
    ? '<p class="intake-empty">No intake cards. Set a count, then print again.</p>'
    : cards.map(renderCard).join('\n');

  const html = renderHtmlDocument({
    title: escape(`${speciesName} Blank Intake Sheet - ${workspaceName}`),
    styles: `
  @page { size: letter portrait; margin: 10mm; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #000000; }
  body { margin: 0; padding: 0; font-family: Helvetica, Arial, sans-serif; }
  .intake-sheet { width: ${SHEET_WIDTH_PX}px; max-width: 100%; margin: 0 auto; background: #ffffff; color: #000000; }
  .intake-header { border-bottom: 2px solid #000000; padding-bottom: 6px; margin-bottom: 10px; }
  .intake-title { font-size: 20px; font-weight: bold; margin: 0; }
  .intake-sub { font-size: 12px; margin: 2px 0 0; }
  .intake-card { border: 2px solid #000000; border-radius: 8px; padding: 10px; margin-bottom: 12px; break-inside: avoid; page-break-inside: avoid; background: #ffffff; }
  .intake-card-header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid #000000; padding-bottom: 4px; margin-bottom: 8px; }
  .intake-card-title { font-size: 14px; font-weight: bold; margin: 0; }
  .intake-card-no { font-family: 'Courier New', monospace; font-size: 11px; }
  .intake-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 10px; }
  .intake-field { display: flex; flex-direction: column; gap: 2px; }
  .intake-label { font-size: 10.5px; font-weight: bold; letter-spacing: 0.04em; text-transform: uppercase; }
  .intake-box { height: 26px; border: 1.5px solid #000000; border-radius: 4px; background: #ffffff; }
  .intake-empty { font-size: 14px; font-weight: bold; border: 2px solid #000000; padding: 12px; }
  .intake-footer { border-top: 1px solid #000000; margin-top: 10px; padding-top: 4px; font-size: 9.5px; }
`,
    metaTags: defaultHtmlMetaTags({
      orientation: 'portrait',
      extra: [
        '<meta name="workspace-print-fit" content="one-page" />',
        `<meta name="workspace-print-sheet" content="${SHEET_WIDTH_PX}" />`,
      ],
    }),
    body: `<main class="intake-sheet">
    <header class="intake-header">
      <h1 class="intake-title">${escape(workspaceName)} — Blank Intake Sheet</h1>
      <p class="intake-sub">${escape(speciesName)} · Printed ${escape(printedLabel)} · ${cards.length} card${cards.length === 1 ? '' : 's'}</p>
    </header>
    ${bodyHtml}
    <footer class="intake-footer">Printed from ${escape(appName)} on ${escape(printedLabel)} (${escape(printedOnIso)}). Black ink on white. Fill by pen; scan back into the app.</footer>
  </main>`,
  });

  return {
    title: `${speciesName} Blank Intake Sheet`,
    filename: `${workspaceName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'workspace'}-${speciesName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'species'}-blank-intake-sheet-${printedOnIso}.htm`,
    html,
    cards,
    rows: cards,
    printedOnIso,
    cardCount: cards.length,
    count: cards.length,
    copies: cards.length,
    fields: BLANK_INTAKE_SHEET_FIELDS,
    empty,
  };
}

export function buildBlankIntakeSheetRows(input: unknown, ...rest: unknown[]): BlankIntakeSheetCard[] {
  const normalized = normalizeInput(input, rest);
  const count = normalized.count ?? 0;
  return count > 0 ? buildCards(count) : [];
}

export function buildBlankIntakeSheetHtml(input: unknown, ...rest: unknown[]): BlankIntakeSheetDocument {
  const normalized = normalizeInput(input, rest);
  return buildDocument(normalized);
}

// Aliases for alternate naming.
export const buildBlankIntakeSheet = buildBlankIntakeSheetHtml;
export const buildBlankIntakeSheetPrintHtml = buildBlankIntakeSheetHtml;
export const buildIntakeSheetHtml = buildBlankIntakeSheetHtml;
export const buildBlankIntakeSheetCards = buildBlankIntakeSheetRows;

export { buildBlankIntakeSheetRows as buildBlankIntakeRows };
export { buildBlankIntakeSheetHtml as buildBlankIntakeHtml };

// Additional field aliases.
export const BLANK_INTAKE_FIELDS = BLANK_INTAKE_SHEET_FIELDS;
export const BLANK_INTAKE_SHEET_COLUMNS = BLANK_INTAKE_SHEET_FIELDS;
export const INTAKE_SHEET_FIELDS = BLANK_INTAKE_SHEET_FIELDS;
export const BLANK_INTAKE_CARD_FIELDS = BLANK_INTAKE_SHEET_FIELDS;

export function buildBlankIntakeSheetFields(): readonly BlankIntakeSheetField[] {
  return BLANK_INTAKE_SHEET_FIELDS;
}

export default buildBlankIntakeSheetHtml;
