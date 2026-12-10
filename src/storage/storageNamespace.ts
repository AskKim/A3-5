/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Scopes browser storage keys and databases to this app's deployment path,
 * while keeping `/` and `/Pedigree/` unprefixed so live user data is never moved.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * App-specific wrapper over `@engine/storage/storageNamespace` (`src/storage/storageNamespace.ts`).
 */

import {
  resolveBaseStoragePrefix,
  scopeStorageIdentifier,
} from '@engine/storage/storageNamespace';

const PEDIGREE_UNPREFIXED_SLUGS = ['pedigree'] as const;

export function getStorageNamespacePrefix(baseUrl?: string): string {
  return resolveBaseStoragePrefix({
    baseUrl,
    unprefixedSlugs: PEDIGREE_UNPREFIXED_SLUGS,
  });
}

export function scopeStorageKey(baseKey: string, baseUrl?: string): string {
  return scopeStorageIdentifier(baseKey, {
    baseUrl,
    unprefixedSlugs: PEDIGREE_UNPREFIXED_SLUGS,
  });
}
