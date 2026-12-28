/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Curated health reading links, filtering and per-species matching.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Curated health-wiki reference data and species matching moved verbatim out of
 * `src/domain/healthReference.ts` (R10(a)).
 */

import { escapeRegExp } from '@engine/primitives/sanitization';
import { sanitizeSafeExternalHttpUrl } from '../inputSanitization';
import { APP_LOCALE, normalizeBcp47LanguageTag, PREDEFINED_SPECIES_PRESETS } from '../models';
import type { HealthWikiReference, PreferredWikiSource, RestrictedWikiSource } from './shared';
import { DEFAULT_ALLOWED_WIKI_LANGUAGES } from './shared';
import {
  DEFAULT_PREFERRED_WIKI_SOURCES,
  DEFAULT_RESTRICTED_WIKI_SOURCES,
  doesWikiLanguageMatchAllowed,
  isHealthWikiSourceRestricted,
  sortHealthWikiReferencesWithPreferred,
} from './wikiSources';

const RAW_HEALTH_WIKI_REFERENCES: ReadonlyArray<HealthWikiReference> = [

  {

    id: 'wiki-rabbit-merck',

    title: 'Merck Veterinary Manual: Diseases of Rabbits',

    source: 'Merck Veterinary Manual',

    category: 'General Manual',

    speciesTags: ['Rabbit'],

    language: 'en-US',

    summary: 'Clinical reference covering pasteurellosis, snuffles, ear mites, and coccidiosis.',

    url: 'https://www.merckvetmanual.com/all-other-pets/rabbits/diseases-and-disorders-of-rabbits',

  },

  {

    id: 'wiki-rabbit-rhdv2',

    title: 'Rabbit Hemorrhagic Disease (RHDV2) Biosecurity',

    source: 'USDA APHIS',

    category: 'Biosecurity & Disease',

    speciesTags: ['Rabbit'],

    language: 'en-US',

    summary: 'Official quarantine steps, disinfection protocols, and outbreak reporting guidance.',

    url: 'https://www.aphis.usda.gov/livestock-poultry-disease/rabbit-hemorrhagic-disease',

  },

  {

    id: 'wiki-small-ruminant-wormx',

    title: 'FAMACHA & Integrated Parasite Control Wiki',

    source: 'ACSRPC (WormX)',

    category: 'Parasites & FAMACHA',

    speciesTags: ['Goat', 'Sheep', 'Alpaca'],

    language: 'en-US',

    summary: 'Barber pole worm management, selective deworming, and resistance prevention.',

    url: 'https://www.wormx.info/',

  },

  {

    id: 'wiki-goat-merck',

    title: 'Merck Veterinary Manual: Goat Health & Herd Management',

    source: 'Merck Veterinary Manual',

    category: 'General Manual',

    speciesTags: ['Goat'],

    language: 'en-US',

    summary: 'Clinical reference for CAE, CL, enterotoxemia, pregnancy toxemia, and kidding care.',

    url: 'https://www.merckvetmanual.com/management-and-nutrition/management-of-reproduction-goats/overview-of-reproduction-in-goats',

  },

  {

    id: 'wiki-goat-psu',

    title: 'Penn State Extension: Dairy & Meat Goat Health',

    source: 'Penn State Extension',

    category: 'Care & Husbandry',

    speciesTags: ['Goat'],

    language: 'en-US',

    summary: 'Practical vaccination schedules, hoof trimming hygiene, and mineral nutrition guides.',

    url: 'https://extension.psu.edu/animals-and-livestock/goats',

  },

  {

    id: 'wiki-sheep-merck',

    title: 'Merck Veterinary Manual: Sheep Reproduction & Health',

    source: 'Merck Veterinary Manual',

    category: 'General Manual',

    speciesTags: ['Sheep'],

    language: 'en-US',

    summary: 'Clinical guidance on lambing readiness, copper sensitivity, footrot, and flock health.',

    url: 'https://www.merckvetmanual.com/management-and-nutrition/management-of-reproduction-sheep/overview-of-reproduction-in-sheep',

  },

  {

    id: 'wiki-swine-merck',

    title: 'Merck Veterinary Manual: Swine Management & Biosecurity',

    source: 'Merck Veterinary Manual',

    category: 'General Manual',

    speciesTags: ['Swine / Pig'],

    language: 'en-US',

    summary: 'Farrowing care, iron supplementation, respiratory biosecurity, and herd nutrition.',

    url: 'https://www.merckvetmanual.com/management-and-nutrition/management-of-reproduction-pigs/overview-of-reproduction-in-pigs',

  },

  {

    id: 'wiki-cattle-merck',

    title: 'Merck Veterinary Manual: Cattle Health & Herd Care',

    source: 'Merck Veterinary Manual',

    category: 'General Manual',

    speciesTags: ['Cattle'],

    language: 'en-US',

    summary: 'Calf scours, respiratory disease triage, mastitis prevention, and calving protocols.',

    url: 'https://www.merckvetmanual.com/management-and-nutrition/management-of-reproduction-cattle/overview-of-reproduction-in-cattle',

  },

  {

    id: 'wiki-cavy-merck',

    title: 'Merck Veterinary Manual: Guinea Pig Care & Vitamin C',

    source: 'Merck Veterinary Manual',

    category: 'GI & Nutrition',

    speciesTags: ['Guinea Pig'],

    language: 'en-US',

    summary: 'Ascorbic acid requirements, dental overgrowth, bumblefoot, and antibiotic sensitivities.',

    url: 'https://www.merckvetmanual.com/all-other-pets/guinea-pigs/diseases-and-disorders-of-guinea-pigs',

  },

  {

    id: 'wiki-chinchilla-merck',

    title: 'Merck Veterinary Manual: Chinchilla Health & Fur Care',

    source: 'Merck Veterinary Manual',

    category: 'Care & Husbandry',

    speciesTags: ['Chinchilla'],

    language: 'en-US',

    summary: 'Heat stress thresholds, dental malocclusion, GI bloat, and respiratory triage.',

    url: 'https://www.merckvetmanual.com/all-other-pets/chinchillas/diseases-and-disorders-of-chinchillas',

  },

  {

    id: 'wiki-ferret-merck',

    title: 'Merck Veterinary Manual: Ferret Medicine & Screening',

    source: 'Merck Veterinary Manual',

    category: 'General Manual',

    speciesTags: ['Ferret'],

    language: 'en-US',

    summary: 'Adrenal disease, insulinoma signs, vaccine reactions, and GI foreign-body checks.',

    url: 'https://www.merckvetmanual.com/all-other-pets/ferrets/diseases-and-disorders-of-ferrets',

  },

  {

    id: 'wiki-alpaca-merck',

    title: 'Merck Veterinary Manual: Llama & Alpaca Health',

    source: 'Merck Veterinary Manual',

    category: 'General Manual',

    speciesTags: ['Alpaca'],

    language: 'en-US',

    summary: 'Camelid parasite management, meningeal worm prevention, and crias neonatal care.',

    url: 'https://www.merckvetmanual.com/all-other-pets/llamas-and-alpacas/overview-of-llamas-and-alpacas',

  },

  {

    id: 'wiki-dog-vin',

    title: 'Veterinary Partner: Canine Health Library',

    source: 'VIN Veterinary Partner',

    category: 'General Manual',

    speciesTags: ['Dog'],

    language: 'en-US',

    summary: 'Veterinarian-reviewed medication sheets, whelping alerts, and parasite facts.',

    url: 'https://veterinarypartner.vin.com/default.aspx?pid=19239&catId=102899',

  },

  {

    id: 'wiki-cat-vin',

    title: 'Veterinary Partner: Feline Health Library',

    source: 'VIN Veterinary Partner',

    category: 'General Manual',

    speciesTags: ['Cat'],

    language: 'en-US',

    summary: 'Veterinarian-reviewed feline infectious care, queening nutrition, and drug safety.',

    url: 'https://veterinarypartner.vin.com/default.aspx?pid=19239&catId=102903',

  },

  {

    id: 'wiki-general-merck',

    title: 'Merck Veterinary Manual: Full Livestock & Pet Index',

    source: 'Merck Veterinary Manual',

    category: 'General Manual',

    speciesTags: ['General'],

    language: 'en-US',

    summary: 'Peer-reviewed diagnostic reference across livestock, small mammals, and pharmacology.',

    url: 'https://www.merckvetmanual.com/',

  },

  {

    id: 'wiki-general-biosecurity',

    title: 'USDA Livestock Disease Prevention & Biosecurity',

    source: 'USDA APHIS',

    category: 'Biosecurity & Disease',

    speciesTags: ['General'],

    language: 'en-US',

    summary: 'Quarantine isolation intervals, visitor footwear sanitation, and reportable diseases.',

    url: 'https://www.aphis.usda.gov/livestock-poultry-disease',

  },

];

interface HealthWikiFilterOptions {

  restrictedSources?: ReadonlyArray<RestrictedWikiSource>;

  allowedLanguages?: ReadonlyArray<string>;

  preferredSources?: ReadonlyArray<PreferredWikiSource>;

}



export function filterAllowedHealthWikiReferences(

  refs: ReadonlyArray<HealthWikiReference>,

  restrictedOrOptions:

    | ReadonlyArray<RestrictedWikiSource>

    | HealthWikiFilterOptions = DEFAULT_RESTRICTED_WIKI_SOURCES,

  allowedLanguagesArg?: ReadonlyArray<string>

): HealthWikiReference[] {

  const isOptionsObj = !Array.isArray(restrictedOrOptions);

  const restrictedSources = isOptionsObj

    ? (restrictedOrOptions as HealthWikiFilterOptions).restrictedSources ??

      DEFAULT_RESTRICTED_WIKI_SOURCES

    : (restrictedOrOptions as ReadonlyArray<RestrictedWikiSource>);

  const allowedLanguages = isOptionsObj

    ? (restrictedOrOptions as HealthWikiFilterOptions).allowedLanguages ??

      DEFAULT_ALLOWED_WIKI_LANGUAGES

    : allowedLanguagesArg ?? DEFAULT_ALLOWED_WIKI_LANGUAGES;



  return refs.filter(

    (ref) =>

      !isHealthWikiSourceRestricted(ref, restrictedSources) &&

      doesWikiLanguageMatchAllowed(ref.language, allowedLanguages)

  );

}



export const HEALTH_WIKI_REFERENCES: ReadonlyArray<HealthWikiReference> =

  /*#__PURE__*/ RAW_HEALTH_WIKI_REFERENCES.map((entry) => ({

    ...entry,

    language: normalizeBcp47LanguageTag(entry.language) || APP_LOCALE,

    url: sanitizeSafeExternalHttpUrl(entry.url),

  }))./*#__PURE__*/ filter(

    (entry) =>

      entry.url.startsWith('https://') &&

      !isHealthWikiSourceRestricted(entry, DEFAULT_RESTRICTED_WIKI_SOURCES) &&

      doesWikiLanguageMatchAllowed(entry.language, DEFAULT_ALLOWED_WIKI_LANGUAGES)

  );



function normalizeSpeciesPhrase(raw: string): string {

  return raw.trim().toLowerCase().replace(/\s+/g, ' ');

}



/** Whole-word / whole-phrase containment: "rabbit" in "Meat Rabbit (New Zealand)", never "cat" in "cattle". */

function containsWholeSpeciesPhrase(haystack: string, phrase: string): boolean {

  if (!phrase) return false;

  return new RegExp(`(^|[^a-z0-9])${escapeRegExp(phrase)}([^a-z0-9]|$)`).test(haystack);

}



interface SpeciesPhraseGroup {

  /** Canonical preset name plus every listed alias and slash-separated part, all lower-cased. */

  names: ReadonlySet<string>;

}



/**

 * Species aliases kept beside the matcher so it stays out of the genetics spec chunk. They mirror

 * `aliases` in `src/domain/genetics/speciesSpecs.ts` for each predefined preset; the test pins the

 * two lists together so a rename in the genetics specs cannot silently drop an alias here.

 */

const SPECIES_ALIASES: Readonly<Record<string, ReadonlyArray<string>>> = {

  Rabbit: ['rabbit', 'rabbits', 'oryctolagus'],

  Cat: ['cat', 'cats', 'feline'],

  Dog: ['dog', 'dogs', 'canine'],

  Goat: ['goat', 'goats', 'caprine'],

  Sheep: ['sheep', 'ovine'],

  Cattle: ['cattle', 'cow', 'bovine'],

  'Swine / Pig': ['swine / pig', 'swine', 'pig', 'pigs', 'porcine'],

  Alpaca: ['alpaca', 'alpacas'],

  'Guinea Pig': ['guinea pig', 'guinea pigs', 'cavy', 'cavies'],

  Chinchilla: ['chinchilla', 'chinchillas'],

  Ferret: ['ferret', 'ferrets'],

};



export const HEALTH_REFERENCE_SPECIES_ALIASES: Readonly<Record<string, ReadonlyArray<string>>> =

  SPECIES_ALIASES;



function buildSpeciesPhraseGroups(): ReadonlyArray<SpeciesPhraseGroup> {

  return PREDEFINED_SPECIES_PRESETS.map((preset) => {

    const names = new Set<string>();

    const addName = (raw: string): void => {

      const clean = normalizeSpeciesPhrase(raw);

      if (!clean) return;

      names.add(clean);

      for (const part of clean.split('/')) {

        const cleanPart = normalizeSpeciesPhrase(part);

        if (cleanPart) names.add(cleanPart);

      }

    };

    addName(preset.name);

    for (const alias of SPECIES_ALIASES[preset.name] ?? []) addName(alias);

    return { names };

  });

}



const SPECIES_PHRASE_GROUPS: ReadonlyArray<SpeciesPhraseGroup> =

  /*#__PURE__*/ buildSpeciesPhraseGroups();



/**

 * Resolves a species profile name to its listed names. An exact match wins first (so "Guinea Pig"

 * stays Guinea Pig and never falls through to "Pig"); otherwise the longest whole phrase found

 * inside a custom name wins ("Meat Rabbit (New Zealand)" -> Rabbit).

 */

function resolveSpeciesPhraseGroup(speciesName: string): SpeciesPhraseGroup | null {

  const cleanSpecies = normalizeSpeciesPhrase(speciesName);

  if (!cleanSpecies) return null;

  for (const group of SPECIES_PHRASE_GROUPS) {

    if (group.names.has(cleanSpecies)) return group;

  }

  let bestGroup: SpeciesPhraseGroup | null = null;

  let bestLength = 0;

  for (const group of SPECIES_PHRASE_GROUPS) {

    for (const name of group.names) {

      if (name.length > bestLength && containsWholeSpeciesPhrase(cleanSpecies, name)) {

        bestGroup = group;

        bestLength = name.length;

      }

    }

  }

  return bestGroup;

}



function doesReferenceMatchSpecies(ref: HealthWikiReference, speciesName: string): boolean {

  const cleanSpecies = normalizeSpeciesPhrase(speciesName);

  if (!cleanSpecies) return false;

  const resolved = resolveSpeciesPhraseGroup(cleanSpecies);

  const acceptedNames = resolved ? resolved.names : new Set([cleanSpecies]);

  return ref.speciesTags.some((tag) => {

    const cleanTag = normalizeSpeciesPhrase(tag);

    if (!cleanTag || cleanTag === 'general') return false;

    if (acceptedNames.has(cleanTag)) return true;

    const parts = cleanTag.split('/').map((p) => normalizeSpeciesPhrase(p)).filter(Boolean);

    return parts.some((part) => acceptedNames.has(part));

  });

}



interface ResolvedHealthWikiGroups {

  speciesMatches: HealthWikiReference[];

  generalReferences: HealthWikiReference[];

  otherSpeciesReferences: HealthWikiReference[];

}



export function getHealthWikiLinksForSpecies(

  speciesName: string,

  restrictedOrOptions:

    | ReadonlyArray<RestrictedWikiSource>

    | HealthWikiFilterOptions = DEFAULT_RESTRICTED_WIKI_SOURCES

): ResolvedHealthWikiGroups {

  const isOptionsObj = !Array.isArray(restrictedOrOptions);

  const restrictedSources = isOptionsObj

    ? (restrictedOrOptions as HealthWikiFilterOptions).restrictedSources ??

      DEFAULT_RESTRICTED_WIKI_SOURCES

    : (restrictedOrOptions as ReadonlyArray<RestrictedWikiSource>);

  const allowedLanguages = isOptionsObj

    ? (restrictedOrOptions as HealthWikiFilterOptions).allowedLanguages ??

      DEFAULT_ALLOWED_WIKI_LANGUAGES

    : DEFAULT_ALLOWED_WIKI_LANGUAGES;

  const preferredSources = isOptionsObj

    ? (restrictedOrOptions as HealthWikiFilterOptions).preferredSources ??

      DEFAULT_PREFERRED_WIKI_SOURCES

    : DEFAULT_PREFERRED_WIKI_SOURCES;



  const speciesMatches: HealthWikiReference[] = [];

  const generalReferences: HealthWikiReference[] = [];

  const otherSpeciesReferences: HealthWikiReference[] = [];



  for (const ref of filterAllowedHealthWikiReferences(HEALTH_WIKI_REFERENCES, {

    restrictedSources,

    allowedLanguages,

  })) {

    if (ref.speciesTags.includes('General')) {

      generalReferences.push(ref);

    } else if (doesReferenceMatchSpecies(ref, speciesName)) {

      speciesMatches.push(ref);

    } else {

      otherSpeciesReferences.push(ref);

    }

  }



  return {

    speciesMatches: sortHealthWikiReferencesWithPreferred(

      speciesMatches,

      preferredSources,

      restrictedSources

    ),

    generalReferences: sortHealthWikiReferencesWithPreferred(

      generalReferences,

      preferredSources,

      restrictedSources

    ),

    otherSpeciesReferences: sortHealthWikiReferencesWithPreferred(

      otherSpeciesReferences,

      preferredSources,

      restrictedSources

    ),

  };

}
