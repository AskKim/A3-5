/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one sentence the hub says after a complete archive is saved. It names the
 * animals, the photo files and the size. It names binder files only when this build can make them, so a
 * keeper whose binder module is off is never told about a binder they cannot have.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `buildCompleteArchiveSavedLine` is the saved line for both the plain and the encrypted complete
 * archive, in one place so the two cannot drift apart. The binder clause is gated on
 * `binderExportEnabled` AND a count above zero: with `binder-export` hidden the clause is absent, and
 * the sentence still reads whole. Defect BIND-1: the line named binder files while the module was off.
 *
 * Pure and dependency-free on purpose — the test is a string test, no DOM and no build.
 */

interface CompleteArchiveSavedLineInput {
  /** The file the keeper receives, e.g. `pedigree-archive-2026-12-14-0617.zip`. */
  readonly filename: string;
  readonly animalCount: number;
  readonly photoCount: number;
  /** Binder files the archive really holds; 0 when the binder exporter is off. */
  readonly binderCount: number;
  /** True only when the binder export is available in this build (`isAppRouteEnabled('binder-export')`). */
  readonly binderExportEnabled: boolean;
  /** The size words, already formatted, e.g. `412 KiB`. */
  readonly sizeText: string;
  /** The skipped-photo note, already formatted with its leading separator, or `''`. */
  readonly skippedPhotoNote: string;
  /** True when the download was encrypted, which the line names first. */
  readonly encrypted?: boolean;
  /** Set when the archive passes the restore size cap; appended so the keeper hears it now. */
  readonly oversizeWarning?: string | null;
}

function binderFileWord(count: number): string {
  return `${count} Binder .HTM file${count === 1 ? '' : 's'}`;
}

/**
 * Builds the saved line for a complete archive.
 *
 * @param input The counts, the file name and the build's binder availability
 * @returns The sentence the hub shows, e.g.
 *   `Saved pedigree-archive-2026-12-14-0617.zip to your browser's Downloads folder (12 animals · 5 photo files · 412 KiB).`
 */
export function buildCompleteArchiveSavedLine(input: CompleteArchiveSavedLineInput): string {
  const {
    filename,
    animalCount,
    photoCount,
    binderCount,
    binderExportEnabled,
    sizeText,
    skippedPhotoNote,
    encrypted = false,
    oversizeWarning = null,
  } = input;

  const animalWord = `${animalCount} animal${animalCount === 1 ? '' : 's'}`;
  const photoWord = `${photoCount} photo file${photoCount === 1 ? '' : 's'}`;
  const parts = [animalWord, photoWord];
  if (binderExportEnabled && binderCount > 0) parts.push(binderFileWord(binderCount));
  parts.push(sizeText);

  const saved = `Saved ${encrypted ? 'encrypted ' : ''}${filename} to your browser's Downloads folder (${parts.join(' · ')}${skippedPhotoNote}).`;
  return oversizeWarning ? `${saved} ${oversizeWarning}` : saved;
}
