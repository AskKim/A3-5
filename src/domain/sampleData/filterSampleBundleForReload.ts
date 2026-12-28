/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Makes an example herd safe to load again: drops seeded rows already in the workspace and keeps the keeper's own species memo.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Reload filter for sample bundles: drops seed rows already present and keeps the keeper memo.
 */

import { buildSampleSpeciesMemo, isSameSpecies } from '../models';
import type { WorkspaceSnapshot } from '../models';
import type { SpeciesSeedBundle } from './sampleAncestors';

/**
 * Makes a sample bundle safe to load over a workspace that already holds some of it: every seed
 * row whose id is already present is dropped, so reloading sample data can never overwrite an
 * edited sample animal (or any other edited seed row) through the newer-wins merge. A species
 * memo the keeper wrote is kept; only an empty or still-sample memo takes the sample memo.
 */
export function filterSampleBundleForReload(
  current: WorkspaceSnapshot,
  bundle: SpeciesSeedBundle
): SpeciesSeedBundle {
  const keys = Object.keys(bundle).filter((key) => key !== 'speciesProfile') as (keyof Omit<
    SpeciesSeedBundle,
    'speciesProfile'
  >)[];
  const existingProfile = current.speciesProfiles.find((sp) =>
    isSameSpecies(sp.name, bundle.speciesProfile.name)
  );
  const keeperMemo = (existingProfile?.memoText ?? '').trim();
  const keepMemo =
    keeperMemo !== '' && keeperMemo !== buildSampleSpeciesMemo(bundle.speciesProfile.name).trim();
  return {
    ...bundle,
    ...Object.fromEntries(
      keys.map((key) => {
        const present = new Set((current[key] ?? []).map((row) => row.id));
        return [key, bundle[key].filter((row) => !present.has(row.id))];
      })
    ),
    speciesProfile: keepMemo
      ? {
          ...bundle.speciesProfile,
          memoText: existingProfile?.memoText,
          memoUpdatedAt: existingProfile?.memoUpdatedAt,
        }
      : bundle.speciesProfile,
  } as SpeciesSeedBundle;
}
