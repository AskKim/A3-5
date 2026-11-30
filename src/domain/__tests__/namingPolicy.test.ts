/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * `verify:naming` is only as good as its exemptions, and the exemptions are the part that is easy
 * to widen by accident. These fixtures pin the three deliberate ones — the archive, the registry
 * guard, the explicit marker — and prove everything else fails, including prose in the registry and
 * a citation inside a code string.
 */
import { describe, expect, it } from 'vitest';
import {
  ALLOW_MARKER,
  findRetiredBrandHits,
  isNamingExempt,
  RETIRED_BRAND_PATTERN,
} from '../namingPolicy';

const BRAND_WORDS = ['community', 'pedigree'];
const BRAND_SPACED = BRAND_WORDS.join(' ');
const BRAND_SNAKE = BRAND_WORDS.join('_');
const BRAND_DASHED = BRAND_WORDS.join('-');

const countHits = (path: string, body: string): number => findRetiredBrandHits(path, body).length;

describe('findRetiredBrandHits', () => {
  it('matches every separator form and case', () => {
    for (const spelling of [BRAND_SPACED, BRAND_SNAKE, BRAND_DASHED, BRAND_WORDS.join('')]) {
      RETIRED_BRAND_PATTERN.lastIndex = 0;
      expect(RETIRED_BRAND_PATTERN.test(spelling)).toBe(true);
    }
    RETIRED_BRAND_PATTERN.lastIndex = 0;
  });

  it('reports a plain occurrence in source with its line number', () => {
    const hits = findRetiredBrandHits('src/storage/example.ts', `ok\nconst db = '${BRAND_SNAKE}_v1';`);
    expect(hits).toHaveLength(1);
    expect(hits[0]?.line).toBe(2);
    expect(hits[0]?.text).toContain(BRAND_SNAKE);
  });

  it('reports prose in the registry too, since only its guard lines are exempt', () => {
    expect(countHits('src/domain/improvements/registry-part-05.ts', `'called \`${BRAND_SPACED}\`'`)).toBe(1);
  });

  it('reports a citation inside a code string', () => {
    expect(countHits('src/app/example.ts', `const note = 'see \`${BRAND_SNAKE}\`';`)).toBe(1);
  });

  it('exempts the archive only', () => {
    expect(countHits('docs/archive/aistudio-exports/part-01.md', BRAND_SPACED)).toBe(0);
    expect(countHits('docs/README.md', BRAND_SPACED)).toBe(1);
  });

  it('exempts a forbiddenSubstrings declaration in the registry, and nothing else', () => {
    const declaration = `forbiddenSubstrings: ['${BRAND_SNAKE}_local_db'],`;
    expect(countHits('src/domain/improvements/registry-part-05.ts', declaration)).toBe(0);
    expect(countHits('src/storage/example.ts', declaration)).toBe(1);
  });

  it('exempts an explicitly allowed line', () => {
    expect(countHits('docs/README.md', `a phrase once used here ${ALLOW_MARKER}`)).toBe(0);
    expect(isNamingExempt('docs/README.md', `plain ${BRAND_SPACED}`)).toBe(false);
  });
});
