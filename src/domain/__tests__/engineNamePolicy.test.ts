/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * `verify:engine-name` is only as good as its exemptions, and an exemption list is the part that is
 * easy to widen by accident. These fixtures pin the three deliberate ones — the third-party OCR
 * file, the two layer folders, the archive — and prove a new file of ours fails, including the
 * camelCase and all-caps spellings the five stray paths actually used.
 */
import { describe, expect, it } from 'vitest';
import {
  CORE_NAME_ALLOW_FILES,
  findCoreNameHits,
  isCoreNameExempt,
  pathSegmentWords,
  segmentCarriesCoreWord,
} from '../engineNamePolicy';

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
