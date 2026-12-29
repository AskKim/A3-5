/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A gentle memorial keepsake for a deceased, retired or archived animal:
 * its lifespan, offspring counts and show honors (only when present), and a printable card.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript with no browser DOM. Lifespan math uses UTC dates only and never guesses an end
 * date: with no exit date it shows the birth year alone, and with no usable dates it says
 * `Dates incomplete`. Offspring counts reuse `buildDescendantTree`, which is cycle-safe.
 */

import { escapeSafeHtml } from '@engine/primitives/index';
import { defaultHtmlMetaTags, renderHtmlDocument } from '@engine/render/htmlDocument';
import {
  formatReadableDate,
  isAnimalArchived,
  todayDateIso,
  YMD_DATE,
  type Animal,
} from './models';
import { buildDescendantTree } from './descendantTree';
import { formatGrandChampionNumber } from './grandChampionLabel';
import { sanitizeSafeRasterImageDataUrl } from './inputSanitization';
import { buildPrintFileName } from './printPageBox';
import type { computeAnimalShowSummary } from './showResults';

export type MemorialKind = 'deceased' | 'retired' | 'archived';

export interface MemorialSummary {
  readonly kind: MemorialKind;
  /** Short status word for the card header: `In loving memory`, `Retired` or `Archived`. */
  readonly label: string;
  /** Honest lifespan line; never invents a missing date. */
  readonly lifespanText: string;
  readonly directOffspringCount: number;
  readonly grandOffspringCount: number;
  /** Every descendant across generations, up to the descendant-tree depth. */
  readonly totalDescendantsCount: number;
  /** Show / Grand Champion honors line, or '' when the record has none. */
  readonly honorsText: string;
}

export interface MemorialKeepsakeDocument {
  readonly title: string;
  readonly filename: string;
  readonly html: string;
}

function validYmd(raw: string | undefined): string {
  const value = (raw || '').trim();
  if (!YMD_DATE.test(value)) return '';
  const ms = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(ms)) return '';
  return new Date(ms).toISOString().slice(0, 10) === value ? value : '';
}

/** Whole months between two valid UTC dates; the day of month is compared first. */
function wholeMonthsBetweenUtc(birthIso: string, endIso: string): number {
  const [by, bm, bd] = birthIso.split('-').map(Number) as [number, number, number];
  const [ey, em, ed] = endIso.split('-').map(Number) as [number, number, number];
  let months = (ey - by) * 12 + (em - bm);
  if (ed < bd) months -= 1;
  return Math.max(0, months);
}

function durationText(months: number): string {
  if (months <= 0) return 'less than a month';
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} year${years === 1 ? '' : 's'}`);
  if (rest > 0) parts.push(`${rest} month${rest === 1 ? '' : 's'}`);
  return parts.join(', ');
}

/** True for a deceased, retired or archived animal. */
export function isMemorialAnimal(animal: Animal): boolean {
  return (
    animal.status === 'Deceased' ||
    animal.status === 'Retired' ||
    animal.status === 'Archived' ||
    isAnimalArchived(animal)
  );
}

function memorialKindOf(animal: Animal): MemorialKind {
  if (animal.status === 'Deceased' || validYmd(animal.deceasedDateIso)) return 'deceased';
  if (animal.status === 'Retired') return 'retired';
  return 'archived';
}

export function memorialLifespanText(animal: Animal): string {
  const birth = validYmd(animal.birthDateIso);
  const exit = validYmd(animal.deceasedDateIso);
  if (!birth) return 'Dates incomplete';
  if (exit && exit >= birth) {
    return `${formatReadableDate(birth)} – ${formatReadableDate(exit)} (${durationText(
      wholeMonthsBetweenUtc(birth, exit)
    )})`;
  }
  // No exit date (or an unusable one): show the birth year alone, never a guessed end date.
  return `Born ${birth.slice(0, 4)}`;
}

function honorsTextOf(
  animal: Animal,
  showSummary: ReturnType<typeof computeAnimalShowSummary> | null
): string {
  const line = (showSummary?.pedigreeHonorLine || '').trim();
  if (line) return line;
  if (!showSummary) {
    return formatGrandChampionNumber(animal.grandChampionNumber);
  }
  return '';
}

/**
 * Builds the keepsake facts for one animal: lifespan, cycle-safe offspring counts and optional
 * show/GC honors. Honors appear only when the record actually has them.
 */
export function buildMemorialSummary(
  animal: Animal,
  allAnimals: readonly Animal[],
  showSummary: ReturnType<typeof computeAnimalShowSummary> | null = null
): MemorialSummary {
  const kind = memorialKindOf(animal);
  const tree = buildDescendantTree(animal.id, allAnimals);
  return {
    kind,
    label: kind === 'deceased' ? 'In loving memory' : kind === 'retired' ? 'Retired' : 'Archived',
    lifespanText: memorialLifespanText(animal),
    directOffspringCount: tree?.totals.children ?? 0,
    grandOffspringCount: tree?.totals.grandchildren ?? 0,
    totalDescendantsCount: tree?.totals.totalDescendants ?? 0,
    honorsText: honorsTextOf(animal, showSummary),
  };
}

interface MemorialKeepsakeOptions {
  readonly workspaceName?: string;
  readonly speciesName?: string;
  readonly photoDataUrl?: string;
  readonly printedOnIso?: string;
  readonly appName?: string;
}

/** Builds the grayscale-safe printable keepsake HTML for the existing print preview modal. */
export function buildMemorialKeepsakeDocument(
  animal: Animal,
  summary: MemorialSummary,
  options: MemorialKeepsakeOptions = {}
): MemorialKeepsakeDocument {
  const workspaceName = (options.workspaceName || '').trim() || 'The Free Pedigree';
  const speciesName = (options.speciesName || '').trim() || 'Animals';
  const printedOnIso = options.printedOnIso || todayDateIso();
  const printedLabel = formatReadableDate(printedOnIso);
  const appName = options.appName || 'The Free Pedigree Project';
  const displayName = (animal.name || '').trim() || animal.tattoo || animal.id;
  const title = `Memorial Keepsake — ${displayName}`;
  const safePhoto = sanitizeSafeRasterImageDataUrl(options.photoDataUrl || '');
  const photoHtml = safePhoto
    ? `<figure class="photo"><img src="${escapeSafeHtml(safePhoto)}" alt="Photo of ${escapeSafeHtml(
        displayName
      )}" /><figcaption>${escapeSafeHtml(displayName)}</figcaption></figure>`
    : '';
  const facts: string[] = [
    `Lifespan: ${escapeSafeHtml(summary.lifespanText)}`,
    `Direct offspring: ${summary.directOffspringCount}`,
    `Grand-offspring: ${summary.grandOffspringCount}`,
    `All descendants: ${summary.totalDescendantsCount}`,
  ];
  if (summary.honorsText) {
    facts.push(`Honors: ${escapeSafeHtml(summary.honorsText)}`);
  }
  const metaParts = [animal.tattoo, animal.registrationNumber].filter(Boolean);

  const html = renderHtmlDocument({
    title: escapeSafeHtml(`${title} - ${workspaceName}`),
    styles: `
  @page { size: letter portrait; margin: 10mm; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #000000; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 18px; font-family: Georgia, 'Times New Roman', serif; }
  .keepsake { max-width: 640px; margin: 0 auto; border: 3px double #000000; padding: 22px 24px; background: #ffffff; color: #000000; }
  .keepsake-kicker { font-family: Helvetica, Arial, sans-serif; font-size: 11px; font-weight: bold; letter-spacing: 0.08em; text-transform: uppercase; margin: 0 0 6px; text-align: center; }
  .keepsake-label { font-style: italic; font-size: 14px; margin: 0 0 2px; text-align: center; }
  .keepsake-name { font-size: 30px; font-weight: bold; line-height: 1.15; margin: 0 0 4px; text-align: center; overflow-wrap: anywhere; }
  .keepsake-meta { font-family: Helvetica, Arial, sans-serif; font-size: 11px; text-align: center; margin: 0 0 12px; overflow-wrap: anywhere; }
  .photo { margin: 0 auto 14px; text-align: center; }
  .photo img { max-width: 100%; max-height: 260px; border: 2px solid #000000; filter: grayscale(100%); }
  .photo figcaption { font-family: Helvetica, Arial, sans-serif; font-size: 10px; margin-top: 4px; }
  ul.facts { list-style: none; margin: 0 auto; padding: 12px 0 0; border-top: 1px solid #000000; max-width: 460px; }
  ul.facts li { font-family: Helvetica, Arial, sans-serif; font-size: 14px; line-height: 1.5; margin: 0 0 4px; overflow-wrap: anywhere; }
  .keepsake-footer { border-top: 1px solid #000000; margin-top: 14px; padding-top: 6px; font-family: Helvetica, Arial, sans-serif; font-size: 10px; text-align: center; color: #222222; overflow-wrap: anywhere; }
`,
    metaTags: defaultHtmlMetaTags({ viewport: '1', orientation: 'portrait' }),
    body: `<main class="keepsake">
    <p class="keepsake-kicker">${escapeSafeHtml(workspaceName)} · ${escapeSafeHtml(speciesName)}</p>
    <p class="keepsake-label">${escapeSafeHtml(summary.label)}</p>
    <h1 class="keepsake-name">${escapeSafeHtml(displayName)}</h1>
    ${
      metaParts.length
        ? `<p class="keepsake-meta">${metaParts.map((part) => escapeSafeHtml(part)).join(' · ')}</p>`
        : ''
    }
    ${photoHtml}
    <ul class="facts">${facts.map((fact) => `<li>${fact}</li>`).join('')}</ul>
    <footer class="keepsake-footer">Printed from ${escapeSafeHtml(appName)} on ${escapeSafeHtml(
      printedLabel
    )}.</footer>
  </main>`,
  });

  return {
    title,
    filename: buildPrintFileName(workspaceName, speciesName, 'memorial-keepsake', printedOnIso),
    html,
  };
}
