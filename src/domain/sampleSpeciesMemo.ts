/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The memo text a sample herd writes into a species profile, in one place, so
 * the app can tell that memo apart from a memo the keeper wrote.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared sample-species memo builder (`src/domain/sampleSpeciesMemo.ts`).
 *
 * `buildFullPredefinedSampleSnapshot()` writes this memo into every seeded species profile, and
 * `hasNonTestingWorkspaceData()` must not read that text as the keeper's own data — otherwise a
 * sample-only install looks like real use and never shows the sample strip or the setup prompt.
 * Both sides call this module, so the text has exactly one definition and the two cannot drift.
 * Pure TypeScript, no imports, so `backupStatus` can use it without pulling the sample-data module
 * into every caller.
 */

/** The memo a seeded sample species profile carries. */
export function buildSampleSpeciesMemo(speciesName: string): string {
  return (
    `Sample ${speciesName} notes.\n` +
    `- Feed order: check the bin level before the weekend.\n` +
    `- Breeding: watch the dam on the due list and have the birthing kit ready.\n` +
    `- Show: confirm entries and tattoo legibility the week before the deadline.`
  );
}

/** True when this memo text is the seeded sample memo for that species, not the keeper's own. */
export function isSampleSpeciesMemo(speciesName: string, memoText: string | undefined): boolean {
  const text = (memoText ?? '').trim();
  if (!text) return false;
  return text === buildSampleSpeciesMemo(speciesName).trim();
}
