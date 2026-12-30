/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The certificate, pedigree, print and show-summary helpers the herd screen view uses, gathered in one place.
 * PART 2 — FOR AI / DEVELOPERS: Local import-fan-out reducer for `HerdScreenView.tsx`. Re-exports the
 * same domain names unchanged so the screen imports them from here instead of eight separate modules.
 * No logic lives here.
 */

export {
  buildPetBirthCertificateFileName,
  generatePetBirthCertificateHtml,
} from '../../domain/alternativeCertificates';
export {
  buildBreederShowcaseFileName,
  generateBreederShowcaseHtml,
} from '../../domain/breederShowcase';
export {
  buildShareablePedigreeCardFileName,
  generateShareablePedigreeCardHtml,
} from '../../domain/shareablePedigreeCard';
export {
  buildDefaultBreederContactLine,
  generateFormalPedigreeHtml,
  generateThermalCageCardHtml,
} from '../../domain/syncAndExports';
export { resolveBatchPrintAnimals } from '../../domain/batchPrint';
export { buildStockSheetPrintHtml } from '../../domain/stockSheetPrint';
export { computeAnimalShowSummary } from '@askkim/pedigree-shows/showResults';
export { NEW_BODY_CONDITION_SCALE } from '../../domain/bodyConditionScale';
