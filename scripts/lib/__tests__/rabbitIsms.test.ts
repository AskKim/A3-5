/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Proves the warn-only rabbit-ism scanner reports each hardcoded pattern and honours the
 * `rabbit-ism: allow` opt-out.
 */
import { describe, expect, it } from 'vitest';
import { findRabbitIsms } from '../rabbit-isms';

describe('findRabbitIsms', () => {
  it('reports hardcoded rabbit fallbacks, checks, categories, hints and placeholders', () => {
    const source = [
      "const name = active || 'Rabbit';",
      "const locked = isSameSpecies(profile.name, 'Rabbit');",
      "const category = 'Nestbox';",
      'placeholder="Auto (rabbit 6, cavy 4)"',
      'placeholder="RAB"',
    ].join('\n');

    const hits = findRabbitIsms('src/app/example.tsx', source);

    expect(hits.map((hit) => [hit.line, hit.rule])).toEqual([
      [1, 'Rabbit fallback'],
      [2, 'Rabbit-only species check'],
      [3, 'Nestbox category'],
      [4, 'Rabbit age hint'],
      [5, 'Rabbit code placeholder'],
    ]);
  });

  it('skips a line that carries the allow marker and ignores ordinary text', () => {
    const source = [
      "const rabbit = 'Rabbit'; // rabbit-ism: allow — the Rabbit preset name",
      "const label = 'Birth';",
    ].join('\n');

    expect(findRabbitIsms('src/components/example.tsx', source)).toEqual([]);
  });
});
