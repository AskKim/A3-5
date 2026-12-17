/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The app-layer wrappers that bind pure PDF generators to the browser raster and download helpers.
 * Pins the logo precedence (explicit option over settings), the header opt-out for blank pedigrees,
 * the raster target widths and the generator passed through to the download helper.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

const webPdf = vi.hoisted(() => ({
  rasterDataUrlToPdfJpeg: vi.fn(async () => ({ bytes: 'jpeg', width: 1, height: 1 })),
  buildAndDownloadPdfDocument: vi.fn(async () => undefined),
}));

vi.mock('../../utils/webPdfActions', () => webPdf);

const pdfExporter = vi.hoisted(() => ({
  buildPedigreePdfBytes: vi.fn(() => new Uint8Array([1, 2, 3])),
  buildBlankPedigreePdfBytes: vi.fn(() => new Uint8Array([4, 5, 6])),
  buildPetBirthCertificatePdfBytes: vi.fn(() => new Uint8Array([7, 8, 9])),
  buildBreedingCertificatePdfBytes: vi.fn(() => new Uint8Array([10, 11, 12])),
  // The printability scan is asked before every build; an empty answer means "print it" (default).
  collectPedigreePrintIssues: vi.fn((): unknown[] => []),
  collectCertificatePrintIssues: vi.fn((): unknown[] => []),
  collectPetBirthCertificatePrintIssues: vi.fn((): unknown[] => []),
}));

vi.mock('../../domain/pdfExporter', () => pdfExporter);

import {
  buildAndDownloadBlankPedigreePdf,
  buildAndDownloadCertificatePdf,
  buildAndDownloadPedigreePdf,
  buildAndDownloadPetBirthCertificatePdf,
} from '../pedigreePdfActions';
import {
  makeAnimal,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';

const PHOTO = 'data:image/png;base64,AAAA';
const SETTINGS_LOGO = 'data:image/png;base64,BBBB';
const OPTION_LOGO = 'data:image/png;base64,CCCC';

afterEach(() => {
  vi.clearAllMocks();
});

describe('buildAndDownloadPedigreePdf', () => {
  it('rasterises the subject photo and the settings logo before generating the document', async () => {
    const animal = makeAnimal('a-1', { name: 'Willow' });
    await buildAndDownloadPedigreePdf({
      subject: animal,
      allAnimals: [animal],
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      settings: makeSettings({ breederLogoDataUrl: SETTINGS_LOGO }),
      pdfFilename: 'willow.pdf',
      primaryPhotoDataUrl: PHOTO,
    });

    expect(webPdf.rasterDataUrlToPdfJpeg).toHaveBeenNthCalledWith(1, PHOTO, 420);
    expect(webPdf.rasterDataUrlToPdfJpeg).toHaveBeenNthCalledWith(2, SETTINGS_LOGO, 360);
    expect(webPdf.buildAndDownloadPdfDocument).toHaveBeenCalledWith(
      'willow.pdf',
      expect.objectContaining({
        subject: animal,
        subjectPhotoJpeg: { bytes: 'jpeg', width: 1, height: 1 },
        breederLogoJpeg: { bytes: 'jpeg', width: 1, height: 1 },
      }),
      pdfExporter.buildPedigreePdfBytes
    );
  });

  it('does not build a file for a name the font cannot print when nobody answers the warning', async () => {
    pdfExporter.collectPedigreePrintIssues.mockReturnValueOnce([
      { field: 'Subject name', value: 'Иван Петров', characters: ['И'], kind: 'unsupported' },
    ]);
    const subject = makeAnimal('a-unicode', { name: 'Иван Петров' });
    await buildAndDownloadPedigreePdf({
      subject,
      allAnimals: [subject],
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      settings: makeSettings(),
      pdfFilename: 'ivan.pdf',
    });
    // No dialog is mounted in a unit test, so the request answers no and nothing is downloaded.
    expect(webPdf.buildAndDownloadPdfDocument).not.toHaveBeenCalled();
    expect(webPdf.rasterDataUrlToPdfJpeg).not.toHaveBeenCalled();
  });

  it('prefers the explicit print-option logo and skips the subject photo raster', async () => {
    const animal = makeAnimal('a-2');
    await buildAndDownloadPedigreePdf({
      subject: animal,
      allAnimals: [animal],
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      settings: makeSettings({ breederLogoDataUrl: SETTINGS_LOGO }),
      printOptions: { breederLogoDataUrl: OPTION_LOGO },
      pdfFilename: 'logo.pdf',
    });

    expect(webPdf.rasterDataUrlToPdfJpeg).toHaveBeenCalledTimes(1);
    expect(webPdf.rasterDataUrlToPdfJpeg).toHaveBeenCalledWith(OPTION_LOGO, 360);
    expect(webPdf.buildAndDownloadPdfDocument).toHaveBeenCalledWith(
      'logo.pdf',
      expect.objectContaining({
        subjectPhotoJpeg: undefined,
        breederLogoJpeg: { bytes: 'jpeg', width: 1, height: 1 },
      }),
      pdfExporter.buildPedigreePdfBytes
    );
  });

  it('honours an explicit empty print-option logo and a hidden breeder logo', async () => {
    const animal = makeAnimal('a-3');
    const base = {
      subject: animal,
      allAnimals: [animal],
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      settings: makeSettings({ breederLogoDataUrl: SETTINGS_LOGO }),
      pdfFilename: 'no-logo.pdf',
    };

    await buildAndDownloadPedigreePdf({ ...base, printOptions: { breederLogoDataUrl: '' } });
    expect(webPdf.rasterDataUrlToPdfJpeg).not.toHaveBeenCalled();

    await buildAndDownloadPedigreePdf({ ...base, printOptions: { showBreederLogo: false } });
    expect(webPdf.rasterDataUrlToPdfJpeg).not.toHaveBeenCalled();
  });
});

describe('buildAndDownloadBlankPedigreePdf', () => {
  it('rasterises the settings logo and passes the blank generator through', async () => {
    await buildAndDownloadBlankPedigreePdf({
      settings: makeSettings({ breederLogoDataUrl: SETTINGS_LOGO }),
      speciesProfile: makeSpeciesProfile('Rabbit'),
      options: { generations: 4 },
      pdfFilename: 'blank.pdf',
    });

    expect(webPdf.rasterDataUrlToPdfJpeg).toHaveBeenCalledWith(SETTINGS_LOGO, 360);
    expect(webPdf.buildAndDownloadPdfDocument).toHaveBeenCalledWith(
      'blank.pdf',
      expect.objectContaining({
        speciesProfile: expect.objectContaining({ name: 'Rabbit' }),
        breederLogoJpeg: { bytes: 'jpeg', width: 1, height: 1 },
      }),
      pdfExporter.buildBlankPedigreePdfBytes
    );
  });

  it('skips the logo when the farm header is disabled', async () => {
    await buildAndDownloadBlankPedigreePdf({
      settings: makeSettings({ breederLogoDataUrl: SETTINGS_LOGO }),
      options: { includeFarmHeader: false },
      pdfFilename: 'blank-headerless.pdf',
    });

    expect(webPdf.rasterDataUrlToPdfJpeg).not.toHaveBeenCalled();
    expect(webPdf.buildAndDownloadPdfDocument).toHaveBeenCalledWith(
      'blank-headerless.pdf',
      expect.objectContaining({ breederLogoJpeg: undefined }),
      pdfExporter.buildBlankPedigreePdfBytes
    );
  });

  it('honours an explicit print-option logo for the blank certificate', async () => {
    await buildAndDownloadBlankPedigreePdf({
      settings: makeSettings({ breederLogoDataUrl: SETTINGS_LOGO }),
      options: { breederLogoDataUrl: OPTION_LOGO },
      pdfFilename: 'blank-logo.pdf',
    });

    expect(webPdf.rasterDataUrlToPdfJpeg).toHaveBeenCalledWith(OPTION_LOGO, 360);
  });
});

describe('buildAndDownloadCertificatePdf', () => {
  const sire = makeAnimal('cert-sire', { name: 'Clover' });
  const dam = makeAnimal('cert-dam', { name: 'Hazel', sex: 'Female' });
  const breeding = {
    id: 'breeding-1',
    sireId: sire.id,
    damId: dam.id,
    bredDateIso: '2026-01-01',
    notes: 'Noted from the breeding card.',
  } as Parameters<typeof buildAndDownloadCertificatePdf>[0]['breeding'];
  const base = {
    breeding,
    sire,
    dam,
    speciesProfile: makeSpeciesProfile('Rabbit'),
    settings: makeSettings({ breederLogoDataUrl: SETTINGS_LOGO }),
    pdfFilename: 'breeding-certificate.pdf',
  };

  it('scans the option service notes first, then the breeding notes, and writes nothing when refused', async () => {
    pdfExporter.collectCertificatePrintIssues.mockReturnValueOnce([
      { field: 'Notes', value: 'ok', characters: ['x'], kind: 'unsupported' },
    ]);

    await buildAndDownloadCertificatePdf({ ...base, options: { serviceNotes: 'Shown on card.' } });

    expect(pdfExporter.collectCertificatePrintIssues).toHaveBeenCalledWith(
      expect.objectContaining({ serviceNotes: 'Shown on card.' })
    );
    expect(webPdf.buildAndDownloadPdfDocument).not.toHaveBeenCalled();

    pdfExporter.collectCertificatePrintIssues.mockReturnValueOnce([
      { field: 'Notes', value: 'ok', characters: ['x'], kind: 'unsupported' },
    ]);
    await buildAndDownloadCertificatePdf(base);
    expect(pdfExporter.collectCertificatePrintIssues).toHaveBeenLastCalledWith(
      expect.objectContaining({ serviceNotes: 'Noted from the breeding card.' })
    );
    expect(webPdf.buildAndDownloadPdfDocument).not.toHaveBeenCalled();
  });

  it('rasterises the explicit option logo over the settings logo at 360', async () => {
    await buildAndDownloadCertificatePdf({ ...base, options: { breederLogoDataUrl: OPTION_LOGO } });

    expect(webPdf.rasterDataUrlToPdfJpeg).toHaveBeenCalledTimes(1);
    expect(webPdf.rasterDataUrlToPdfJpeg).toHaveBeenCalledWith(OPTION_LOGO, 360);
    expect(webPdf.buildAndDownloadPdfDocument).toHaveBeenCalledWith(
      'breeding-certificate.pdf',
      expect.objectContaining({
        breeding,
        breederLogoJpeg: { bytes: 'jpeg', width: 1, height: 1 },
      }),
      pdfExporter.buildBreedingCertificatePdfBytes
    );
  });

  it('uses the settings logo by default and skips it when the logo is hidden or empty', async () => {
    await buildAndDownloadCertificatePdf(base);
    expect(webPdf.rasterDataUrlToPdfJpeg).toHaveBeenCalledWith(SETTINGS_LOGO, 360);

    vi.mocked(webPdf.rasterDataUrlToPdfJpeg).mockClear();
    await buildAndDownloadCertificatePdf({ ...base, options: { showBreederLogo: false } });
    expect(webPdf.rasterDataUrlToPdfJpeg).not.toHaveBeenCalled();
    expect(webPdf.buildAndDownloadPdfDocument).toHaveBeenLastCalledWith(
      'breeding-certificate.pdf',
      expect.objectContaining({ breederLogoJpeg: undefined }),
      pdfExporter.buildBreedingCertificatePdfBytes
    );

    await buildAndDownloadCertificatePdf({ ...base, options: { breederLogoDataUrl: '' } });
    expect(webPdf.rasterDataUrlToPdfJpeg).not.toHaveBeenCalled();
  });
});

describe('buildAndDownloadPetBirthCertificatePdf', () => {
  const kit = makeAnimal('bc-kit', { name: 'Willow', sireId: 'bc-sire', damId: 'bc-dam' });
  const sire = makeAnimal('bc-sire', { name: 'Clover' });
  const dam = makeAnimal('bc-dam', { name: 'Hazel', sex: 'Female' });
  const base = {
    animal: kit,
    allAnimals: [kit, sire, dam],
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    settings: makeSettings(),
    pdfFilename: 'birth-certificate-willow.pdf',
  };

  it('rasterises the photo and passes the keepsake generator through', async () => {
    await buildAndDownloadPetBirthCertificatePdf({
      ...base,
      options: { companionFamilyName: 'Iwona Nowak', keepsakeMessage: 'Enjoy the years together.' },
      primaryPhotoDataUrl: PHOTO,
    });

    expect(webPdf.rasterDataUrlToPdfJpeg).toHaveBeenCalledWith(PHOTO, 360);
    expect(webPdf.buildAndDownloadPdfDocument).toHaveBeenCalledWith(
      'birth-certificate-willow.pdf',
      expect.objectContaining({
        animal: kit,
        options: expect.objectContaining({
          companionFamilyName: 'Iwona Nowak',
          portraitJpeg: { bytes: 'jpeg', width: 1, height: 1 },
        }),
      }),
      pdfExporter.buildPetBirthCertificatePdfBytes
    );
  });

  it('writes no file when a character cannot print and nobody answers', async () => {
    pdfExporter.collectPetBirthCertificatePrintIssues.mockReturnValueOnce([
      { field: 'Companion name', value: 'Иван', characters: ['И'], kind: 'unsupported' },
    ]);

    await buildAndDownloadPetBirthCertificatePdf({ ...base, primaryPhotoDataUrl: PHOTO });

    expect(webPdf.rasterDataUrlToPdfJpeg).not.toHaveBeenCalled();
    expect(webPdf.buildAndDownloadPdfDocument).not.toHaveBeenCalled();
  });

  it('sends no parents when the animal has neither id and uses the buyer name as companion', async () => {
    const orphan = makeAnimal('bc-orphan', { name: 'Pip', buyerName: 'Ada Lane' });

    await buildAndDownloadPetBirthCertificatePdf({
      ...base,
      animal: orphan,
      allAnimals: [orphan, ...base.allAnimals],
    });

    expect(pdfExporter.collectPetBirthCertificatePrintIssues).toHaveBeenCalledWith(
      expect.objectContaining({
        sire: undefined,
        dam: undefined,
        companionFamilyName: 'Ada Lane',
      })
    );
    expect(webPdf.rasterDataUrlToPdfJpeg).not.toHaveBeenCalled();
    expect(webPdf.buildAndDownloadPdfDocument).toHaveBeenCalledWith(
      'birth-certificate-willow.pdf',
      expect.objectContaining({
        options: expect.objectContaining({ portraitJpeg: undefined }),
      }),
      pdfExporter.buildPetBirthCertificatePdfBytes
    );
  });
});
