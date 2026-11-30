/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Every saved file says which format it is, so the app opens it with the
 * right reader.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Format-tag compatibility layer (`src/domain/formatTags.ts`).
 *
 * Every persisted file header carries a format tag (`pedigree-backup`, `pedigree-vault-backup`, …)
 * built on the content-neutral `pedigree-` prefix: a format tag is an internal id, not branding,
 * so it never carries the product name. Writers and readers use the same canonical tag; no second
 * spelling is accepted, because no build of this app ever ran under a different one.
 */

/** Canonical format-tag prefix, used by every writer in this app. */
export const FORMAT_TAG_PREFIX = 'pedigree-';

/** True when `value` is exactly the canonical tag. */
export function formatTagMatches(value: unknown, canonical: string): boolean {
  return typeof value === 'string' && value.length > 0 && value === canonical;
}

/** True when `value` matches any of the supplied canonical tags. */
export function matchesAnyFormatTag(value: unknown, canonical: readonly string[]): boolean {
  return canonical.some((tag) => formatTagMatches(value, tag));
}
