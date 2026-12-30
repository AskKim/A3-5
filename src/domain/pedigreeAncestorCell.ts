/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Draws one ancestor box in a printed pedigree table, for the formal sheet,
 * the binder and batch print, so all three keep the same facts in one place.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared pedigree ancestor-cell renderer (`src/domain/pedigreeAncestorCell.ts`). The three HTML
 * exporters keep their different CSS class names and optional formal-sheet extras (photos, wool,
 * show honors), while the animal lookup, facts, genotype and carrier disclosure stay here.
 */

import { formatCompactCarrierDisclosure } from './carrierGenetics';
import { formatGenotypeArray } from './geneticsEngine';
import { formatGrandChampionNumber } from './grandChampionLabel';
import { escapeSafeHtml as escapeHtml, sanitizeSafeRasterImageDataUrl } from './inputSanitization';
import {
  Animal,
  CareLog,
  formatPedigreeWeight,
  formatReadableDate,
  formatWeight,
  ShowEvent,
  SpeciesProfile,
  WeightUnit,
} from './models';
import type { PedigreeSlot } from './pedigreeCalculator';
import { computeAnimalShowSummary, formatLegCount } from '@askkim/pedigree-shows/showResults';
import { AnimalWoolSummary, formatWoolWeightSummary } from '@askkim/wool/woolFiber';

type PedigreeAncestorCellStyle = 'formal' | 'binder' | 'batch';

interface PedigreeAncestorCellOptions {
  style: PedigreeAncestorCellStyle;
  gen: number;
  idx: number;
  rowspan: number;
  slotMap: Map<string, PedigreeSlot>;
  sp: SpeciesProfile;
  compactMode: boolean;
  showGenotypes: boolean;
  showWeights?: boolean;
  effectiveWeightUnit: WeightUnit;
  arbaLbsOzDotNotation?: boolean;
  herdById: Map<string, Animal>;
  ultraCompactMode?: boolean;
  isFamilyPortrait?: boolean;
  shows?: readonly ShowEvent[];
  careLogs?: readonly CareLog[];
  ancestorPhotosByAnimalId?: Readonly<Record<string, string | undefined>>;
  woolSummaryByAnimalId?: ReadonlyMap<string, AnimalWoolSummary>;
}

interface PedigreeAncestorCellResult {
  html: string;
  showsGenotype: boolean;
}

/** Renders one ancestor table cell and reports whether its genotype should show the genetics notice. */
export function renderPedigreeAncestorCell(
  options: PedigreeAncestorCellOptions
): PedigreeAncestorCellResult {
  const {
    style,
    gen,
    idx,
    rowspan,
    slotMap,
    sp,
    compactMode,
    showGenotypes,
    effectiveWeightUnit,
    herdById,
  } = options;
  const slot = slotMap.get(`${gen}:${idx}`);
  const a = slot?.animal;
  const even = idx % 2 === 0;
  const roleTag = even ? sp.maleLabel : sp.femaleLabel;
  const formal = style === 'formal';
  const batch = style === 'batch';
  const isTinyLeaf = formal && Boolean(options.ultraCompactMode) && rowspan <= 2;
  const linePad = batch ? '          ' : '      ';

  if (!a) {
    const binderEmpty = style === 'binder';
    const className = binderEmpty
      ? 'ped-cell ped-empty'
      : `cell empty${formal && isTinyLeaf ? ' leaf' : ''}`;
    const roleClass = binderEmpty ? 'ped-role' : 'role';
    return {
      showsGenotype: false,
      html: `<td rowspan="${rowspan}" class="${className}">\n${linePad}  <div class="${roleClass}">${escapeHtml(roleTag)} &mdash; Unknown</div>\n${linePad}</td>`,
    };
  }

  const geno = showGenotypes ? a.genotypeRaw || formatGenotypeArray(a.genotype) : '';
  const showsGenotype = Boolean(showGenotypes && !compactMode && geno);
  const carrierText =
    formal && isTinyLeaf
      ? ''
      : formatCompactCarrierDisclosure(a, {
          herdById,
          includeCleared: true,
          ultraCompact: compactMode,
          maxItemsPerGroup: compactMode ? 2 : 4,
        });
  const fullCarrierText = formal
    ? formatCompactCarrierDisclosure(a, { herdById, includeCleared: true })
    : '';

  if (isTinyLeaf) {
    return {
      showsGenotype,
      html: `<td rowspan="${rowspan}" class="cell leaf ${even ? 'sire' : 'dam'}">
      <div class="name">${escapeHtml(a.name)}${a.tattoo ? ` <span class="meta">(${escapeHtml(a.tattoo)})</span>` : ''}</div>
    </td>`,
    };
  }

  const weightText =
    (options.showWeights ?? style !== 'binder') && !compactMode && a.weightGrams > 0
      ? escapeHtml(
          formal
            ? formatPedigreeWeight(
                a.weightGrams,
                effectiveWeightUnit,
                Boolean(options.arbaLbsOzDotNotation)
              )
            : formatWeight(a.weightGrams, effectiveWeightUnit)
        )
      : '';
  const metaParts = [
    a.tattoo ? `ID: ${escapeHtml(a.tattoo)}` : '',
    !compactMode && a.variety ? escapeHtml(a.variety) : '',
    weightText,
  ].filter(Boolean);

  const showSummary =
    formal && ((options.shows?.length || 0) > 0 || (options.careLogs?.length || 0) > 0)
      ? computeAnimalShowSummary(a, [...(options.shows ?? [])], [...(options.careLogs ?? [])])
      : null;
  const legs = showSummary ? showSummary.effectiveLegs : a.legsCount;
  const champion = formatGrandChampionNumber(a.grandChampionNumber);
  const regParts = [
    a.registrationNumber ? `Reg: ${escapeHtml(a.registrationNumber)}` : '',
    champion ? escapeHtml(champion) : '',
    legs > 0 ? escapeHtml(formatLegCount(legs)) : '',
    formal && showSummary?.awardsSummaryText ? escapeHtml(showSummary.awardsSummaryText) : '',
  ].filter(Boolean);

  const wool = formal ? options.woolSummaryByAnimalId?.get(a.id) : undefined;
  const ancWoolText =
    wool && (wool.harvestCount > 0 || wool.highestIagarbScore)
      ? formatWoolWeightSummary(wool, { compact: true })
      : '';
  const ancSafePhoto =
    formal && options.isFamilyPortrait && !compactMode && gen <= 2
      ? sanitizeSafeRasterImageDataUrl(options.ancestorPhotosByAnimalId?.[a.id])
      : '';

  const name = escapeHtml(a.name);
  const meta = metaParts.join(' &middot; ');
  const reg = regParts.join(' &middot; ');
  const photo = ancSafePhoto
    ? `<div class="anc-photo-row"><img class="anc-photo" src="${ancSafePhoto}" alt="${name}" /><div>`
    : '';

  if (style === 'binder') {
    return {
      showsGenotype,
      html: `<td rowspan="${rowspan}" class="ped-cell ${even ? 'ped-sire' : 'ped-dam'}">
      <div class="ped-name">${name}</div>
      ${metaParts.length ? `<div class="ped-meta">${meta}</div>` : ''}
      ${!compactMode && a.birthDateIso ? `<div class="ped-meta">DOB: ${escapeHtml(formatReadableDate(a.birthDateIso))}</div>` : ''}
      ${regParts.length ? `<div class="ped-meta ped-reg">${reg}</div>` : ''}
      ${!compactMode && geno ? `<div class="ped-geno">${escapeHtml(geno)}</div>` : ''}
      ${carrierText ? `<div class="ped-carrier">${escapeHtml(carrierText)}</div>` : ''}
    </td>`,
    };
  }

  return {
    showsGenotype,
    html: `<td rowspan="${rowspan}" class="cell ${even ? 'sire' : 'dam'}">
${formal ? `${linePad}${photo}\n${linePad}<div class="meta">${even ? 'Sire' : 'Dam'}</div>\n` : ''}${linePad}<div class="name">${name}</div>
${linePad}${metaParts.length ? `<div class="meta">${meta}</div>` : ''}
${linePad}${!compactMode && a.birthDateIso ? `<div class="meta">DOB: ${escapeHtml(formatReadableDate(a.birthDateIso))}</div>` : ''}
${linePad}${!compactMode && regParts.length ? `<div class="meta">${reg}</div>` : ''}
${formal ? `${linePad}${!compactMode && ancWoolText ? `<div class="wool-line">${escapeHtml(ancWoolText)}</div>` : ''}\n` : ''}${linePad}${showGenotypes && !compactMode && geno ? `<div class="geno">${escapeHtml(geno)}</div>` : ''}
${linePad}${carrierText ? `<div class="carrier"${formal ? ` title="${escapeHtml(fullCarrierText)}"` : ''}>${escapeHtml(carrierText)}</div>` : ''}
${formal ? `${linePad}${photo ? '</div></div>' : ''}\n` : ''}${batch ? '        ' : '    '}</td>`,
  };
}
