/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds one stand-alone "Available Animals" page for 2 to 8 animals the
 * keeper ticks in the herd. Each card shows a photo, date of birth and age, sex, breed and variety,
 * and optionally the price, a COI badge, a short three-generation pedigree and a contact line.
 * It has no scripts, no external fonts and no CDN links, so it opens offline from a file.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure string builder (no DOM, no window, no document) that shares the herd's COI and pedigree
 * helpers with `breederShowcase.ts`. Every printed field is escaped with `escapeSafeHtml`.
 * Internal barn notes (`animal.notes`), sale notes, care logs, medical notes, withdrawal notes and
 * buyer details are never read into the page. Sample animals are allowed only with a visible warning.
 */

import { escapeSafeHtml, sanitizeSafeRasterImageDataUrl, sanitizeSingleLineText, slugifySegment } from './inputSanitization';
import { defaultHtmlMetaTags, renderHtmlDocument } from '@engine/render/htmlDocument';
import {
  formatCurrencyCents,
  formatReadableDate,
  formatSexForSpecies,
  normalizeCurrencyCode,
  resolveSpeciesProfile,
  todayDateIso,
  YMD_DATE,
  type Animal,
  type AnimalPhoto,
  type WorkspaceSnapshot,
} from './models';
import { collectSampleManagedAnimalIds } from './models/helpers/sampleData';
import { buildPedigreeSlots, calculateAnimalCoi, type PedigreeSlot } from './pedigreeCalculator';

/** A sale sheet holds at least this many selected animals. */
export const SALE_SHEET_MIN_ANIMALS = 2;
/** A sale sheet holds at most this many selected animals. */
export const SALE_SHEET_MAX_ANIMALS = 8;

export interface SaleSheetOptions {
  /** Animal ids in the order the keeper ticked them; extra ids past 8 are ignored. */
  selectedAnimalIds: readonly string[];
  /** Show the asking price when one is set (default: true). */
  includePrice?: boolean;
  /** Show the COI badge (default: true). */
  includeCoi?: boolean;
  /** Show the three-generation pedigree snippet (default: false). */
  include3GenPedigree?: boolean;
  /** Contact line below the header; empty or missing leaves it out. */
  contactLine?: string;
  /** Use the smaller thumbnail photo data when present (default: true). */
  includeThumbnails?: boolean;
  /** Calendar date YYYY-MM-DD used for ages and the file name (default: today). */
  todayIso?: string;
  /** Optional page title override. */
  title?: string;
}

export interface SaleSheetResult {
  html: string;
  filename: string;
  animalCount: number;
  selectedCount: number;
  clampedToMax: boolean;
  missingIds: string[];
  sampleAnimalNames: string[];
  hasPhotosEmbedded: boolean;
}

/** File name for the downloaded page, e.g. `meadowbrook-rabbitry-available-animals-2026-12-28.html`. */
export function buildSaleSheetFileName(
  workspaceName: string | undefined,
  dateIso: string = todayDateIso()
): string {
  const workspaceSlug = slugifySegment(workspaceName ?? '', 'breeder');
  const dateSlug = YMD_DATE.test(dateIso) ? dateIso : todayDateIso();
  return `${workspaceSlug}-available-animals-${dateSlug}.html`;
}

/** Age in short units from a birth date and a reference date; blank when the date is unusable. */
export function formatSaleSheetAge(birthDateIso: string | undefined, todayIso: string): string {
  if (!birthDateIso || !YMD_DATE.test(birthDateIso) || !YMD_DATE.test(todayIso)) return '';
  const bornMs = Date.parse(`${birthDateIso}T00:00:00Z`);
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  if (!Number.isFinite(bornMs) || !Number.isFinite(todayMs) || todayMs < bornMs) return '';
  const days = Math.floor((todayMs - bornMs) / 86_400_000);
  if (days < 60) return `${days} day${days === 1 ? '' : 's'}`;
  if (days < 730) {
    const months = Math.max(1, Math.floor(days / 30.4375));
    return `${months} mo`;
  }
  const years = Math.floor(days / 365.25);
  const months = Math.floor((days - years * 365.25) / 30.4375);
  return months > 0 ? `${years} yr ${months} mo` : `${years} yr`;
}

function pickSalePhotoUrl(
  animalId: string,
  photos: readonly AnimalPhoto[],
  includeThumbnails: boolean
): string {
  const matching = photos
    .filter((p) => p.animalId === animalId)
    .sort((a, b) => {
      if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
      return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    });
  for (const photo of matching) {
    const candidate = includeThumbnails
      ? photo.thumbnailDataUrl || photo.dataUrl
      : photo.dataUrl || photo.thumbnailDataUrl;
    const safe = sanitizeSafeRasterImageDataUrl(candidate);
    if (safe) return safe;
  }
  return '';
}

function ancestorLine(slot: PedigreeSlot | undefined): string {
  const ancestor = slot?.animal;
  if (!ancestor) return 'Unknown';
  const bits = [sanitizeSingleLineText(ancestor.name || '', 120) || 'Unnamed'];
  if (ancestor.tattoo) bits.push(`#${sanitizeSingleLineText(ancestor.tattoo, 60)}`);
  if (ancestor.variety) bits.push(sanitizeSingleLineText(ancestor.variety, 80));
  return bits.join(' · ');
}

function renderSaleCardHtml(
  animal: Animal,
  snapshot: WorkspaceSnapshot,
  options: {
    includePrice: boolean;
    includeCoi: boolean;
    include3GenPedigree: boolean;
    includeThumbnails: boolean;
    currencyCode: string;
    todayIso: string;
  }
): { html: string; hasPhoto: boolean } {
  const profile = resolveSpeciesProfile(animal.species, snapshot.speciesProfiles);
  const herdById = new Map<string, Animal>(
    snapshot.animals
      .filter((row) => row.species.trim().toLowerCase() === animal.species.trim().toLowerCase())
      .map((row) => [row.id, row])
  );
  const name = sanitizeSingleLineText(animal.name || '', 120) || 'Unnamed animal';
  const tattoo = sanitizeSingleLineText(animal.tattoo || '', 60);
  const species = sanitizeSingleLineText(animal.species || '', 80);
  const breed = sanitizeSingleLineText(animal.breed || '', 120);
  const variety = sanitizeSingleLineText(animal.variety || '', 120);
  const sexLabel = formatSexForSpecies(animal.sex, profile);
  const dobLabel = animal.birthDateIso ? formatReadableDate(animal.birthDateIso) : '';
  const ageLabel = formatSaleSheetAge(animal.birthDateIso, options.todayIso);
  const photoUrl = pickSalePhotoUrl(
    animal.id,
    snapshot.animalPhotos ?? [],
    options.includeThumbnails
  );
  const altText = variety || breed ? `Photo of ${name}, ${variety || breed}` : `Photo of ${name}`;

  const priceLine =
    options.includePrice && animal.askingPriceCents && animal.askingPriceCents > 0
      ? `<div class="price-row"><span class="price-label">Price</span><span class="price-value">${escapeSafeHtml(
          formatCurrencyCents(animal.askingPriceCents, options.currencyCode)
        )}</span></div>`
      : options.includePrice
        ? `<div class="price-row"><span class="price-label">Price</span><span class="price-value">Ask for price</span></div>`
        : '';

  let coiHtml = '';
  if (options.includeCoi) {
    const coi = calculateAnimalCoi(animal, herdById);
    coiHtml = `<span class="badge badge-coi">COI ${escapeSafeHtml(coi.coiPercent.toFixed(2))}% · ${escapeSafeHtml(
      coi.risk.label
    )}</span>`;
  }

  let pedigreeHtml = '';
  if (options.include3GenPedigree) {
    const slots = buildPedigreeSlots(animal, herdById, 3, profile);
    const slotMap = new Map<string, PedigreeSlot>();
    for (const slot of slots) slotMap.set(`${slot.generation}:${slot.slotIndex}`, slot);
    const sire = escapeSafeHtml(ancestorLine(slotMap.get('1:0')));
    const dam = escapeSafeHtml(ancestorLine(slotMap.get('1:1')));
    const grandparents = [
      ['PGS', ancestorLine(slotMap.get('2:0'))],
      ['PGD', ancestorLine(slotMap.get('2:1'))],
      ['MGS', ancestorLine(slotMap.get('2:2'))],
      ['MGD', ancestorLine(slotMap.get('2:3'))],
    ] as const;
    pedigreeHtml = `<div class="pedigree">
      <div class="pedigree-title">Three-generation pedigree</div>
      <dl class="pedigree-grid">
        <div><dt>Sire</dt><dd>${sire}</dd></div>
        <div><dt>Dam</dt><dd>${dam}</dd></div>
        ${grandparents
          .map(([role, line]) => `<div><dt>${role}</dt><dd>${escapeSafeHtml(line)}</dd></div>`)
          .join('')}
      </dl>
    </div>`;
  }

  const metaBits = [
    `<span class="badge">${escapeSafeHtml(sexLabel)}</span>`,
    dobLabel
      ? `<span class="badge">Born ${escapeSafeHtml(dobLabel)}${ageLabel ? ` · ${escapeSafeHtml(ageLabel)} old` : ''}</span>`
      : '',
    coiHtml,
  ]
    .filter(Boolean)
    .join('');

  const varietyLine = [breed, variety].filter(Boolean).join(' — ');
  const photoHtml = photoUrl
    ? `<div class="photo-wrap"><img class="photo" src="${photoUrl}" alt="${escapeSafeHtml(altText)}" loading="lazy" /></div>`
    : `<div class="photo-wrap photo-placeholder" aria-hidden="true"><span>${escapeSafeHtml(
        (name[0] || '?').toUpperCase()
      )}</span></div>`;

  const html = `<article class="card">
      ${photoHtml}
      <div class="card-body">
        <div class="eyebrow">${escapeSafeHtml(species)}${tattoo ? ` · #${escapeSafeHtml(tattoo)}` : ''}</div>
        <h2 class="animal-name">${escapeSafeHtml(name)}</h2>
        ${varietyLine ? `<div class="variety-line">${escapeSafeHtml(varietyLine)}</div>` : ''}
        <div class="badges">${metaBits}</div>
        ${priceLine}
        ${pedigreeHtml}
      </div>
    </article>`;

  return { html, hasPhoto: Boolean(photoUrl) };
}

/**
 * Builds the complete standalone "Available Animals" sale sheet for 2 to 8 selected animals.
 * Throws a `RangeError` when fewer than 2 selected animals exist in the snapshot.
 */
export function buildSaleSheetResult(
  snapshot: WorkspaceSnapshot,
  options: SaleSheetOptions
): SaleSheetResult {
  const settings = snapshot.settings;
  const todayIso =
    options.todayIso && YMD_DATE.test(options.todayIso) ? options.todayIso : todayDateIso();
  const includePrice = options.includePrice ?? true;
  const includeCoi = options.includeCoi ?? true;
  const include3GenPedigree = options.include3GenPedigree ?? false;
  const includeThumbnails = options.includeThumbnails ?? true;
  const currencyCode = normalizeCurrencyCode(settings.currencyCode, 'USD');

  const requestedIds = Array.from(new Set(options.selectedAnimalIds)).slice(
    0,
    SALE_SHEET_MAX_ANIMALS
  );
  const clampedToMax = new Set(options.selectedAnimalIds).size > SALE_SHEET_MAX_ANIMALS;
  const byId = new Map(snapshot.animals.map((animal) => [animal.id, animal]));
  const missingIds = requestedIds.filter((id) => !byId.has(id));
  const selected = requestedIds
    .map((id) => byId.get(id))
    .filter((animal): animal is Animal => Boolean(animal));

  if (selected.length < SALE_SHEET_MIN_ANIMALS) {
    throw new RangeError(
      `A sale sheet needs at least ${SALE_SHEET_MIN_ANIMALS} selected animals.`
    );
  }

  const sampleManaged = collectSampleManagedAnimalIds(snapshot.animals);
  const sampleAnimalNames = selected
    .filter((animal) => sampleManaged.has(animal.id))
    .map((animal) => sanitizeSingleLineText(animal.name || '', 120) || 'Unnamed animal');

  const workspaceTitle =
    sanitizeSingleLineText(settings.workspaceName, 160) || 'The Free Pedigree Project';
  const pageTitle = sanitizeSingleLineText(
    options.title || `${workspaceTitle} — Available Animals`,
    200
  );
  const contactLine = sanitizeSingleLineText(options.contactLine ?? '', 240).trim();

  let hasPhotosEmbedded = false;
  const cardsHtml = selected
    .map((animal) => {
      const rendered = renderSaleCardHtml(animal, snapshot, {
        includePrice,
        includeCoi,
        include3GenPedigree,
        includeThumbnails,
        currencyCode,
        todayIso,
      });
      if (rendered.hasPhoto) hasPhotosEmbedded = true;
      return rendered.html;
    })
    .join('\n');

  const sampleWarningHtml =
    sampleAnimalNames.length > 0
      ? `<aside class="warning" role="note">
          <strong>Sample records included:</strong> ${escapeSafeHtml(
            sampleAnimalNames.join(', ')
          )}. These are sample animals for testing, not real stock for sale.
        </aside>`
      : '';

  const contactHtml = contactLine
    ? `<p class="contact-line"><strong>Contact:</strong> ${escapeSafeHtml(contactLine)}</p>`
    : '';

  const countLabel = `${selected.length} animal${selected.length === 1 ? '' : 's'} available`;
  const html = renderHtmlDocument({
    title: escapeSafeHtml(pageTitle),
    language: 'en',
    styles: `
  :root, html, body { color-scheme: light only; background: #ffffff; color: #111111; margin: 0; padding: 0; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; font-size: 16px; line-height: 1.5; padding: 16px; }
  .sheet { max-width: 1080px; margin: 0 auto; }
  .sheet-header { border: 2px solid #1f4d3a; border-radius: 12px; padding: 16px 18px; margin-bottom: 16px; }
  .sheet-header h1 { margin: 0; font-size: 26px; line-height: 1.2; color: #143d2b; }
  .stats-line { margin: 6px 0 0; font-size: 14px; color: #333333; }
  .contact-line { margin: 8px 0 0; font-size: 14px; color: #111111; overflow-wrap: anywhere; }
  .warning { border: 2px solid #8a5a00; background: #fff7e0; color: #3d2800; border-radius: 12px; padding: 12px 14px; margin-bottom: 16px; font-size: 14px; }
  .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; }
  .card { border: 1.5px solid #8a9a90; border-radius: 12px; overflow: hidden; background: #ffffff; display: flex; flex-direction: column; break-inside: avoid; }
  .photo-wrap { width: 100%; aspect-ratio: 4 / 3; background: #f1f3f0; border-bottom: 1px solid #8a9a90; display: flex; align-items: center; justify-content: center; overflow: hidden; }
  .photo { width: 100%; height: 100%; object-fit: cover; display: block; }
  .photo-placeholder span { font-size: 48px; font-weight: 700; color: #1f4d3a; }
  .card-body { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 8px; }
  .eyebrow { font-size: 12px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #335243; }
  .animal-name { margin: 0; font-size: 22px; line-height: 1.2; color: #111111; overflow-wrap: anywhere; }
  .variety-line { font-size: 14px; color: #333333; }
  .badges { display: flex; flex-wrap: wrap; gap: 6px; }
  .badge { display: inline-block; font-size: 13px; font-weight: 600; padding: 3px 9px; border-radius: 999px; border: 1px solid #5f6f66; background: #ffffff; color: #111111; }
  .badge-coi { border-color: #143d2b; background: #eef5f0; color: #143d2b; }
  .price-row { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; border-top: 1px solid #c3ccc6; padding-top: 8px; }
  .price-label { font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #335243; }
  .price-value { font-size: 19px; font-weight: 700; color: #111111; }
  .pedigree { border: 1px solid #8a9a90; border-radius: 10px; padding: 10px 12px; background: #f8faf8; }
  .pedigree-title { font-size: 12px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #335243; margin-bottom: 6px; }
  .pedigree-grid { margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 6px 10px; font-size: 13px; }
  .pedigree-grid dt { font-weight: 700; color: #335243; font-size: 12px; }
  .pedigree-grid dd { margin: 0; color: #111111; overflow-wrap: anywhere; }
  .sheet-footer { margin-top: 20px; padding-top: 10px; border-top: 1px solid #8a9a90; font-size: 13px; color: #333333; }
  @media (max-width: 640px) {
    body { padding: 12px; }
    .cards { grid-template-columns: 1fr; }
    .sheet-header h1 { font-size: 22px; }
    .pedigree-grid { grid-template-columns: 1fr; }
  }
  @media print {
    body { padding: 0; }
    .card { break-inside: avoid; }
  }
`,
    metaTags: defaultHtmlMetaTags({ viewport: '1.0' }),
    body: `<main class="sheet">
    <header class="sheet-header">
      <h1>${escapeSafeHtml(pageTitle)}</h1>
      <p class="stats-line">${escapeSafeHtml(countLabel)} · Updated ${escapeSafeHtml(
        formatReadableDate(todayIso)
      )}</p>
      ${contactHtml}
    </header>
    ${sampleWarningHtml}
    <section class="cards" aria-label="Available animals">
${cardsHtml}
    </section>
    <footer class="sheet-footer">Created with The Free Pedigree Project. This page works offline with no external files.</footer>
  </main>`,
  });

  return {
    html,
    filename: buildSaleSheetFileName(settings.workspaceName, todayIso),
    animalCount: selected.length,
    selectedCount: selected.length,
    clampedToMax,
    missingIds,
    sampleAnimalNames,
    hasPhotosEmbedded,
  };
}

/** Convenience wrapper that returns only the generated HTML string. */
export function generateSaleSheetHtml(
  snapshot: WorkspaceSnapshot,
  options: SaleSheetOptions
): string {
  return buildSaleSheetResult(snapshot, options).html;
}
