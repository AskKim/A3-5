/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Built-in health wiki source policy and the domain, URL and language rules that match it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Built-in restricted and preferred source catalogs plus matching and sorting rules moved
 * verbatim out of `src/domain/healthReference.ts` (R10(a)).
 */

import { SLUG_NON_ALNUM_PATTERN, sanitizeSingleLineText } from '../inputSanitization';
import { APP_LOCALE, extractBaseLanguageCode, normalizeBcp47LanguageTag } from '../models';
import type { HealthWikiReference, PreferredWikiSource, RestrictedWikiSource } from './shared';
import { DEFAULT_ALLOWED_WIKI_LANGUAGES } from './shared';

interface WikiLanguageOption {

  code: string;

  label: string;

}



const AVAILABLE_WIKI_LANGUAGE_OPTIONS: ReadonlyArray<WikiLanguageOption> = [

  { code: 'en', label: 'English (All Regions)' },

  { code: APP_LOCALE, label: 'English (United States)' },

];

export const DEFAULT_RESTRICTED_WIKI_SOURCES: ReadonlyArray<RestrictedWikiSource> = [

  {

    id: 'restricted-house-rabbit-society',

    name: 'House Rabbit Society',

    domains: ['rabbit.org'],

    reason: 'Excluded from curated livestock & pedigree breeding wiki article connections.',

    builtIn: true,

  },

];

export const DEFAULT_PREFERRED_WIKI_SOURCES: ReadonlyArray<PreferredWikiSource> = [

  {

    id: 'preferred-merck-vet-manual',

    name: 'Merck Veterinary Manual',

    category: 'veterinary-manual',

    categoryLabel: 'Peer-Reviewed Veterinary Manual',

    domains: ['merckvetmanual.com', 'msdvetmanual.com'],

    domainSuffixes: [],

    nameKeywords: ['merck veterinary manual', 'msd veterinary manual'],

    description:

      'Peer-reviewed Merck / MSD Veterinary Manual clinical & livestock disease references.',

    builtIn: true,

  },

  {

    id: 'preferred-federal-gov-ag-vet',

    name: 'USDA & Federal / National Agricultural & Veterinary Agencies (All Countries)',

    category: 'federal-government-ag-vet',

    categoryLabel: 'Federal / National Government',

    domains: [

      'usda.gov',

      'aphis.usda.gov',

      'ars.usda.gov',

      'nal.usda.gov',

      'fda.gov',

      'cdc.gov',

      'nih.gov',

      'inspection.canada.ca',

      'agr.gc.ca',

      'canada.ca',

      'gov.uk',

      'defra.gov.uk',

      'agriculture.gov.au',

      'daff.gov.au',

      'mpi.govt.nz',

      'efsa.europa.eu',

      'woah.org',

      'fao.org',

    ],

    domainSuffixes: [

      '.gov',

      '.gov.uk',

      '.gov.au',

      '.govt.nz',

      '.gc.ca',

      '.gob.mx',

      '.go.jp',

      '.gov.in',

      '.gov.za',

      '.gov.br',

      '.gob.es',

      '.gouv.fr',

      '.bund.de',

    ],

    nameKeywords: [

      'usda',

      'aphis',

      'cfia',

      'defra',

      'daff',

      'ministry of agriculture',

      'department of agriculture',

      'federal government',

      'national veterinary',

      'agricultural research service',

    ],

    description:

      'USDA APHIS/ARS and equivalent federal or national agricultural & veterinary ministries worldwide.',

    builtIn: true,

  },

  {

    id: 'preferred-universities-land-grant',

    name: 'State, Federal & Land-Grant Universities & Extension Services (All Countries)',

    category: 'university-extension',

    categoryLabel: 'University & Extension',

    domains: [

      'extension.psu.edu',

      'psu.edu',

      'cornell.edu',

      'vet.cornell.edu',

      'ucdavis.edu',

      'vetmed.ucdavis.edu',

      'tamu.edu',

      'agrilife.org',

      'osu.edu',

      'msu.edu',

      'wisc.edu',

      'purdue.edu',

      'iastate.edu',

      'ncsu.edu',

      'uga.edu',

      'ufl.edu',

      'uky.edu',

      'vt.edu',

      'ksu.edu',

      'okstate.edu',

      'extension.org',

      'uoguelph.ca',

      'usask.ca',

      'rvc.ac.uk',

      'ed.ac.uk',

      'cam.ac.uk',

      'sydney.edu.au',

      'uq.edu.au',

      'unimelb.edu.au',

      'massey.ac.nz',

      'wur.nl',

    ],

    domainSuffixes: [

      '.edu',

      '.ac.uk',

      '.edu.au',

      '.ac.nz',

      '.ac.za',

      '.edu.cn',

      '.ac.jp',

      '.edu.br',

      '.edu.mx',

    ],

    nameKeywords: [

      'university',

      'land-grant',

      'land grant',

      'extension',

      'state college',

      'veterinary college',

      'school of veterinary',

      'faculty of veterinary',

    ],

    description:

      'State, federal, and land-grant universities and cooperative agricultural extension programs worldwide.',

    builtIn: true,

  },

];

export function normalizeRestrictedDomain(rawDomain: unknown): string {

  if (typeof rawDomain !== 'string') return '';

  let clean = sanitizeSingleLineText(rawDomain, 200).toLowerCase();

  if (!clean) return '';

  clean = clean.replace(/^https?:\/\//i, '');

  clean = clean.split(/[/?#]/)[0] ?? '';

  clean = clean.replace(/:\d+$/, '');

  clean = clean.replace(/^www\./, '').replace(/\.+$/, '');

  if (!clean || clean.length > 253) return '';

  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(clean)) {

    return '';

  }

  return clean;

}



function extractHostnameFromUrl(url: string): string {

  const clean = sanitizeSingleLineText(url, 500);

  if (!clean) return '';

  try {

    const parsed = new URL(clean);

    return parsed.hostname.toLowerCase().replace(/\.+$/, '');

  } catch {

    // Absence is the answer: fallback regex extracts host when URL() rejects.

    const match = clean.match(/^https?:\/\/([^/:?#]+)/i);

    return match ? match[1].toLowerCase().replace(/\.+$/, '') : '';

  }

}



function doesDomainMatchRestricted(hostname: string, restrictedDomain: string): boolean {

  const cleanHost = hostname.trim().toLowerCase().replace(/\.+$/, '');

  const cleanDomain = normalizeRestrictedDomain(restrictedDomain);

  if (!cleanHost || !cleanDomain) return false;

  return cleanHost === cleanDomain || cleanHost.endsWith(`.${cleanDomain}`);

}



export function normalizeRestrictedWikiSources(raw: unknown): RestrictedWikiSource[] {

  const merged = new Map<string, RestrictedWikiSource>();

  for (const entry of DEFAULT_RESTRICTED_WIKI_SOURCES) {

    merged.set(entry.id, {

      ...entry,

      domains: entry.domains.map((d) => normalizeRestrictedDomain(d)).filter(Boolean),

    });

  }



  if (!Array.isArray(raw)) {

    return Array.from(merged.values());

  }



  for (const item of raw) {

    if (!item || typeof item !== 'object') continue;

    const obj = item as Partial<RestrictedWikiSource>;

    const name = sanitizeSingleLineText(obj.name ?? '', 180);

    if (!name) continue;

    const domains = Array.isArray(obj.domains)

      ? Array.from(new Set(obj.domains.map((d) => normalizeRestrictedDomain(d)).filter(Boolean)))

      : [];

    const reason =

      sanitizeSingleLineText(obj.reason ?? '', 400) ||

      'Excluded by workspace restricted wiki sources list.';

    const rawId = sanitizeSingleLineText(obj.id ?? '', 120);

    const id =

      rawId && !merged.has(rawId)

        ? rawId

        : `restricted-custom-${name

            .toLowerCase()

            .replace(SLUG_NON_ALNUM_PATTERN, '-')

            .replace(/^-+|-+$/g, '') || 'source'}`;



    // Never overwrite or downgrade built-in restricted entries

    const existing = merged.get(id);

    if (existing?.builtIn) continue;



    // Avoid duplicating a built-in source by exact name

    const matchesBuiltInName = Array.from(merged.values()).some(

      (builtIn) => builtIn.builtIn && builtIn.name.toLowerCase() === name.toLowerCase()

    );

    if (matchesBuiltInName) continue;



    merged.set(id, {

      id,

      name,

      domains,

      reason,

      builtIn: false,

    });

  }



  return Array.from(merged.values());

}



export function findMatchingRestrictedWikiSource(

  ref: Pick<HealthWikiReference, 'source' | 'title' | 'url'>,

  restrictedSources: ReadonlyArray<RestrictedWikiSource> = DEFAULT_RESTRICTED_WIKI_SOURCES

): RestrictedWikiSource | null {

  const hostname = extractHostnameFromUrl(ref.url);

  const cleanSource = sanitizeSingleLineText(ref.source, 160).toLowerCase();

  const cleanTitle = sanitizeSingleLineText(ref.title, 200).toLowerCase();



  for (const restricted of restrictedSources) {

    if (

      hostname &&

      restricted.domains.some((domain) => doesDomainMatchRestricted(hostname, domain))

    ) {

      return restricted;

    }



    const cleanName = sanitizeSingleLineText(restricted.name, 180).toLowerCase();

    if (cleanName && (cleanSource.includes(cleanName) || cleanTitle.includes(cleanName))) {

      return restricted;

    }

  }



  return null;

}



export function isHealthWikiSourceRestricted(

  ref: Pick<HealthWikiReference, 'source' | 'title' | 'url'>,

  restrictedSources: ReadonlyArray<RestrictedWikiSource> = DEFAULT_RESTRICTED_WIKI_SOURCES

): boolean {

  return findMatchingRestrictedWikiSource(ref, restrictedSources) !== null;

}



export function isHealthWikiUrlRestricted(

  url: string,

  restrictedSources: ReadonlyArray<RestrictedWikiSource> = DEFAULT_RESTRICTED_WIKI_SOURCES

): RestrictedWikiSource | null {

  return findMatchingRestrictedWikiSource({ source: '', title: '', url }, restrictedSources);

}

export function normalizeAllowedWikiLanguages(raw: unknown): string[] {

  if (!Array.isArray(raw)) {

    return [...DEFAULT_ALLOWED_WIKI_LANGUAGES];

  }

  const unique = new Set<string>();

  for (const item of raw) {

    const normalized = normalizeBcp47LanguageTag(item);

    if (normalized) {

      unique.add(normalized);

    }

  }

  return unique.size > 0 ? Array.from(unique) : [...DEFAULT_ALLOWED_WIKI_LANGUAGES];

}



export function doesWikiLanguageMatchAllowed(

  refLanguage: string,

  allowedLanguages: ReadonlyArray<string> = DEFAULT_ALLOWED_WIKI_LANGUAGES

): boolean {

  const refNorm = normalizeBcp47LanguageTag(refLanguage);

  if (!refNorm) return false;

  const refBase = extractBaseLanguageCode(refNorm);

  const effectiveAllowed =

    allowedLanguages.length > 0 ? allowedLanguages : DEFAULT_ALLOWED_WIKI_LANGUAGES;



  return effectiveAllowed.some((candidate) => {

    const allowedNorm = normalizeBcp47LanguageTag(candidate);

    if (!allowedNorm) return false;

    if (allowedNorm === refNorm) return true;

    const allowedBase = extractBaseLanguageCode(allowedNorm);

    // Language-only code (e.g. 'en') matches any regional variant ('en-US', 'en-GB', etc.)

    if (allowedNorm === allowedBase && refBase === allowedBase) return true;

    // Generic language-only reference ('en') satisfies regional preference ('en-US')

    if (refNorm === refBase && refBase === allowedBase) return true;

    return false;

  });

}

export function normalizePreferredDomainSuffix(rawSuffix: unknown): string {

  if (typeof rawSuffix !== 'string') return '';

  let clean = sanitizeSingleLineText(rawSuffix, 60).toLowerCase().replace(/^\*+/, '');

  if (!clean) return '';

  if (!clean.startsWith('.')) {

    clean = `.${clean}`;

  }

  if (!/^(?:\.[a-z0-9-]+)+$/.test(clean)) return '';

  return clean;

}



function doesDomainMatchSuffix(hostname: string, suffix: string): boolean {

  const cleanHost = hostname.trim().toLowerCase().replace(/\.+$/, '');

  const cleanSuffix = normalizePreferredDomainSuffix(suffix);

  if (!cleanHost || !cleanSuffix) return false;

  return cleanHost.endsWith(cleanSuffix) && cleanHost.length > cleanSuffix.length;

}



export function normalizePreferredWikiSources(raw: unknown): PreferredWikiSource[] {

  const merged = new Map<string, PreferredWikiSource>();

  for (const entry of DEFAULT_PREFERRED_WIKI_SOURCES) {

    merged.set(entry.id, {

      ...entry,

      domains: entry.domains.map((d) => normalizeRestrictedDomain(d)).filter(Boolean),

      domainSuffixes: entry.domainSuffixes

        .map((s) => normalizePreferredDomainSuffix(s))

        .filter(Boolean),

      nameKeywords: entry.nameKeywords

        .map((k) => sanitizeSingleLineText(k, 80).toLowerCase())

        .filter(Boolean),

    });

  }



  if (!Array.isArray(raw)) {

    return Array.from(merged.values());

  }



  for (const item of raw) {

    if (!item || typeof item !== 'object') continue;

    const obj = item as Partial<PreferredWikiSource>;

    const name = sanitizeSingleLineText(obj.name ?? '', 180);

    if (!name) continue;

    const domains = Array.isArray(obj.domains)

      ? Array.from(new Set(obj.domains.map((d) => normalizeRestrictedDomain(d)).filter(Boolean)))

      : [];

    const domainSuffixes = Array.isArray(obj.domainSuffixes)

      ? Array.from(

          new Set(obj.domainSuffixes.map((s) => normalizePreferredDomainSuffix(s)).filter(Boolean))

        )

      : [];

    const nameKeywords = Array.isArray(obj.nameKeywords)

      ? Array.from(

          new Set(

            obj.nameKeywords

              .map((k) => sanitizeSingleLineText(k, 80).toLowerCase())

              .filter(Boolean)

          )

        )

      : [name.toLowerCase()];

    const description =

      sanitizeSingleLineText(obj.description ?? '', 220) ||

      'Added to workspace preferred health wiki sources list.';

    const rawId = sanitizeSingleLineText(obj.id ?? '', 120);

    const id =

      rawId && !merged.has(rawId)

        ? rawId

        : `preferred-custom-${

            name

              .toLowerCase()

              .replace(SLUG_NON_ALNUM_PATTERN, '-')

              .replace(/^-+|-+$/g, '') || 'source'

          }`;



    const existing = merged.get(id);

    if (existing?.builtIn) continue;



    const matchesBuiltInName = Array.from(merged.values()).some(

      (builtIn) => builtIn.builtIn && builtIn.name.toLowerCase() === name.toLowerCase()

    );

    if (matchesBuiltInName) continue;



    merged.set(id, {

      id,

      name,

      category: 'custom',

      categoryLabel: 'Custom Preferred Source',

      domains,

      domainSuffixes,

      nameKeywords: nameKeywords.length > 0 ? nameKeywords : [name.toLowerCase()],

      description,

      builtIn: false,

    });

  }



  return Array.from(merged.values());

}



export function findMatchingPreferredWikiSource(

  ref: Pick<HealthWikiReference, 'source' | 'title' | 'url'>,

  preferredSources: ReadonlyArray<PreferredWikiSource> = DEFAULT_PREFERRED_WIKI_SOURCES,

  restrictedSources: ReadonlyArray<RestrictedWikiSource> = DEFAULT_RESTRICTED_WIKI_SOURCES

): PreferredWikiSource | null {

  // Restricted sources ALWAYS override preferred matching

  if (isHealthWikiSourceRestricted(ref, restrictedSources)) {

    return null;

  }



  const hostname = extractHostnameFromUrl(ref.url);

  const cleanSource = sanitizeSingleLineText(ref.source, 160).toLowerCase();

  const cleanTitle = sanitizeSingleLineText(ref.title, 200).toLowerCase();



  for (const preferred of preferredSources) {

    if (

      hostname &&

      preferred.domains.some((domain) => doesDomainMatchRestricted(hostname, domain))

    ) {

      return preferred;

    }

    if (

      hostname &&

      preferred.domainSuffixes.some((suffix) => doesDomainMatchSuffix(hostname, suffix))

    ) {

      return preferred;

    }

    if (

      preferred.nameKeywords.some((kw) => {

        const cleanKw = sanitizeSingleLineText(kw, 80).toLowerCase();

        return Boolean(cleanKw && (cleanSource.includes(cleanKw) || cleanTitle.includes(cleanKw)));

      })

    ) {

      return preferred;

    }

  }



  return null;

}



export function isHealthWikiSourcePreferred(

  ref: Pick<HealthWikiReference, 'source' | 'title' | 'url'>,

  preferredSources: ReadonlyArray<PreferredWikiSource> = DEFAULT_PREFERRED_WIKI_SOURCES,

  restrictedSources: ReadonlyArray<RestrictedWikiSource> = DEFAULT_RESTRICTED_WIKI_SOURCES

): boolean {

  return findMatchingPreferredWikiSource(ref, preferredSources, restrictedSources) !== null;

}



export function sortHealthWikiReferencesWithPreferred(

  refs: ReadonlyArray<HealthWikiReference>,

  preferredSources: ReadonlyArray<PreferredWikiSource> = DEFAULT_PREFERRED_WIKI_SOURCES,

  restrictedSources: ReadonlyArray<RestrictedWikiSource> = DEFAULT_RESTRICTED_WIKI_SOURCES

): HealthWikiReference[] {

  const preferredList: HealthWikiReference[] = [];

  const standardList: HealthWikiReference[] = [];

  for (const ref of refs) {

    if (isHealthWikiSourcePreferred(ref, preferredSources, restrictedSources)) {

      preferredList.push(ref);

    } else {

      standardList.push(ref);

    }

  }

  return [...preferredList, ...standardList];

}
