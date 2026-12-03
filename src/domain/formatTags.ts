/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Recognises the tag every file this app writes carries, so an export is only
 * accepted when this app wrote it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Format-tag compatibility layer (`src/domain/formatTags.ts`).
 *
 * Every persisted file header carries a format tag (`pedigree-backup`, `pedigree-vault-backup`, …)
 * built on the content-neutral `pedigree-` prefix: a format tag is an internal id, not branding,
 * so it never carries the product name.
 *
 * Writers and readers use the canonical tag only, and the match is exact. Earlier alpha builds did
 * write the pre-rename spelling, so a file carrying it is refused by design: the owner's no-migration
 * decision (2026-12-02) means there is no reader for the old header, not that no such file exists.
 */

/** Canonical format-tag prefix, used by every writer in this app. */
export const FORMAT_TAG_PREFIX = 'pedigree-';

/** True when `value` is exactly the canonical tag. */
export function formatTagMatches(value: unknown, canonical: string): boolean {
  return typeof value === 'string' && value.length > 0 && value === canonical;
}

/** True when `value` matches any of the supplied canonical tags. */
function matchesAnyFormatTag(value: unknown, canonical: readonly string[]): boolean {
  return canonical.some((tag) => formatTagMatches(value, tag));
}
