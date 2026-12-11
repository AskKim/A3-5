/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One place that decides how a Grand Champion number is printed, so the Web
 * page preview and the direct PDF cannot show two different strings for the same animal.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * A stored `grandChampionNumber` may already carry its own prefix (`GC-4421`, `GCH-901`,
 * `Grand Champion #901`), and `computeAnimalShowSummary().gcProgress.shortLabel` already begins with
 * `GC #`. Printing both strings verbatim produced `Legs / GC: GC #GC-4421` and `GC: GC-901`. These
 * helpers normalise the stored value and build the honour fields once, so every surface prints one
 * `GC` token per line. `src/domain/showResults.ts` stays untouched: its `shortLabel` is pinned by its
 * own suite, and the generators adapt to it here.
 */

/** A leading `GC`, `GCH` or `Grand Champion` token, but not the start of a longer word. */
const GRAND_CHAMPION_PREFIX = /^(?:grand\s*champion|gch|gc)(?![a-z])/i;
/** The separator a stored value puts between its prefix and the number. */
const PREFIX_SEPARATOR = /^[\s#:.\-\u2013\u2014]+/;
/** A short label that already names a GC number, e.g. `GC #4421`. */
const GC_LABEL_PREFIX = /^gc\s*#/i;

/**
 * The bare Grand Champion number, with every leading `GC` / `GCH` / `Grand Champion` prefix and its
 * separator removed. `'GC #GC-4421'` becomes `'4421'`; an empty value stays `''`.
 */
export function formatGrandChampionNumber(value?: string | null): string {
  let out = (value ?? '').trim();
  for (;;) {
    const next = out.replace(GRAND_CHAMPION_PREFIX, '').replace(PREFIX_SEPARATOR, '');
    if (next === out) return out;
    out = next;
  }
}

export interface ShowHonorParts {
  /** The bare number, prefix removed; `''` when the animal has none. */
  grandChampionNumber: string;
  /** Subject-box field `GC #: 4421`, dropped when `legsField` already names that number. */
  gcField: string;
  /** Ancestor-cell entry `GC: 4421`; `''` when the animal has no number. */
  gcEntry: string;
  /** Subject-box field `Legs / GC: GC #4421`; `''` when there is no label at all. */
  legsField: string;
  /** The normalised short label alone (`GC #4421`), for a generator that prints its own prefix. */
  legsLabel: string;
}

/**
 * Builds the Grand Champion honour fields both generators print. One `GC` token per line: a
 * `shortLabel` of `GC #GC-4421` becomes `GC #4421`, and the separate `GC #` field is dropped when the
 * legs line already names the number.
 */
export function buildShowHonorParts(input: {
  grandChampionNumber?: string | null;
  shortLabel?: string | null;
}): ShowHonorParts {
  const number = formatGrandChampionNumber(input.grandChampionNumber);
  const label = (input.shortLabel ?? '').trim();
  let normalizedLabel = label;
  if (GC_LABEL_PREFIX.test(label)) {
    const labelNumber = number || formatGrandChampionNumber(label.replace(GC_LABEL_PREFIX, ''));
    normalizedLabel = labelNumber ? `GC #${labelNumber}` : 'GC';
  }
  const legsField = normalizedLabel ? `Legs / GC: ${normalizedLabel}` : '';
  const gcField = number && normalizedLabel !== `GC #${number}` ? `GC #: ${number}` : '';
  const gcEntry = number ? `GC: ${number}` : '';
  return { grandChampionNumber: number, gcField, gcEntry, legsField, legsLabel: normalizedLabel };
}
