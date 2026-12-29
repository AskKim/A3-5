/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Generates the HTML for a batch print job from the chosen layout, options and selected animals.
 * PART 2 — FOR AI / DEVELOPERS: Batch-print HTML entry point; delegates each layout to `documents.ts`.
 */

import { Animal, WorkspaceSettings, isSameSpecies, resolveSpeciesProfile, resolveSpeciesWeightUnit, SpeciesProfile } from '../models';
import { buildSpeciesHerdMap } from '../pedigreeCalculator';
import { renderHtmlDocument, defaultHtmlMetaTags } from '@engine/render/htmlDocument';
import { escapeSafeHtml as escapeHtml } from '../inputSanitization';

import { BatchPrintLayout } from './layouts';
import { BatchPrintOptions, buildDefaultBatchPrintOptions } from './options';
import {
  buildCageCardsDocument,
  buildStackedPedigreesDocument,
  buildMiniPedigree4UpDocument,
  buildPhotoCards4x6Document,
} from './documents';

/**
 * Generates a single self-contained printable `.HTM` document for a multi-selected batch
 * of animals within one species using the requested layout and print options.
 */
export function generateBatchPrintHtml(params: {
  subjects: readonly Animal[];
  allAnimals: Animal[];
  speciesProfiles: SpeciesProfile[];
  settings: WorkspaceSettings;
  speciesName: string;
  options?: Partial<BatchPrintOptions>;
  photoDataUrlByAnimalId?: Readonly<Record<string, string | undefined>>;
  appBaseUrl?: string;
}): string {
  const {
    subjects,
    allAnimals,
    speciesProfiles,
    settings,
    speciesName,
    photoDataUrlByAnimalId,
    appBaseUrl,
  } = params;
  const resolvedOptions = buildDefaultBatchPrintOptions(settings, params.options);
  const sp = resolveSpeciesProfile(speciesName, speciesProfiles);
  const weightUnit = resolveSpeciesWeightUnit(sp, settings, speciesProfiles);
  const herdById = buildSpeciesHerdMap(allAnimals, sp.name);

  const seen = new Set<string>();
  const scopedSubjects: Animal[] = [];
  for (const animal of subjects) {
    if (!animal || !animal.id || seen.has(animal.id)) continue;
    if (!isSameSpecies(animal.species, sp.name)) continue;
    seen.add(animal.id);
    scopedSubjects.push(animal);
    if (!herdById.has(animal.id)) {
      herdById.set(animal.id, animal);
    }
  }

  if (scopedSubjects.length === 0) {
    return renderHtmlDocument({
      title: `Batch Print - No Animals Selected`,
      styles: `
  :root, html, body { color-scheme: light only; background: #ffffff; color: #111111; font-family: Arial, Helvetica, sans-serif; padding: 24px; }
`,
      body: `
  <p>No ${escapeHtml(sp.name)} animals are selected for batch printing.</p>
`,
      metaTags: defaultHtmlMetaTags(),
    });
  }

  const shared = {
    subjects: scopedSubjects,
    herdById,
    sp,
    settings,
    weightUnit,
    options: resolvedOptions,
    photoDataUrlByAnimalId,
    appBaseUrl,
  };

  switch (resolvedOptions.layout) {
    case 'cage_cards':
    case 'qr_cards':
      return buildCageCardsDocument(shared);
    case 'stacked_pedigrees':
      return buildStackedPedigreesDocument(shared);
    case 'mini_pedigree_4up':
      return buildMiniPedigree4UpDocument(shared);
    case 'photo_cards_4x6':
      return buildPhotoCards4x6Document(shared);
  }
}
