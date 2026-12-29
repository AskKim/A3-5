/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turns the generic PDF export code into printable pedigrees and cage cards for this app.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Domain PDF Export Actions (`@app/pedigreePdfActions.ts`).
 *
 * Layer 3 wrapper binding pure PDF byte generators (`src/domain/pdfExporter.ts`)
 * to the content-agnostic raster-to-JPEG & binary download helpers (`src/utils/webPdfActions.ts`).
 */

import {
  BlankPedigreePdfExportParams,
  BreedingCertificatePdfParams,
  buildBlankPedigreePdfBytes,
  buildBreedingCertificatePdfBytes,
  buildPedigreePdfBytes,
  buildPetBirthCertificatePdfBytes,
  PedigreePdfExportParams,
  PetBirthCertificatePdfOptions,
  PetBirthCertificatePdfParams,
} from '../domain/pdfExporter';
import { buildAndDownloadPdfDocument, rasterDataUrlToPdfJpeg } from '@utils/webPdfActions';
import {
  collectCertificatePrintIssues,
  collectPedigreePrintIssues,
  collectPetBirthCertificatePrintIssues,
} from '../domain/pdfExporter';
import { resolveSpeciesProfile } from '../domain/models';
import { requestPdfPrintConfirmation } from './pdfPrintWarningStore';

export async function buildAndDownloadPedigreePdf(
  params: Omit<PedigreePdfExportParams, 'subjectPhotoJpeg' | 'breederLogoJpeg'> & {
    pdfFilename: string;
    primaryPhotoDataUrl?: string;
  }
): Promise<void> {
  // Ask before building: a name in a script Helvetica cannot print must not reach paper as a gap.
  const issues = collectPedigreePrintIssues({
    subject: params.subject,
    allAnimals: params.allAnimals,
    generations: params.generations ?? 3,
    workspaceName: params.settings?.workspaceName,
    breederName: params.settings?.breederName,
  });
  if (!(await requestPdfPrintConfirmation(issues))) return;

  const showLogo = params.printOptions?.showBreederLogo ?? true;
  const rawLogoUrl = showLogo
    ? params.printOptions?.breederLogoDataUrl !== undefined
      ? params.printOptions.breederLogoDataUrl
      : params.settings.breederLogoDataUrl
    : undefined;

  const subjectPhotoJpeg = params.primaryPhotoDataUrl
    ? await rasterDataUrlToPdfJpeg(params.primaryPhotoDataUrl, 420)
    : undefined;
  const breederLogoJpeg = rawLogoUrl
    ? await rasterDataUrlToPdfJpeg(rawLogoUrl, 360)
    : undefined;

  await buildAndDownloadPdfDocument(
    params.pdfFilename,
    {
      subject: params.subject,
      allAnimals: params.allAnimals,
      speciesProfiles: params.speciesProfiles,
      settings: params.settings,
      generations: params.generations,
      printOptions: params.printOptions,
      subjectPhotoJpeg,
      breederLogoJpeg,
    },
    buildPedigreePdfBytes
  );
}

/**
 * Downloads the Breeding Certificate as a real offline PDF, printed from its own fields so the page
 * carries the same two boxes, labels and order the preview shows.
 */
export async function buildAndDownloadCertificatePdf(
  params: BreedingCertificatePdfParams & { pdfFilename: string }
): Promise<void> {
  const issues = collectCertificatePrintIssues({
    breeding: params.breeding,
    sire: params.sire,
    dam: params.dam,
    workspaceName: params.settings?.workspaceName,
    breederName: params.settings?.breederName,
    serviceNotes: params.options?.serviceNotes ?? params.breeding.notes,
  });
  if (!(await requestPdfPrintConfirmation(issues))) return;

  const showLogo = params.options?.showBreederLogo ?? true;
  const rawLogoUrl = showLogo
    ? params.options?.breederLogoDataUrl !== undefined
      ? params.options.breederLogoDataUrl
      : params.settings.breederLogoDataUrl
    : undefined;
  const breederLogoJpeg = rawLogoUrl
    ? await rasterDataUrlToPdfJpeg(rawLogoUrl, 360)
    : undefined;

  await buildAndDownloadPdfDocument(
    params.pdfFilename,
    { ...params, breederLogoJpeg },
    buildBreedingCertificatePdfBytes
  );
}

/**
 * Saves the pet Birth Certificate keepsake as a real offline PDF, printed from the same fields and in
 * the same two nested boxes the preview shows, so the file a keeper keeps matches the page they saw.
 */
export async function buildAndDownloadPetBirthCertificatePdf(
  params: Omit<PetBirthCertificatePdfParams, 'options'> & {
    options?: Omit<PetBirthCertificatePdfOptions, 'portraitJpeg'>;
    primaryPhotoDataUrl?: string;
    pdfFilename: string;
  }
): Promise<void> {
  const { animal } = params;
  const animalById = new Map(params.allAnimals.map((entry) => [entry.id, entry]));
  const issues = collectPetBirthCertificatePrintIssues({
    animal,
    sire: animal.sireId ? animalById.get(animal.sireId) : undefined,
    dam: animal.damId ? animalById.get(animal.damId) : undefined,
    speciesName: resolveSpeciesProfile(animal.species, params.speciesProfiles).name,
    companionFamilyName: params.options?.companionFamilyName || animal.buyerName,
    keepsakeMessage: params.options?.keepsakeMessage,
  });
  if (!(await requestPdfPrintConfirmation(issues))) return;

  const portraitJpeg = params.primaryPhotoDataUrl
    ? await rasterDataUrlToPdfJpeg(params.primaryPhotoDataUrl, 360)
    : undefined;

  await buildAndDownloadPdfDocument(
    params.pdfFilename,
    {
      animal: params.animal,
      allAnimals: params.allAnimals,
      speciesProfiles: params.speciesProfiles,
      settings: params.settings,
      options: { ...params.options, portraitJpeg },
    },
    buildPetBirthCertificatePdfBytes
  );
}

export async function buildAndDownloadBlankPedigreePdf(
  params: Omit<BlankPedigreePdfExportParams, 'breederLogoJpeg'> & {
    pdfFilename: string;
  }
): Promise<void> {
  const includeHeader = params.options?.includeFarmHeader ?? true;
  const showLogo = includeHeader && (params.options?.showBreederLogo ?? true);
  const rawLogoUrl = showLogo
    ? params.options?.breederLogoDataUrl !== undefined
      ? params.options.breederLogoDataUrl
      : params.settings.breederLogoDataUrl
    : undefined;
  const breederLogoJpeg = rawLogoUrl
    ? await rasterDataUrlToPdfJpeg(rawLogoUrl, 360)
    : undefined;

  await buildAndDownloadPdfDocument(
    params.pdfFilename,
    {
      settings: params.settings,
      speciesProfile: params.speciesProfile,
      options: params.options,
      breederLogoJpeg,
    },
    buildBlankPedigreePdfBytes
  );
}

/** Memorial Keepsake print HTML (WO-75), loaded through this lazy action module on Print Keepsake. */
export { buildMemorialKeepsakeDocument } from '../domain/memorialKeepsakeDocument';

