/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stops the app's old name from quietly coming back into the code, the
 * configuration or the release notes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Retired-brand spelling policy (`src/domain/namingPolicy.ts`).
 *
 * IMP-257 deleted the pre-rename two-token brand from storage keys, format tags, the vault tag, OCR
 * and sync. This module is the rule `npm run verify:naming` applies to every tracked file: a match
 * is a failure unless the line is one of three deliberate exemptions.
 *
 * - `docs/archive/` holds historical snapshots and is never rewritten.
 * - a `forbiddenSubstrings` declaration inside the improvements registry must hold the literal
 *   names to forbid them; `verify:improvements` proves those declarations are still evaluated.
 * - a line carrying the `naming-gate: allow` marker, for prose that genuinely needs the phrase as
 *   ordinary English. The marker is greppable on purpose, so every exemption is visible in review.
 *
 * The pattern is a character-class join because spelling the name out here would fail the gate on
 * its own source. History is described by what the names were, never by retyping them.
 */

export const RETIRED_BRAND_PATTERN = /community[\s._-]*pedigree/gi;
export const ARCHIVE_DIR = 'docs/archive/';
export const ALLOW_MARKER = 'naming-gate: allow';
const REGISTRY_DIR = 'src/domain/improvements/';
const FORBIDDEN_DECLARATION = /forbiddenSubstrings\s*:/;
const MAX_LINE_TEXT = 160;

export interface RetiredBrandHit {
  line: number;
  text: string;
}

/** True when a single line is exempt from the retired-brand rule. */
export const isNamingExempt = (relativePath: string, line: string): boolean => {
  if (relativePath.startsWith(ARCHIVE_DIR)) return true;
  if (line.includes(ALLOW_MARKER)) return true;
  return relativePath.startsWith(REGISTRY_DIR) && FORBIDDEN_DECLARATION.test(line);
};

/** Every non-exempt occurrence of the retired spelling in one file's contents. */
export const findRetiredBrandHits = (
  relativePath: string,
  contents: string
): RetiredBrandHit[] => {
  if (relativePath.startsWith(ARCHIVE_DIR)) return [];

  const hits: RetiredBrandHit[] = [];
  const lines = contents.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    RETIRED_BRAND_PATTERN.lastIndex = 0;
    if (!RETIRED_BRAND_PATTERN.test(line)) continue;
    if (isNamingExempt(relativePath, line)) continue;
    hits.push({ line: index + 1, text: line.trim().slice(0, MAX_LINE_TEXT) });
  }
  RETIRED_BRAND_PATTERN.lastIndex = 0;
  return hits;
};
