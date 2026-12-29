/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Assembles the PDF objects, fonts and pages for the pedigree chart.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Builds the PDF base objects and concatenates page streams into the document.
 */

import {
  PageSlice,
  PdfRasterImage,
  assemblePdfDocument,
  buildPdfBaseObjects,
  concatUint8Arrays,
  encodeAsciiBytes,
} from './shared';

export function assemblePedigreePdfObjects(params: {
  pageSlices: PageSlice[];
  pageContentStreams: Uint8Array[];
  pageWidth: number;
  pageHeight: number;
  hasLogo: boolean;
  breederLogoJpeg?: PdfRasterImage;
  hasPhoto: boolean;
  subjectPhotoJpeg?: PdfRasterImage;
}): Uint8Array {
  const {
    pageSlices,
    pageContentStreams,
    pageWidth,
    pageHeight,
    hasLogo,
    breederLogoJpeg,
    hasPhoto,
    subjectPhotoJpeg,
  } = params;
  const xObjectEntries: string[] = [];
  let nextObjId = 8;
  const imageObjects: Array<{ id: number; bytes: Uint8Array }> = [];

  const pushJpegXObject = (name: string, img: PdfRasterImage) => {
    const id = nextObjId++;
    xObjectEntries.push(`/${name} ${id} 0 R`);
    const header = encodeAsciiBytes(
      `<< /Type /XObject /Subtype /Image /Width ${Math.round(img.width)} /Height ${Math.round(img.height)} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.bytes.byteLength} >>\nstream\n`
    );
    const footer = encodeAsciiBytes(`\nendstream`);
    imageObjects.push({ id, bytes: concatUint8Arrays([header, img.bytes, footer]) });
  };

  if (hasLogo && breederLogoJpeg) {
    pushJpegXObject('ImLogo', breederLogoJpeg);
  }
  if (hasPhoto && subjectPhotoJpeg) {
    pushJpegXObject('ImPhoto', subjectPhotoJpeg);
  }

  const xObjDict = xObjectEntries.length > 0 ? ` /XObject << ${xObjectEntries.join(' ')} >>` : '';
  const extraPageObjects: Array<{ id: number; bytes: Uint8Array }> = [];
  const kidPageIds: number[] = [3];

  for (let pIdx = 1; pIdx < pageSlices.length; pIdx++) {
    const pageObjId = nextObjId++;
    const contentObjId = nextObjId++;
    kidPageIds.push(pageObjId);

    const streamBytes = pageContentStreams[pIdx];
    extraPageObjects.push({
      id: pageObjId,
      bytes: encodeAsciiBytes(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >>${xObjDict} >> /Contents ${contentObjId} 0 R >>`
      ),
    });
    extraPageObjects.push({
      id: contentObjId,
      bytes: concatUint8Arrays([
        encodeAsciiBytes(`<< /Length ${streamBytes.byteLength} >>\nstream\n`),
        streamBytes,
        encodeAsciiBytes('\nendstream'),
      ]),
    });
  }

  const firstPageBytes = pageContentStreams[0];
  const objects = buildPdfBaseObjects({
    pageWidth,
    pageHeight,
    pageIds: kidPageIds,
    basePageIds: [3],
    contentIds: [7],
    pageStreams: [firstPageBytes],
    fonts: { regular: 4, bold: 5, courier: 6 },
    xObjDict,
    extraObjects: [...imageObjects, ...extraPageObjects],
    streamAfterFonts: true,
  });

  return assemblePdfDocument(objects);

}

