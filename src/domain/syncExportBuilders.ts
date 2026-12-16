/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pure HTML pedigree document and blank-template builders.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted from `src/domain/syncAndExports.ts` (pure TypeScript, zero browser DOM dependencies).
 */

import { renderHtmlDocument } from '@engine/render/htmlDocument';
import { formatCompactCarrierDisclosure } from './carrierGenetics';
import { formatGenotypeArray } from './geneticsEngine';
import {
  escapeSafeHtml,
  sanitizeSafeRasterImageDataUrl,
  slugifySegment,
} from './inputSanitization';
import {
  Animal,
  CareLog,
  formatPedigreeWeight,
  formatReadableDate,
  formatSexForSpecies,
  normalizePedigreeGenerationDepth,
  nowIsoUtc,
  PedigreeGenerationDepth,
  resolveSpeciesProfile,
  resolveSpeciesWeightUnit,
  ShowEvent,
  SpeciesProfile,
  todayDateIso,
  WoolHarvest,
  WorkspaceSettings,
} from './models';
import {
  buildPedigreeSheetPlan,
  buildPedigreeSlots,
  buildSpeciesHerdMap,
  calculateAnimalCoi,
  formatPedigreeSheetNotice,
  PedigreeSheetPlan,
  PedigreeSlot,
} from './pedigreeCalculator';
import {
  PEDIGREE_BLANK_WRITE_IN_GENERATIONS,
  describeDocumentDepth,
  resolveBlankWriteInPedigreeDepth,
  resolveDocumentPedigreeDepth,
} from './pedigreeDepthRules';
import { computePrintPageBox } from './printPageBox';
import {
  PedigreeBorderStyleId,
  PedigreeColorPresetId,
  PedigreeLayoutPresetId,
  resolvePedigreePrintTheme,
} from './pedigreePrintStyles';
import { buildShowHonorParts, formatGrandChampionNumber } from './grandChampionLabel';
import { computeAnimalShowSummary, formatLegCount } from './showResults';
import {
  AnimalWoolSummary,
  buildWoolHarvestSummaryByAnimalId,
  formatWoolWeightSummary,
  IAGARB_JUDGING_POSITIONS,
  IAGARB_MIN_90_DAY_WOOL_GRAMS,
  IAGARB_REGISTRATION_MIN_POINTS,
  summarizeAnimalWoolHarvests,
} from './woolFiber';

function escapeHtml(raw: string): string {
  return escapeSafeHtml(raw);
}

/** Paper orientation for a printed pedigree. */
export type PedigreePrintOrientation = 'landscape' | 'portrait';

/** Options for an Evans-style HTML pedigree print. */
export interface PedigreePrintOptions {
  /** Page orientation for 8.5" x 11" printing & PDF export (default: 'landscape'). */
  orientation?: PedigreePrintOrientation;
  /** Include animal & ancestor weights (default: true). */
  showWeights?: boolean;
  /** Format weights using traditional ARBA `lbs.oz` decimal dot notation (e.g., `10.04`). */
  arbaLbsOzDotNotation?: boolean;
  /** Include coat color genotype strings (default: true when omitted for API compatibility). */
  showGenotypes?: boolean;
  /** Include bottom breeder certification & signature footer (default: true). */
  showBreederFooter?: boolean;
  /** Optional breeder phone, email, or website line shown in footer when enabled. */
  breederContactLine?: string;
  /** Include breeder/rabbitry logo in header block when available (default: true). */
  showBreederLogo?: boolean;
  /** Optional per-preview override logo raster data URL (defaults to `settings.breederLogoDataUrl`). */
  breederLogoDataUrl?: string;
  /** Print accent palette preset (all paper backgrounds remain strict `#FFFFFF`). */
  colorPreset?: PedigreeColorPresetId;
  /** Pedigree framing and border style preset. */
  borderStyle?: PedigreeBorderStyleId;
  /** Pedigree header & density layout preset. */
  layoutPreset?: PedigreeLayoutPresetId;
  /** Optional species shows & careLogs so pedigree certificates auto-surface show honors & GC progress. */
  shows?: ShowEvent[];
  careLogs?: CareLog[];
  /** Optional wool/fiber harvests to summarize fiber yields & IAGARB scores onto pedigrees. */
  woolHarvests?: WoolHarvest[];
  /** Whether the `wool` module is on; while hidden no wool line, IAGARB panel or wool CSS is printed. */
  woolModuleVisible?: boolean;
  /** Optional map of ancestor animalId -> portrait data URL used by `family_portrait` layout. */
  ancestorPhotosByAnimalId?: Record<string, string>;
}

/**
 * Builds the download file name for a formal pedigree, the same way the other document
 * generators expose their own `build…FileName` helper. Uses the subject tattoo, then name, then
 * id, so an unnamed animal still gets a stable file name.
 */
export function buildFormalPedigreeFileName(
  subject: Animal,
  generations: PedigreeGenerationDepth,
  dateSlug?: string
): string {
  const slug = slugifySegment(subject.tattoo || subject.name || subject.id, 'animal');
  const depth = normalizePedigreeGenerationDepth(generations, 3);
  const stamp = dateSlug || todayDateIso();
  return `pedigree-${slug}-${depth}gen-${stamp}.htm`;
}

/**
 * Generates our own standardized, self-contained `.HTM` multi-generation pedigree file for
 * breeder sharing and direct PDF printing. It is not another app's file format; the layout
 * presets (Classic, Show Certificate, …) only change how this document is drawn.
 * Supports 3 through 8 generations, Landscape/Portrait 8.5"x11" sizing, customizable print
 * border/color/layout presets, optional breeder logo, ARBA `lbs.oz` dot weight notation,
 * multi-photo Family Portrait mode, IAGARB German Angora template, and fiber harvest totals.
 */
export function generateFormalPedigreeHtml(
  subject: Animal,
  allAnimals: Animal[],
  speciesProfiles: SpeciesProfile[],
  settings: WorkspaceSettings,
  generations: PedigreeGenerationDepth = 4,
  primaryPhotoDataUrl?: string,
  printOptions?: PedigreePrintOptions
): string {
  const documentDepth = resolveDocumentPedigreeDepth(generations);
  const depth = documentDepth.depth;
  const sp = resolveSpeciesProfile(subject.species, speciesProfiles);
  const herdById = buildSpeciesHerdMap(allAnimals, subject.species);
  const slots = buildPedigreeSlots(subject, herdById, depth, sp);
  const coi = calculateAnimalCoi(subject, herdById);
  const woolModuleVisible = printOptions?.woolModuleVisible === true;
  const theme = resolvePedigreePrintTheme(
    !woolModuleVisible && printOptions?.layoutPreset === 'iagarb_angora'
      ? { ...printOptions, layoutPreset: 'classic_standard' as const }
      : printOptions,
    settings.customColors
  );

  const orientation: PedigreePrintOrientation =
    printOptions?.orientation === 'portrait' ? 'portrait' : 'landscape';
  const isPortrait = orientation === 'portrait';
  const showWeights = printOptions?.showWeights ?? true;
  const arbaLbsOzDotNotation = Boolean(printOptions?.arbaLbsOzDotNotation);
  const showGenotypes = printOptions?.showGenotypes ?? true;
  const showBreederFooter = printOptions?.showBreederFooter ?? true;
  const breederContactLine = (printOptions?.breederContactLine || '').trim();
  const showBreederLogo = printOptions?.showBreederLogo ?? true;
  const rawLogoUrl =
    printOptions?.breederLogoDataUrl !== undefined
      ? printOptions.breederLogoDataUrl
      : settings.breederLogoDataUrl;
  const safeLogo = showBreederLogo ? sanitizeSafeRasterImageDataUrl(rawLogoUrl) : '';
  const effectiveWeightUnit = resolveSpeciesWeightUnit(sp, settings);

  const slotMap = new Map<string, PedigreeSlot>();
  for (const sl of slots) {
    slotMap.set(`${sl.generation}:${sl.slotIndex}`, sl);
  }
  const sheetPlan = buildPedigreeSheetPlan(depth, sp, slotMap);

  const woolHarvestList = woolModuleVisible ? printOptions?.woolHarvests ?? [] : [];
  const woolSummaryByAnimalId =
    woolHarvestList.length > 0
      ? buildWoolHarvestSummaryByAnimalId(woolHarvestList)
      : new Map<string, AnimalWoolSummary>();
  const subjectWoolSummary =
    woolHarvestList.length > 0 ? summarizeAnimalWoolHarvests(woolHarvestList, subject.id) : null;
  // HIDE-CROSSBREED-1: print the stored breed; crossbreed naming is hidden for V3.
  const subjectBreedName = subject.breed;
  const subjectWoolLine = subjectWoolSummary ? formatWoolWeightSummary(subjectWoolSummary) : '';
  const subjShow = computeAnimalShowSummary(
    subject,
    printOptions?.shows ?? [],
    printOptions?.careLogs ?? []
  );
  // One Grand Champion string for the subject box, built by the same `@domain` helper the direct PDF
  // uses, so a stored `GC-4421` cannot print as `GC #: GC-4421` here and `GC #4421` there.
  const subjectHonors = buildShowHonorParts({
    grandChampionNumber: subject.grandChampionNumber,
    shortLabel: subjShow.gcProgress.shortLabel,
  });

  const isFamilyPortrait = theme.layoutPreset === 'family_portrait';
  const isIagarbAngora = woolModuleVisible && theme.layoutPreset === 'iagarb_angora';
  const ultraCompactMode = depth >= 7;
  const compactMode = depth >= 5 || theme.layoutPreset === 'compact_ledger';
  // The landscape sheet has one Letter page to work with. Below 7 generations it keeps every fact
  // and tightens the type instead: the owner's 3-generation sheet spilled onto a second page with
  // the old paddings, and 4-6 needed 4-5 pages. These are print sizes, not screen sizes.
  const sheetFit = !isPortrait && depth <= 6;
  const tightMode = compactMode || (isPortrait && depth >= 4);
  const isShowCert = theme.layoutPreset === 'show_certificate';
  const preserveColorInk =
    theme.colorPreset !== 'classic_sage' && !theme.isMonochrome;

  let anyAncestorGeno = false;
  const renderAncestorCell = (gen: number, idx: number, rowspan: number): string => {
    const slot = slotMap.get(`${gen}:${idx}`);
    const a = slot?.animal;
    const roleTag = idx % 2 === 0 ? sp.maleLabel : sp.femaleLabel;
    const isTinyLeaf = ultraCompactMode && rowspan <= 2;
    if (!a) {
      return `<td rowspan="${rowspan}" class="cell empty${isTinyLeaf ? ' leaf' : ''}">
        <div class="role">${escapeHtml(roleTag)} &mdash; Unknown</div>
      </td>`;
    }
    const geno = showGenotypes ? a.genotypeRaw || formatGenotypeArray(a.genotype) : '';
    if (showGenotypes && !compactMode && geno) {
      anyAncestorGeno = true;
    }
    const fullCarrierText = formatCompactCarrierDisclosure(a, {
      herdById,
      includeCleared: true,
    });
    const carrierText = isTinyLeaf
      ? ''
      : formatCompactCarrierDisclosure(a, {
          herdById,
          includeCleared: true,
          ultraCompact: compactMode,
          maxItemsPerGroup: compactMode ? 2 : 4,
        });
    const metaParts = [
      a.tattoo ? `ID: ${escapeHtml(a.tattoo)}` : '',
      !compactMode && a.variety ? escapeHtml(a.variety) : '',
      showWeights && !compactMode && a.weightGrams > 0
        ? escapeHtml(formatPedigreeWeight(a.weightGrams, effectiveWeightUnit, arbaLbsOzDotNotation))
        : '',
    ].filter(Boolean);

    const ancShowSummary =
      (printOptions?.shows?.length || 0) > 0 || (printOptions?.careLogs?.length || 0) > 0
        ? computeAnimalShowSummary(a, printOptions?.shows ?? [], printOptions?.careLogs ?? [])
        : null;
    const ancLegs = ancShowSummary ? ancShowSummary.effectiveLegs : a.legsCount;
    const regParts = [
      a.registrationNumber ? `Reg: ${escapeHtml(a.registrationNumber)}` : '',
      formatGrandChampionNumber(a.grandChampionNumber)
        ? escapeHtml(formatGrandChampionNumber(a.grandChampionNumber))
        : '',
      ancLegs > 0 ? escapeHtml(formatLegCount(ancLegs)) : '',
      ancShowSummary?.awardsSummaryText ? escapeHtml(ancShowSummary.awardsSummaryText) : '',
    ].filter(Boolean);

    const ancWool = woolSummaryByAnimalId.get(a.id);
    const ancWoolText =
      ancWool && (ancWool.harvestCount > 0 || ancWool.highestIagarbScore)
        ? formatWoolWeightSummary(ancWool, { compact: true })
        : '';

    const ancSafePhoto =
      isFamilyPortrait && !compactMode && gen <= 2
        ? sanitizeSafeRasterImageDataUrl(printOptions?.ancestorPhotosByAnimalId?.[a.id])
        : '';

    if (isTinyLeaf) {
      return `<td rowspan="${rowspan}" class="cell leaf ${idx % 2 === 0 ? 'sire' : 'dam'}">
      <div class="name">${escapeHtml(a.name)}${a.tattoo ? ` <span class="meta">(${escapeHtml(a.tattoo)})</span>` : ''}</div>
    </td>`;
    }

    return `<td rowspan="${rowspan}" class="cell ${idx % 2 === 0 ? 'sire' : 'dam'}">
      ${ancSafePhoto ? `<div class="anc-photo-row"><img class="anc-photo" src="${ancSafePhoto}" alt="${escapeHtml(a.name)}" /><div>` : ''}
      <div class="name">${escapeHtml(a.name)}</div>
      ${metaParts.length ? `<div class="meta">${metaParts.join(' &middot; ')}</div>` : ''}
      ${!compactMode && a.birthDateIso ? `<div class="meta">DOB: ${escapeHtml(formatReadableDate(a.birthDateIso))}</div>` : ''}
      ${!compactMode && regParts.length ? `<div class="meta">${regParts.join(' &middot; ')}</div>` : ''}
      ${!compactMode && ancWoolText ? `<div class="wool-line">${escapeHtml(ancWoolText)}</div>` : ''}
      ${showGenotypes && !compactMode && geno ? `<div class="geno">${escapeHtml(geno)}</div>` : ''}
      ${carrierText ? `<div class="carrier" title="${escapeHtml(fullCarrierText)}">${escapeHtml(carrierText)}</div>` : ''}
      ${ancSafePhoto ? `</div></div>` : ''}
    </td>`;
  };

  const renderSheetTable = (sheet: PedigreeSheetPlan): { headers: string[]; rows: string[] } => {
    const displayGenStart = sheet.rootGen + 1;
    const displayColCount = depth - sheet.rootGen;
    const generationHeader = (g: number): string => {
      if (g === 1) return 'Parents (Gen 1)';
      if (g === 2) return 'Grandparents (Gen 2)';
      if (g === 3) return 'Great-Grandparents (Gen 3)';
      return `${g}th Generation (Gen ${g})`;
    };
    const headers = Array.from(
      { length: displayColCount },
      (_, c) => `<th>${generationHeader(displayGenStart + c)}</th>`
    );
    const rows: string[] = [];
    const rowCount = 1 << displayColCount;
    for (let r = 0; r < rowCount; r++) {
      const cells: string[] = [];
      for (let c = 0; c < displayColCount; c++) {
        const g = displayGenStart + c;
        const span = 1 << (depth - g);
        if (r % span === 0) {
          const relDepth = g - sheet.rootGen;
          const localIdx = Math.floor(r / span);
          const globalIdx = (sheet.rootSlotIdx << relDepth) + localIdx;
          cells.push(renderAncestorCell(g, globalIdx, span));
        }
      }
      rows.push(`<tr>${cells.join('')}</tr>`);
    }
    return { headers, rows };
  };

  const subjectGeno = showGenotypes
    ? subject.genotypeRaw || formatGenotypeArray(subject.genotype)
    : '';
  const subjectCarriers = formatCompactCarrierDisclosure(subject, {
    herdById,
    includeLineage: true,
    includeCleared: true,
  });
  const safePhoto = sanitizeSafeRasterImageDataUrl(primaryPhotoDataUrl);

  const familyPortraitStripHtml = (() => {
    if (!isFamilyPortrait) return '';
    const cards: Array<{ label: string; name: string; sub: string; photo: string; role: 'subj' | 'sire' | 'dam' }> = [];
    cards.push({
      label: 'Subject',
      name: subject.name,
      sub: subject.tattoo || subject.variety || '',
      photo: safePhoto || sanitizeSafeRasterImageDataUrl(printOptions?.ancestorPhotosByAnimalId?.[subject.id]),
      role: 'subj',
    });
    const gen1Slots: Array<{ idx: number; label: string; role: 'sire' | 'dam' }> = [
      { idx: 0, label: `Sire (${sp.maleLabel})`, role: 'sire' },
      { idx: 1, label: `Dam (${sp.femaleLabel})`, role: 'dam' },
    ];
    for (const entry of gen1Slots) {
      const anc = slotMap.get(`1:${entry.idx}`)?.animal;
      if (anc) {
        cards.push({
          label: entry.label,
          name: anc.name,
          sub: anc.tattoo || anc.variety || '',
          photo: sanitizeSafeRasterImageDataUrl(printOptions?.ancestorPhotosByAnimalId?.[anc.id]),
          role: entry.role,
        });
      }
    }
    const gen2Labels = ['Pat. Grandsire', 'Pat. Granddam', 'Mat. Grandsire', 'Mat. Granddam'];
    for (let i = 0; i < 4; i += 1) {
      const anc = slotMap.get(`2:${i}`)?.animal;
      if (!anc) continue;
      const ancPhoto = sanitizeSafeRasterImageDataUrl(printOptions?.ancestorPhotosByAnimalId?.[anc.id]);
      if (ancPhoto) {
        cards.push({
          label: gen2Labels[i],
          name: anc.name,
          sub: anc.tattoo || anc.variety || '',
          photo: ancPhoto,
          role: i % 2 === 0 ? 'sire' : 'dam',
        });
      }
    }
    if (cards.length <= 1 && !cards[0]?.photo) return '';
    return `<div class="family-strip" aria-label="Family Portrait Gallery">
      ${cards
        .map(
          (c) => `<div class="fp-card fp-${c.role}">
            ${
              c.photo
                ? `<img class="fp-img" src="${c.photo}" alt="${escapeHtml(c.name)}" />`
                : `<div class="fp-placeholder">${escapeHtml((c.name || '?').slice(0, 2).toUpperCase())}</div>`
            }
            <div class="fp-role">${escapeHtml(c.label)}</div>
            <div class="fp-name">${escapeHtml(c.name)}</div>
            ${c.sub ? `<div class="fp-sub">${escapeHtml(c.sub)}</div>` : ''}
          </div>`
        )
        .join('')}
    </div>`;
  })();

  const iagarbSectionHtml = (() => {
    if (!isIagarbAngora) return '';
    const bestScore = subjectWoolSummary?.highestIagarbScore ?? subjectWoolSummary?.latestIagarbScore ?? null;
    const totalPrime = subjectWoolSummary?.primeGrams ?? 0;
    const totalGrade = subjectWoolSummary?.gradeGrams ?? 0;
    const avg90 = subjectWoolSummary?.average90DayRateGrams;
    const eligText = subjectWoolSummary?.eligibility.statusLabel || 'Log wool harvests & IAGARB score to verify qualification';
    const scoreCells = IAGARB_JUDGING_POSITIONS.map((pos) => {
      const val = bestScore ? bestScore[pos.key] : null;
      return `<div class="iag-pos">
        <div class="iag-lbl">${escapeHtml(pos.label)}</div>
        <div class="iag-val">${val !== null ? `${val} / ${pos.maxPoints}` : `&mdash; / ${pos.maxPoints}`}</div>
      </div>`;
    }).join('');
    return `<div class="iagarb-panel">
      <div class="iag-head">
        <div><strong>IAGARB German Angora Wool &amp; Evaluation Standard</strong> (Reg min: ${IAGARB_REGISTRATION_MIN_POINTS}/100 pts &middot; 90-day yield min: ${IAGARB_MIN_90_DAY_WOOL_GRAMS}g)</div>
        <div class="iag-status">${escapeHtml(eligText)}</div>
      </div>
      <div class="iag-stats">
        <div><strong>Logged Harvests:</strong> ${subjectWoolSummary?.harvestCount ?? 0}</div>
        <div><strong>Prime Fiber:</strong> ${totalPrime}g</div>
        <div><strong>Grade Fiber:</strong> ${totalGrade}g</div>
        <div><strong>Total Yield:</strong> ${subjectWoolSummary?.totalGrams ?? 0}g</div>
        <div><strong>90-Day Rate:</strong> ${avg90 !== null && avg90 !== undefined ? `${avg90}g` : 'N/A'}</div>
        <div><strong>Total IAGARB Score:</strong> ${bestScore ? `${bestScore.totalPts} / 100 pts` : 'Not Scored'}</div>
      </div>
      <div class="iag-grid">${scoreCells}</div>
    </div>`;
  })();

  const pageWidthCss = isPortrait ? '8.5in' : '11in';
  const frameCss =
    theme.borderStyle === 'double_frame'
      ? `border: 4px double ${theme.borderHex}; padding: ${ultraCompactMode ? '8px' : '12px'}; background: #ffffff;`
      : theme.borderStyle === 'modern_rounded'
      ? `border: 1.5px solid ${theme.borderHex}; border-radius: 12px; padding: ${ultraCompactMode ? '8px' : '12px'}; background: #ffffff;`
      : 'background: #ffffff;';
  const subjectBorderCss =
    theme.borderStyle === 'modern_rounded'
      ? `border: 1.5px solid ${theme.borderHex}; border-radius: 8px;`
      : theme.borderStyle === 'minimal_lines'
      ? `border: 1px solid ${theme.cellBorderHex};`
      : `border: 1px solid ${theme.borderHex};`;
  const cellBorderCss =
    theme.borderStyle === 'minimal_lines'
      ? `0.75px solid ${theme.cellBorderHex}`
      : `1px solid ${theme.cellBorderHex}`;

  const certSubtitle = isIagarbAngora
    ? `IAGARB German Angora ${depth}-Generation Wool &amp; Evaluation Pedigree`
    : isFamilyPortrait
    ? `Family Portrait ${depth}-Generation ${escapeHtml(subject.species)} Pedigree`
    : `Official ${depth}-Generation ${escapeHtml(subject.species)} Pedigree Certificate`;
  const certSubtitleWithDepth = `${certSubtitle} &middot; ${escapeHtml(
    describeDocumentDepth(documentDepth)
  )}`;

  const sheetTables = sheetPlan.map((sheet) => renderSheetTable(sheet));
  const showGeneticsNotice =
    (showGenotypes && (Boolean(subjectGeno) || anyAncestorGeno)) || Boolean(subject.rufusLevel);
  const geneticsNoticeHtml = showGeneticsNotice
    ? `<div class="genetics-notice"><strong>Notice:</strong> Color genetics, Rufus intensity &amp; genotype calculation is under development and incomplete (unverified).</div>`
    : '';
  const footerHtml = showBreederFooter
    ? `<div class="footer">
      ${breederContactLine ? `<div class="footer-contact">${escapeHtml(breederContactLine)}</div>` : ''}
      <div>I hereby certify that this pedigree is correct to the best of my knowledge and belief.</div>
      <div>Breeder Signature: ___________________________ &nbsp;&nbsp; Date: _______________</div>
    </div>`
    : '';
  const headerBarHtml = `<div class="header">
      <div class="header-brand">
        ${safeLogo ? `<img class="workspace-logo" src="${safeLogo}" alt="${escapeHtml(settings.workspaceName || 'Workspace Logo')}" />` : ''}
        <div>
          <div class="workspace-title">${escapeHtml(settings.workspaceName || 'Pedigree')}</div>
          <div class="sub-title">${certSubtitleWithDepth}${settings.breederName ? ` &middot; Breeder: ${escapeHtml(settings.breederName)}` : ''}</div>
        </div>
      </div>
      <div class="sub-title">Generated ${escapeHtml(formatReadableDate(nowIsoUtc().slice(0, 10)))} &middot; Wright COI: ${coi.coiPercent.toFixed(2)}% (${escapeHtml(coi.risk.label)})</div>
    </div>`;
  const subjectWrapHtml = `<div class="subject-wrap">
      ${safePhoto ? `<img class="subject-photo" src="${safePhoto}" alt="${escapeHtml(subject.name)}" />` : ''}
      <div class="subject-box">
        <div><strong>Name:</strong> ${escapeHtml(subject.name)}</div>
        <div><strong>Tattoo / ID:</strong> ${escapeHtml(subject.tattoo || 'Unmarked')}</div>
        <div><strong>Breed &amp; Variety:</strong> ${escapeHtml(subjectBreedName)} ${escapeHtml(subject.variety)}</div>
        <div><strong>Sex:</strong> ${escapeHtml(formatSexForSpecies(subject.sex, sp))}</div>
        <div><strong>DOB:</strong> ${escapeHtml(formatReadableDate(subject.birthDateIso))}</div>
        ${showWeights ? `<div><strong>Weight:</strong> ${escapeHtml(formatPedigreeWeight(subject.weightGrams, effectiveWeightUnit, arbaLbsOzDotNotation))}</div>` : ''}
        ${subject.registrationNumber ? `<div><strong>Reg #:</strong> ${escapeHtml(subject.registrationNumber)}</div>` : ''}
        ${subjectHonors.gcField ? `<div><strong>GC #:</strong> ${escapeHtml(subjectHonors.grandChampionNumber)}</div>` : ''}
        ${(() => {
          const legDisplay = subjShow.effectiveLegs;
          const parts: string[] = [];
          if (
            (legDisplay > 0 || subjShow.showsEntered > 0 || subjectHonors.grandChampionNumber) &&
            subjectHonors.legsLabel
          ) {
            const honorWithLegs =
              legDisplay > 0 && !subjectHonors.legsLabel.includes(formatLegCount(legDisplay))
                ? `${subjectHonors.legsLabel} · ${formatLegCount(legDisplay)}`
                : subjectHonors.legsLabel;
            parts.push(`<div><strong>Legs / GC:</strong> ${escapeHtml(honorWithLegs)}</div>`);
          }
          if (subjShow.awardsSummaryText) {
            parts.push(`<div><strong>Show Wins:</strong> ${escapeHtml(subjShow.awardsSummaryText)}</div>`);
          }
          if (subjShow.totalPoints > 0) {
            parts.push(`<div><strong>Show Points:</strong> ${subjShow.totalPoints}</div>`);
          }
          return parts.join('\n        ');
        })()}
        ${subjectWoolLine ? `<div><strong>Wool / Fiber:</strong> ${escapeHtml(subjectWoolLine)}</div>` : ''}
        ${subject.rufusLevel ? `<div><strong>Rufus Intensity:</strong> ${escapeHtml(subject.rufusLevel)}</div>` : ''}
        ${showGenotypes && subjectGeno ? `<div><strong>Genotype:</strong> <code>${escapeHtml(subjectGeno)}</code></div>` : ''}
        ${subjectCarriers ? `<div><strong>Carrier Disclosures:</strong> ${escapeHtml(subjectCarriers)}</div>` : ''}
      </div>
    </div>`;
  const sheetsHtml = sheetPlan
    .map((sheet, sheetIdx) => {
      const { headers, rows } = sheetTables[sheetIdx];
      const pageNotice = formatPedigreeSheetNotice(sheet.totalPages, sheet.pageNumber);
      const isFirstSheet = sheetIdx === 0;
      const isLastSheet = sheetIdx === sheetPlan.length - 1;
      return `<section class="pedigree-frame pedigree-sheet" data-pedigree-sheet="${sheet.pageNumber}">
    <div class="sheet-head">
      ${headerBarHtml}
      ${subjectWrapHtml}
      ${pageNotice ? `<div class="page-notice" role="note">${escapeHtml(pageNotice)}</div>` : ''}
      ${sheet.branchBanner ? `<div class="sheet-label"><strong>${escapeHtml(sheet.branchBanner)}</strong></div>` : ''}
    </div>

    ${isFirstSheet ? familyPortraitStripHtml : ''}
    ${isFirstSheet ? iagarbSectionHtml : ''}

    <table class="pedigree">
      <thead>
        <tr>
          ${headers.join('\n          ')}
        </tr>
      </thead>
      <tbody>
        ${rows.join('\n        ')}
      </tbody>
    </table>

    ${geneticsNoticeHtml}

    ${isLastSheet ? footerHtml : ''}
  </section>`;
    })
    .join('\n');

  return renderHtmlDocument({
    title: `Pedigree - ${escapeHtml(subject.name)} (${escapeHtml(subject.tattoo || subject.id)})`,
    styles: `
  @page { size: letter ${orientation}; margin: ${ultraCompactMode ? '6mm' : compactMode ? '8mm' : isPortrait ? '10mm' : '10mm'}; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: ${theme.inkHex}; }
  body { font-family: Georgia, "Times New Roman", serif; margin: ${ultraCompactMode ? '6px' : compactMode ? '8px' : sheetFit ? '8px' : '16px'}; max-width: ${pageWidthCss}; }
  .pedigree-frame { ${frameCss} }
  .header { display: flex; ${isShowCert ? 'flex-direction: column; align-items: center; text-align: center;' : 'justify-content: space-between; align-items: flex-end;'} gap: ${isShowCert ? '4px' : '12px'}; border-bottom: ${theme.borderStyle === 'minimal_lines' ? '1px' : '2px'} solid ${theme.borderHex}; padding-bottom: ${theme.layoutPreset === 'compact_ledger' ? '5px' : sheetFit ? '6px' : '8px'}; margin-bottom: ${theme.layoutPreset === 'compact_ledger' ? '6px' : sheetFit ? '7px' : '10px'}; }
  .header-brand { display: flex; align-items: center; gap: 10px; min-width: 0; ${isShowCert ? 'justify-content: center;' : ''} }
  .workspace-logo { max-height: ${compactMode ? '36px' : '52px'}; max-width: ${compactMode ? '96px' : '140px'}; width: auto; height: auto; object-fit: contain; border-radius: 4px; flex-shrink: 0; }
  .workspace-title { font-size: ${isShowCert ? (isPortrait ? '20px' : '22px') : theme.layoutPreset === 'compact_ledger' ? '16px' : isPortrait ? '18px' : '20px'}; font-weight: bold; color: ${theme.primaryHex}; letter-spacing: ${isShowCert ? '0.02em' : 'normal'}; }
  .sub-title { font-size: ${ultraCompactMode || theme.layoutPreset === 'compact_ledger' ? '10px' : isPortrait ? '10.5px' : '11.5px'}; color: ${theme.mutedInkHex}; }
  .subject-wrap { ${subjectBorderCss} padding: ${theme.layoutPreset === 'compact_ledger' ? '5px 9px' : isPortrait ? '8px 11px' : sheetFit ? '6px 10px' : '10px 14px'}; margin-bottom: ${theme.layoutPreset === 'compact_ledger' ? '6px' : sheetFit ? '6px' : '10px'}; background: #ffffff; display: flex; align-items: center; gap: ${isPortrait ? '12px' : sheetFit ? '10px' : '16px'}; }
  .subject-photo { width: ${theme.layoutPreset === 'compact_ledger' ? '58px' : isPortrait ? '72px' : '84px'}; height: ${theme.layoutPreset === 'compact_ledger' ? '58px' : isPortrait ? '72px' : '84px'}; object-fit: cover; border-radius: 6px; border: 1px solid ${theme.cellBorderHex}; flex-shrink: 0; }
  .subject-box { display: flex; flex-wrap: wrap; gap: ${theme.layoutPreset === 'compact_ledger' ? '4px 12px' : isPortrait ? '6px 14px' : sheetFit ? '3px 12px' : '8px 18px'}; font-size: ${theme.layoutPreset === 'compact_ledger' ? '10.5px' : isPortrait ? '11.5px' : sheetFit ? '11px' : '12.5px'}; flex: 1; }
  .family-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(105px, 1fr)); gap: 8px; margin-bottom: 10px; }
  .fp-card { border: 1px solid ${theme.cellBorderHex}; border-radius: 6px; padding: 6px; text-align: center; background: #ffffff; }
  .fp-card.fp-subj { border-top: 3px solid ${theme.primaryHex}; }
  .fp-card.fp-sire { border-top: 3px solid ${theme.sireHex}; }
  .fp-card.fp-dam { border-top: 3px solid ${theme.damHex}; }
  .fp-img { width: 58px; height: 58px; object-fit: cover; border-radius: 6px; border: 1px solid ${theme.cellBorderHex}; display: block; margin: 0 auto 4px auto; }
  .fp-placeholder { width: 58px; height: 58px; border-radius: 6px; border: 1px dashed ${theme.cellBorderHex}; display: flex; align-items: center; justify-content: center; margin: 0 auto 4px auto; font-weight: bold; font-size: 16px; color: ${theme.mutedInkHex}; }
  .fp-role { font-family: Arial, Helvetica, sans-serif; font-size: 8.5px; text-transform: uppercase; color: ${theme.mutedInkHex}; }
  .fp-name { font-size: 10.5px; font-weight: bold; color: ${theme.inkHex}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .fp-sub { font-size: 9px; color: ${theme.mutedInkHex}; }
${woolModuleVisible ? `  .iagarb-panel { border: 1.5px solid ${theme.borderHex}; border-radius: 6px; padding: 7px 10px; margin-bottom: 10px; font-family: Arial, Helvetica, sans-serif; background: #ffffff; }
  .iag-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; font-size: 10.5px; border-bottom: 1px solid ${theme.cellBorderHex}; padding-bottom: 4px; margin-bottom: 5px; }
  .iag-status { font-weight: bold; color: ${theme.primaryHex}; }
  .iag-stats { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 10px; margin-bottom: 6px; }
  .iag-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
  .iag-pos { border: 1px solid ${theme.cellBorderHex}; border-radius: 4px; padding: 3px 5px; text-align: center; }
  .iag-lbl { font-size: 8.5px; color: ${theme.mutedInkHex}; }
  .iag-val { font-size: 10.5px; font-weight: bold; color: ${theme.inkHex}; margin-top: 1px; }
` : ''}  .anc-photo-row { display: flex; align-items: flex-start; gap: 6px; }
  .anc-photo { width: 34px; height: 34px; object-fit: cover; border-radius: 4px; border: 1px solid ${theme.cellBorderHex}; flex-shrink: 0; }
${woolModuleVisible ? `  .wool-line { color: ${theme.primaryHex}; font-family: Arial, Helvetica, sans-serif; font-size: 9px; font-weight: bold; margin-top: 1px; }
` : ''}  table.pedigree { width: 100%; border-collapse: collapse; table-layout: fixed; background: #ffffff; }
  table.pedigree thead { display: table-header-group; }
  table.pedigree tr { break-inside: avoid; page-break-inside: avoid; }
  table.pedigree th { background: #ffffff; color: ${theme.primaryHex}; font-size: ${ultraCompactMode ? '8px' : tightMode ? '9.5px' : '12px'}; padding: ${ultraCompactMode ? '3px' : tightMode ? '4px' : '6px'}; text-align: left; border: ${cellBorderCss}; border-bottom: ${theme.borderStyle === 'minimal_lines' ? '1.5px' : '2px'} solid ${theme.borderHex}; }
  td.cell { border: ${cellBorderCss}; padding: ${ultraCompactMode ? '1px 3px' : compactMode ? '2px 4px' : sheetFit && depth >= 4 ? '2px 4px' : sheetFit ? '3px 6px' : tightMode ? '4px 5px' : '6px 8px'}; vertical-align: middle; font-size: ${ultraCompactMode ? '7.2px' : compactMode ? '8.5px' : sheetFit && depth >= 4 ? '8.6px' : sheetFit ? '10px' : tightMode ? '10px' : '11.5px'}; line-height: ${ultraCompactMode ? '1.08' : compactMode ? '1.15' : sheetFit ? '1.2' : '1.3'}; word-break: break-word; background: #ffffff; break-inside: avoid; page-break-inside: avoid; }
  td.cell.leaf { padding: 1px 3px; font-size: 6.8px; line-height: 1.05; }
  td.sire { background: #ffffff; border-left: ${ultraCompactMode ? '2px' : '3px'} solid ${theme.sireHex}; }
  td.dam { background: #ffffff; border-left: ${ultraCompactMode ? '2px' : '3px'} solid ${theme.damHex}; }
  td.empty { color: #555555; font-style: italic; background: #ffffff; }
  .name { font-weight: bold; font-size: ${ultraCompactMode ? '7.5px' : compactMode ? '9px' : sheetFit && depth >= 4 ? '9.8px' : sheetFit ? '11.5px' : tightMode ? '11px' : '12.5px'}; color: #111; }
  td.cell.leaf .name { font-size: 7px; }
  .meta { color: #333; font-family: "Courier New", monospace; font-size: ${ultraCompactMode ? '6.8px' : compactMode ? '8px' : sheetFit && depth >= 4 ? '8.2px' : sheetFit ? '9.4px' : tightMode ? '9.5px' : '10.5px'}; }
  .geno { color: ${theme.primaryHex}; font-family: "Courier New", monospace; font-size: ${sheetFit ? (depth >= 4 ? '7.8px' : '9px') : tightMode ? '9px' : '10px'}; margin-top: ${sheetFit ? '1px' : '2px'}; }
  .carrier { color: ${theme.accentHex}; font-family: Arial, Helvetica, sans-serif; font-size: ${compactMode ? '8px' : sheetFit ? (depth >= 4 ? '7.8px' : '9px') : '9.5px'}; font-weight: 600; margin-top: ${sheetFit ? '1px' : '2px'}; line-height: 1.2; }
  .genetics-notice { margin-top: 8px; font-size: 10px; color: ${theme.mutedInkHex}; font-family: Arial, Helvetica, sans-serif; background: #ffffff; }
  .footer { margin-top: ${sheetFit ? '7px' : '10px'}; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 16px; font-size: ${sheetFit ? '10px' : '11px'}; color: #333; border-top: 1px solid ${theme.cellBorderHex}; padding-top: ${sheetFit ? '6px' : '8px'}; background: #ffffff; }
  .footer-contact { width: 100%; font-size: 10.5px; color: ${theme.primaryHex}; font-weight: bold; }
  .page-notice { border: 1.5px solid ${theme.borderHex}; padding: ${theme.layoutPreset === 'compact_ledger' ? '4px 8px' : sheetFit ? '5px 9px' : '6px 10px'}; margin-bottom: ${theme.layoutPreset === 'compact_ledger' ? '5px' : sheetFit ? '6px' : '8px'}; background: #ffffff; color: ${theme.primaryHex}; font-family: Arial, Helvetica, sans-serif; font-weight: bold; font-size: ${ultraCompactMode ? '10.5px' : isPortrait ? '11.5px' : '12.5px'}; line-height: 1.25; }
  .sheet-label { border: 1px solid ${theme.borderHex}; padding: ${theme.layoutPreset === 'compact_ledger' ? '3px 7px' : '4px 8px'}; margin-bottom: ${theme.layoutPreset === 'compact_ledger' ? '5px' : sheetFit ? '6px' : '8px'}; background: #ffffff; color: ${theme.primaryHex}; font-family: Arial, Helvetica, sans-serif; font-weight: bold; font-size: ${ultraCompactMode ? '9.5px' : isPortrait ? '10px' : '11px'}; }
  .pedigree-sheet + .pedigree-sheet { margin-top: 18px; }
  @media print {
    body { max-width: none; margin: 0; }
    .sheet-head { break-inside: avoid; page-break-inside: avoid; }
    .pedigree-sheet + .pedigree-sheet { margin-top: 0; }
    .pedigree-sheet:not(:last-child) { break-after: page; page-break-after: always; }
    /* A rowspan cell covers many table rows, so an avoid rule on the cell makes the whole chart one
       unbreakable box. Letting the cells break keeps a 4- or 6-generation chart to a few pages. */
    table.pedigree tr, table.pedigree td.cell, table.pedigree td.empty { break-inside: auto; page-break-inside: auto; }
    :root, html, body, .pedigree-frame, .sheet-head, .header, .subject-wrap, .page-notice, .sheet-label, .family-strip, .fp-card${woolModuleVisible ? ', .iagarb-panel, .iag-pos' : ''}, table.pedigree, table.pedigree th, td.cell, td.sire, td.dam, td.empty, .genetics-notice, .footer {
      color-scheme: light only !important;
      background: #ffffff !important;
      background-color: #ffffff !important;
      ${preserveColorInk ? '' : 'color: #000000 !important;'}
    }
    * {
      -webkit-print-color-adjust: ${preserveColorInk ? 'exact' : 'economy'} !important;
      print-color-adjust: ${preserveColorInk ? 'exact' : 'economy'} !important;
    }
  }
`,
    body: `
  ${sheetsHtml}
`,
    metaTags: [
      `<meta name="color-scheme" content="light only" />`,
      `<meta name="workspace-page-orientation" content="${orientation}" />`,
      `<meta name="workspace-preserve-accent-ink" content="${preserveColorInk ? 'true' : 'false'}" />`,
    ],
  });
}

/** Options for a printable blank pedigree form. */
export interface BlankPedigreeTemplateOptions {
  generations?: PedigreeGenerationDepth;
  includeFarmHeader?: boolean;
  orientation?: PedigreePrintOrientation;
  speciesName?: string;
  colorPreset?: PedigreeColorPresetId;
  borderStyle?: PedigreeBorderStyleId;
  breederContactLine?: string;
  showBreederLogo?: boolean;
  breederLogoDataUrl?: string;
}

/**
 * Formats a concise single-line breeder address & contact string from WorkspaceSettings.
 */
export function buildDefaultBreederContactLine(settings: WorkspaceSettings): string {
  const street = (settings.breederAddress || '').trim();
  const cityState = (settings.breederLocation || '').trim();
  const zip = (settings.breederZip || '').trim();
  const country = (settings.breederCountry || '').trim();
  const cityZip = [cityState, zip].filter(Boolean).join(' ');
  const fullLocation = [street, cityZip, country].filter(Boolean).join(', ');
  const phone = (settings.breederPhone || '').trim();
  const email = (settings.breederEmail || '').trim();
  const site = (settings.breederWebsite || '').trim();
  return [fullLocation, phone, email, site].filter(Boolean).join(' · ');
}

/** File name for a blank pedigree template. */
export function buildBlankPedigreeTemplateFileName(
  generations: PedigreeGenerationDepth = PEDIGREE_BLANK_WRITE_IN_GENERATIONS,
  speciesName?: string
): string {
  const depth = resolveBlankWriteInPedigreeDepth(generations, 6).depth;
  const spSlug = (speciesName || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return spSlug
    ? `blank-pedigree-template-${spSlug}-${depth}gen.htm`
    : `blank-pedigree-template-${depth}gen.htm`;
}

/**
 * Generates a crisp, write-in/printable blank pedigree template (.HTM) with configurable
 * generations (3–6) and optional Farm / Breeder header + contact info.
 */
export function generateBlankPedigreeHtml(
  settings: WorkspaceSettings,
  options?: BlankPedigreeTemplateOptions,
  speciesProfile?: SpeciesProfile
): string {
  const documentDepth = resolveBlankWriteInPedigreeDepth(options?.generations, 6);
  const depth: 3 | 4 | 5 | 6 = documentDepth.depth as 3 | 4 | 5 | 6;
  const includeFarmHeader = options?.includeFarmHeader ?? true;
  const orientation: PedigreePrintOrientation =
    options?.orientation === 'portrait' ? 'portrait' : 'landscape';
  const isPortrait = orientation === 'portrait';
  const theme = resolvePedigreePrintTheme(
    {
      colorPreset: options?.colorPreset ?? 'classic_sage',
      borderStyle: options?.borderStyle ?? 'classic_rule',
      layoutPreset: 'classic_standard',
    },
    settings.customColors
  );
  const preserveColorInk = theme.colorPreset !== 'classic_sage' && !theme.isMonochrome;

  const maleLabel = speciesProfile?.maleLabel || 'Sire';
  const femaleLabel = speciesProfile?.femaleLabel || 'Dam';
  const speciesLabel = (options?.speciesName || speciesProfile?.name || '').trim();

  const contactLine = includeFarmHeader
    ? (options?.breederContactLine || buildDefaultBreederContactLine(settings)).trim()
    : '';
  const showLogo = includeFarmHeader && (options?.showBreederLogo ?? true);
  const rawLogoUrl =
    options?.breederLogoDataUrl !== undefined
      ? options.breederLogoDataUrl
      : settings.breederLogoDataUrl;
  const safeLogo = showLogo ? sanitizeSafeRasterImageDataUrl(rawLogoUrl) : '';

  const compactMode = depth >= 5;
  const tightMode = compactMode || (isPortrait && depth >= 4);
  const pageWidthCss = isPortrait ? '820px' : '1080px';
  const pageMarginMm = compactMode ? 8 : isPortrait ? 10 : 12;
  const pageBox = computePrintPageBox(orientation, pageMarginMm);

  const genLabels = [
    `Parents (Gen 1)`,
    `Grandparents (Gen 2)`,
    `Great-Grandparents (Gen 3)`,
    `4th Gen (Gen 4)`,
    `5th Gen (Gen 5)`,
    `6th Gen (Gen 6)`,
  ];
  const genHeaders = Array.from({ length: depth }, (_, i) => `<th>${genLabels[i]}</th>`);

  const totalRows = 1 << depth;
  const tableRowsHtml: string[] = [];

  for (let r = 0; r < totalRows; r++) {
    const cells: string[] = [];
    for (let g = 1; g <= depth; g++) {
      const span = 1 << (depth - g);
      if (r % span === 0) {
        const slotIdx = Math.floor(r / span);
        const isSire = slotIdx % 2 === 0;
        const roleLabel = isSire ? maleLabel : femaleLabel;
        const detailLines =
          depth >= 6
            ? `<div class="blank-line">ID / Reg: ______________________</div>`
            : depth === 5
            ? `<div class="blank-line">ID: ___________________ &nbsp; Color: ____________</div>`
            : `<div class="blank-line">Tattoo / ID: _____________________ &nbsp; DOB: ____________</div>
               <div class="blank-line">Variety / Wt: ____________________ &nbsp; Reg #: __________</div>`;
        cells.push(`<td rowspan="${span}" class="cell ${isSire ? 'sire' : 'dam'}">
          <div class="blank-role">${escapeHtml(roleLabel)} Name: ___________________________</div>
          ${detailLines}
        </td>`);
      }
    }
    tableRowsHtml.push(`<tr>${cells.join('')}</tr>`);
  }

  const frameCss =
    theme.borderStyle === 'double_frame'
      ? `border: 4px double ${theme.borderHex}; padding: ${compactMode ? '8px' : '12px'}; background: #ffffff;`
      : theme.borderStyle === 'modern_rounded'
      ? `border: 1.5px solid ${theme.borderHex}; border-radius: 12px; padding: ${compactMode ? '8px' : '12px'}; background: #ffffff;`
      : 'background: #ffffff;';
  const subjectBorderCss =
    theme.borderStyle === 'modern_rounded'
      ? `border: 1.5px solid ${theme.borderHex}; border-radius: 8px;`
      : theme.borderStyle === 'minimal_lines'
      ? `border: 1px solid ${theme.cellBorderHex};`
      : `border: 1px solid ${theme.borderHex};`;
  const cellBorderCss =
    theme.borderStyle === 'minimal_lines'
      ? `0.75px solid ${theme.cellBorderHex}`
      : `1px solid ${theme.cellBorderHex}`;

  const headerTitle = includeFarmHeader
    ? escapeHtml(settings.workspaceName || 'Blank Pedigree Certificate')
    : `${depth}-Generation Blank Pedigree Form`;
  const depthSentence = escapeHtml(describeDocumentDepth(documentDepth));
  const headerSubtitle = `${
    includeFarmHeader
      ? `${depth}-Generation ${speciesLabel ? `${escapeHtml(speciesLabel)} ` : ''}Blank Pedigree Certificate${
          settings.breederName ? ` &middot; Breeder: ${escapeHtml(settings.breederName)}` : ''
        }`
      : `${speciesLabel ? `${escapeHtml(speciesLabel)} ` : ''}Registry Template &middot; Workspace / Breeder: ____________________________________`
  } &middot; ${depthSentence}`;

  return renderHtmlDocument({
    title: `Blank ${depth}-Gen Pedigree Template${speciesLabel ? ` - ${escapeHtml(speciesLabel)}` : ''}`,
    styles: `
  @page { size: letter ${orientation}; margin: ${pageMarginMm}mm; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: ${theme.inkHex}; }
  body { font-family: Georgia, "Times New Roman", serif; margin: ${compactMode ? '8px' : '16px'}; max-width: ${pageWidthCss}; }
  .pedigree-frame { ${frameCss} width: ${pageWidthCss}; max-width: 100%; }
  .header { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; border-bottom: ${theme.borderStyle === 'minimal_lines' ? '1px' : '2px'} solid ${theme.borderHex}; padding-bottom: 8px; margin-bottom: 10px; }
  .header-brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .workspace-logo { max-height: ${compactMode ? '36px' : '48px'}; max-width: 130px; width: auto; height: auto; object-fit: contain; border-radius: 4px; flex-shrink: 0; }
  .workspace-title { font-size: ${isPortrait ? '18px' : '20px'}; font-weight: bold; color: ${theme.primaryHex}; }
  .sub-title { font-size: ${isPortrait ? '10.5px' : '11.5px'}; color: ${theme.mutedInkHex}; margin-top: 2px; }
  .contact-banner { font-family: Arial, Helvetica, sans-serif; font-size: 10px; color: ${theme.primaryHex}; margin-top: 2px; }
  .subject-wrap { ${subjectBorderCss} padding: ${compactMode ? '7px 10px' : '10px 14px'}; margin-bottom: 10px; background: #ffffff; }
  .subject-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px 14px; font-size: ${compactMode ? '10.5px' : '11.5px'}; }
  .subject-field { white-space: nowrap; overflow: hidden; border-bottom: 1px solid #94a3b8; padding-bottom: 2px; }
  .subject-field strong { color: ${theme.primaryHex}; margin-right: 4px; }
  table.pedigree { width: 100%; border-collapse: collapse; table-layout: fixed; background: #ffffff; }
  table.pedigree thead { display: table-header-group; }
  table.pedigree tr { break-inside: avoid; page-break-inside: avoid; }
  table.pedigree th { background: #ffffff; color: ${theme.primaryHex}; font-size: ${tightMode ? '9.5px' : '11.5px'}; padding: ${tightMode ? '4px' : '6px'}; text-align: left; border: ${cellBorderCss}; border-bottom: ${theme.borderStyle === 'minimal_lines' ? '1.5px' : '2px'} solid ${theme.borderHex}; }
  td.cell { border: ${cellBorderCss}; padding: ${depth >= 6 ? '2px 4px' : compactMode ? '3px 5px' : '6px 8px'}; vertical-align: middle; font-size: ${depth >= 6 ? '7.5px' : compactMode ? '8.5px' : '10.5px'}; line-height: ${depth >= 6 ? '1.25' : '1.4'}; background: #ffffff; break-inside: avoid; page-break-inside: avoid; }
  td.sire { border-left: 3px solid ${theme.sireHex}; }
  td.dam { border-left: 3px solid ${theme.damHex}; }
  .blank-role { font-weight: bold; color: #1f2937; white-space: nowrap; overflow: hidden; }
  .blank-line { font-family: Arial, Helvetica, sans-serif; color: #475569; margin-top: 2px; white-space: nowrap; overflow: hidden; }
  .footer { margin-top: 10px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 16px; font-size: 11px; color: #333; border-top: 1px solid ${theme.cellBorderHex}; padding-top: 8px; background: #ffffff; }
  .footer-contact { width: 100%; font-size: 10.5px; color: ${theme.primaryHex}; font-weight: bold; }
  @media print {
    body { max-width: none; margin: 0; }
    :root, html, body, .pedigree-frame, .header, .subject-wrap, table.pedigree, table.pedigree th, td.cell, td.sire, td.dam, .footer {
      color-scheme: light only !important;
      background: #ffffff !important;
      background-color: #ffffff !important;
      ${preserveColorInk ? '' : 'color: #000000 !important;'}
    }
    * {
      -webkit-print-color-adjust: ${preserveColorInk ? 'exact' : 'economy'} !important;
      print-color-adjust: ${preserveColorInk ? 'exact' : 'economy'} !important;
    }
  }
`,
    body: `
  <div class="pedigree-frame">
    <div class="header">
      <div class="header-brand">
        ${safeLogo ? `<img class="workspace-logo" src="${safeLogo}" alt="${escapeHtml(settings.workspaceName || 'Workspace Logo')}" />` : ''}
        <div>
          <div class="workspace-title">${headerTitle}</div>
          <div class="sub-title">${headerSubtitle}</div>
          ${contactLine ? `<div class="contact-banner">${escapeHtml(contactLine)}</div>` : ''}
        </div>
      </div>
      <div class="sub-title">Date Sold / Issued: ______________ &nbsp;&middot;&nbsp; COI: ________%</div>
    </div>

    <div class="subject-wrap">
      <div class="subject-grid">
        <div class="subject-field"><strong>Name:</strong></div>
        <div class="subject-field"><strong>Tattoo / Ear #:</strong></div>
        <div class="subject-field"><strong>Breed &amp; Variety:</strong></div>
        <div class="subject-field"><strong>Sex:</strong></div>
        <div class="subject-field"><strong>DOB:</strong></div>
        <div class="subject-field"><strong>Weight:</strong></div>
        <div class="subject-field"><strong>Reg #:</strong></div>
        <div class="subject-field"><strong>GC # / Legs:</strong></div>
        <div class="subject-field"><strong>Genotype / Notes:</strong></div>
      </div>
    </div>

    <table class="pedigree">
      <thead>
        <tr>
          ${genHeaders.join('\n          ')}
        </tr>
      </thead>
      <tbody>
        ${tableRowsHtml.join('\n        ')}
      </tbody>
    </table>

    <div class="footer">
      ${contactLine ? `<div class="footer-contact">${escapeHtml(contactLine)}</div>` : ''}
      <div>I hereby certify that this pedigree is correct to the best of my knowledge and belief.</div>
      <div>Breeder Signature: ___________________________ &nbsp;&nbsp; Date: _______________</div>
    </div>
  </div>
`,
    metaTags: [
      `<meta name="color-scheme" content="light only" />`,
      `<meta name="workspace-page-orientation" content="${orientation}" />`,
      `<meta name="workspace-preserve-accent-ink" content="${preserveColorInk ? 'true' : 'false'}" />`,
      `<meta name="workspace-print-fit" content="one-page:${depth}" />`,
      `<meta name="workspace-print-box" content="${Math.floor(pageBox.widthPx)}x${Math.floor(pageBox.heightPx)}" />`,
      `<meta name="workspace-print-sheet" content="${isPortrait ? 820 : 1080}" />`,
    ],
  });
}

/**
 * Generates a timestamp suffix (`YYYY-MM-DD-HHmmss`) so emergency/pre-delete backups never overwrite prior files.
 */