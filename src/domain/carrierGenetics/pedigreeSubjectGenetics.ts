/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Animal } from '../models';
import { formatGenotypeArray } from '../geneticsEngine';
import { formatCompactCarrierDisclosure } from './carrierDisclosures';

export function buildPedigreeSubjectGenetics(
  subject: Animal,
  herdById: Map<string, Animal>,
  showGenotypes: boolean
): { genotype: string; carriers: string } {
  return {
    genotype: showGenotypes ? subject.genotypeRaw || formatGenotypeArray(subject.genotype) : '',
    carriers: formatCompactCarrierDisclosure(subject, {
      herdById,
      includeLineage: true,
      includeCleared: true,
    }),
  };
}
