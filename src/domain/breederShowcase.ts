/**
 * PART 1 — FOR HUMANS: Builds a stand-alone breeder showcase page.
 * PART 2 — FOR AI / DEVELOPERS: Builds a stand-alone breeder showcase page.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  AnimalWithdrawalEvaluation,
  buildWithdrawalByAnimalMap,
} from './alerts';
import { formatCompactCarrierDisclosure } from './carrierGenetics';
import { formatGenotypeArray } from './geneticsEngine';
import { formatGrandChampionNumber } from './grandChampionLabel';
import {
  escapeSafeHtml,
  foldSearchText,
  sanitizePlainText,
  sanitizeSafeExternalHttpUrl,
  sanitizeSafeRasterImageDataUrl,
  sanitizeSingleLineText,
  slugifySegment as sanitizeShowcaseFileSlug,
} from './inputSanitization';
import {
  Animal,
  AnimalPhoto,
  AnimalReservation,
  WorkspaceSnapshot,
  formatCurrencyCents,
  formatPedigreeWeight,
  formatReadableDate,
  formatSexForSpecies,
  isAnimalAvailableForSale,
  isSameSpecies,
  normalizeCurrencyCode,
  resolveSpeciesProfile,
  resolveSpeciesWeightUnit,
  todayDateIso,
  YMD_DATE,
} from './models';
import {
  buildPedigreeSlots,
  buildSpeciesHerdMap,
  calculateAnimalCoi,
  getPedigreeCompletenessSummary,
  PedigreeSlot,
} from './pedigreeCalculator';
import {
  PedigreeColorPresetId,
  resolvePedigreePrintTheme,
} from './pedigreePrintStyles';
import { renderQrSvg } from '@askkim/qr-codes/qrCode';
import { computeAnimalShowSummary, formatLegCount } from '@askkim/pedigree-shows/showResults';
import { buildWoolHarvestSummaryByAnimalId, formatWoolWeightSummary } from '@askkim/wool/woolFiber';
import type { AnimalWoolSummary } from '@askkim/wool/woolFiber';
import { defaultHtmlMetaTags, renderHtmlDocument } from '@engine/render/htmlDocument';
import {
  buildBreederShowcaseBodyHtml,
  buildBreederShowcaseCardsHtml,
  buildBreederShowcaseFilterBarHtml,
  buildBreederShowcaseStockSheetRowsHtml,
  buildBreederShowcaseStyles,
} from './breederShowcaseContent';

export type BreederShowcaseLayoutMode = 'showcase_and_sheet' | 'stock_sheet_only';

/** A sale sheet holds at least this many selected animals. Shared with `saleSheetExport.ts`. */
export const SALE_SHEET_MIN_ANIMALS = 2;
/** A sale sheet holds at most this many selected animals. Shared with `saleSheetExport.ts`. */
export const SALE_SHEET_MAX_ANIMALS = 8;

interface BreederShowcaseOptions {
  speciesName?: string;
  selectedAnimalIds?: string[];
  includePhotos?: boolean;
  preferThumbnails?: boolean;
  includePedigreeSummary?: boolean;
  includeGenotypes?: boolean;
  includeContactInfo?: boolean;
  appBaseUrl?: string;
  includeQrCode?: boolean;
  layoutMode?: BreederShowcaseLayoutMode;
  colorPreset?: PedigreeColorPresetId;
  todayIso?: string;
  title?: string;
  subtitle?: string;
  woolModuleVisible?: boolean;
  watermark?: string;
}

interface BreederShowcaseResult {
  html: string;
  filename: string;
  animalCount: number;
  speciesNames: string[];
  reservedCount: number;
  activeWithdrawalWarnings: string[];
  hasPhotosEmbedded: boolean;
}

export function buildBreederShowcaseFileName(
  workspaceName: string | undefined,
  speciesName?: string,
  dateIso: string = todayDateIso()
): string {
  const workspaceSlug = sanitizeShowcaseFileSlug(workspaceName ?? '', 'breeder');
  const spSlug = speciesName?.trim()
    ? `-${sanitizeShowcaseFileSlug(speciesName ?? '', 'stock')}`
    : '';
  const dateSlug = YMD_DATE.test(dateIso) ? dateIso : todayDateIso();
  return `${workspaceSlug}${spSlug}-for-sale-showcase-${dateSlug}.html`;
}

function sanitizeSafeEmail(rawEmail: string | undefined): string {
  const clean = sanitizeSingleLineText(rawEmail || '', 160).replace(/[\s<>"'()\\]/g, '');
  if (!clean || !clean.includes('@') || clean.startsWith('@') || clean.endsWith('@')) {
    return '';
  }
  return clean;
}

function sanitizeSafeTelHref(rawPhone: string | undefined): { display: string; href: string } {
  const display = sanitizeSingleLineText(rawPhone || '', 80);
  if (!display) return { display: '', href: '' };
  const telChars = display.replace(/[^0-9+().\- ]/g, '').trim();
  const digits = telChars.replace(/\D/g, '');
  if (digits.length < 7) return { display, href: '' };
  return {
    display,
    href: `tel:${telChars.replace(/\s+/g, '')}`,
  };
}

function resolveReservationBadgeForAnimal(
  animalId: string,
  reservations: AnimalReservation[]
): { label: string; kind: 'hold' | 'reserved' } | null {
  for (const res of reservations) {
    if (res.animalId !== animalId) continue;
    if (res.status === 'Cancelled' || res.status === 'Picked Up / Completed') continue;
    if (res.status === 'Deposit Paid' || res.status === 'Paid in Full' || res.status === 'Ready for Pickup') {
      return { label: 'Reserved', kind: 'reserved' };
    }
    return { label: 'On Hold', kind: 'hold' };
  }
  return null;
}

function pickBestAnimalPhotoUrl(
  animalId: string,
  photos: AnimalPhoto[],
  preferThumbnails: boolean
): string {
  const matching = photos
    .filter((p) => p.animalId === animalId)
    .sort((a, b) => {
      if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
      return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    });
  for (const p of matching) {
    const candidate = preferThumbnails
      ? p.thumbnailDataUrl || p.dataUrl
      : p.dataUrl || p.thumbnailDataUrl;
    const safe = sanitizeSafeRasterImageDataUrl(candidate);
    if (safe) return safe;
  }
  return '';
}

function formatAncestorLine(slot: PedigreeSlot | undefined): string {
  const anc = slot?.animal;
  if (!anc) return 'Unknown';
  const bits = [anc.name];
  if (anc.tattoo) bits.push(`#${anc.tattoo}`);
  if (anc.variety) bits.push(anc.variety);
  if (formatGrandChampionNumber(anc.grandChampionNumber)) {
    bits.push(formatGrandChampionNumber(anc.grandChampionNumber));
  }
  return bits.join(' · ');
}

function buildMailtoHref(
  email: string,
  subjectText: string,
  bodyText: string
): string {
  if (!email) return '';
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subjectText)}&body=${encodeURIComponent(bodyText)}`;
}

export function buildBreederShowcaseResult(
  snapshot: WorkspaceSnapshot,
  options: BreederShowcaseOptions = {}
): BreederShowcaseResult {
  const { settings } = snapshot;
  const scopedSpecies = options.speciesName?.trim() || '';
  const todayIso =
    options.todayIso && YMD_DATE.test(options.todayIso)
      ? options.todayIso
      : todayDateIso();
  const includePhotos = options.includePhotos ?? true;
  const preferThumbnails = options.preferThumbnails ?? false;
  const includePedigreeSummary = options.includePedigreeSummary ?? true;
  const includeGenotypes = options.includeGenotypes ?? false;
  const includeContactInfo = options.includeContactInfo ?? true;
  const layoutMode: BreederShowcaseLayoutMode = options.layoutMode ?? 'showcase_and_sheet';
  const woolModuleVisible = options.woolModuleVisible === true;

  const selectedSet =
    options.selectedAnimalIds && options.selectedAnimalIds.length > 0
      ? new Set(options.selectedAnimalIds)
      : null;

  const forSaleAnimals = snapshot.animals
    .filter((a) => {
      if (!isAnimalAvailableForSale(a)) return false;
      if (scopedSpecies && !isSameSpecies(a.species, scopedSpecies)) return false;
      if (selectedSet && !selectedSet.has(a.id)) return false;
      return true;
    })
    .sort((a, b) => {
      const spCmp = a.species.localeCompare(b.species);
      if (spCmp !== 0) return spCmp;
      const breedCmp = (a.breed || '').localeCompare(b.breed || '');
      if (breedCmp !== 0) return breedCmp;
      return a.name.localeCompare(b.name);
    });

  const speciesNames = Array.from(new Set(forSaleAnimals.map((a) => a.species))).sort((a, b) =>
    a.localeCompare(b)
  );
  const sexesPresent = Array.from(new Set(forSaleAnimals.map((a) => a.sex))).filter(
    (s) => s === 'Male' || s === 'Female'
  );

  const theme = resolvePedigreePrintTheme(
    { colorPreset: options.colorPreset ?? 'classic_sage' },
    settings.customColors
  );
  const currencyCode = normalizeCurrencyCode(settings.currencyCode, 'USD');
  const workspaceTitle = sanitizeSingleLineText(settings.workspaceName, 160) || 'The Free Pedigree Project';
  const breederDisplay = sanitizeSingleLineText(settings.breederName, 160);
  const safeLogo = sanitizeSafeRasterImageDataUrl(settings.breederLogoDataUrl);

  const safeEmail = includeContactInfo ? sanitizeSafeEmail(settings.breederEmail) : '';
  const safeTel = includeContactInfo ? sanitizeSafeTelHref(settings.breederPhone) : { display: '', href: '' };
  const safeLocation = includeContactInfo
    ? sanitizeSingleLineText(settings.breederLocation || '', 160)
    : '';
  const safeWebsite = includeContactInfo
    ? sanitizeSafeExternalHttpUrl(settings.breederWebsite || '')
    : '';
  const tagline = sanitizeSingleLineText(
    options.subtitle || settings.showcaseTagline || '',
    240
  );
  const pageTitle = sanitizeSingleLineText(
    options.title ||
      (scopedSpecies ? `${workspaceTitle} — ${scopedSpecies} Available Stock` : `${workspaceTitle} — Available Stock Showcase`),
    200
  );

  const safeAppBaseUrl = sanitizeSafeExternalHttpUrl(options.appBaseUrl || '');
  const qrUrl = options.includeQrCode && safeAppBaseUrl ? safeWebsite || safeAppBaseUrl : '';
  const qrSvg = qrUrl
    ? renderQrSvg(qrUrl, {
        sizePx: 68,
        quietZone: 2,
        ariaLabel: `QR code for ${workspaceTitle}`,
        className: 'qr-svg',
      })
    : '';

  const withdrawalByAnimal = buildWithdrawalByAnimalMap(snapshot.careLogs, { todayIso });
  const woolByAnimalId: Map<string, AnimalWoolSummary> =
    woolModuleVisible && snapshot.woolHarvests && snapshot.woolHarvests.length > 0
      ? buildWoolHarvestSummaryByAnimalId(snapshot.woolHarvests)
      : new Map();

  const herdMapBySpeciesKey = new Map<string, Map<string, Animal>>();
  const getHerdMapFor = (speciesName: string): Map<string, Animal> => {
    const key = speciesName.trim().toLowerCase();
    let map = herdMapBySpeciesKey.get(key);
    if (!map) {
      map = buildSpeciesHerdMap(snapshot.animals, speciesName);
      herdMapBySpeciesKey.set(key, map);
    }
    return map;
  };

  let reservedCount = 0;
  let embeddedPhotoCount = 0;
  let anyGenotypeShown = false;
  const activeWithdrawalWarnings: string[] = [];

  interface PreparedSaleEntry {
    animal: Animal;
    sexLabel: string;
    breedVariety: string;
    priceText: string;
    weightText: string;
    dobText: string;
    photoUrl: string;
    reservation: { label: string; kind: 'hold' | 'reserved' } | null;
    withdrawal: AnimalWithdrawalEvaluation | undefined;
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

  const prepared: PreparedSaleEntry[] = forSaleAnimals.map((animal) => {
    const sp = resolveSpeciesProfile(animal.species, snapshot.speciesProfiles);
    const unit = resolveSpeciesWeightUnit(sp, settings);
    const herdMap = getHerdMapFor(animal.species);
    const coi = calculateAnimalCoi(animal, herdMap);
    const comp = getPedigreeCompletenessSummary(coi);
    const slots = includePedigreeSummary
      ? buildPedigreeSlots(animal, herdMap, 3, sp)
      : [];
    const slotMap = new Map<string, PedigreeSlot>();
    for (const sl of slots) {
      slotMap.set(`${sl.generation}:${sl.slotIndex}`, sl);
    }

    const reservation = resolveReservationBadgeForAnimal(
      animal.id,
      snapshot.animalReservations ?? []
    );
    if (reservation) reservedCount++;

    const withdrawal = withdrawalByAnimal.get(animal.id);
    if (withdrawal?.isActive) {
      activeWithdrawalWarnings.push(
        `${animal.name}${animal.tattoo ? ` (${animal.tattoo})` : ''} is under active medication withdrawal until ${formatReadableDate(withdrawal.clearDateIso)} (${withdrawal.medicationSummary}).`
      );
    }

    const photoUrl = includePhotos
      ? pickBestAnimalPhotoUrl(animal.id, snapshot.animalPhotos ?? [], preferThumbnails)
      : '';
    if (photoUrl) embeddedPhotoCount++;

    const showSummary = computeAnimalShowSummary(
      animal,
      snapshot.shows ?? [],
      snapshot.careLogs ?? []
    );
    const honors: string[] = [];
    if (animal.registrationNumber) honors.push(`Reg ${animal.registrationNumber}`);
    if (formatGrandChampionNumber(animal.grandChampionNumber)) {
      honors.push(formatGrandChampionNumber(animal.grandChampionNumber));
    }
    if (showSummary.effectiveLegs > 0) {
      honors.push(formatLegCount(showSummary.effectiveLegs));
    }
    if (showSummary.awardsSummaryText) honors.push(showSummary.awardsSummaryText);

    const woolSum = woolByAnimalId.get(animal.id);
    const woolLine =
      woolModuleVisible && woolSum && (woolSum.harvestCount > 0 || woolSum.highestIagarbScore)
        ? formatWoolWeightSummary(woolSum, { compact: true })
        : '';

    const genotypeText = includeGenotypes
      ? animal.genotypeRaw || formatGenotypeArray(animal.genotype)
      : '';
    if (genotypeText || animal.rufusLevel) {
      anyGenotypeShown = true;
    }

    const carrierLine = formatCompactCarrierDisclosure(animal, {
      herdById: herdMap,
      includeLineage: true,
      includeCleared: true,
    });

    const priceText =
      animal.askingPriceCents && animal.askingPriceCents > 0
        ? formatCurrencyCents(animal.askingPriceCents, currencyCode)
        : 'Inquire for Price';

    const sexLabel = formatSexForSpecies(animal.sex, sp);
    const breedVariety = [animal.breed, animal.variety].filter(Boolean).join(' — ');
    const weightText =
      animal.weightGrams > 0 ? formatPedigreeWeight(animal.weightGrams, unit, false) : '';
    const dobText = animal.birthDateIso ? formatReadableDate(animal.birthDateIso) : '';
    const saleNotesText = sanitizePlainText(animal.saleNotes || '', 1_500).trim();

    const inquiryHref = safeEmail
      ? buildMailtoHref(
          safeEmail,
          `Inquiry: ${animal.name}${animal.tattoo ? ` (#${animal.tattoo})` : ''} — ${workspaceTitle}`,
          `Hello${breederDisplay ? ` ${breederDisplay}` : ''},\n\nI saw ${animal.name} (${animal.species}${breedVariety ? `, ${breedVariety}` : ''}, listed at ${priceText}) in your ${workspaceTitle} showcase and would like to ask about availability.\n`
        )
      : '';

    const searchBlob = foldSearchText(
      [
        animal.name,
        animal.tattoo,
        animal.species,
        animal.breed,
        animal.variety,
        sexLabel,
        saleNotesText,
        formatAncestorLine(slotMap.get('1:0')),
        formatAncestorLine(slotMap.get('1:1')),
      ]
        .filter(Boolean)
        .join(' ')
    );

    return {
      animal,
      sexLabel,
      breedVariety,
      priceText,
      weightText,
      dobText,
      photoUrl,
      reservation,
      withdrawal,
      sireLine: formatAncestorLine(slotMap.get('1:0')),
      damLine: formatAncestorLine(slotMap.get('1:1')),
      pgsLine: formatAncestorLine(slotMap.get('2:0')),
      pgdLine: formatAncestorLine(slotMap.get('2:1')),
      mgsLine: formatAncestorLine(slotMap.get('2:2')),
      mgdLine: formatAncestorLine(slotMap.get('2:3')),
      coiText: `${coi.coiPercent.toFixed(2)}% (${coi.risk.label})`,
      completenessText: `${comp.known3Gen}/${comp.max3Gen} 3-gen`,
      honors,
      woolLine,
      genotypeText,
      carrierLine,
      saleNotesText,
      inquiryHref,
      searchBlob,
    };
  });

  const cardsHtml = buildBreederShowcaseCardsHtml(prepared, {
    includePedigreeSummary,
    watermark: options.watermark,
  });

  const stockSheetRowsHtml = buildBreederShowcaseStockSheetRowsHtml(prepared);

  const contactChips: string[] = [];
  if (breederDisplay) {
    contactChips.push(`<span class="contact-chip"><strong>Breeder:</strong> ${escapeSafeHtml(breederDisplay)}</span>`);
  }
  if (safeLocation) {
    contactChips.push(`<span class="contact-chip"><strong>Location:</strong> ${escapeSafeHtml(safeLocation)}</span>`);
  }
  if (safeEmail) {
    contactChips.push(
      `<a class="contact-chip link" href="mailto:${encodeURIComponent(safeEmail)}">${escapeSafeHtml(safeEmail)}</a>`
    );
  }
  if (safeTel.display) {
    contactChips.push(
      safeTel.href
        ? `<a class="contact-chip link" href="${escapeSafeHtml(safeTel.href)}">${escapeSafeHtml(safeTel.display)}</a>`
        : `<span class="contact-chip">${escapeSafeHtml(safeTel.display)}</span>`
    );
  }
  if (safeWebsite) {
    contactChips.push(
      `<a class="contact-chip link" href="${escapeSafeHtml(safeWebsite)}" target="_blank" rel="noopener noreferrer">${escapeSafeHtml(safeWebsite.replace(/^https?:\/\//i, ''))}</a>`
    );
  }

  const filterBarHtml = buildBreederShowcaseFilterBarHtml({
    layoutMode,
    animalCount: prepared.length,
    speciesNames,
    sexesPresent,
  });

  const emptyStateHtml = `<section class="empty-state">
    <h2>No Animals Currently Listed For Sale</h2>
    <p>Mark active animals as <strong>Available For Sale</strong> inside the Animal Editor in The Free Pedigree Project${scopedSpecies ? ` (filter: ${escapeSafeHtml(scopedSpecies)})` : ''}, then re-export this standalone storefront HTML page.</p>
  </section>`;

  const mainContentHtml =
    prepared.length === 0
      ? emptyStateHtml
      : layoutMode === 'stock_sheet_only'
      ? `<section class="sheet-section" aria-label="Buyer Stock Sheet">
          <table class="stock-table">
            <thead>
              <tr>
                <th>Animal / ID</th>
                <th>Species &amp; Variety</th>
                <th>Sex</th>
                <th>DOB / Weight</th>
                <th>Parents (Sire / Dam)</th>
                <th>COI</th>
                <th>Asking Price</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>${stockSheetRowsHtml}</tbody>
          </table>
        </section>`
      : `<section id="showcase-cards-view" class="cards-grid" aria-label="Available Stock Cards">
          ${cardsHtml}
        </section>
        <section id="showcase-sheet-view" class="sheet-section sheet-print-block hidden-screen" aria-label="Printable Buyer Stock Sheet">
          <h2 class="sheet-heading">Compact Buyer Stock Sheet (${prepared.length} Head)</h2>
          <table class="stock-table">
            <thead>
              <tr>
                <th>Animal / ID</th>
                <th>Species &amp; Variety</th>
                <th>Sex</th>
                <th>DOB / Weight</th>
                <th>Parents (Sire / Dam)</th>
                <th>COI</th>
                <th>Asking Price</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>${stockSheetRowsHtml}</tbody>
          </table>
        </section>
        <div id="showcase-no-match" class="empty-state hidden-all">
          <h3>No matching stock found</h3>
          <p>Try clearing the search box or switching species/sex filters.</p>
        </div>`;

  const progressiveScriptHtml =
    layoutMode === 'showcase_and_sheet' && prepared.length > 0
      ? `<script>
(function () {
  var searchEl = document.getElementById('showcase-search');
  var speciesEl = document.getElementById('showcase-species');
  var sexEl = document.getElementById('showcase-sex');
  var countEl = document.getElementById('showcase-count');
  var cardsWrap = document.getElementById('showcase-cards-view');
  var sheetWrap = document.getElementById('showcase-sheet-view');
  var emptyWrap = document.getElementById('showcase-no-match');
  var btnCards = document.getElementById('btn-view-cards');
  var btnSheet = document.getElementById('btn-view-sheet');
  if (!cardsWrap || !sheetWrap) return;

  var cards = Array.prototype.slice.call(cardsWrap.querySelectorAll('.showcase-card'));
  var rows = Array.prototype.slice.call(sheetWrap.querySelectorAll('.sheet-row'));
  var total = cards.length;

  function foldText(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\\u0300-\\u036f]/g, '')
      .toLowerCase()
      .replace(/[-_]+/g, ' ')
      .replace(/\\s+/g, ' ')
      .trim();
  }

  function matches(el, q, sp, sx) {
    var elSp = el.getAttribute('data-species') || '';
    var elSx = el.getAttribute('data-sex') || '';
    var elText = foldText(el.getAttribute('data-search') || '');
    if (sp && elSp !== sp) return false;
    if (sx && elSx !== sx) return false;
    if (q && elText.indexOf(q) === -1) return false;
    return true;
  }

  function applyFilters() {
    var q = searchEl ? foldText(searchEl.value) : '';
    var sp = speciesEl ? String(speciesEl.value || '').toLowerCase() : '';
    var sx = sexEl ? String(sexEl.value || '').toLowerCase() : '';
    var shown = 0;
    for (var i = 0; i < cards.length; i++) {
      var ok = matches(cards[i], q, sp, sx);
      cards[i].style.display = ok ? '' : 'none';
      if (rows[i]) rows[i].style.display = ok ? '' : 'none';
      if (ok) shown++;
    }
    if (countEl) countEl.textContent = 'Showing ' + shown + ' of ' + total;
    if (emptyWrap) {
      if (shown === 0) {
        emptyWrap.classList.remove('hidden-all');
      } else {
        emptyWrap.classList.add('hidden-all');
      }
    }
  }

  function setMode(mode) {
    if (mode === 'sheet') {
      cardsWrap.classList.add('hidden-screen');
      sheetWrap.classList.remove('hidden-screen');
      if (btnCards) { btnCards.classList.remove('active'); btnCards.setAttribute('aria-pressed', 'false'); }
      if (btnSheet) { btnSheet.classList.add('active'); btnSheet.setAttribute('aria-pressed', 'true'); }
    } else {
      cardsWrap.classList.remove('hidden-screen');
      sheetWrap.classList.add('hidden-screen');
      if (btnCards) { btnCards.classList.add('active'); btnCards.setAttribute('aria-pressed', 'true'); }
      if (btnSheet) { btnSheet.classList.remove('active'); btnSheet.setAttribute('aria-pressed', 'false'); }
    }
  }

  if (searchEl) searchEl.addEventListener('input', applyFilters);
  if (speciesEl) speciesEl.addEventListener('change', applyFilters);
  if (sexEl) sexEl.addEventListener('change', applyFilters);
  if (btnCards) btnCards.addEventListener('click', function () { setMode('cards'); });
  if (btnSheet) btnSheet.addEventListener('click', function () { setMode('sheet'); });
})();
</script>`
      : '';

  const html = renderHtmlDocument({
    title: `${escapeSafeHtml(pageTitle)}`,
    styles: buildBreederShowcaseStyles(theme),
    body: buildBreederShowcaseBodyHtml({
      safeLogo,
      workspaceTitle,
      pageTitle,
      tagline,
      animalCount: prepared.length,
      speciesNames,
      todayIso,
      contactChips,
      qrSvg,
      qrUrl,
      filterBarHtml,
      mainContentHtml,
      breederDisplay,
      anyGenotypeShown,
      progressiveScriptHtml,
    }),
    metaTags: defaultHtmlMetaTags({ viewport: '1.0', preserveAccentInk: true }),
  });

  return {
    html,
    filename: buildBreederShowcaseFileName(settings.workspaceName, scopedSpecies || undefined, todayIso),
    animalCount: prepared.length,
    speciesNames,
    reservedCount,
    activeWithdrawalWarnings,
    hasPhotosEmbedded: embeddedPhotoCount > 0,
  };
}

export function generateBreederShowcaseHtml(
  snapshot: WorkspaceSnapshot,
  options: BreederShowcaseOptions = {}
): string {
  return buildBreederShowcaseResult(snapshot, options).html;
}
