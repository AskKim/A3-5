/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Recognises files written under the app's old name, so an old backup or
 * import still opens after the rename.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Format-tag compatibility layer (`src/domain/formatTags.ts`).
 *
 * Every persisted file header carries a format tag (`pedigree-backup`, `pedigree-vault-backup`, …)
 * built on the content-neutral `pedigree-` prefix: a format tag is an internal id, not branding,
 * so it never carries the product name. Writers emit the canonical tag only; readers accept the
 * canonical tag plus the pre-rename `community-pedigree-*` spelling so backups made before the
 * rename still import. Nothing here writes a legacy tag: an old build that cannot read a new file
 * is expected, and the fix is to upgrade, not to keep writing the old name.
 */

/** Canonical format-tag prefix, used by every writer in this app. */
export const FORMAT_TAG_PREFIX = 'pedigree-';

/** Prefix the same tags carried before the rename. */
export const LEGACY_FORMAT_TAG_PREFIX = 'community-pedigree-';

/** Returns the pre-rename spelling of a canonical format tag, or `null` for an unmanaged tag. */
export function legacyFormatTag(canonical: string): string | null {
  if (!canonical.startsWith(FORMAT_TAG_PREFIX)) return null;
  return LEGACY_FORMAT_TAG_PREFIX + canonical.slice(FORMAT_TAG_PREFIX.length);
}

/** True when `value` is the canonical tag or the pre-rename spelling it replaced. */
export function formatTagMatches(value: unknown, canonical: string): boolean {
  if (typeof value !== 'string' || !value) return false;
  if (value === canonical) return true;
  const legacy = legacyFormatTag(canonical);
  return legacy !== null && value === legacy;
}

/** True when `value` matches any of the supplied canonical tags (or their pre-rename spelling). */
export function matchesAnyFormatTag(value: unknown, canonical: readonly string[]): boolean {
  return canonical.some((tag) => formatTagMatches(value, tag));
}
