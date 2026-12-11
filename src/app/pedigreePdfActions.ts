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
  buildBlankPedigreePdfBytes,
  buildHtmlDocumentPdfBytes,
  buildPedigreePdfBytes,
  HtmlDocumentPdfOptions,
  PedigreePdfExportParams,
} from '../domain/pdfExporter';
import { buildAndDownloadPdfDocument, rasterDataUrlToPdfJpeg } from '../utils/webPdfActions';

export async function buildAndDownloadPedigreePdf(
  params: Omit<PedigreePdfExportParams, 'subjectPhotoJpeg' | 'breederLogoJpeg'> & {
    pdfFilename: string;
    primaryPhotoDataUrl?: string;
  }
): Promise<void> {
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
 * Downloads any printable HTML document as a real offline PDF (the Breeding Certificate uses this).
 * The domain builder is content-agnostic: HTML text in, PDF bytes out.
 */
export async function buildAndDownloadCertificatePdf(
  params: HtmlDocumentPdfOptions & { pdfFilename: string }
): Promise<void> {
  await buildAndDownloadPdfDocument(params.pdfFilename, params, buildHtmlDocumentPdfBytes);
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
