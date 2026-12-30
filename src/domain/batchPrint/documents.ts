/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the batch-print documents: cage cards, stacked pedigrees, mini pedigrees, photo cards and compact ancestor tables.
 * PART 2 — FOR AI / DEVELOPERS: HTML document builders for the batch print layouts; called by `generate.ts`.
 */

import { buildPedigreeSubjectGenetics, formatCompactCarrierDisclosure } from '../carrierGenetics';
import { renderPedigreeAncestorCell } from '../pedigreeAncestorCell';
import { formatGenotypeArray } from '../geneticsEngine';
import { formatGrandChampionNumber } from '../grandChampionLabel';
import { formatLegCount } from '@askkim/pedigree-shows/showResults';
import {
  escapeSafeHtml as escapeHtml,
  sanitizeSafeRasterImageDataUrl,
} from '../inputSanitization';
import {
  Animal,
  WorkspaceSettings,
  chunkArray,
  formatBreedVariety,
  formatReadableDate,
  formatSexForSpecies,
  formatWeight,
  getSpeciesIdentifierLabels,
  SpeciesProfile,
  todayDateIso,
  WeightUnit,
} from '../models';
import {
  buildPedigreeSlots,
  createSpeciesCoiEvaluator,
  PedigreeSlot,
} from '../pedigreeCalculator';
import { buildAnimalProfileDeepLink, renderQrSvg } from '@askkim/qr-codes/qrCode';
import { defaultHtmlMetaTags, renderHtmlDocument } from '@engine/render/htmlDocument';

import {
  buildCompact3GenTableHtml,
  cageCardsStyles,
  formatWeightIfEnabled,
  miniPedigree4UpStyles,
  photoCards4x6Styles,
  stackedPedigreeStyles,
} from './batchPrintMarkup';
import { BatchPrintLayout } from './layouts';
import { BatchPrintOptions } from './options';

function resolveSafePhoto(
  animalId: string,
  includePhotos: boolean,
  photoDataUrlByAnimalId?: Readonly<Record<string, string | undefined>>
): string {
  if (!includePhotos || !photoDataUrlByAnimalId) return '';
  return sanitizeSafeRasterImageDataUrl(photoDataUrlByAnimalId[animalId]);
}

export function buildCageCardsDocument(params: {
  subjects: Animal[];
  herdById: Map<string, Animal>;
  sp: SpeciesProfile;
  settings: WorkspaceSettings;
  weightUnit: WeightUnit;
  options: BatchPrintOptions;
  photoDataUrlByAnimalId?: Readonly<Record<string, string | undefined>>;
  appBaseUrl?: string;
}): string {
  const {
    subjects,
    herdById,
    sp,
    settings,
    weightUnit,
    options,
    photoDataUrlByAnimalId,
    appBaseUrl,
  } = params;
  const idLabels = getSpeciesIdentifierLabels(sp.name);
  const pages = chunkArray(subjects, 8);
  const cutClass = options.includeCutLines ? 'with-cut-lines' : 'no-cut-lines';

  const pagesHtml = pages
    .map((pageAnimals, pageIdx) => {
      const cardsHtml = pageAnimals
        .map((animal) => {
          const sire = animal.sireId ? herdById.get(animal.sireId) : undefined;
          const dam = animal.damId ? herdById.get(animal.damId) : undefined;
          const safePhoto = resolveSafePhoto(
            animal.id,
            options.includePhotos,
            photoDataUrlByAnimalId
          );
          const profileUrl =
            (options.includeQrCodes || options.layout === 'qr_cards') && appBaseUrl
              ? buildAnimalProfileDeepLink(appBaseUrl, animal)
              : '';
          const qrSvg = profileUrl
            ? renderQrSvg(profileUrl, {
                sizePx: 66,
                quietZone: 2,
                ariaLabel: `QR code to open ${animal.name || animal.tattoo || 'animal'} profile`,
                className: 'cage-qr-svg',
              })
            : '';
          const geno = options.showGenotypes
            ? animal.genotypeRaw || formatGenotypeArray(animal.genotype)
            : '';
          const carrierText = formatCompactCarrierDisclosure(animal, {
            herdById,
            includeCleared: false,
            ultraCompact: true,
            maxItemsPerGroup: 2,
          });
          const weightText = formatWeightIfEnabled(
            animal.weightGrams,
            weightUnit,
            options.showWeights
          );

          const regBits = [
            animal.registrationNumber ? `Reg: ${escapeHtml(animal.registrationNumber)}` : '',
            formatGrandChampionNumber(animal.grandChampionNumber)
              ? escapeHtml(formatGrandChampionNumber(animal.grandChampionNumber))
              : '',
            animal.legsCount > 0 ? escapeHtml(formatLegCount(animal.legsCount)) : '',
          ].filter(Boolean);

          const bottomMonoBits = [
            weightText ? `Wt: ${escapeHtml(weightText)}` : '',
            ...regBits,
            geno ? `${escapeHtml(geno)} (genetics in dev)` : '',
          ].filter(Boolean);

          return `<article class="cage-card ${cutClass}">
            <div class="cage-top">
              <span class="cage-tattoo">${escapeHtml(animal.tattoo || 'NO-ID')}</span>
              <span class="cage-loc">${escapeHtml(animal.cageLocation || settings.workspaceName || sp.name)}</span>
            </div>
            <div class="cage-body">
              ${
                safePhoto
                  ? `<img class="cage-photo" src="${safePhoto}" alt="${escapeHtml(animal.name)}" />`
                  : ''
              }
              <div class="cage-info">
                <div class="cage-name">${escapeHtml(animal.name)}</div>
                <div class="cage-row">
                  <span>${escapeHtml(formatBreedVariety(animal.breed, animal.variety) || sp.name)}</span>
                  <span><strong>${escapeHtml(formatSexForSpecies(animal.sex, sp))}</strong></span>
                </div>
                <div class="cage-row cage-sub">
                  <span>DOB: ${escapeHtml(formatReadableDate(animal.birthDateIso))}</span>
                  <span>${escapeHtml(idLabels.shortLabel)}: ${escapeHtml(animal.tattoo || 'Unmarked')}</span>
                </div>
                <div class="cage-parent"><strong>Sire:</strong> ${escapeHtml(sire ? `${sire.name}${sire.tattoo ? ` (${sire.tattoo})` : ''}` : 'Unknown')}</div>
                <div class="cage-parent"><strong>Dam:</strong> ${escapeHtml(dam ? `${dam.name}${dam.tattoo ? ` (${dam.tattoo})` : ''}` : 'Unknown')}</div>
              </div>
              ${
                qrSvg
                  ? `<div class="cage-qr" data-qr-url="${escapeHtml(profileUrl)}">
                      ${qrSvg}
                      <span class="cage-qr-cap">Scan</span>
                    </div>`
                  : ''
              }
            </div>
            ${
              bottomMonoBits.length > 0
                ? `<div class="cage-mono">${bottomMonoBits.join(' &middot; ')}</div>`
                : ''
            }
            ${
              carrierText
                ? `<div class="cage-carrier">${escapeHtml(carrierText)}</div>`
                : ''
            }
          </article>`;
        })
        .join('\n');

      return `<section class="batch-page cage-page" data-page="${pageIdx + 1}">
        <div class="cage-grid">
          ${cardsHtml}
        </div>
      </section>`;
    })
    .join('\n');

  const docTitle = `${options.layout === 'qr_cards' ? 'Batch QR Cage Cards' : 'Batch Cage Cards'} (${subjects.length} ${sp.name}) - ${settings.workspaceName || 'The Free Pedigree Project'}`;

  return renderHtmlDocument({
    title: `${escapeHtml(docTitle)}`,
    styles: cageCardsStyles(),
    body: `
${pagesHtml}
`,
    metaTags: defaultHtmlMetaTags(),
  });
}

export function buildStackedPedigreesDocument(params: {
  subjects: Animal[];
  herdById: Map<string, Animal>;
  sp: SpeciesProfile;
  settings: WorkspaceSettings;
  weightUnit: WeightUnit;
  options: BatchPrintOptions;
  photoDataUrlByAnimalId?: Readonly<Record<string, string | undefined>>;
}): string {
  const { subjects, herdById, sp, settings, weightUnit, options, photoDataUrlByAnimalId } = params;
  const generations = options.generations;
  const compactMode = generations >= 5;
  const coiEval = createSpeciesCoiEvaluator(herdById);
  const generatedLabel = formatReadableDate(todayDateIso());
  const contactLine = (options.breederContactLine || '').trim();

  const genHeaders: string[] = [
    '<th>Parents (Gen 1)</th>',
    '<th>Grandparents (Gen 2)</th>',
    '<th>Great-Grandparents (Gen 3)</th>',
  ];
  if (generations >= 4) genHeaders.push('<th>4th Generation (Gen 4)</th>');
  if (generations >= 5) genHeaders.push('<th>5th Generation (Gen 5)</th>');
  if (generations >= 6) genHeaders.push('<th>6th Generation (Gen 6)</th>');

  const totalRows = 1 << generations;

  const pagesHtml = subjects
    .map((subject, idx) => {
      const slots = buildPedigreeSlots(subject, herdById, generations, sp);
      const coi = coiEval.calculateAnimalCoi(subject);
      const slotMap = new Map<string, PedigreeSlot>();
      for (const sl of slots) {
        slotMap.set(`${sl.generation}:${sl.slotIndex}`, sl);
      }

      let anyAncestorGeno = false;

      const rowsHtml: string[] = [];
      for (let r = 0; r < totalRows; r++) {
        const cells: string[] = [];
        for (let g = 1; g <= generations; g++) {
          const span = 1 << (generations - g);
          if (r % span === 0) {
            const cell = renderPedigreeAncestorCell({
              style: 'batch',
              gen: g,
              idx: Math.floor(r / span),
              rowspan: span,
              slotMap,
              sp,
              compactMode,
              showGenotypes: options.showGenotypes,
              showWeights: Boolean(options.showWeights),
              effectiveWeightUnit: weightUnit,
              herdById,
            });
            if (cell.showsGenotype) anyAncestorGeno = true;
            cells.push(cell.html);
          }
        }
        rowsHtml.push(`<tr>${cells.join('')}</tr>`);
      }

      const { genotype: subjectGeno, carriers: subjectCarriers } = buildPedigreeSubjectGenetics(
        subject,
        herdById,
        options.showGenotypes
      );
      const safePhoto = resolveSafePhoto(
        subject.id,
        options.includePhotos,
        photoDataUrlByAnimalId
      );
      const showGeneticsNotice =
        (options.showGenotypes && (Boolean(subjectGeno) || anyAncestorGeno)) ||
        Boolean(subject.rufusLevel);

      return `<section class="batch-page ped-page" data-page="${idx + 1}">
        <div class="header">
          <div>
            <div class="workspace-title">${escapeHtml(settings.workspaceName || 'The Free Pedigree Project')}</div>
            <div class="sub-title">Official ${generations}-Generation ${escapeHtml(subject.species)} Pedigree Certificate${settings.breederName ? ` &middot; Breeder: ${escapeHtml(settings.breederName)}` : ''}</div>
          </div>
          <div class="sub-title">Page ${idx + 1} of ${subjects.length} &middot; Generated ${escapeHtml(generatedLabel)} &middot; Wright COI: ${coi.coiPercent.toFixed(2)}% (${escapeHtml(coi.risk.label)})</div>
        </div>

        <div class="subject-wrap">
          ${safePhoto ? `<img class="subject-photo" src="${safePhoto}" alt="${escapeHtml(subject.name)}" />` : ''}
          <div class="subject-box">
            <div><strong>Name:</strong> ${escapeHtml(subject.name)}</div>
            <div><strong>ID:</strong> ${escapeHtml(subject.tattoo || 'Unmarked')}</div>
            <div><strong>Breed &amp; Variety:</strong> ${escapeHtml(formatBreedVariety(subject.breed, subject.variety))}</div>
            <div><strong>Sex:</strong> ${escapeHtml(formatSexForSpecies(subject.sex, sp))}</div>
            <div><strong>DOB:</strong> ${escapeHtml(formatReadableDate(subject.birthDateIso))}</div>
            ${options.showWeights ? `<div><strong>Weight:</strong> ${escapeHtml(formatWeight(subject.weightGrams, weightUnit))}</div>` : ''}
            ${subject.registrationNumber ? `<div><strong>Reg #:</strong> ${escapeHtml(subject.registrationNumber)}</div>` : ''}
            ${formatGrandChampionNumber(subject.grandChampionNumber) ? `<div><strong>Grand Champion:</strong> ${escapeHtml(formatGrandChampionNumber(subject.grandChampionNumber))}</div>` : ''}
            ${subject.legsCount > 0 ? `<div><strong>Legs:</strong> ${escapeHtml(formatLegCount(subject.legsCount))}</div>` : ''}
            ${subject.rufusLevel ? `<div><strong>Rufus Intensity:</strong> ${escapeHtml(subject.rufusLevel)}</div>` : ''}
            ${options.showGenotypes && subjectGeno ? `<div><strong>Genotype:</strong> <code>${escapeHtml(subjectGeno)}</code></div>` : ''}
            ${subjectCarriers ? `<div><strong>Carrier Disclosures:</strong> ${escapeHtml(subjectCarriers)}</div>` : ''}
          </div>
        </div>

        <table class="pedigree">
          <thead><tr>${genHeaders.join('')}</tr></thead>
          <tbody>${rowsHtml.join('')}</tbody>
        </table>

        ${
          showGeneticsNotice
            ? `<div class="genetics-notice"><strong>Notice:</strong> Color genetics, Rufus intensity &amp; genotype calculation is under development and incomplete (unverified).</div>`
            : ''
        }

        ${
          options.showBreederFooter
            ? `<div class="footer">
                ${contactLine ? `<div class="footer-contact">${escapeHtml(contactLine)}</div>` : ''}
                <div>I hereby certify that this pedigree is correct to the best of my knowledge and belief.</div>
                <div>Breeder Signature: ___________________________ &nbsp;&nbsp; Date: _______________</div>
              </div>`
            : ''
        }
      </section>`;
    })
    .filter((html) => html.trim().length > 0)
    .map((html, idx, sections) =>
      idx < sections.length - 1
        ? html.replace(
            '<section class="batch-page ped-page"',
            '<section class="batch-page ped-page" data-has-next-sheet="true"'
          )
        : html
    )
    .join('\n');

  const docTitle = `Stacked Pedigrees (${subjects.length} ${sp.name}, ${generations}G) - ${settings.workspaceName || 'The Free Pedigree Project'}`;

  return renderHtmlDocument({
    title: `${escapeHtml(docTitle)}`,
    styles: stackedPedigreeStyles(compactMode),
    body: `
${pagesHtml}
`,
    metaTags: defaultHtmlMetaTags(),
  });
}

export function buildMiniPedigree4UpDocument(params: {
  subjects: Animal[];
  herdById: Map<string, Animal>;
  sp: SpeciesProfile;
  settings: WorkspaceSettings;
  weightUnit: WeightUnit;
  options: BatchPrintOptions;
  photoDataUrlByAnimalId?: Readonly<Record<string, string | undefined>>;
}): string {
  const { subjects, herdById, sp, settings, weightUnit, options, photoDataUrlByAnimalId } = params;
  const coiEval = createSpeciesCoiEvaluator(herdById);
  const pages = chunkArray(subjects, 4);
  const cutClass = options.includeCutLines ? 'with-cut-lines' : 'no-cut-lines';
  const contactLine = (options.breederContactLine || '').trim();
  const workspaceTitle = settings.workspaceName || 'The Free Pedigree Project';

  const pagesHtml = pages
    .map((pageAnimals, pageIdx) => {
      const cardsHtml = pageAnimals
        .map((subject) => {
          const coi = coiEval.calculateAnimalCoi(subject);
          const safePhoto = resolveSafePhoto(
            subject.id,
            options.includePhotos,
            photoDataUrlByAnimalId
          );
          const { tableHtml, hasGenotypeOrRufus } = buildCompact3GenTableHtml({
            subject,
            herdById,
            sp,
            weightUnit,
            showWeights: options.showWeights,
            showGenotypes: options.showGenotypes,
            density: 'mini',
          });
          const weightText = formatWeightIfEnabled(
            subject.weightGrams,
            weightUnit,
            options.showWeights
          );
          const facts = [
            subject.tattoo ? `ID: ${escapeHtml(subject.tattoo)}` : 'Unmarked',
            escapeHtml(formatSexForSpecies(subject.sex, sp)),
            escapeHtml(formatBreedVariety(subject.breed, subject.variety) || sp.name),
            subject.birthDateIso ? `DOB ${escapeHtml(formatReadableDate(subject.birthDateIso))}` : '',
            weightText ? escapeHtml(weightText) : '',
            subject.registrationNumber ? `Reg ${escapeHtml(subject.registrationNumber)}` : '',
            formatGrandChampionNumber(subject.grandChampionNumber)
              ? escapeHtml(formatGrandChampionNumber(subject.grandChampionNumber))
              : '',
            subject.legsCount > 0 ? escapeHtml(formatLegCount(subject.legsCount)) : '',
          ].filter(Boolean);

          const subjectGeno = options.showGenotypes
            ? subject.genotypeRaw || formatGenotypeArray(subject.genotype)
            : '';

          return `<article class="mini-card ${cutClass}">
            <div class="mini-head">
              <div class="mini-head-left">
                <span class="mini-workspace">${escapeHtml(workspaceTitle)}</span>
                <span class="mini-kicker">&middot; 3G Mini Pedigree</span>
              </div>
              <span class="mini-coi">COI ${coi.coiPercent.toFixed(1)}%</span>
            </div>

            <div class="mini-subject">
              ${safePhoto ? `<img class="mini-photo" src="${safePhoto}" alt="${escapeHtml(subject.name)}" />` : ''}
              <div class="mini-subject-text">
                <div class="mini-name">${escapeHtml(subject.name)}</div>
                <div class="mini-facts">${facts.join(' &middot; ')}</div>
                ${options.showGenotypes && subjectGeno ? `<div class="mini-geno">Geno: ${escapeHtml(subjectGeno)}</div>` : ''}
              </div>
            </div>

            <div class="mini-table-wrap">
              ${tableHtml}
            </div>

            <div class="mini-foot">
              <span>${
                options.showBreederFooter
                  ? escapeHtml(contactLine || settings.breederName || workspaceTitle)
                  : ''
              }</span>
              <span>${
                hasGenotypeOrRufus
                  ? 'Genetics in dev (unverified)'
                  : escapeHtml(formatReadableDate(todayDateIso()))
              }</span>
            </div>
          </article>`;
        })
        .join('\n');

      return `<section class="batch-page mini-page" data-page="${pageIdx + 1}">
        <div class="mini-grid">
          ${cardsHtml}
        </div>
      </section>`;
    })
    .join('\n');

  const docTitle = `4-Up Mini Pedigrees (${subjects.length} ${sp.name}) - ${workspaceTitle}`;

  return renderHtmlDocument({
    title: `${escapeHtml(docTitle)}`,
    styles: miniPedigree4UpStyles(),
    body: `
${pagesHtml}
`,
    metaTags: defaultHtmlMetaTags(),
  });
}

export function buildPhotoCards4x6Document(params: {
  subjects: Animal[];
  herdById: Map<string, Animal>;
  sp: SpeciesProfile;
  settings: WorkspaceSettings;
  weightUnit: WeightUnit;
  options: BatchPrintOptions;
  photoDataUrlByAnimalId?: Readonly<Record<string, string | undefined>>;
}): string {
  const { subjects, herdById, sp, settings, weightUnit, options, photoDataUrlByAnimalId } = params;
  const coiEval = createSpeciesCoiEvaluator(herdById);
  const isDirect4x6 = options.photoCardPaperMode === 'photo_4x6';
  const pages = chunkArray(subjects, isDirect4x6 ? 1 : 2);
  const cutClass = !isDirect4x6 && options.includeCutLines ? 'with-cut-lines' : 'no-cut-lines';
  const contactLine = (options.breederContactLine || '').trim();
  const workspaceTitle = settings.workspaceName || 'The Free Pedigree Project';

  const pagesHtml = pages
    .map((pageAnimals, pageIdx) => {
      const cardsHtml = pageAnimals
        .map((subject) => {
          const coi = coiEval.calculateAnimalCoi(subject);
          const safePhoto = resolveSafePhoto(
            subject.id,
            options.includePhotos,
            photoDataUrlByAnimalId
          );
          const { tableHtml, hasGenotypeOrRufus } = buildCompact3GenTableHtml({
            subject,
            herdById,
            sp,
            weightUnit,
            showWeights: options.showWeights,
            showGenotypes: options.showGenotypes,
            density: 'photo4x6',
          });

          const weightText = formatWeightIfEnabled(
            subject.weightGrams,
            weightUnit,
            options.showWeights
          );
          const subjectGeno = options.showGenotypes
            ? subject.genotypeRaw || formatGenotypeArray(subject.genotype)
            : '';
          const carrierText = formatCompactCarrierDisclosure(subject, {
            herdById,
            includeLineage: false,
            includeCleared: true,
            ultraCompact: true,
            maxItemsPerGroup: 3,
          });
          const initialChar = (subject.name || sp.name || '?').trim().charAt(0).toUpperCase() || '?';

          const photoSlotHtml = options.includePhotos
            ? safePhoto
              ? `<img class="photo4x6-img" src="${safePhoto}" alt="${escapeHtml(subject.name)}" />`
              : `<div class="photo4x6-placeholder" aria-label="No primary photo">
                  <span class="photo4x6-monogram">${escapeHtml(initialChar)}</span>
                  <span class="photo4x6-ph-label">No Photo</span>
                </div>`
            : '';

          return `<article class="photo4x6-card ${cutClass}">
            <div class="photo4x6-top">
              ${photoSlotHtml}
              <div class="photo4x6-summary">
                <div class="photo4x6-kicker-row">
                  <span class="photo4x6-workspace">${escapeHtml(workspaceTitle)} &middot; ${escapeHtml(sp.name)} 3-Gen Card</span>
                  <span class="photo4x6-coi">COI ${coi.coiPercent.toFixed(2)}%</span>
                </div>
                <div class="photo4x6-title-row">
                  <span class="photo4x6-name">${escapeHtml(subject.name)}</span>
                  <span class="photo4x6-tattoo">${escapeHtml(subject.tattoo || 'UNMARKED')}</span>
                </div>
                <div class="photo4x6-grid">
                  <div><strong>Breed/Var:</strong> ${escapeHtml(formatBreedVariety(subject.breed, subject.variety) || '—')}</div>
                  <div><strong>Sex:</strong> ${escapeHtml(formatSexForSpecies(subject.sex, sp))}</div>
                  <div><strong>DOB:</strong> ${escapeHtml(formatReadableDate(subject.birthDateIso))}</div>
                  ${weightText ? `<div><strong>Weight:</strong> ${escapeHtml(weightText)}</div>` : ''}
                  ${subject.cageLocation ? `<div><strong>Cage/Pen:</strong> ${escapeHtml(subject.cageLocation)}</div>` : ''}
                  ${subject.registrationNumber ? `<div><strong>Reg #:</strong> ${escapeHtml(subject.registrationNumber)}</div>` : ''}
                  ${formatGrandChampionNumber(subject.grandChampionNumber) ? `<div><strong>Grand Champion:</strong> ${escapeHtml(formatGrandChampionNumber(subject.grandChampionNumber))}</div>` : ''}
                  ${subject.legsCount > 0 ? `<div><strong>Show Legs:</strong> ${escapeHtml(formatLegCount(subject.legsCount))}</div>` : ''}
                </div>
                ${options.showGenotypes && subjectGeno ? `<div class="photo4x6-geno"><strong>Genotype:</strong> ${escapeHtml(subjectGeno)}</div>` : ''}
                ${carrierText ? `<div class="photo4x6-carrier">${escapeHtml(carrierText)}</div>` : ''}
              </div>
            </div>

            <div class="photo4x6-ped">
              ${tableHtml}
            </div>

            <div class="photo4x6-foot">
              <span>${
                options.showBreederFooter
                  ? escapeHtml(
                      contactLine ||
                        (settings.breederName ? `Breeder: ${settings.breederName}` : workspaceTitle)
                    )
                  : ''
              }</span>
              <span>${
                hasGenotypeOrRufus
                  ? 'Color genetics under dev (unverified)'
                  : `4×6 Pedigree Card · ${escapeHtml(formatReadableDate(todayDateIso()))}`
              }</span>
            </div>
          </article>`;
        })
        .join('\n');

      return `<section class="batch-page photo4x6-page" data-page="${pageIdx + 1}">
        <div class="photo4x6-stack">
          ${cardsHtml}
        </div>
      </section>`;
    })
    .join('\n');

  const docTitle = `4x6 Photo Pedigree Cards (${subjects.length} ${sp.name}) - ${workspaceTitle}`;

  return renderHtmlDocument({
    title: `${escapeHtml(docTitle)}`,
    styles: photoCards4x6Styles(isDirect4x6),
    body: `
${pagesHtml}
`,
    metaTags: defaultHtmlMetaTags(),
  });
}
