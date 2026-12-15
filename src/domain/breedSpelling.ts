/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One herd, one spelling per breed. The app compares breeds by trimmed,
 * lowercase text everywhere (herd counts, filters, pairing, crosses, backup merge). This helper
 * returns the spelling the herd already uses for that same breed key, so a typed variant lands on
 * the herd's one spelling instead of adding a second.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure @domain helper, zero DOM. The key rule is the same one used across the app:
 * `breed.trim().toLowerCase()`. It is not a breed alias table — two different keys (`New Zealand`
 * and `New Zealand Red`) stay two breeds.
 */

/** Compare key for a breed spelling: trimmed, lowercase, matching every herd grouping. */
export function breedSpellingKey(breed: string | undefined): string {
  return (breed || '').trim().toLowerCase();
}

/**
 * Resolves the breed text to store for one animal:
 * - an unchanged record keeps its own stored spelling (`currentBreed`);
 * - otherwise the first herd spelling with the same breed key wins, as on a backup merge;
 * - otherwise the typed text is trimmed and kept as typed;
 * - empty stays empty.
 */
export function resolveHerdBreedSpelling(
  herd: ReadonlyArray<{ breed: string }>,
  breed: string,
  currentBreed = ''
): string {
  const trimmed = (breed || '').trim();
  if (!trimmed) return '';
  const key = breedSpellingKey(trimmed);
  const current = (currentBreed || '').trim();
  if (current && breedSpellingKey(current) === key) return current;
  for (const animal of herd) {
    const existing = (animal.breed || '').trim();
    if (existing && breedSpellingKey(existing) === key) return existing;
  }
  return trimmed;
}

/**
 * Returns the herd spelling the keeper probably meant when the typed breed is a variety of a
 * breed already in the herd (`New Zealand Red` beside `New Zealand`): the longest herd breed key
 * followed by a space at the start of the typed key. Same key and unrelated breeds return null,
 * because the same key already folds on save and a new breed stays a new breed.
 */
export function suggestHerdBreedForTypedVariety(
  herd: ReadonlyArray<{ breed: string }>,
  typedBreed: string
): string | null {
  const key = breedSpellingKey(typedBreed);
  let best = '';
  let bestKey = '';
  for (const animal of herd) {
    const existing = (animal.breed || '').trim();
    const existingKey = breedSpellingKey(existing);
    if (
      existingKey &&
      existingKey.length > bestKey.length &&
      key.startsWith(`${existingKey} `)
    ) {
      best = existing;
      bestKey = existingKey;
    }
  }
  return best || null;
}
