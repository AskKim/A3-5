/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds formal and blank pedigree HTML exports, print options, file names and the certificate footer from the sync and export markup helpers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */

import { defaultHtmlMetaTags, renderHtmlDocument } from '@engine/render/htmlDocument';
import {
  renderBlankPedigreeBody,
  renderBlankPedigreeStyles,
  renderCertFooter,
  renderFormalPedigreeStyles,
  renderFormalSheets,
} from './syncAndExports/syncExportBuildersMarkup';
import { buildPedigreeSubjectGenetics } from './carrierGenetics';
import { renderPedigreeAncestorCell } from './pedigreeAncestorCell';
import {
  escapeSafeHtml as escapeHtml,
  sanitizeSafeRasterImageDataUrl,
  slugifySegment,
  SLUG_NON_ALNUM_PATTERN,
} from './inputSanitization';
import {
  Animal,
  CareLog,
  formatBreedVariety,
  formatPedigreeWeight,
  formatReadableDate,
  formatSexForSpecies,
  normalizePedigreeGenerationDepth,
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
import { buildShowHonorParts } from './grandChampionLabel';
import { computeAnimalShowSummary, formatLegCount } from '@askkim/pedigree-shows/showResults';
import {
  AnimalWoolSummary,
  IAGARB_JUDGING_POSITIONS,
  IAGARB_MIN_90_DAY_WOOL_GRAMS,
  IAGARB_REGISTRATION_MIN_POINTS,
  buildWoolHarvestSummaryByAnimalId,
  formatWoolWeightSummary,
  summarizeAnimalWoolHarvests,
} from '@askkim/wool/woolFiber';

function buildPedigreeBorders(
  theme: ReturnType<typeof resolvePedigreePrintTheme>,
  compact: boolean
): { frameCss: string; subjectBorderCss: string; cellBorderCss: string } {
  const padding = compact ? '8px' : '12px';
  const frameCss =
    theme.borderStyle === 'double_frame'
      ? `border: 4px double ${theme.borderHex}; padding: ${padding}; background: #ffffff;`
      : theme.borderStyle === 'modern_rounded'
      ? `border: 1.5px solid ${theme.borderHex}; border-radius: 12px; padding: ${padding}; background: #ffffff;`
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
  return { frameCss, subjectBorderCss, cellBorderCss };
}

export type PedigreePrintOrientation = 'landscape' | 'portrait';

export interface PedigreePrintOptions {
  orientation?: PedigreePrintOrientation;
  showWeights?: boolean;
  arbaLbsOzDotNotation?: boolean;
  showGenotypes?: boolean;
  showBreederFooter?: boolean;
  breederContactLine?: string;
  showBreederLogo?: boolean;
  breederLogoDataUrl?: string;
  colorPreset?: PedigreeColorPresetId;
  borderStyle?: PedigreeBorderStyleId;
  layoutPreset?: PedigreeLayoutPresetId;
  shows?: ShowEvent[];
  careLogs?: CareLog[];
  woolHarvests?: WoolHarvest[];
  woolModuleVisible?: boolean;
  ancestorPhotosByAnimalId?: Record<string, string>;
}

export function buildEffectivePedigreePrintOptions(
  pedigreePrintOptions: PedigreePrintOptions,
  shows: ShowEvent[],
  careLogs: CareLog[],
  woolHarvests: WoolHarvest[],
  woolModuleVisible: boolean,
  familyPortraitPhotosByAnimalId: Record<string, string>
): PedigreePrintOptions {
  return {
    ...pedigreePrintOptions,
    shows,
    careLogs,
    woolHarvests: woolModuleVisible ? woolHarvests : [],
    woolModuleVisible,
    ancestorPhotosByAnimalId:
      pedigreePrintOptions.layoutPreset === 'family_portrait'
        ? familyPortraitPhotosByAnimalId
        : undefined,
  };
}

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
          const cell = renderPedigreeAncestorCell({
            style: 'formal',
            gen: g,
            idx: globalIdx,
            rowspan: span,
            slotMap,
            sp,
            compactMode,
            showGenotypes,
            showWeights,
            effectiveWeightUnit,
            arbaLbsOzDotNotation,
            herdById,
            ultraCompactMode,
            isFamilyPortrait,
            shows: printOptions?.shows,
            careLogs: printOptions?.careLogs,
            ancestorPhotosByAnimalId: printOptions?.ancestorPhotosByAnimalId,
            woolSummaryByAnimalId,
          });
          if (cell.showsGenotype) anyAncestorGeno = true;
          cells.push(cell.html);
        }
      }
      rows.push(`<tr>${cells.join('')}</tr>`);
    }
    return { headers, rows };
  };

  const { genotype: subjectGeno, carriers: subjectCarriers } = buildPedigreeSubjectGenetics(
    subject,
    herdById,
    showGenotypes
  );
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
      { idx: 0, label: 'sire', role: 'sire' },
      { idx: 1, label: 'dam', role: 'dam' },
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
  const { frameCss, subjectBorderCss, cellBorderCss } = buildPedigreeBorders(theme, ultraCompactMode);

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
  const footerHtml = showBreederFooter ? renderCertFooter(breederContactLine) : '';
  const headerBarHtml = `<div class="header">
      <div class="header-brand">
        ${safeLogo ? `<img class="workspace-logo" src="${safeLogo}" alt="${escapeHtml(settings.workspaceName || 'Workspace Logo')}" />` : ''}
        <div>
          <div class="workspace-title">${escapeHtml(settings.workspaceName || 'Pedigree')}</div>
          <div class="sub-title">${certSubtitleWithDepth}${settings.breederName ? ` &middot; Breeder: ${escapeHtml(settings.breederName)}` : ''}</div>
        </div>
      </div>
      <div class="sub-title">Generated ${escapeHtml(formatReadableDate(todayDateIso()))} &middot; Wright COI: ${coi.coiPercent.toFixed(2)}% (${escapeHtml(coi.risk.label)})</div>
    </div>`;
  const subjectWrapHtml = `<div class="subject-wrap">
      ${safePhoto ? `<img class="subject-photo" src="${safePhoto}" alt="${escapeHtml(subject.name)}" />` : ''}
      <div class="subject-box">
        <div><strong>Name:</strong> ${escapeHtml(subject.name)}</div>
        <div><strong>ID:</strong> ${escapeHtml(subject.tattoo || 'Unmarked')}</div>
        <div><strong>Breed &amp; Variety:</strong> ${escapeHtml(formatBreedVariety(subjectBreedName, subject.variety))}</div>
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
  const sheetsHtml = renderFormalSheets({
    sheetPlan,
    sheetTables,
    headerBarHtml,
    subjectWrapHtml,
    familyPortraitStripHtml,
    iagarbSectionHtml,
    geneticsNoticeHtml,
    footerHtml,
  });

  return renderHtmlDocument({
    title: `Pedigree - ${escapeHtml(subject.name)} (${escapeHtml(subject.tattoo || subject.id)})`,
    styles: renderFormalPedigreeStyles({
      orientation, ultraCompactMode, compactMode, isPortrait, sheetFit, theme,
      pageWidthCss, frameCss, isShowCert, subjectBorderCss, tightMode, cellBorderCss,
      woolModuleVisible, depth, preserveColorInk,
    }),
    body: `
  ${sheetsHtml}
`,
    metaTags: defaultHtmlMetaTags({
      orientation,
      extra: [
        `<meta name="workspace-preserve-accent-ink" content="${preserveColorInk ? 'true' : 'false'}" />`,
      ],
    }),
  });
}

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

export function buildBlankPedigreeTemplateFileName(
  generations: PedigreeGenerationDepth = PEDIGREE_BLANK_WRITE_IN_GENERATIONS,
  speciesName?: string
): string {
  const depth = resolveBlankWriteInPedigreeDepth(generations, 6).depth;
  const spSlug = (speciesName || '')
    .trim()
    .toLowerCase()
    .replace(SLUG_NON_ALNUM_PATTERN, '-')
    .replace(/^-+|-+$/g, '');
  return spSlug
    ? `blank-pedigree-template-${spSlug}-${depth}gen.htm`
    : `blank-pedigree-template-${depth}gen.htm`;
}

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
        const roleLabel = isSire ? 'sire' : 'dam';
        const detailLines =
          depth >= 6
            ? `<div class="blank-line">ID / Reg: ______________________</div>`
            : depth === 5
            ? `<div class="blank-line">ID: ___________________ &nbsp; Color: ____________</div>`
            : `<div class="blank-line">ID: _____________________ &nbsp; DOB: ____________</div>
               <div class="blank-line">Variety / Wt: ____________________ &nbsp; Reg #: __________</div>`;
        cells.push(`<td rowspan="${span}" class="cell ${isSire ? 'sire' : 'dam'}">
          <div class="blank-role">${escapeHtml(roleLabel)} Name: ___________________________</div>
          ${detailLines}
        </td>`);
      }
    }
    tableRowsHtml.push(`<tr>${cells.join('')}</tr>`);
  }

  const { frameCss, subjectBorderCss, cellBorderCss } = buildPedigreeBorders(theme, compactMode);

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
    styles: renderBlankPedigreeStyles({
      orientation, pageMarginMm, compactMode, pageWidthCss, frameCss, isPortrait,
      tightMode, cellBorderCss, preserveColorInk, subjectBorderCss, depth, theme,
    }),
    body: renderBlankPedigreeBody({
      safeLogo,
      workspaceName: settings.workspaceName,
      headerTitle,
      headerSubtitle,
      contactLine,
      genHeaders,
      tableRowsHtml,
    }),
    metaTags: defaultHtmlMetaTags({
      orientation,
      extra: [
        `<meta name="workspace-preserve-accent-ink" content="${preserveColorInk ? 'true' : 'false'}" />`,
        `<meta name="workspace-print-fit" content="one-page:${depth}" />`,
        `<meta name="workspace-print-box" content="${Math.floor(pageBox.widthPx)}x${Math.floor(pageBox.heightPx)}" />`,
        `<meta name="workspace-print-sheet" content="${isPortrait ? 820 : 1080}" />`,
      ],
    }),
  });
}

