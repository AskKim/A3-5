/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Community species starter pack (T5-07b): a plain local JSON file a keeper shares must be read
 * strictly and refused safely, and its import plan must never overwrite a species the workspace
 * already has.
 */
import { describe, expect, it } from 'vitest';
import {
  COMMUNITY_STARTER_PACK_FORMAT,
  COMMUNITY_STARTER_PACK_VERSION,
  planCommunityStarterPackImport,
  validateCommunityStarterPackText,
} from '../importers/csvStarterTemplate';

const validSpecies = {
  name: 'Rabbits',
  exampleBreeds: ['New Zealand', 'Californian'],
  gestationDays: 31,
  rebreedDaysAfterBirth: 14,
  weanDaysAfterBirth: 56,
  birthEventLabel: 'Kindled',
  maleLabel: 'Buck',
  femaleLabel: 'Doe',
  offspringLabel: 'Kit',
};

function packText(overrides: Record<string, unknown> = {}, species: unknown[] = [validSpecies]): string {
  return JSON.stringify({
    format: COMMUNITY_STARTER_PACK_FORMAT,
    version: COMMUNITY_STARTER_PACK_VERSION,
    name: 'Midwest rabbits',
    description: 'A small rabbit pack to start from.',
    species,
    ...overrides,
  });
}

describe('validateCommunityStarterPackText', () => {
  it('accepts a plain, complete pack and keeps its species', () => {
    const result = validateCommunityStarterPackText(packText());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.pack.name).toBe('Midwest rabbits');
    expect(result.pack.species).toHaveLength(1);
    expect(result.pack.species[0]?.name).toBe('Rabbits');
    expect(result.pack.species[0]?.exampleBreeds).toEqual(['New Zealand', 'Californian']);
  });

  it('refuses an empty file', () => {
    const result = validateCommunityStarterPackText('   ');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues[0]?.message).toBe('This file is empty.');
  });

  it('refuses broken JSON without throwing', () => {
    const result = validateCommunityStarterPackText('{ "format": ');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues[0]?.path).toBe('file');
    expect(result.issues[0]?.message).toContain('not valid JSON');
  });

  it('refuses a file that is not a starter pack', () => {
    const result = validateCommunityStarterPackText(packText({ format: 'something-else' }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues.map((issue) => issue.message)).toContain(
      'This file is not a Pedigree starter pack.'
    );
  });

  it('refuses a field it does not use', () => {
    const result = validateCommunityStarterPackText(packText({ script: 'run()' }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues).toContainEqual({
      path: 'script',
      message: 'A starter pack does not use that field.',
    });
  });

  it('refuses a link hidden in a text field', () => {
    const result = validateCommunityStarterPackText(
      packText({}, [{ ...validSpecies, name: 'See https://example.com' }])
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues.map((issue) => issue.message)).toContain(
      'This holds a link or code. A starter pack may only hold plain text.'
    );
  });

  it('refuses the same species listed twice', () => {
    const result = validateCommunityStarterPackText(
      packText({}, [validSpecies, { ...validSpecies, name: 'rabbits' }])
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues.map((issue) => issue.message)).toContain(
      'This pack lists that species twice.'
    );
  });
});

describe('planCommunityStarterPackImport', () => {
  it('adds only species the workspace does not have, and says so', () => {
    const result = validateCommunityStarterPackText(
      packText({}, [validSpecies, { ...validSpecies, name: 'Goats', maleLabel: 'Buck' }])
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const plan = planCommunityStarterPackImport([' rabbits '], result.pack);
    expect(plan.additions.map((entry) => entry.name)).toEqual(['Goats']);
    expect(plan.alreadyPresent).toEqual(['Rabbits']);
    expect(plan.previewLines).toContain(
      'These are already in your workspace and would stay as they are: Rabbits.'
    );
    expect(plan.previewLines).toContain('This would add Goats.');
    expect(plan.previewLines).toContain('Nothing is saved until you choose to add it.');
  });
});
