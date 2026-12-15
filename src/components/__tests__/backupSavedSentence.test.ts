/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Kim found the backup saving message naming binder files while the binder module
 * was switched off. This test pins the two builds: with the binder export on and binders in the archive,
 * the saved line names them; with it off, the line holds no binder word at all.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect BIND-1 (`src/components/hub/backupSavedSentence.ts`). Pure string test: no DOM, no build, no
 * module mocks. It fails on the old sentence, which always appended `${binderCount} Binder .HTM file(s)`
 * whatever the module switch said.
 */
import { describe, expect, it } from 'vitest';
import { buildCompleteArchiveSavedLine } from '../hub/backupSavedSentence';

const BASE = {
  filename: 'pedigree-archive-2026-12-14-0617.zip',
  animalCount: 12,
  photoCount: 5,
  sizeText: '412 KiB',
  skippedPhotoNote: '',
} as const;

describe('the complete-archive saved line (BIND-1)', () => {
  it('names the binder files when the binder export is on and the archive holds them', () => {
    const line = buildCompleteArchiveSavedLine({
      ...BASE,
      binderCount: 2,
      binderExportEnabled: true,
    });

    expect(line).toBe(
      "Saved pedigree-archive-2026-12-14-0617.zip to your browser's Downloads folder (12 animals · 5 photo files · 2 Binder .HTM files · 412 KiB)."
    );
  });

  it('uses singular words for one animal and one photo file', () => {
    const line = buildCompleteArchiveSavedLine({
      ...BASE,
      animalCount: 1,
      photoCount: 1,
      binderCount: 0,
      binderExportEnabled: false,
    });

    expect(line).toBe(
      'Saved pedigree-archive-2026-12-14-0617.zip to your browser\'s Downloads folder (1 animal · 1 photo file · 412 KiB).'
    );
  });

  it('keeps today’s wording for a single binder file', () => {
    const line = buildCompleteArchiveSavedLine({
      ...BASE,
      binderCount: 1,
      binderExportEnabled: true,
    });

    expect(line).toContain('· 1 Binder .HTM file ·');
  });

  it('says no binder word when the binder export is off, and still reads as one sentence', () => {
    const line = buildCompleteArchiveSavedLine({
      ...BASE,
      binderCount: 0,
      binderExportEnabled: false,
      encrypted: true,
    });

    expect(line).toBe(
      "Saved encrypted pedigree-archive-2026-12-14-0617.zip to your browser's Downloads folder (12 animals · 5 photo files · 412 KiB)."
    );
    expect(line).not.toMatch(/binder/i);
  });

  it('says no binder word when the binder export is off even if a count arrives', () => {
    const line = buildCompleteArchiveSavedLine({
      ...BASE,
      binderCount: 3,
      binderExportEnabled: false,
    });

    expect(line).not.toMatch(/binder/i);
  });
});
