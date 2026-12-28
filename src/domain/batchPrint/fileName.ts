/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { todayDateIso } from '../models';
import { slugifySegment } from '../inputSanitization';

import { BatchPrintLayout } from './layouts';

export function buildBatchPrintFileName(
  workspaceName: string | undefined,
  speciesName: string,
  layout: BatchPrintLayout,
  animalCount: number,
  dateSlug?: string
): string {
  const trimmed = (workspaceName || '').trim();
  const isDefault = !trimmed || trimmed.toLowerCase() === 'my workspace';
  const prefix = isDefault ? 'pedigree' : slugifySegment(trimmed, 'pedigree');
  const spSlug = slugifySegment(speciesName, 'species');
  const layoutSlug =
    layout === 'cage_cards'
      ? 'cage-cards'
      : layout === 'qr_cards'
      ? 'qr-cards'
      : layout === 'mini_pedigree_4up'
      ? 'mini-pedigrees-4up'
      : layout === 'photo_cards_4x6'
      ? 'photo-cards-4x6'
      : 'stacked-pedigrees';
  const stamp = dateSlug || todayDateIso();
  const count = Math.max(0, Math.floor(animalCount));
  return `${prefix}-${spSlug}-${layoutSlug}-${count}-${stamp}.htm`;
}
