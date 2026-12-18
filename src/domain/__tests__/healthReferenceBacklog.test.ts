/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Covers the small edge cases in the health library rules that had no test:
 * odd domain and URL inputs, custom source lists, blank species names, PDF sorting ties, and
 * vet-folder reminders whose dates are missing or unreadable.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Backlog sweep for `src/domain/healthReference.ts`. Every test calls a public export. The module
 * is never mocked and no source file changes.
 */
import { describe, expect, it } from 'vitest';
import {
  createDefaultVetDocsFolderMeta,
  DEFAULT_ALLOWED_WIKI_LANGUAGES,
  DEFAULT_PREFERRED_WIKI_SOURCES,
  DEFAULT_RESTRICTED_WIKI_SOURCES,
  doesWikiLanguageMatchAllowed,
  evaluateVetDocsBackupReminder,
  filterAllowedHealthWikiReferences,
  filterAndSortVetPdfEntries,
  findMatchingPreferredWikiSource,
  findMatchingRestrictedWikiSource,
  getHealthWikiLinksForSpecies,
  isHealthWikiUrlRestricted,
  isPdfFileName,
  normalizePreferredDomainSuffix,
  normalizePreferredWikiSources,
  normalizeRestrictedDomain,
  normalizeRestrictedWikiSources,
  normalizeVetDocsFolderMeta,
  type HealthWikiReference,
  type PreferredWikiSource,
  type VetDocFileEntry,
  type VetDocsFolderMeta,
} from '../healthReference';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

describe('healthReference backlog — domain, host and source-list edges', () => {
  it('answers an empty domain when the cleaned host is empty after stripping the scheme or www', () => {
    expect(normalizeRestrictedDomain('https://')).toBe('');
    expect(normalizeRestrictedDomain('www.')).toBe('');
  });

  it('extracts a host through the regex fallback when URL parsing rejects', () => {
    expect(isHealthWikiUrlRestricted('   ')).toBeNull();
    expect(isHealthWikiUrlRestricted('https://rabbit.org:badport/')?.id).toBe(
      'restricted-house-rabbit-society'
    );
    expect(isHealthWikiUrlRestricted('https://exa mple.com/x')).toBeNull();
    expect(isHealthWikiUrlRestricted('not a url')).toBeNull();
  });

  it('does not match a restricted source when the stored domain is not a valid domain', () => {
    const malformed = [
      {
        id: 'malformed-domain',
        name: 'Malformed Domain Source',
        domains: ['not a domain!'],
        reason: 'test',
        builtIn: false,
      },
    ];
    expect(
      findMatchingRestrictedWikiSource(
        { source: 'Other', title: 'Guide', url: 'https://example.com/guide' },
        malformed
      )
    ).toBeNull();
  });

  it('keeps a custom restricted source id, falls back to the slug, and skips malformed entries', () => {
    const out = normalizeRestrictedWikiSources([
      null,
      7,
      { domains: ['example.net'] },
      { name: '   ' },
      { id: 'custom-blog', name: 'Custom Blog', domains: ['https://www.example.org/x'] },
      { name: '!!!', domains: 'not-a-list' },
    ]);
    const custom = out.find((entry) => entry.id === 'custom-blog');
    expect(custom?.name).toBe('Custom Blog');
    expect(custom?.domains).toEqual(['example.org']);
    const slug = out.find((entry) => entry.id === 'restricted-custom-source');
    expect(slug?.name).toBe('!!!');
    expect(slug?.domains).toEqual([]);
    expect(slug?.reason).toBe('Excluded by workspace restricted wiki sources list.');
  });

  it('returns built-in preferred sources for a non-array and normalizes custom preferred entries', () => {
    expect(normalizePreferredWikiSources('nonsense')).toHaveLength(
      DEFAULT_PREFERRED_WIKI_SOURCES.length
    );

    const out = normalizePreferredWikiSources([
      null,
      7,
      { domains: ['example.net'] },
      { name: '   ' },
      {
        name: 'Farm Keywords Wiki',
        domains: ['bad domain!'],
        domainSuffixes: ['*.farm.example'],
        nameKeywords: ['  ', 'Vet', 'vet'],
      },
      { id: 'pref-a', name: 'Preferred A' },
      { name: '!!!' },
      { name: DEFAULT_PREFERRED_WIKI_SOURCES[0].name },
    ]);

    const keywords = out.find((entry) => entry.name === 'Farm Keywords Wiki');
    expect(keywords?.domains).toEqual([]);
    expect(keywords?.domainSuffixes).toEqual(['.farm.example']);
    expect(keywords?.nameKeywords).toEqual(['vet']);

    const customId = out.find((entry) => entry.id === 'pref-a');
    expect(customId?.nameKeywords).toEqual(['preferred a']);

    const slug = out.find((entry) => entry.id === 'preferred-custom-source');
    expect(slug?.name).toBe('!!!');
    expect(slug?.nameKeywords).toEqual(['!!!']);

    expect(
      out.filter((entry) => entry.name === DEFAULT_PREFERRED_WIKI_SOURCES[0].name)
    ).toHaveLength(1);
  });

  it('rejects a preferred domain suffix that is empty after stripping stars', () => {
    expect(normalizePreferredDomainSuffix('***')).toBe('');
    expect(normalizePreferredDomainSuffix('   ')).toBe('');
  });

  it('skips a preferred source whose stored suffix is malformed', () => {
    const preferred: PreferredWikiSource[] = [
      {
        id: 'bad-suffix',
        name: 'Bad Suffix Wiki',
        category: 'custom',
        categoryLabel: 'Custom Preferred Source',
        domains: [],
        domainSuffixes: ['bad!'],
        nameKeywords: [],
        description: 'test',
        builtIn: false,
      },
    ];
    expect(
      findMatchingPreferredWikiSource(
        { source: 'Other', title: 'Guide', url: 'https://example.com/guide' },
        preferred
      )
    ).toBeNull();
  });

  it('falls back to English when the allowed language list is empty', () => {
    expect(doesWikiLanguageMatchAllowed('en-US', [])).toBe(true);
    expect(doesWikiLanguageMatchAllowed('fr-FR', [])).toBe(false);
  });

  it('defaults the allowed language list when filter options omit it', () => {
    const ref: HealthWikiReference = {
      id: 'allowed-en',
      title: 'English Guide',
      source: 'Merck Veterinary Manual',
      category: 'General Manual',
      speciesTags: ['Rabbit'],
      language: 'en-US',
      summary: 'Allowed',
      url: 'https://www.merckvetmanual.com/',
    };
    expect(
      filterAllowedHealthWikiReferences([ref], {}).map((entry) => entry.id)
    ).toEqual(['allowed-en']);
  });

  it('resolves species links with option objects, explicit lists and a blank species name', () => {
    const blankSpecies = getHealthWikiLinksForSpecies('   ', {});
    expect(blankSpecies.speciesMatches).toHaveLength(0);
    expect(blankSpecies.generalReferences.length).toBeGreaterThan(0);
    expect(blankSpecies.otherSpeciesReferences.length).toBeGreaterThan(0);

    const explicitLists = getHealthWikiLinksForSpecies('Goat', {
      restrictedSources: DEFAULT_RESTRICTED_WIKI_SOURCES,
      allowedLanguages: DEFAULT_ALLOWED_WIKI_LANGUAGES,
      preferredSources: DEFAULT_PREFERRED_WIKI_SOURCES,
    });
    expect(explicitLists.speciesMatches.length).toBeGreaterThan(0);
  });
});

describe('healthReference backlog — PDF metadata and reminders', () => {
  it('normalizes a sparse meta object and treats an empty PDF file name as not a PDF', () => {
    const sparse = normalizeVetDocsFolderMeta({});
    expect(sparse.folderLocationNote).toBe('');
    expect(sparse.folderName).toBeNull();
    expect(isPdfFileName('')).toBe(false);
  });

  it('breaks a same-path PDF sort tie by file name', () => {
    const entries: VetDocFileEntry[] = [
      {
        id: 'z',
        name: 'Zeta.pdf',
        relativePath: 'guides/same.pdf',
        sizeBytes: 10,
        lastModifiedMs: 1,
        source: 'folder_handle',
      },
      {
        id: 'a',
        name: 'Alpha.pdf',
        relativePath: 'guides/same.pdf',
        sizeBytes: 10,
        lastModifiedMs: 2,
        source: 'folder_handle',
      },
    ];
    expect(filterAndSortVetPdfEntries(entries, '').map((entry) => entry.id)).toEqual(['a', 'z']);
  });

  it('treats unreadable and missing setup dates as never acknowledged, and honors snooze there', () => {
    const baseMs = Date.UTC(2026, 10, 23, 12, 0, 0);
    const unreadableBackup: VetDocsFolderMeta = {
      ...createDefaultVetDocsFolderMeta(),
      folderName: 'Vet PDFs',
      configuredAtIso: new Date(baseMs - 8 * MS_PER_DAY).toISOString(),
      lastBackedUpAtIso: 'not-a-date',
    };
    const unreadable = evaluateVetDocsBackupReminder(unreadableBackup, baseMs, false);
    expect(unreadable.level).toBe('never_acknowledged');
    expect(unreadable.showBanner).toBe(true);

    const noConfiguredDate: VetDocsFolderMeta = {
      ...createDefaultVetDocsFolderMeta(),
      folderName: 'Vet PDFs',
      configuredAtIso: null,
    };
    const fallback = evaluateVetDocsBackupReminder(noConfiguredDate, baseMs, false);
    expect(fallback.level).toBe('never_acknowledged');
    expect(fallback.ageDays).toBe(7);

    const snoozed: VetDocsFolderMeta = {
      ...noConfiguredDate,
      snoozedUntilMs: baseMs + MS_PER_DAY,
    };
    const snoozedResult = evaluateVetDocsBackupReminder(snoozed, baseMs, false);
    expect(snoozedResult.level).toBe('snoozed');
    expect(snoozedResult.showBanner).toBe(false);
    expect(snoozedResult.nextDueAtIso).toBeNull();
  });
});
