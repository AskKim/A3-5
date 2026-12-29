/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the genetics summary shown beside a pedigree subject.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Combines genotype text and compact carrier disclosures for the pedigree view.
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
