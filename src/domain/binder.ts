/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds a printable binder of the herd for one species, ready to keep in the workspace.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Per-Species Printable Binder Generator (.HTM).
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript HTML5 + CSS string builder with zero browser DOM (`window`, `document`)
 * calls so identical human-readable binder books render on Web PWA, mobile Print/PDF,
 * standalone `.HTM` files, automatic `.ZIP` backups, and React Native / Expo.
 */




import {
  Animal,
  AnimalPhoto,
  WorkspaceSnapshot,
  WorkspaceSettings,
  BreedingRecord,
  CageLocation,
  CareLog,
  formatReadableDate,
  getSpeciesIdentifierLabels,
  getSpeciesParentLabels,
  isAnimalArchived,
  isAnimalInHerd,
  isSameSpecies,
  nowIsoUtc,
  resolveSpeciesProfile,
  resolveSpeciesWeightUnit,
  ShowEvent,
  SpeciesProfile,
  todayDateIso,
} from './models';
import { buildSpeciesHerdMap } from './pedigreeCalculator';
import { formatGrandChampionNumber } from './grandChampionLabel';
import { formatLegCount, mergeEnteredAnimalIdsWithResults } from './showResults';

import { slugifySegment } from './inputSanitization';
import {
  CustomThemeColors,
  DEFAULT_WARM_THEME_COLORS,
  mixHex,
  relativeLuminance,
} from './themePalette';
import { renderHtmlDocument } from '@engine/render/htmlDocument';
import {
  buildBinderAnimalDossiersHtml,
  buildBinderCoverPageHtml,
  buildBinderEmptyDossierFallback,
  buildBinderSpeciesOverviewHtml,
  escapeHtml,
  renderBinderDocumentStyles,
} from './binderSections';
import type {
  AnimalKinshipSummary,
  BinderColorMode,
  BinderOptions,
  BinderRelatedAnimalEntry,
  BinderSectionContext,
  ResolvedBinderPalette,
} from './binderSections';
export type {
  AnimalKinshipSummary,
  BinderColorMode,
  BinderOptions,
  BinderRelatedAnimalEntry,
  ResolvedBinderPalette,
} from './binderSections';



/**
 * Normalizes a `#RRGGBB` hex string and automatically ensures dark, high-contrast legibility
 * against pure `#FFFFFF` white paper so light/neon Color Picker choices remain crisp in print.
 */
function ensurePrintSafeInkHex(rawHex: string | undefined, fallbackHex: string): string {
  const trimmed = (rawHex || '').trim();
  const valid = /^#[0-9a-fA-F]{6}$/.test(trimmed)
    ? trimmed.toUpperCase()
    : fallbackHex.toUpperCase();
  const lum = relativeLuminance(valid);
  if (lum > 0.34) {
    return mixHex(valid, '#141B15', 0.56);
  }
  if (lum > 0.22) {
    return mixHex(valid, '#141B15', 0.3);
  }
  return valid;
}

/**
 * Resolves printable Color vs. Ink Saver palette tokens strictly on `#FFFFFF` paper.
 * Never outputs dark or full-colored document backgrounds regardless of UI dark mode.
 */
export function resolveBinderPalette(
  colorMode: BinderColorMode,
  customColors?: CustomThemeColors
): ResolvedBinderPalette {
  if (colorMode === 'ink_saver') {
    return {
      mode: 'ink_saver',
      paperBg: '#FFFFFF',
      ink: '#000000',
      mutedInk: '#3F3F46',
      primary: '#000000',
      accent: '#18181B',
      male: '#18181B',
      female: '#3F3F46',
      border: '#27272A',
      hairline: '#D4D4D8',
    };
  }

  const primary = ensurePrintSafeInkHex(
    customColors?.lightPrimary,
    DEFAULT_WARM_THEME_COLORS.lightPrimary
  );
  const accent = ensurePrintSafeInkHex(
    customColors?.lightAccent,
    DEFAULT_WARM_THEME_COLORS.lightAccent
  );
  const male = ensurePrintSafeInkHex(
    customColors?.lightMale,
    DEFAULT_WARM_THEME_COLORS.lightMale
  );

  return {
    mode: 'color',
    paperBg: '#FFFFFF',
    ink: '#171C17',
    mutedInk: '#4A524A',
    primary,
    accent,
    male,
    female: accent,
    border: primary,
    hairline: '#D1D5D1',
  };
}

/**
 * Builds default binder options inheriting Workspace-level settings cleanly.
 */
export function buildDefaultBinderOptions(
  settings: WorkspaceSettings,
  overrides?: Partial<BinderOptions>
): BinderOptions {
  const inheritedGen =
    settings.defaultGenerations === 4 ||
    settings.defaultGenerations === 5 ||
    settings.defaultGenerations === 6
      ? settings.defaultGenerations
      : 3;

  return {
    colorMode: overrides?.colorMode ?? 'color',
    includeArchived: overrides?.includeArchived ?? false,
    generations: overrides?.generations ?? inheritedGen,
    includePhotos: overrides?.includePhotos ?? true,
    includeCoverAndSignature: overrides?.includeCoverAndSignature ?? true,
    includeSpeciesOverview: overrides?.includeSpeciesOverview ?? true,
    includeHealthAndLitters: overrides?.includeHealthAndLitters ?? true,
    includeShowsAndKinship: overrides?.includeShowsAndKinship ?? true,
    breederTransferNote: overrides?.breederTransferNote ?? '',
  };
}

export function buildBinderFileName(
  workspaceName: string | undefined,
  speciesName: string,
  dateSlug?: string
): string {
  const trimmed = (workspaceName || '').trim();
  const isDefault = !trimmed || trimmed.toLowerCase() === 'my workspace';
  const workspacePrefix = isDefault ? 'pedigree' : slugifySegment(trimmed, 'pedigree');
  const spSlug = slugifySegment(speciesName, 'species');
  const stamp = dateSlug || todayDateIso();
  return `${workspacePrefix}-${spSlug}-binder-${stamp}.htm`;
}

function formatAchievementBadge(
  animal: Animal,
  showLegCountFromLogs: number
): string | undefined {
  const parts: string[] = [];
  if (formatGrandChampionNumber(animal.grandChampionNumber)) {
    parts.push(formatGrandChampionNumber(animal.grandChampionNumber));
  }
  const effectiveLegs = Math.max(animal.legsCount || 0, showLegCountFromLogs);
  if (effectiveLegs >= 3 && !formatGrandChampionNumber(animal.grandChampionNumber)) {
    parts.push(`Grand Champion Eligible (${formatLegCount(effectiveLegs)})`);
  } else if (effectiveLegs > 0) {
    parts.push(formatLegCount(effectiveLegs));
  }
  if (parts.length === 0) return undefined;
  return parts.join(' · ');
}

function isAnimalNoteworthy(animal: Animal, showLegCountFromLogs: number): boolean {
  if (animal.grandChampionNumber.trim().length > 0) return true;
  if ((animal.legsCount || 0) >= 1) return true;
  if (showLegCountFromLogs >= 1) return true;
  return false;
}

/**
 * The two lookups one kinship walk reads, derived from a species herd and its care logs. They are
 * pure functions of those two lists, so a caller that asks for every animal's kinship — the binder
 * builds one page per animal — can build them once instead of once per animal.
 */
export interface AnimalKinshipLookups {
  /** The species herd by animal id, exactly `speciesAnimals` as a map. */
  herdById: Map<string, Animal>;
  /** How many show legs each animal earned in the care logs. */
  showLegsByAnimalId: Map<string, number>;
}

/** Counts each animal's show legs in a species' care logs. */
export function buildAnimalKinshipLookups(careLogs: CareLog[], herdById: Map<string, Animal>): AnimalKinshipLookups {
  const showLegsByAnimalId = new Map<string, number>();
  for (const log of careLogs) {
    if (log.type === 'Show / Leg' || log.showLegEarned) {
      showLegsByAnimalId.set(log.animalId, (showLegsByAnimalId.get(log.animalId) || 0) + 1);
    }
  }
  return { herdById, showLegsByAnimalId };
}

/**
 * Computes direct offspring, currently in-herd relatives, and noteworthy titled relatives
 * (including titled ancestors, siblings, and descendants even if sold/archived/deceased).
 *
 * `lookups` is optional and must be the lookups of the `speciesAnimals` and `careLogs` passed here;
 * the answer is the same with it or without it, and the binder passes one for its whole page run.
 */
export function computeAnimalKinshipSummary(
  subject: Animal,
  speciesAnimals: Animal[],
  careLogs: CareLog[],
  speciesProfile: SpeciesProfile,
  lookups?: AnimalKinshipLookups
): AnimalKinshipSummary {
  const herdById =
    lookups?.herdById ?? new Map<string, Animal>(speciesAnimals.map((a) => [a.id, a]));
  const showLegsByAnimalId = lookups?.showLegsByAnimalId ?? buildAnimalKinshipLookups(careLogs, herdById).showLegsByAnimalId;
  const parentLabels = getSpeciesParentLabels(speciesProfile);

  const sortRelatives = (list: BinderRelatedAnimalEntry[]): BinderRelatedAnimalEntry[] =>
    [...list].sort((a, b) => {
      if (a.inHerd !== b.inHerd) return a.inHerd ? -1 : 1;
      return (
        (b.animal.birthDateIso || '').localeCompare(a.animal.birthDateIso || '') ||
        a.animal.name.localeCompare(b.animal.name)
      );
    });

  // 1. Direct Offspring (all children referencing subject as sireId or damId)
  const directOffspringRaw: BinderRelatedAnimalEntry[] = [];
  const directChildIds = new Set<string>();
  for (const cand of speciesAnimals) {
    if (cand.id === subject.id) continue;
    const isSire = cand.sireId === subject.id;
    const isDam = cand.damId === subject.id;
    if (!isSire && !isDam) continue;
    directChildIds.add(cand.id);
    const otherParentId = isSire ? cand.damId : cand.sireId;
    const otherParent = otherParentId ? herdById.get(otherParentId) : undefined;
    const otherLabel = otherParent
      ? `with ${otherParent.name}${otherParent.tattoo ? ` (${otherParent.tattoo})` : ''}`
      : undefined;
    directOffspringRaw.push({
      animal: cand,
      relationLabel: `${speciesProfile.offspringLabel} (${isSire ? `by ${speciesProfile.maleLabel}` : `out of ${speciesProfile.femaleLabel}`})`,
      inHerd: !isAnimalArchived(cand),
      otherParentLabel: otherLabel,
      achievementBadge: formatAchievementBadge(cand, showLegsByAnimalId.get(cand.id) || 0),
    });
  }
  const directOffspring = sortRelatives(directOffspringRaw);

  // Build ancestor map (up to 4 gens) & 2nd-gen descendant set for broader kinship
  const relationById = new Map<string, { label: string; priority: number }>();
  const registerRel = (id: string, label: string, priority: number) => {
    if (!id || id === subject.id) return;
    const existing = relationById.get(id);
    if (!existing || priority < existing.priority) {
      relationById.set(id, { label, priority });
    }
  };

  if (subject.sireId && herdById.has(subject.sireId)) {
    registerRel(subject.sireId, parentLabels.sire, 1);
  }
  if (subject.damId && herdById.has(subject.damId)) {
    registerRel(subject.damId, parentLabels.dam, 1);
  }

  // Grandparents + Great-Grandparents + 4th-gen Ancestors (BFS with cycle protection)
  const visitedAnc = new Set<string>([subject.id]);
  const ancQueue: Array<{ id: string; depth: number; side: string }> = [];
  if (subject.sireId && herdById.has(subject.sireId)) {
    ancQueue.push({ id: subject.sireId, depth: 1, side: 'Paternal' });
  }
  if (subject.damId && herdById.has(subject.damId)) {
    ancQueue.push({ id: subject.damId, depth: 1, side: 'Maternal' });
  }
  while (ancQueue.length > 0) {
    const curr = ancQueue.shift()!;
    if (visitedAnc.has(curr.id)) continue;
    visitedAnc.add(curr.id);
    const ancAnimal = herdById.get(curr.id);
    if (!ancAnimal) continue;

    if (curr.depth === 2) {
      registerRel(curr.id, `${curr.side} Grandparent`, 3);
    } else if (curr.depth === 3) {
      registerRel(curr.id, `${curr.side} Great-Grandparent`, 5);
    } else if (curr.depth === 4) {
      registerRel(curr.id, `${curr.side} 2nd Great-Grandparent`, 6);
    }

    if (curr.depth < 4) {
      if (ancAnimal.sireId && herdById.has(ancAnimal.sireId)) {
        ancQueue.push({ id: ancAnimal.sireId, depth: curr.depth + 1, side: curr.side });
      }
      if (ancAnimal.damId && herdById.has(ancAnimal.damId)) {
        ancQueue.push({ id: ancAnimal.damId, depth: curr.depth + 1, side: curr.side });
      }
    }
  }

  // Siblings & Grandchildren
  for (const cand of speciesAnimals) {
    if (cand.id === subject.id) continue;
    const sameSire = Boolean(subject.sireId && cand.sireId && cand.sireId === subject.sireId);
    const sameDam = Boolean(subject.damId && cand.damId && cand.damId === subject.damId);
    if (sameSire && sameDam) {
      registerRel(cand.id, 'Full Sibling', 2);
    } else if (sameSire) {
      registerRel(cand.id, `Half Sibling (Shared ${speciesProfile.maleLabel})`, 4);
    } else if (sameDam) {
      registerRel(cand.id, `Half Sibling (Shared ${speciesProfile.femaleLabel})`, 4);
    }

    if (
      (cand.sireId && directChildIds.has(cand.sireId)) ||
      (cand.damId && directChildIds.has(cand.damId))
    ) {
      registerRel(cand.id, 'Grand-Offspring', 4);
    }
  }

  // 2. Related Animals Still Within the Herd (excluding direct offspring shown separately)
  const inHerdRelativesRaw: BinderRelatedAnimalEntry[] = [];
  for (const [relId, meta] of relationById.entries()) {
    if (directChildIds.has(relId)) continue;
    const relAnimal = herdById.get(relId);
    if (!relAnimal || isAnimalArchived(relAnimal)) continue;
    inHerdRelativesRaw.push({
      animal: relAnimal,
      relationLabel: meta.label,
      inHerd: true,
      achievementBadge: formatAchievementBadge(
        relAnimal,
        showLegsByAnimalId.get(relAnimal.id) || 0
      ),
    });
  }
  const inHerdRelatives = inHerdRelativesRaw.sort((a, b) => {
    const pA = relationById.get(a.animal.id)?.priority ?? 99;
    const pB = relationById.get(b.animal.id)?.priority ?? 99;
    return pA - pB || a.animal.name.localeCompare(b.animal.name);
  });

  // 3. Noteworthy / Titled Relatives (across offspring + ancestors + siblings, IN HERD or DEPARTED)
  const noteworthyMap = new Map<string, BinderRelatedAnimalEntry>();
  for (const off of directOffspring) {
    const legLogs = showLegsByAnimalId.get(off.animal.id) || 0;
    if (isAnimalNoteworthy(off.animal, legLogs)) {
      noteworthyMap.set(off.animal.id, {
        animal: off.animal,
        relationLabel: 'Direct Offspring',
        inHerd: off.inHerd,
        achievementBadge: formatAchievementBadge(off.animal, legLogs),
      });
    }
  }
  for (const [relId, meta] of relationById.entries()) {
    const relAnimal = herdById.get(relId);
    if (!relAnimal) continue;
    const legLogs = showLegsByAnimalId.get(relAnimal.id) || 0;
    if (isAnimalNoteworthy(relAnimal, legLogs)) {
      noteworthyMap.set(relAnimal.id, {
        animal: relAnimal,
        relationLabel: meta.label,
        inHerd: !isAnimalArchived(relAnimal),
        achievementBadge: formatAchievementBadge(relAnimal, legLogs),
      });
    }
  }
  const noteworthyRelatives = Array.from(noteworthyMap.values()).sort((a, b) => {
    const gcA = a.animal.grandChampionNumber.trim() ? 1 : 0;
    const gcB = b.animal.grandChampionNumber.trim() ? 1 : 0;
    if (gcA !== gcB) return gcB - gcA;
    const legsDiff = (b.animal.legsCount || 0) - (a.animal.legsCount || 0);
    if (legsDiff !== 0) return legsDiff;
    return a.animal.name.localeCompare(b.animal.name);
  });

  return {
    directOffspring,
    inHerdRelatives,
    noteworthyRelatives,
  };
}

/**
 * Generates a complete, self-contained, human-readable Printable Binder `.HTM` document
 * strictly scoped to a single livestock species, inheriting missing Workspace-level defaults seamlessly.
 */
export function generateSpeciesBinderHtml(
  snapshot: WorkspaceSnapshot,
  speciesName: string,
  rawOptions?: Partial<BinderOptions>
): string {
  const settings = snapshot.settings;
  const options = buildDefaultBinderOptions(settings, rawOptions);
  const sp = resolveSpeciesProfile(speciesName, snapshot.speciesProfiles);
  const effectiveUnit = resolveSpeciesWeightUnit(sp, settings, snapshot.speciesProfiles);
  const unitInherited = !sp.preferredUnit;
  const palette = resolveBinderPalette(options.colorMode, settings.customColors);
  const idLabels = getSpeciesIdentifierLabels(sp.name);
  const generatedIso = nowIsoUtc();
  const generatedDateLabel = formatReadableDate(generatedIso.slice(0, 10));
  const workspaceTitle = (settings.workspaceName || '').trim() || 'The Free Pedigree Project';
  const breederTitle = (settings.breederName || '').trim() || 'Recorded Breeder';

  // Full species data for lineage lookups (always keep archived ancestors visible in kinship/pedigree lookups)
  const allSpeciesAnimals = snapshot.animals.filter((a) => isSameSpecies(a.species, sp.name));
  const herdById = buildSpeciesHerdMap(allSpeciesAnimals, sp.name);
  const allSpeciesAnimalIds = new Set(allSpeciesAnimals.map((a) => a.id));

  const speciesPhotos = (snapshot.animalPhotos ?? []).filter(
    (p) => isSameSpecies(p.species, sp.name) || allSpeciesAnimalIds.has(p.animalId)
  );
  const photosByAnimalId = new Map<string, AnimalPhoto[]>();
  for (const photo of speciesPhotos) {
    const arr = photosByAnimalId.get(photo.animalId) || [];
    arr.push(photo);
    photosByAnimalId.set(photo.animalId, arr);
  }
  for (const arr of photosByAnimalId.values()) {
    arr.sort((a, b) => {
      if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
      return a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt);
    });
  }

  const speciesCareLogs = snapshot.careLogs.filter(
    (l) => isSameSpecies(l.species, sp.name) || allSpeciesAnimalIds.has(l.animalId)
  );
  // One lookups object for every dossier in this binder. `herdById` is the same map the dossiers
  // already read for the COI and the parents, and it holds exactly `allSpeciesAnimals`.
  const kinshipLookups = buildAnimalKinshipLookups(speciesCareLogs, herdById);
  const speciesBreedings = snapshot.breedings.filter((b) => isSameSpecies(b.species, sp.name));
  const speciesShows = snapshot.shows.filter((s) => isSameSpecies(s.species, sp.name));
  const speciesCages: CageLocation[] = snapshot.cages
    .filter((c) => isSameSpecies(c.species, sp.name))
    .sort((a, b) => a.label.localeCompare(b.label));

  const activeAnimals = allSpeciesAnimals.filter((a) => isAnimalInHerd(a));
  const archivedAnimals = allSpeciesAnimals.filter((a) => isAnimalArchived(a));

  const includedAnimals = (
    options.includeArchived ? [...activeAnimals, ...archivedAnimals] : [...activeAnimals]
  ).sort((a, b) => {
    const archDiff = (isAnimalArchived(a) ? 1 : 0) - (isAnimalArchived(b) ? 1 : 0);
    if (archDiff !== 0) return archDiff;
    return a.name.localeCompare(b.name) || a.tattoo.localeCompare(b.tattoo);
  });

  // Group Care Logs, Breedings, and Shows by animal ID
  const careLogsByAnimal = new Map<string, CareLog[]>();
  for (const log of speciesCareLogs) {
    const arr = careLogsByAnimal.get(log.animalId) || [];
    arr.push(log);
    careLogsByAnimal.set(log.animalId, arr);
  }
  for (const arr of careLogsByAnimal.values()) {
    arr.sort((a, b) => (b.dateIso || '').localeCompare(a.dateIso || ''));
  }

  const breedingsByAnimal = new Map<string, BreedingRecord[]>();
  for (const br of speciesBreedings) {
    if (br.sireId) {
      const arr = breedingsByAnimal.get(br.sireId) || [];
      arr.push(br);
      breedingsByAnimal.set(br.sireId, arr);
    }
    if (br.damId && br.damId !== br.sireId) {
      const arr = breedingsByAnimal.get(br.damId) || [];
      arr.push(br);
      breedingsByAnimal.set(br.damId, arr);
    }
  }
  for (const arr of breedingsByAnimal.values()) {
    arr.sort((a, b) => (b.bredDateIso || '').localeCompare(a.bredDateIso || ''));
  }

  const showsByAnimal = new Map<string, ShowEvent[]>();
  for (const sh of speciesShows) {
    const ids = mergeEnteredAnimalIdsWithResults(sh.enteredAnimalIds || [], sh.results);
    for (const aid of ids) {
      const arr = showsByAnimal.get(aid) || [];
      arr.push(sh);
      showsByAnimal.set(aid, arr);
    }
  }
  for (const arr of showsByAnimal.values()) {
    arr.sort((a, b) => (b.eventDateIso || '').localeCompare(a.eventDateIso || ''));
  }

  const transferNote = (options.breederTransferNote || '').trim();

  const sectionContext: BinderSectionContext = {
    settings,
    options,
    sp,
    effectiveUnit,
    unitInherited,
    palette,
    idLabels,
    generatedIso,
    generatedDateLabel,
    workspaceTitle,
    breederTitle,
    herdById,
    allSpeciesAnimals,
    photosByAnimalId,
    speciesCareLogs,
    speciesBreedings,
    speciesShows,
    speciesCages,
    activeAnimals,
    archivedAnimals,
    includedAnimals,
    careLogsByAnimal,
    breedingsByAnimal,
    showsByAnimal,
    speciesPhotos,
    transferNote,
    kinshipFor: (subject: Animal) =>
      computeAnimalKinshipSummary(subject, allSpeciesAnimals, speciesCareLogs, sp, kinshipLookups),
  };

  // ── 1. COVER PAGE & BREEDER CERTIFICATION ───────────────────────────
  const coverPageHtml = buildBinderCoverPageHtml(sectionContext);

  // ── 2. SPECIES OVERVIEW, HERD INDEX, MEMO PAD & HOUSING DIRECTORY ─────────
  const speciesOverviewHtml = buildBinderSpeciesOverviewHtml(sectionContext);

  // ── 3. PER-ANIMAL MULTI-PAGE DOSSIERS ──────────────────────────────────
  const animalDossiersHtml = buildBinderAnimalDossiersHtml(sectionContext);

  const emptyDossierFallback = buildBinderEmptyDossierFallback(sectionContext);


  return renderHtmlDocument({
    title: `${escapeHtml(workspaceTitle)} - ${escapeHtml(sp.name)} Binder`,
    styles: renderBinderDocumentStyles(palette),
    body: `
  ${coverPageHtml}
  ${speciesOverviewHtml}
  ${animalDossiersHtml || emptyDossierFallback}
`,
    metaTags: [
      `<meta name="color-scheme" content="light only" />`,
      `${palette.mode === 'color' ? '<meta name="workspace-preserve-accent-ink" content="true" />' : ''}`,
    ],
  });
}
