/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks the importer's pure vocabulary — ids, species names, sexes, statuses, table classification and invented species profiles.
 * PART 2 — FOR AI / DEVELOPERS: direct tests for `src/domain/importers/herdBossNormalization.ts`, the stateless half moved out of `herdBossImporter.ts`.
 */
import { describe, expect, it } from 'vitest';
import {
  buildNormalizedTablesFromEntry,
  classifyHerdBossTable,
  createMissingSpeciesProfile,
  deterministicEntityId,
  formatCustomSpeciesDisplayName,
  hasAnyColumn,
  normalizeSpeciesName,
  parseHerdBossAnimalStatus,
  parseHerdBossSex,
  pickCell,
} from '../importers/herdBossNormalization';
import { MAX_CSV_ROWS } from '../inputSanitization';

const enc = (text: string) => new TextEncoder().encode(text);
const entry = (text: string, entryPath = 'animals.csv') =>
  ({ entryPath, fileName: entryPath, baseName: entryPath.replace(/\.[^.]+$/, ''), extension: entryPath.split('.').pop(), textContent: text, bytes: enc(text), isMediaOrBinary: false } as never);

describe('herdBoss normalization', () => {
  it('builds stable, slugged entity ids and title-cases custom species names', () => {
    expect(deterministicEntityId('animal', 'Rabbit', 'A 1')).toBe('hb-animal-rabbit-a-1');
    expect(deterministicEntityId('animal', 'Rabbit', 'A 1')).toBe(deterministicEntityId('animal', 'Rabbit', 'A 1'));
    expect(formatCustomSpeciesDisplayName('  new   zealand  ')).toBe('New Zealand');
    expect(formatCustomSpeciesDisplayName('McNab Dog')).toBe('McNab Dog');
    expect(formatCustomSpeciesDisplayName('')).toBe('Rabbit');
  });

  it('resolves species synonyms, presets and the fallback', () => {
    expect(normalizeSpeciesName('rabbits', 'animals.csv', [], 'Rabbit')).toBe('Rabbit');
    expect(normalizeSpeciesName('goats', 'animals.csv', [], 'Rabbit')).toBe('Goat');
    expect(normalizeSpeciesName(undefined, 'alpacas_2024.csv', [], 'Rabbit')).toBe('Alpaca');
    expect(normalizeSpeciesName(undefined, 'animals.csv', [], 'Rabbit')).toBe('Rabbit');
  });

  it('parses sexes and statuses with their documented precedence', () => {
    expect(parseHerdBossSex('Buck')).toEqual({ sex: 'Male' });
    expect(parseHerdBossSex('Doe')).toEqual({ sex: 'Female' });
    expect(parseHerdBossSex('')).toEqual({ sex: 'Unknown' });
    expect(parseHerdBossSex('Wether').sex).toBe('Male');
    expect(parseHerdBossSex('Wether').castratedNote).toBeTruthy();

    expect(parseHerdBossAnimalStatus('Active')).toBe('Active');
    expect(parseHerdBossAnimalStatus('Weanling')).toBe('Junior');
    expect(parseHerdBossAnimalStatus(undefined, '2025-05-01')).toBe('Sold');
    expect(parseHerdBossAnimalStatus(undefined, undefined, '2025-06-01')).toBe('Deceased');
    expect(parseHerdBossAnimalStatus(undefined, undefined, undefined, 'true')).toBe('Active');
    expect(parseHerdBossAnimalStatus(undefined, undefined, undefined, undefined, 'true')).toBe('Archived');
  });

  it('picks the first present column and records the header it consumed', () => {
    const used = new Set<string>();
    const row = { ID: '101', Name: 'Clover' };
    const map = new Map([['id', 'ID'], ['name', 'Name']]);
    expect(pickCell(row, map, used, ['missing', 'id', 'name'])).toBe('101');
    expect([...used]).toEqual(['ID']);
    expect(pickCell(row, map, used, ['missing'])).toBe('');
    expect(hasAnyColumn(map, ['name'])).toBe(true);
    expect(hasAnyColumn(map, ['nope'])).toBe(false);
  });

  it('builds normalized tables from a CSV entry and classifies each family', () => {
    const tables = buildNormalizedTablesFromEntry(
      entry('ID,Species,Name,Sex\n101,Rabbit,Clover,Doe\n'),
      () => undefined
    );
    expect(tables).toHaveLength(1);
    expect(tables[0].headers).toEqual(['ID', 'Species', 'Name', 'Sex']);
    expect(tables[0].rows).toHaveLength(1);
    expect(classifyHerdBossTable(tables[0])).toBe('animals');

    const weights = buildNormalizedTablesFromEntry(entry('AnimalID,Weight,Weigh_Date\n101,9.5,2025-01-01\n', 'weights.csv'), () => undefined);
    expect(classifyHerdBossTable(weights[0])).toBe('weights');
  });

  it('rejects an over-cap JSON table through the parse-error callback', () => {
    const errors: unknown[] = [];
    const json = JSON.stringify(
      Array.from({ length: MAX_CSV_ROWS + 1 }, (_, index) => ({ ID: String(index) }))
    );
    const tables = buildNormalizedTablesFromEntry(entry(json, 'animals.json'), (error) =>
      errors.push(error)
    );
    expect(tables).toEqual([]);
    expect(errors).toHaveLength(1);
  });

  it('rejects an over-cap JSON table through the parse-error callback', () => {
    const errors: unknown[] = [];
    const json = JSON.stringify(
      Array.from({ length: MAX_CSV_ROWS + 1 }, (_, index) => ({ ID: String(index) }))
    );
    const tables = buildNormalizedTablesFromEntry(entry(json, 'animals.json'), (error) =>
      errors.push(error)
    );
    expect(tables).toEqual([]);
    expect(errors).toHaveLength(1);
  });

  it('invents a missing species profile without disturbing an existing preset', () => {
    const preset = createMissingSpeciesProfile('Rabbit', 3, '2026-06-01T00:00:00.000Z');
    expect(preset.name).toBe('Rabbit');
    expect(preset.sortOrder).toBe(3);

    const custom = createMissingSpeciesProfile('McNab Dog', 4, '2026-06-01T00:00:00.000Z');
    expect(custom.name).toBe('McNab Dog');
    expect(custom.id).toMatch(/^species-/);
    expect(custom.sortOrder).toBe(4);
  });
});
