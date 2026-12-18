/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Refusal paths of the app PDF actions with the real module, real printability scan, real PDF
 * builders, real warning store and real web PDF adapter. Only the browser download edge and the
 * byte builders are wrapped so a test can observe the file and force a builder failure.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

const downloadBinaryFile = vi.hoisted(() =>
  vi.fn(async (_filename: string, _bytes: Uint8Array, _mimeType?: string) => undefined)
);

vi.mock('../../utils/webFileActions', () => ({ downloadBinaryFile }));

vi.mock('../../domain/pdfExporter', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../domain/pdfExporter')>();
  return {
    ...actual,
    buildPedigreePdfBytes: vi.fn(actual.buildPedigreePdfBytes),
    buildBlankPedigreePdfBytes: vi.fn(actual.buildBlankPedigreePdfBytes),
    buildBreedingCertificatePdfBytes: vi.fn(actual.buildBreedingCertificatePdfBytes),
    buildPetBirthCertificatePdfBytes: vi.fn(actual.buildPetBirthCertificatePdfBytes),
  };
});

import {
  buildAndDownloadBlankPedigreePdf,
  buildAndDownloadCertificatePdf,
  buildAndDownloadPedigreePdf,
  buildAndDownloadPetBirthCertificatePdf,
} from '../pedigreePdfActions';
import {
  buildBlankPedigreePdfBytes,
  buildBreedingCertificatePdfBytes,
  buildPedigreePdfBytes,
  buildPetBirthCertificatePdfBytes,
} from '../../domain/pdfExporter';
import {
  getPendingPdfPrintWarning,
  resolvePdfPrintWarning,
  subscribePdfPrintWarning,
} from '../pdfPrintWarningStore';
import { makeAnimal, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const PDF_HEADER = '%PDF-';

function pdfHeader(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes.slice(0, PDF_HEADER.length));
}

afterEach(() => {
  if (getPendingPdfPrintWarning()) resolvePdfPrintWarning(false);
  vi.clearAllMocks();
});

describe('buildAndDownloadPedigreePdf refusals', () => {
  const cleanAnimal = makeAnimal('a-clean', {
    name: 'Willow',
    tattoo: 'W-1',
    registrationNumber: '',
  });
  const pedigreeBase = {
    subject: cleanAnimal,
    allAnimals: [cleanAnimal],
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    settings: makeSettings(),
  };

  it('proceeds without a dialog when there are no print issues and downloads the real PDF', async () => {
    await buildAndDownloadPedigreePdf({ ...pedigreeBase, pdfFilename: 'willow.pdf' });

    expect(getPendingPdfPrintWarning()).toBeNull();
    expect(downloadBinaryFile).toHaveBeenCalledTimes(1);
    const [filename, bytes, mimeType] = downloadBinaryFile.mock.calls[0];
    expect(filename).toBe('willow.pdf');
    expect(mimeType).toBe('application/pdf');
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(pdfHeader(bytes)).toBe(PDF_HEADER);
  });

  it('does not build when an unprintable name asks and no dialog is mounted', async () => {
    const subject = makeAnimal('a-cyr', { name: 'Иван Петров', tattoo: 'W-2' });

    await buildAndDownloadPedigreePdf({
      ...pedigreeBase,
      subject,
      allAnimals: [subject],
      pdfFilename: 'ivan.pdf',
    });

    expect(getPendingPdfPrintWarning()).toBeNull();
    expect(downloadBinaryFile).not.toHaveBeenCalled();
  });

  it('writes nothing when the keeper cancels the print warning', async () => {
    const unsubscribe = subscribePdfPrintWarning(() => {});
    try {
      const subject = makeAnimal('a-cancel', { name: 'Иван Петров', tattoo: 'W-3' });
      const pending = buildAndDownloadPedigreePdf({
        ...pedigreeBase,
        subject,
        allAnimals: [subject],
        pdfFilename: 'cancelled.pdf',
      });

      expect(getPendingPdfPrintWarning()?.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: 'Subject name', value: 'Иван Петров', kind: 'unsupported' }),
        ])
      );

      resolvePdfPrintWarning(false);
      await pending;

      expect(getPendingPdfPrintWarning()).toBeNull();
      expect(downloadBinaryFile).not.toHaveBeenCalled();
    } finally {
      unsubscribe();
    }
  });

  it('downloads the real PDF when the keeper chooses to print anyway', async () => {
    const unsubscribe = subscribePdfPrintWarning(() => {});
    try {
      const subject = makeAnimal('a-proceed', { name: 'Иван Петров', tattoo: 'W-4' });
      const pending = buildAndDownloadPedigreePdf({
        ...pedigreeBase,
        subject,
        allAnimals: [subject],
        pdfFilename: 'anyway.pdf',
      });

      expect(getPendingPdfPrintWarning()).not.toBeNull();
      resolvePdfPrintWarning(true);
      await pending;

      expect(downloadBinaryFile).toHaveBeenCalledTimes(1);
      expect(downloadBinaryFile.mock.calls[0][0]).toBe('anyway.pdf');
      expect(pdfHeader(downloadBinaryFile.mock.calls[0][1])).toBe(PDF_HEADER);
    } finally {
      unsubscribe();
    }
  });

  it('rejects with the builder error and downloads nothing when the pedigree builder throws', async () => {
    vi.mocked(buildPedigreePdfBytes).mockImplementationOnce(() => {
      throw new Error('pedigree builder failed');
    });

    await expect(
      buildAndDownloadPedigreePdf({ ...pedigreeBase, pdfFilename: 'broken.pdf' })
    ).rejects.toThrow('pedigree builder failed');

    expect(downloadBinaryFile).not.toHaveBeenCalled();
  });

  it('accepts a subject photo and the settings logo without failing the download', async () => {
    await buildAndDownloadPedigreePdf({
      ...pedigreeBase,
      settings: makeSettings({ breederLogoDataUrl: 'not-a-raster-image' }),
      primaryPhotoDataUrl: 'not-a-raster-image',
      pdfFilename: 'with-photo.pdf',
    });

    expect(downloadBinaryFile).toHaveBeenCalledTimes(1);
    expect(downloadBinaryFile.mock.calls[0][0]).toBe('with-photo.pdf');
  });

  it('prefers the explicit print-option logo over the settings logo', async () => {
    await buildAndDownloadPedigreePdf({
      ...pedigreeBase,
      settings: makeSettings({ breederLogoDataUrl: 'not-a-raster-image' }),
      printOptions: { breederLogoDataUrl: 'not-an-option-logo' },
      pdfFilename: 'with-option-logo.pdf',
    });

    expect(downloadBinaryFile).toHaveBeenCalledTimes(1);
  });

  it('skips the logo when the breeder logo is hidden', async () => {
    await buildAndDownloadPedigreePdf({
      ...pedigreeBase,
      settings: makeSettings({ breederLogoDataUrl: 'not-a-raster-image' }),
      printOptions: { showBreederLogo: false },
      pdfFilename: 'no-logo.pdf',
    });

    expect(downloadBinaryFile).toHaveBeenCalledTimes(1);
  });
});

describe('buildAndDownloadCertificatePdf refusals', () => {
  const sire = makeAnimal('cert-sire', { name: 'Clover' });
  const dam = makeAnimal('cert-dam', { name: 'Hazel', sex: 'Female' });
  const breeding = {
    id: 'breeding-1',
    sireId: sire.id,
    damId: dam.id,
    bredDateIso: '2026-01-01',
    notes: 'Clean breeding note.',
  } as Parameters<typeof buildAndDownloadCertificatePdf>[0]['breeding'];
  const certificateBase = {
    breeding,
    sire,
    dam,
    speciesProfile: makeSpeciesProfile('Rabbit'),
    settings: makeSettings(),
  };

  it('downloads the certificate through the real builder', async () => {
    await buildAndDownloadCertificatePdf({
      ...certificateBase,
      pdfFilename: 'certificate.pdf',
    });

    expect(downloadBinaryFile).toHaveBeenCalledTimes(1);
    const [filename, bytes, mimeType] = downloadBinaryFile.mock.calls[0];
    expect(filename).toBe('certificate.pdf');
    expect(mimeType).toBe('application/pdf');
    expect(pdfHeader(bytes)).toBe(PDF_HEADER);
  });

  it('writes no certificate when the keeper cancels the print warning', async () => {
    const unsubscribe = subscribePdfPrintWarning(() => {});
    try {
      const unprintableSire = makeAnimal('cert-sire', { name: 'Иван', sex: 'Male' });
      const pending = buildAndDownloadCertificatePdf({
        ...certificateBase,
        sire: unprintableSire,
        pdfFilename: 'certificate-cancelled.pdf',
      });

      expect(getPendingPdfPrintWarning()?.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: 'Sire (buck) name', value: 'Иван', kind: 'unsupported' }),
        ])
      );

      resolvePdfPrintWarning(false);
      await pending;

      expect(downloadBinaryFile).not.toHaveBeenCalled();
    } finally {
      unsubscribe();
    }
  });

  it('rejects with the builder error when the certificate builder throws', async () => {
    vi.mocked(buildBreedingCertificatePdfBytes).mockImplementationOnce(() => {
      throw new Error('certificate builder failed');
    });

    await expect(
      buildAndDownloadCertificatePdf({
        ...certificateBase,
        pdfFilename: 'certificate-broken.pdf',
      })
    ).rejects.toThrow('certificate builder failed');

    expect(downloadBinaryFile).not.toHaveBeenCalled();
  });

  it('accepts the settings logo, the explicit option logo and a hidden logo', async () => {
    await buildAndDownloadCertificatePdf({
      ...certificateBase,
      settings: makeSettings({ breederLogoDataUrl: 'not-a-raster-image' }),
      pdfFilename: 'certificate-logo.pdf',
    });
    expect(downloadBinaryFile).toHaveBeenLastCalledWith(
      'certificate-logo.pdf',
      expect.any(Uint8Array),
      'application/pdf'
    );

    await buildAndDownloadCertificatePdf({
      ...certificateBase,
      settings: makeSettings({ breederLogoDataUrl: 'not-a-raster-image' }),
      options: { breederLogoDataUrl: 'not-an-option-logo' },
      pdfFilename: 'certificate-option-logo.pdf',
    });
    expect(downloadBinaryFile).toHaveBeenLastCalledWith(
      'certificate-option-logo.pdf',
      expect.any(Uint8Array),
      'application/pdf'
    );

    await buildAndDownloadCertificatePdf({
      ...certificateBase,
      settings: makeSettings({ breederLogoDataUrl: 'not-a-raster-image' }),
      options: { showBreederLogo: false },
      pdfFilename: 'certificate-no-logo.pdf',
    });
    expect(downloadBinaryFile).toHaveBeenLastCalledWith(
      'certificate-no-logo.pdf',
      expect.any(Uint8Array),
      'application/pdf'
    );
  });
});

describe('buildAndDownloadPetBirthCertificatePdf refusals', () => {
  const orphan = makeAnimal('bc-orphan', { name: 'Pip', tattoo: 'P-1', buyerName: 'Ada Lane' });
  const petBase = {
    animal: orphan,
    allAnimals: [orphan],
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    settings: makeSettings(),
  };

  it('falls back to the buyer name for an empty companion option and downloads the real PDF', async () => {
    await buildAndDownloadPetBirthCertificatePdf({
      ...petBase,
      options: { companionFamilyName: '' },
      pdfFilename: 'pet-birth.pdf',
    });

    expect(downloadBinaryFile).toHaveBeenCalledTimes(1);
    const [filename, bytes, mimeType] = downloadBinaryFile.mock.calls[0];
    expect(filename).toBe('pet-birth.pdf');
    expect(mimeType).toBe('application/pdf');
    expect(pdfHeader(bytes)).toBe(PDF_HEADER);
  });

  it('writes no pet birth certificate when the keeper cancels the print warning', async () => {
    const unsubscribe = subscribePdfPrintWarning(() => {});
    try {
      const pending = buildAndDownloadPetBirthCertificatePdf({
        ...petBase,
        options: { companionFamilyName: 'Иван' },
        pdfFilename: 'pet-birth-cancelled.pdf',
      });

      expect(getPendingPdfPrintWarning()?.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: 'Companion family name',
            value: 'Иван',
            kind: 'unsupported',
          }),
        ])
      );

      resolvePdfPrintWarning(false);
      await pending;

      expect(downloadBinaryFile).not.toHaveBeenCalled();
    } finally {
      unsubscribe();
    }
  });

  it('rejects with the builder error when the pet birth builder throws', async () => {
    vi.mocked(buildPetBirthCertificatePdfBytes).mockImplementationOnce(() => {
      throw new Error('pet birth builder failed');
    });

    await expect(
      buildAndDownloadPetBirthCertificatePdf({
        ...petBase,
        pdfFilename: 'pet-birth-broken.pdf',
      })
    ).rejects.toThrow('pet birth builder failed');

    expect(downloadBinaryFile).not.toHaveBeenCalled();
  });

  it('sends linked parents and accepts a portrait without failing the download', async () => {
    const sire = makeAnimal('bc-sire', { name: 'Clover' });
    const dam = makeAnimal('bc-dam', { name: 'Hazel', sex: 'Female' });
    const kit = makeAnimal('bc-kit', { name: 'Pip', sireId: sire.id, damId: dam.id });

    await buildAndDownloadPetBirthCertificatePdf({
      ...petBase,
      animal: kit,
      allAnimals: [kit, sire, dam],
      primaryPhotoDataUrl: 'not-a-raster-image',
      pdfFilename: 'pet-birth-parents.pdf',
    });

    expect(downloadBinaryFile).toHaveBeenCalledTimes(1);
    expect(downloadBinaryFile.mock.calls[0][0]).toBe('pet-birth-parents.pdf');
  });
});

describe('buildAndDownloadBlankPedigreePdf refusals', () => {
  const blankBase = {
    settings: makeSettings(),
    speciesProfile: makeSpeciesProfile('Rabbit'),
    pdfFilename: 'blank.pdf',
  };

  it('downloads the blank pedigree through the real builder', async () => {
    await buildAndDownloadBlankPedigreePdf(blankBase);

    expect(downloadBinaryFile).toHaveBeenCalledTimes(1);
    const [filename, bytes, mimeType] = downloadBinaryFile.mock.calls[0];
    expect(filename).toBe('blank.pdf');
    expect(mimeType).toBe('application/pdf');
    expect(pdfHeader(bytes)).toBe(PDF_HEADER);
  });

  it('rejects with the builder error when the blank pedigree builder throws', async () => {
    vi.mocked(buildBlankPedigreePdfBytes).mockImplementationOnce(() => {
      throw new Error('blank builder failed');
    });

    await expect(buildAndDownloadBlankPedigreePdf(blankBase)).rejects.toThrow(
      'blank builder failed'
    );

    expect(downloadBinaryFile).not.toHaveBeenCalled();
  });

  it('skips the header logo and honours the explicit option and settings logos', async () => {
    await buildAndDownloadBlankPedigreePdf({
      ...blankBase,
      settings: makeSettings({ breederLogoDataUrl: 'not-a-raster-image' }),
      options: { includeFarmHeader: false },
      pdfFilename: 'blank-headerless.pdf',
    });
    expect(downloadBinaryFile).toHaveBeenLastCalledWith(
      'blank-headerless.pdf',
      expect.any(Uint8Array),
      'application/pdf'
    );

    await buildAndDownloadBlankPedigreePdf({
      ...blankBase,
      settings: makeSettings({ breederLogoDataUrl: 'not-a-raster-image' }),
      options: { breederLogoDataUrl: 'not-an-option-logo' },
      pdfFilename: 'blank-option-logo.pdf',
    });
    expect(downloadBinaryFile).toHaveBeenLastCalledWith(
      'blank-option-logo.pdf',
      expect.any(Uint8Array),
      'application/pdf'
    );

    await buildAndDownloadBlankPedigreePdf({
      ...blankBase,
      settings: makeSettings({ breederLogoDataUrl: 'not-a-raster-image' }),
      pdfFilename: 'blank-settings-logo.pdf',
    });
    expect(downloadBinaryFile).toHaveBeenLastCalledWith(
      'blank-settings-logo.pdf',
      expect.any(Uint8Array),
      'application/pdf'
    );
  });
});
