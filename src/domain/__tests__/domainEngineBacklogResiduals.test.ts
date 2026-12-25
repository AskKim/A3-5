// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The small guard arms the core domain helpers leave dark — a UUID built
 * without `crypto.randomUUID`, date and weight inputs a breeder can mistype, the restricted and
 * preferred wiki-source lists, the cloud-sync refusal and prune answers, the prompts catalogue's
 * title and status rules, the backup canary check, and two repairs the health check applies.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row D5 of `workorder-coverage-repo-sweep-2`, suite `domainEngineBacklogResiduals.test.ts`. Every
 * test drives a public export; no private helper is called and no source file is edited.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  addDaysIso,
  formatReadableDate,
  generateUuid,
  isAnimalActive,
  isAnimalArchived,
  isAnimalNonAdult,
  millisToDateIso,
  normalizeCarrierTraitList,
  normalizeClearedCarrierList,
  pluralizeSpeciesLabel,
  stripAnimalNamePrefix,
} from '../models/helpers';
import { parseWeightInputToGrams } from '../models/weightInput';
import {
  DEFAULT_ALLOWED_WIKI_LANGUAGES,
  DEFAULT_RESTRICTED_WIKI_SOURCES,
  doesWikiLanguageMatchAllowed,
  findMatchingPreferredWikiSource,
  findMatchingRestrictedWikiSource,
  normalizeAllowedWikiLanguages,
  normalizePreferredDomainSuffix,
  normalizePreferredWikiSources,
  normalizeRestrictedDomain,
  normalizeRestrictedWikiSources,
} from '../healthReference';
import {
  classifyCloudHttpResponse,
  createDefaultCloudQuotaCircuitBreaker,
  createDefaultCloudSyncState,
  dismissCloudCircuitBreakerWarning,
  normalizeCloudSyncPersistedState,
  planIncrementalCloudDeltaChunks,
  selectRollingCloudBackupsToPrune,
  shouldRunAutomatedCloudSync,
  tripCloudQuotaCircuitBreaker,
  type CloudRemoteFileEntry,
} from '../cloudAppFolderSync';
import {
  buildPromptsCatalogManifest,
  isCataloguedPromptPath,
  isValidPromptsManifest,
  parsePromptEntry,
  partitionPromptsByStatus,
} from '../promptsCatalog';
import {
  buildColdStoreBundle,
  buildExportCanaryProbe,
  verifyExportCanaryRoundTrip,
} from '../backupVaultMerge';
import { repairWorkspaceDataHealth } from '../dataHealthCheck';
import type { WorkspaceSnapshot } from '../models';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('models/helpers residual arms', () => {
  it('builds a v4 uuid without crypto.randomUUID', () => {
    const realCrypto = globalThis.crypto;
    vi.stubGlobal('crypto', { getRandomValues: realCrypto.getRandomValues.bind(realCrypto) });
    const id = generateUuid();
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it('answers an empty date for a blank base or a non-finite offset', () => {
    expect(addDaysIso('', 3)).toBe('');
    expect(addDaysIso('2026-01-01', Number.NaN)).toBe('');
    expect(addDaysIso('not-a-date', 1)).toBe('');
    expect(addDaysIso('2026-01-31', 1)).toBe('2026-02-01');
  });

  it('answers an empty date for a non-finite millisecond value', () => {
    expect(millisToDateIso(Number.NaN)).toBe('');
    expect(millisToDateIso(Date.UTC(2026, 0, 2))).toBe('2026-01-02');
  });

  it('treats a missing animal as neither archived nor active', () => {
    expect(isAnimalArchived(undefined)).toBe(false);
    expect(isAnimalArchived(null)).toBe(false);
    expect(isAnimalActive(null)).toBe(false);
    expect(isAnimalActive({ status: 'Sold' })).toBe(false);
    expect(isAnimalActive({ status: 'Active' })).toBe(true);
  });

  it('pluralizes the labels a species profile can hold', () => {
    expect(pluralizeSpeciesLabel('')).toBe('Babies');
    expect(pluralizeSpeciesLabel('Box')).toBe('Boxes');
    expect(pluralizeSpeciesLabel('Calf')).toBe('Calves');
    expect(pluralizeSpeciesLabel('Bunny')).toBe('Bunnies');
    expect(pluralizeSpeciesLabel('Kit')).toBe('Kits');
  });

  it('strips a prefix only when the name really carries it', () => {
    expect(stripAnimalNamePrefix('', 'OR-')).toBe('');
    expect(stripAnimalNamePrefix('Blue', '')).toBe('Blue');
    expect(stripAnimalNamePrefix('Blue', 'OR-')).toBe('Blue');
    expect(stripAnimalNamePrefix('OR-', 'OR-')).toBe('OR-');
    expect(stripAnimalNamePrefix('OR-Blue', 'or-')).toBe('Blue');
  });

  it('answers zero grams for a blank or infinite weight input', () => {
    expect(parseWeightInputToGrams('', 'lbs')).toBe(0);
    expect(parseWeightInputToGrams('Infinity', 'lbs')).toBe(0);
    expect(parseWeightInputToGrams('2', 'kg')).toBe(2000);
  });

  it('renders an unreadable date unchanged', () => {
    expect(formatReadableDate('')).toBe('Unset');
    expect(formatReadableDate('not-a-date')).toBe('not-a-date');
    expect(formatReadableDate('2026-02-31')).toBe('2026-02-31');
    expect(formatReadableDate('2026-11-14')).toMatch(/Nov 14, 2026/);
  });

  it('treats a junior, a missing birth date and a future reference as non-adult answers', () => {
    expect(isAnimalNonAdult({ status: 'Junior', birthDateIso: '2026-01-01' })).toBe(true);
    expect(isAnimalNonAdult({ status: 'Active', birthDateIso: '' })).toBe(false);
    expect(
      isAnimalNonAdult({ status: 'Active', birthDateIso: '2026-06-01' }, undefined, '2026-01-01')
    ).toBe(false);
  });

  it('splits a carrier trait string on commas and semicolons and dedupes it', () => {
    expect(normalizeCarrierTraitList('Fawn; Steel, fawn')).toEqual(['Fawn', 'Steel']);
    expect(normalizeCarrierTraitList(['  Broken   pattern ', 7, 'broken pattern'])).toEqual([
      'Broken pattern',
    ]);
    expect(normalizeCarrierTraitList(null)).toEqual([]);
  });

  it('normalizes carrier proof records and defaults an unknown proof type', () => {
    const out = normalizeClearedCarrierList([
      '  Fawn  ',
      { trait: 'Steel', proofType: 'nonsense', testBreedingCount: 2, note: '  two  litters ', recordedAt: ' 2026-01-01 ' },
      { trait: 'fawn', proofType: 'dna_tested' },
      { trait: '   ' },
    ]);
    expect(out).toHaveLength(2);
    expect(out[0]).toEqual({ trait: 'Fawn', proofType: 'breeder_verified' });
    expect(out[1]).toEqual({
      trait: 'Steel',
      proofType: 'test_bred',
      testBreedingCount: 2,
      note: 'two litters',
      recordedAt: '2026-01-01',
    });
  });
});

describe('healthReference residual arms', () => {
  it('answers an empty domain for a value that is not a hostname', () => {
    expect(normalizeRestrictedDomain(42)).toBe('');
    expect(normalizeRestrictedDomain('   ')).toBe('');
    expect(normalizeRestrictedDomain('https://www.Example.com:8080/path?q=1')).toBe('example.com');
    expect(normalizeRestrictedDomain('not a domain')).toBe('');
    expect(normalizeRestrictedDomain('a'.repeat(300))).toBe('');
  });

  it('keeps the built-in restricted sources when raw is not an array', () => {
    const out = normalizeRestrictedWikiSources('nonsense');
    expect(out).toHaveLength(DEFAULT_RESTRICTED_WIKI_SOURCES.length);
    expect(out.every((source) => source.builtIn)).toBe(true);
  });

  it('adds a custom restricted source with its normalized domain and default reason', () => {
    const out = normalizeRestrictedWikiSources([
      null,
      { name: '   ' },
      { name: 'Sample Wiki', domains: ['https://www.SampleWiki.org/x'] },
    ]);
    const custom = out.find((source) => source.name === 'Sample Wiki');
    expect(custom).toBeTruthy();
    expect(custom?.domains).toEqual(['samplewiki.org']);
    expect(custom?.reason).toBe('Excluded by workspace restricted wiki sources list.');
    expect(custom?.builtIn).toBe(false);
  });

  it('never overwrites a built-in entry and skips a duplicate built-in name', () => {
    const builtIn = DEFAULT_RESTRICTED_WIKI_SOURCES[0];
    const byId = normalizeRestrictedWikiSources([{ id: builtIn.id, name: 'Replacement' }]);
    expect(byId.find((source) => source.id === builtIn.id)?.name).toBe(builtIn.name);
    const byName = normalizeRestrictedWikiSources([{ name: builtIn.name }]);
    expect(byName).toHaveLength(DEFAULT_RESTRICTED_WIKI_SOURCES.length);
  });

  it('falls back to the default languages for a non-array or a useless list', () => {
    expect(normalizeAllowedWikiLanguages(null)).toEqual([...DEFAULT_ALLOWED_WIKI_LANGUAGES]);
    expect(normalizeAllowedWikiLanguages([1, '??'])).toEqual([...DEFAULT_ALLOWED_WIKI_LANGUAGES]);
    expect(normalizeAllowedWikiLanguages(['en-US', 'en-us', 'fr'])).toEqual(['en-US', 'fr']);
  });

  it('matches a language-only code against a regional variant and rejects junk', () => {
    expect(doesWikiLanguageMatchAllowed('', ['en'])).toBe(false);
    expect(doesWikiLanguageMatchAllowed('en-US', ['en'])).toBe(true);
    expect(doesWikiLanguageMatchAllowed('en', ['en-US'])).toBe(true);
    expect(doesWikiLanguageMatchAllowed('fr-FR', ['en'])).toBe(false);
    expect(doesWikiLanguageMatchAllowed('en', ['??'])).toBe(false);
  });

  it('normalizes a preferred domain suffix and rejects junk', () => {
    expect(normalizePreferredDomainSuffix(7)).toBe('');
    expect(normalizePreferredDomainSuffix('*.Example.com')).toBe('.example.com');
    expect(normalizePreferredDomainSuffix('.bad!')).toBe('');
  });

  it('adds a custom preferred source and falls back to its own name keyword', () => {
    const out = normalizePreferredWikiSources([
      { name: 'Farm Wiki', domainSuffixes: ['farm.example'], nameKeywords: [] },
    ]);
    const custom = out.find((source) => source.name === 'Farm Wiki');
    expect(custom?.domainSuffixes).toEqual(['.farm.example']);
    expect(custom?.nameKeywords).toEqual(['farm wiki']);
    expect(custom?.description).toBe('Added to workspace preferred health wiki sources list.');
  });

  it('refuses to prefer a source a restricted entry already blocks', () => {
    const blockedName = DEFAULT_RESTRICTED_WIKI_SOURCES[0].name;
    const preferred = normalizePreferredWikiSources([{ name: blockedName }]);
    const match = findMatchingPreferredWikiSource(
      { source: blockedName, title: 'Guide', url: 'https://example.org/a' },
      preferred
    );
    expect(match).toBeNull();
  });

  it('matches a preferred source by domain suffix and by name keyword', () => {
    const preferred = normalizePreferredWikiSources([
      { name: 'Farm Wiki', domainSuffixes: ['farm.example'] },
    ]);
    const bySuffix = findMatchingPreferredWikiSource(
      { source: 'Farm Wiki', title: 'Guide', url: 'https://vet.farm.example/a' },
      preferred
    );
    expect(bySuffix?.name).toBe('Farm Wiki');
    const byTitle = findMatchingPreferredWikiSource(
      { source: 'Other', title: 'A farm wiki page', url: 'https://example.org/a' },
      preferred
    );
    expect(byTitle?.name).toBe('Farm Wiki');
    const noMatch = findMatchingPreferredWikiSource(
      { source: 'Other', title: 'Unrelated', url: 'https://example.org/a' },
      preferred
    );
    expect(noMatch).toBeNull();
  });

  it('matches a restricted source by name inside the title', () => {
    const hit = findMatchingRestrictedWikiSource({
      source: 'Somewhere',
      title: `${DEFAULT_RESTRICTED_WIKI_SOURCES[0].name} mirror`,
      url: 'https://example.org/a',
    });
    expect(hit?.id).toBe(DEFAULT_RESTRICTED_WIKI_SOURCES[0].id);
  });
});

describe('cloudAppFolderSync residual arms', () => {
  it('answers the default persisted state for a value that is not an object', () => {
    const out = normalizeCloudSyncPersistedState('nonsense');
    expect(out.version).toBe(1);
    expect(out.uploadedOpIdsByProvider.google_drive).toEqual([]);
  });

  it('trims, dedupes and caps the persisted uploaded op ids', () => {
    const ids = Array.from({ length: 10002 }, (_, index) => ` op-${index} `);
    const mixed = JSON.parse(JSON.stringify([...ids, ' op-1 ', 7])) as string[];
    const out = normalizeCloudSyncPersistedState({
      uploadedOpIdsByProvider: { google_drive: mixed },
    });
    const kept = out.uploadedOpIdsByProvider.google_drive;
    expect(kept).toHaveLength(10000);
    expect(kept[0]).toBe('op-2');
    expect(kept[kept.length - 1]).toBe('op-10001');
  });

  it('classifies the HTTP answers the cloud drives return', () => {
    expect(classifyCloudHttpResponse({ status: 204 }).kind).toBe('ok');
    expect(classifyCloudHttpResponse({ status: 507 }).kind).toBe('insufficient_storage_507');
    expect(classifyCloudHttpResponse({ status: 401 }).isAuthExpired).toBe(true);
    expect(
      classifyCloudHttpResponse({ status: 403, bodyText: 'storageQuotaExceeded' }).kind
    ).toBe('quota_exceeded_403');
    expect(
      classifyCloudHttpResponse({ status: 403, isWriteOperation: true }).kind
    ).toBe('forbidden_403_other');
    expect(
      classifyCloudHttpResponse({ status: 403, bodyText: 'insufficientPermissions' }).kind
    ).toBe('forbidden_403_other');
    expect(classifyCloudHttpResponse({ status: 500 }).kind).toBe('network_or_server');
  });

  it('keeps an untripped breaker untouched and stamps the dismissal when tripped', () => {
    const idle = createDefaultCloudQuotaCircuitBreaker();
    expect(dismissCloudCircuitBreakerWarning(idle, '2026-01-01T00:00:00.000Z')).toBe(idle);
    const tripped = tripCloudQuotaCircuitBreaker(idle, {
      provider: 'google_drive',
      statusCode: 507,
      nowIso: '2026-01-01T00:00:00.000Z',
    });
    const dismissed = dismissCloudCircuitBreakerWarning(tripped, '2026-01-02T00:00:00.000Z');
    expect(dismissed.warningDismissedAtIso).toBe('2026-01-02T00:00:00.000Z');
  });

  it('answers a skip reason for every automated-sync refusal', () => {
    const settings = { ...createDefaultCloudSyncState().settings, enabled: true, autoBackgroundSync: true };
    const breaker = createDefaultCloudQuotaCircuitBreaker();
    expect(
      shouldRunAutomatedCloudSync({
        settings: { ...settings, enabled: false },
        circuitBreaker: breaker,
        isOnline: true,
        hasToken: true,
      }).skipReason
    ).toMatch(/disabled/);
    expect(
      shouldRunAutomatedCloudSync({
        settings: { ...settings, autoBackgroundSync: false },
        circuitBreaker: breaker,
        isOnline: true,
        hasToken: true,
      }).skipReason
    ).toMatch(/Background auto-sync is turned off/);
    const tripped = tripCloudQuotaCircuitBreaker(breaker, {
      provider: 'onedrive',
      statusCode: 403,
    });
    expect(
      shouldRunAutomatedCloudSync({
        settings,
        circuitBreaker: tripped,
        isOnline: true,
        hasToken: true,
      }).skipReason
    ).toMatch(/circuit breaker is open/);
    expect(
      shouldRunAutomatedCloudSync({
        settings,
        circuitBreaker: breaker,
        isOnline: false,
        hasToken: true,
      }).skipReason
    ).toMatch(/offline/);
    expect(
      shouldRunAutomatedCloudSync({
        settings,
        circuitBreaker: breaker,
        isOnline: true,
        hasToken: false,
      }).skipReason
    ).toMatch(/No active in-memory OAuth token/);
    expect(
      shouldRunAutomatedCloudSync({
        settings,
        circuitBreaker: breaker,
        isOnline: true,
        hasToken: true,
      }).allowed
    ).toBe(true);
  });

  it('keeps only rolling backups beyond the newest count', () => {
    const file = (name: string, modifiedAtIso?: string): CloudRemoteFileEntry => ({
      id: name,
      name,
      ...(modifiedAtIso ? { modifiedAtIso } : {}),
    });
    expect(selectRollingCloudBackupsToPrune([file('cp-delta-a.json')], 1)).toEqual([]);
    const three = [
      file('cp-rolling-20260101T000000Z-a.json'),
      file('cp-rolling-20260103T000000Z-a.json'),
      file('cp-rolling-20260102T000000Z-a.json'),
    ];
    expect(selectRollingCloudBackupsToPrune(three, 5)).toEqual([]);
    expect(selectRollingCloudBackupsToPrune(three, 1).map((entry) => entry.name)).toEqual([
      'cp-rolling-20260102T000000Z-a.json',
      'cp-rolling-20260101T000000Z-a.json',
    ]);
  });

  it('sorts pending operations by counter, then timestamp, then op id', () => {
    const op = (op_id: string, logical_counter: number, timestamp: string) => ({
      op_id,
      entity_type: 'animal' as const,
      entity_uuid: 'a',
      device_id: 'd',
      timestamp,
      logical_counter,
      field_name: '__create__',
      new_value: null,
    });
    const plan = planIncrementalCloudDeltaChunks({
      deviceId: 'device-1',
      operations: [
        op('b', 2, '2026-01-02T00:00:00.000Z'),
        op('a', 2, '2026-01-02T00:00:00.000Z'),
        op('c', 1, '2026-01-03T00:00:00.000Z'),
        op('done', 0, '2026-01-01T00:00:00.000Z'),
      ],
      alreadyUploadedOpIds: ['done'],
      createdAtIso: '2026-01-04T00:00:00.000Z',
    });
    expect(plan.pendingOpsCount).toBe(3);
    expect(
      plan.chunks.flatMap((chunk) => chunk.bundle.operations.map((entry) => entry.op_id))
    ).toEqual([
      'c',
      'a',
      'b',
    ]);
  });
});

describe('promptsCatalog residual arms', () => {
  it('refuses a path that is not a catalogued prompt', () => {
    expect(isCataloguedPromptPath('/prompts/readme.md')).toBe(false);
    expect(isCataloguedPromptPath('/prompts/notes.txt')).toBe(false);
    expect(isCataloguedPromptPath('/prompts/templates/old.md')).toBe(false);
    expect(isCataloguedPromptPath('/prompts/master_system_prompt.md')).toBe(true);
  });

  it('takes the title from a heading, a comment heading, or the filename', () => {
    const heading = parsePromptEntry('alpha.md', '\n# Alpha Prompt\n\nBody text.', false);
    expect(heading.title).toBe('Alpha Prompt');
    const comment = parsePromptEntry('beta.md', '\n\n// Beta Prompt\nBody.', false);
    expect(comment.title).toBe('Beta Prompt');
    const fallback = parsePromptEntry('gamma_two.md', '\n\nJust prose.', false);
    expect(fallback.title).toBe('Gamma Two');
  });

  it('marks an archived name and an archived marker, and keeps the rest active', () => {
    expect(parsePromptEntry('prompt_old_v1.md', 'text', false).status).toBe('archived');
    expect(parsePromptEntry('prompt.md', '<!-- PROMPT_STATUS: archived -->', false).status).toBe(
      'archived'
    );
    expect(parsePromptEntry('prompt.md', 'text', false).status).toBe('active');
  });

  it('falls back to the custom-prompt sentence when there is no readable prose', () => {
    const entry = parsePromptEntry('custom.md', '# Only A Heading\n\n---', false);
    expect(entry.summary).toMatch(/Custom prompt or script detected/);
  });

  it('skips a non-string, a dotfile and a non-prompt in the manifest and sorts active first', () => {
    const files = JSON.parse(
      JSON.stringify({
        'prompts/alpha.md': '# Alpha\n\nBody.',
        'prompts/old_v1_alpha.md': '# Old Alpha\n\nBody.',
        'prompts/.hidden.md': '# Hidden',
        'prompts/notes.txt': 'text',
        'prompts/beta.md': 7,
      })
    ) as Record<string, string>;
    const manifest = buildPromptsCatalogManifest(files, '2026-01-01T00:00:00.000Z', false);
    expect(manifest.entries.map((entry) => entry.relativePath)).toEqual([
      'prompts/alpha.md',
      'prompts/old_v1_alpha.md',
    ]);
    expect(manifest.entries[1].status).toBe('archived');
    expect('rawContent' in manifest.entries[0]).toBe(false);
  });

  it('partitions a manifest and validates its shape', () => {
    const manifest = buildPromptsCatalogManifest(
      { 'prompts/alpha.md': '# Alpha\n\nBody.', 'prompts/beta.md': '# Beta\n\nBody.' },
      '2026-01-01T00:00:00.000Z',
      false
    );
    const split = partitionPromptsByStatus(manifest.entries);
    expect(split.active).toHaveLength(2);
    expect(split.archived).toHaveLength(0);
    expect(isValidPromptsManifest(manifest)).toBe(true);
    expect(isValidPromptsManifest(null)).toBe(false);
    expect(isValidPromptsManifest({ folderPath: '/prompts', scannedAtIso: 'x', entries: {} })).toBe(
      false
    );
    expect(
      isValidPromptsManifest({
        folderPath: '/prompts',
        scannedAtIso: 'x',
        entries: [{ filename: 'a.md' }],
      })
    ).toBe(false);
  });
});

describe('backupVaultMerge residual arms', () => {
  it('refuses a canary that is not an object or drifted in schema', () => {
    const probe = buildExportCanaryProbe(makeEmptySnapshot());
    expect(verifyExportCanaryRoundTrip(probe, '[]').reason).toMatch(/did not parse into an object/);
    expect(
      verifyExportCanaryRoundTrip(probe, JSON.stringify({ ...probe, _schemaVersion: -1 })).reason
    ).toMatch(/schema version drifted/);
    expect(
      verifyExportCanaryRoundTrip(
        probe,
        JSON.stringify({ ...probe, sampleAnimalIds: undefined, sampleAnimalNames: undefined })
      ).reason
    ).toMatch(/collections missing/);
    expect(
      verifyExportCanaryRoundTrip(probe, JSON.stringify({ ...probe, animalCount: 99 })).reason
    ).toMatch(/checksum or record payload mismatch/);
  });

  it('accepts a canary that round-trips unchanged', () => {
    const probe = buildExportCanaryProbe(makeEmptySnapshot());
    expect(verifyExportCanaryRoundTrip(probe, JSON.stringify(probe))).toEqual({ ok: true });
  });

  it('refuses to build an archive when no requested animal exists', () => {
    expect(() => buildColdStoreBundle(makeEmptySnapshot(), ['missing'])).toThrow(
      /Select at least one animal/
    );
  });
});

describe('dataHealthCheck residual arms', () => {
  it('rebuilds the species hub for a record whose species has no profile', () => {
    const snapshot = makeEmptySnapshot({
      youthProjectBooks: [
        {
          id: 'book-1',
          species: 'Goat',
          organization: '4-H',
          projectTitle: 'Goat project',
          memberName: 'Ada',
          clubOrChapter: '',
          leaderOrAdvisor: '',
          projectYear: '2026',
          startDateIso: '2026-01-01',
          endDateIso: '',
          status: 'Active',
          linkedAnimalIds: [],
          linkedBreedingIds: [],
          startingInventoryValueCents: 0,
          endingInventoryValueCents: 0,
          feedLogs: [],
          goalsAndReflection: '',
          showAndCommunityNotes: '',
          notes: '',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    });
    const repaired = repairWorkspaceDataHealth(snapshot);
    const next = repaired.nextSnapshot;
    expect(next.speciesProfiles.some((profile) => profile.name === 'Goat')).toBe(true);
    expect(repaired.repairsApplied.join(' ')).toMatch(/Created missing "Goat"/);
  });

  it('unlinks a cross-species sire and keeps the old id in the notes', () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('kit', { sireId: 'ewe' }),
        makeAnimal('ewe', { species: 'Sheep', name: 'Ewe' }),
      ],
    });
    const repaired = repairWorkspaceDataHealth(snapshot);
    const next = repaired.nextSnapshot;
    const kit = next.animals.find((animal) => animal.id === 'kit');
    expect(kit?.sireId).toBe('');
    expect(kit?.notes).toMatch(/cross-species sire "Ewe"/);
    expect(repaired.repairsApplied.join(' ')).toMatch(/Unlinked cross-species sire/);
  });

  it('breaks a self-parent dam loop and records it', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('doe', { damId: 'doe', name: 'Doe' })],
    });
    const repaired = repairWorkspaceDataHealth(snapshot);
    const next = repaired.nextSnapshot;
    const doe = next.animals.find((animal) => animal.id === 'doe');
    expect(doe?.damId).toBe('');
    expect(doe?.notes).toMatch(/circular dam loop/);
    expect(repaired.repairsApplied.join(' ')).toMatch(/Broke circular dam loop/);
  });

  it('normalizes youth-book links, client tags and waitlist ranks', () => {
    const snapshot = JSON.parse(
      JSON.stringify({
        ...makeEmptySnapshot(),
        youthProjectBooks: [
        {
          id: 'book-1',
          species: 'Rabbit',
          organization: '4-H',
          projectTitle: 'Project',
          memberName: 'Ada',
          clubOrChapter: '',
          leaderOrAdvisor: '',
          projectYear: '2026',
          startDateIso: '2026-01-01',
          endDateIso: '',
          status: 'Active',
          linkedAnimalIds: ['a', 7],
          linkedBreedingIds: 'nope',
          startingInventoryValueCents: 0,
          endingInventoryValueCents: 0,
          feedLogs: [],
          goalsAndReflection: '',
          showAndCommunityNotes: '',
          notes: '',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      clientContacts: [
        {
          id: 'client-1',
          species: 'Rabbit',
          name: 'Sam',
          email: '',
          phone: '',
          tags: JSON.parse('["vip", 3]') as string[],
          notes: '',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      waitlistEntries: [
        {
          id: 'wait-1',
          species: 'Rabbit',
          clientName: 'Sam',
          priorityRank: 0,
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      })
    ) as WorkspaceSnapshot;
    const repaired = repairWorkspaceDataHealth(snapshot);
    const next = repaired.nextSnapshot;
    expect(next.youthProjectBooks?.[0]?.linkedAnimalIds).toEqual(['a']);
    expect(next.youthProjectBooks?.[0]?.linkedBreedingIds).toEqual([]);
    expect(next.clientContacts?.[0]?.tags).toEqual(['vip']);
    expect(next.waitlistEntries?.[0]?.priorityRank).toBe(1);
    expect(repaired.repairsApplied.join(' ')).toMatch(/Normalized waitlist priority rank/);
  });
});
