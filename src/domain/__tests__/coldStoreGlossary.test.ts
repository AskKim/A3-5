/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pins the cold-store word rule: storage language fails, record state passes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `findColdStoreWordHits` in `src/domain/coldStoreGlossary.ts` (this file). Each case below is one
 * spelling the split has to tell apart, so the gate cannot be widened or narrowed in silence.
 */
import { describe, expect, it } from 'vitest';
import { findColdStoreWordHits, isColdStoreScanned } from '../coldStoreGlossary';

const hitsIn = (line: string): number => findColdStoreWordHits('src/example.ts', line).length;
const hitsInDoc = (line: string): number => findColdStoreWordHits('docs/example.md', line).length;

describe('findColdStoreWordHits', () => {
  it('fails the retired OPFS namespace in code and prose', () => {
    expect(hitsIn("const dir = await getOpfsSubdir('archives', true);")).toBe(1);
    expect(hitsInDoc('Offload the photos to OPFS /archives first.')).toBe(1);
  });

  it('fails the retired key column and its camelCase form', () => {
    expect(hitsIn('offloaded_archive_key TEXT NOT NULL DEFAULT \'\'')).toBe(1);
    expect(hitsIn('const key = animal.offloadedArchiveKey;')).toBe(1);
  });

  it('fails the types, helpers and screen name that named storage after a state', () => {
    expect(hitsIn('type UnpackedArchivedHerdBundle = unknown;')).toBe(1);
    expect(hitsIn('saveOpfsHerdArchive(entry, bytes);')).toBe(1);
    expect(hitsInDoc('The Archived Herds screen lists the bundles.')).toBe(1);
    expect(hitsInDoc('An archived bundle holds the photos.')).toBe(1);
  });

  it('fails the retired bundle suffix and format tag', () => {
    expect(hitsIn('const fileName = `${coldKey}.archive.zip`;')).toBe(1);
    expect(hitsIn("format: 'pedigree-archived-cohort-v1'")).toBe(1);
  });

  it('fails archive language aimed at OPFS in either order', () => {
    expect(hitsInDoc('The archive directory sits in OPFS.')).toBe(1);
    expect(hitsInDoc('OPFS holds the herd archive.')).toBe(1);
  });

  it('passes the record state, which is not the cold store', () => {
    expect(hitsIn('if (animal.archived) return;')).toBe(0);
    expect(hitsIn('const isAnimalArchived = (a: Animal) => Boolean(a.archived);')).toBe(0);
    expect(hitsIn('includeArchivedParents ? rows : []')).toBe(0);
    expect(hitsInDoc('Archived is a state of a record: it stays whole and leaves pick lists.')).toBe(0);
  });

  it('passes a backup ZIP, which is a file format and may keep the word archive', () => {
    expect(hitsIn("import { parseBackupArchiveInput } from './backupArchive';")).toBe(0);
    expect(hitsIn("saveAs(blob, 'pedigree-archive-2026-12-12.zip')")).toBe(0);
  });

  it('passes the sentence that states the difference', () => {
    expect(
      hitsInDoc(
        'An animal can be archived without being offloaded, and offloaded without being archived.'
      )
    ).toBe(0);
  });

  it('reads source, scripts and docs, and skips historical snapshots', () => {
    expect(isColdStoreScanned('src/storage/opfsStorage.ts')).toBe(true);
    expect(isColdStoreScanned('scripts/verify-cold-store.ts')).toBe(true);
    expect(isColdStoreScanned('docs/GLOSSARY.md')).toBe(true);
    expect(isColdStoreScanned('KNOWLEDGE_BASE.md')).toBe(true);
    expect(isColdStoreScanned('docs/archive/sweep-ledger-2026-12-04.md')).toBe(false);
    expect(isColdStoreScanned('public/ocr/tesseract-core-simd-lstm.wasm.js')).toBe(false);
    expect(isColdStoreScanned('package-lock.json')).toBe(false);
  });
});
