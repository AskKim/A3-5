/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Grouped repository policy checks: engine name policy, naming policy and knowledge base links.
 */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CORE_NAME_ALLOW_FILES,
  findCoreNameHits,
  isCoreNameExempt,
  pathSegmentWords,
  segmentCarriesCoreWord,
} from '../engineNamePolicy';
import {
  ALLOW_MARKER,
  findRetiredBrandHits,
  isNamingExempt,
  RETIRED_BRAND_PATTERN,
} from '../namingPolicy';

describe('segmentCarriesCoreWord', () => {
  it('matches every spelling the five stray paths used', () => {
    expect(segmentCarriesCoreWord('CORE_DIGEST.md')).toBe(true);
    expect(segmentCarriesCoreWord('core-hygiene.md')).toBe(true);
    expect(segmentCarriesCoreWord('reusable-triage-core.yml')).toBe(true);
    expect(segmentCarriesCoreWord('pedigreeImportCore.ts')).toBe(true);
    expect(segmentCarriesCoreWord('domainCoreResiduals.test.ts')).toBe(true);
  });

  it('does not match core inside an ordinary word', () => {
    expect(segmentCarriesCoreWord('score.ts')).toBe(false);
    expect(segmentCarriesCoreWord('encore.ts')).toBe(false);
    expect(segmentCarriesCoreWord('hardcore.md')).toBe(false);
  });

  it('splits camelCase and separators into words', () => {
    expect(pathSegmentWords('domainCoreResiduals.test.ts')).toEqual([
      'domain',
      'Core',
      'Residuals',
      'test',
      'ts',
    ]);
  });
});

describe('isCoreNameExempt', () => {
  it('exempts the third-party OCR file, the two layer folders and the archive', () => {
    for (const path of CORE_NAME_ALLOW_FILES) expect(isCoreNameExempt(path)).toBe(true);
    expect(isCoreNameExempt('src/engine/core/types.ts')).toBe(true);
    expect(isCoreNameExempt('src/features/core/index.ts')).toBe(true);
    expect(isCoreNameExempt('docs/archive/core-dump.md')).toBe(true);
  });

  it('does not exempt an ordinary source file', () => {
    expect(isCoreNameExempt('src/domain/pedigreeImportCore.ts')).toBe(false);
  });
});

describe('findCoreNameHits', () => {
  it('reports our own core path and leaves the exempt ones out', () => {
    const hits = findCoreNameHits([
      'src/domain/importers/pedigreeImportCore.ts',
      'docs/agent/CORE_DIGEST.md',
      'public/ocr/tesseract-core-simd-lstm.wasm.js',
      'docs/archive/old-core-notes.md',
      'src/engine/primitives/hash.ts',
      'src/domain/engines/pedigree.ts',
    ]);
    expect(hits).toEqual([
      'src/domain/importers/pedigreeImportCore.ts',
      'docs/agent/CORE_DIGEST.md',
    ]);
  });

  it('reports a new file whose folder is named core', () => {
    expect(findCoreNameHits(['src/core/legacy.ts'])).toEqual(['src/core/legacy.ts']);
  });

  it('passes an empty tree', () => {
    expect(findCoreNameHits([])).toEqual([]);
  });
});

describe('findRetiredBrandHits', () => {
  const BRAND_WORDS = ['community', 'pedigree'];
  const BRAND_SPACED = BRAND_WORDS.join(' ');
  const BRAND_SNAKE = BRAND_WORDS.join('_');
  const BRAND_DASHED = BRAND_WORDS.join('-');

  const countHits = (path: string, body: string): number => findRetiredBrandHits(path, body).length;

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

describe('KNOWLEDGE_BASE.md links from the repository root', () => {
  const ROOT = process.cwd();
  const KNOWLEDGE_BASE = resolve(ROOT, 'KNOWLEDGE_BASE.md');

  /** Every `[text](target)` target that is a repository path rather than a URL or an anchor. */
  function relativeLinks(markdown: string): string[] {
    const links: string[] = [];
    for (const match of markdown.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = match[1];
      if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('#')) continue;
      links.push(target.split('#')[0]);
    }
    return [...new Set(links)].filter(Boolean);
  }

  it('resolves every relative link it carries', () => {
    const markdown = readFileSync(KNOWLEDGE_BASE, 'utf8');
    const broken = relativeLinks(markdown).filter(
      (target) => !existsSync(resolve(dirname(KNOWLEDGE_BASE), target))
    );

    expect(broken).toEqual([]);
  });

  it('carries no link that climbs out of the repository', () => {
    const markdown = readFileSync(KNOWLEDGE_BASE, 'utf8');
    expect(relativeLinks(markdown).filter((target) => target.startsWith('..'))).toEqual([]);
  });
});
