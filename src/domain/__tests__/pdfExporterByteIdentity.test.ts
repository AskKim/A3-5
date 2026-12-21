/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The three printed documents — a pedigree, a breeding certificate and a printed
 * record sheet — come out byte for byte the same every time, from the same data. This test holds a
 * fingerprint of each one, so a change to the exporter's layout, wording or ordering fails here.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Byte-identity guard for `src/domain/pdfExporter.ts`. The exporter writes a date into two documents
 * (`Generated …` on the pedigree, `Issued …` on the breeding certificate), so the clock is frozen with
 * `vi.setSystemTime` before each build; there are no random ids, because the writer takes no random
 * source. With the clock frozen, these three SHA-256 digests are the whole output, and a split of the
 * file into modules is safe exactly when they do not move.
 *
 * Update a digest only when you mean to change what prints, and say why in the commit.
 */

import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildBlankPedigreePdfBytes,
  buildBreedingCertificatePdfBytes,
  buildHtmlDocumentPdfBytes,
  buildPedigreePdfBytes,
} from '../pdfExporter';
import type { Animal, BreedingRecord } from '../models';
import { makeAnimal, makeSettings, makeSpeciesProfile } from './testFixtures';

/** The date both generated lines print. Frozen so the bytes are the layout, not the clock. */
const FROZEN_NOW = new Date('2026-12-12T12:00:00.000Z');

function fixtureAnimals(): { sire: Animal; dam: Animal; kit: Animal } {
  const sire = makeAnimal('s1', { name: 'Copper King', tattoo: 'CK1', sex: 'Male' });
  const dam = makeAnimal('d1', { name: 'Meadow Clover', tattoo: 'MC2', sex: 'Female' });
  const kit = makeAnimal('k1', {
    name: 'Copper Clover',
    tattoo: 'CC3',
    sex: 'Female',
    birthDateIso: '2026-10-01',
    sireId: sire.id,
    damId: dam.id,
  });
  return { sire, dam, kit };
}

function fixtureBreeding(sire: Animal, dam: Animal): BreedingRecord {
  return {
    id: 'cert-breeding',
    species: 'Rabbit',
    sireId: sire.id,
    damId: dam.id,
    sireName: sire.name,
    damName: dam.name,
    bredDateIso: '2026-09-01',
    expectedDueDateIso: '2026-10-02',
    actualBirthDateIso: '2026-10-01',
    projectedCoiPercent: 0,
    liveCount: 2,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: true,
    status: 'Born',
    notes: '',
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
  };
}

/** The printed record sheet the `.HTM` generators hand to the HTML-to-PDF writer. */
function fixtureRosterHtml(): string {
  return [
    '<html><head><title>Herd Roster</title></head><body>',
    '<h1>Herd Roster</h1>',
    '<table>',
    '<tr><th>Tattoo</th><th>Name</th><th>Sex</th><th>Status</th></tr>',
    '<tr><td>CC3</td><td>Copper Clover</td><td>Female</td><td>Kit</td></tr>',
    '<tr><td>CK1</td><td>Copper King</td><td>Male</td><td>Active</td></tr>',
    '</table>',
    '</body></html>',
  ].join('');
}

function digest(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function bytesToLatin1(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

describe('PDF exporter byte identity', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(FROZEN_NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('prints ID labels on the breeding certificate and blank pedigree form', () => {
    const { sire, dam } = fixtureAnimals();
    const speciesProfiles = [makeSpeciesProfile('Rabbit')];
    const settings = makeSettings();

    const certificate = bytesToLatin1(
      buildBreedingCertificatePdfBytes({
        breeding: fixtureBreeding(sire, dam),
        sire,
        dam,
        speciesProfile: speciesProfiles[0],
        settings,
      })
    );
    expect(certificate).toContain('ID: CK1');
    expect(certificate).toContain('ID: MC2');
    expect(certificate).not.toContain('Tattoo / ID');

    const blank = bytesToLatin1(
      buildBlankPedigreePdfBytes({
        settings,
        speciesProfile: speciesProfiles[0],
        options: { generations: 3 },
      })
    );
    expect(blank).toContain('ID:');
    expect(blank).not.toContain('Tattoo / Ear #');
  });

  it('prints the pedigree, the breeding certificate and the roster to the same bytes', () => {
    const { sire, dam, kit } = fixtureAnimals();
    const speciesProfiles = [makeSpeciesProfile('Rabbit')];
    const settings = makeSettings();

    const pedigree = buildPedigreePdfBytes({
      subject: kit,
      allAnimals: [kit, sire, dam],
      speciesProfiles,
      settings,
      generations: 3,
    });
    const certificate = buildBreedingCertificatePdfBytes({
      breeding: fixtureBreeding(sire, dam),
      sire,
      dam,
      speciesProfile: speciesProfiles[0],
      settings,
    });
    const roster = buildHtmlDocumentPdfBytes({
      htmlContent: fixtureRosterHtml(),
      pageOrientation: 'portrait',
      title: 'Herd Roster',
    });

    const digests = {
      pedigree: digest(pedigree),
      certificate: digest(certificate),
      roster: digest(roster),
    };
    // Captured from the file before it was split; a split that changes any printed byte moves these.
    // The certificate digest moved once on purpose, with PRINT-SHRINK (a long name and a fact value
    // now shrink to fit instead of being cut) and PRINT-FILL (the closing clause and the signature
    // lines now sit on the sheet's bottom band). The pedigree digest then moved with the document
    // depth rule: a three-generation document now prints its stop mark in the header line. On a
    // portrait page that longer line would have run into the generated-date line, so the header
    // gives the date line its own baseline; this landscape fixture still fits on one line.
    // The certificate digest moved again with ONE_THING_TWO_NAMES_2026-12-21: the title is
    // Breeding Certificate (not Official Breeding Certificate) and the due date says Expected Kindling.
    expect(digests).toEqual({
      // Moved on purpose with the B5 ruling: pedigree role labels are lowercase sire and dam.
      // Moved again with the B4 ruling: the printed identifier label is ID, not Tattoo / ID.
      // The breed–variety label fix (dde8b9d4d) also prints `New Zealand — Red`, not `New Zealand Red`.
      pedigree: '82969e17209689e64483c89767071dc63dffc5e21280a6d40fe7e2aba47c73d7',
      certificate: '7b01d5a4b17be70f1b1eaa1e8f65db013ce2f76f135b98651d86d9f4bdb09f78',
      roster: 'e3fe88f7844e016933ea5cbdfc4628c607faa7b7f5471876a90ffd7f9db8128b',
    });
  });
});
