/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import type { Animal } from '../models';
import {
  buildAnimalTransferPacket,
  buildEmergencyHerdSummaryRows,
  buildTransferPacketFileName,
  buildTransferPacketImportPreview,
  isValidTransferPhotoDataUrl,
  MAX_TRANSFER_PACKET_BYTES,
  planTransferPacketImport,
  TRANSFER_PACKET_FORMAT,
  TRANSFER_PACKET_VERSION,
  validateTransferPacket,
} from '../transferPacket';

// Minimal valid 1x1 PNG header + body bytes for MIME magic-byte verification tests.
const VALID_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

function makeAnimal(overrides: Partial<Animal> & { id: string; name: string }): Animal {
  return {
    tattoo: '',
    species: 'Rabbit',
    breed: 'Holland Lop',
    variety: 'Broken Tort',
    sex: 'Female',
    status: 'Active',
    birthDateIso: '2025-05-10',
    weightGrams: 1650,
    genotype: [],
    genotypeRaw: '',
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    cageLocation: 'A-1',
    breederName: 'Clover Creek',
    ownerName: 'Private Owner',
    buyerName: 'Secret Buyer',
    salePriceCents: 25000,
    purchaseCostCents: 15000,
    askingPriceCents: 30000,
    saleNotes: 'DO NOT EXPORT SALE NOTE',
    sireId: '',
    damId: '',
    notes: 'DO NOT EXPORT PRIVATE NOTE',
    createdAt: '2025-05-10T12:00:00.000Z',
    updatedAt: '2025-05-10T12:00:00.000Z',
    ...overrides,
  };
}

function makeLinebredHerd(): Animal[] {
  // Common grandsire shared on both sire and dam lines to test deduplication.
  const sharedGs = makeAnimal({ id: 'gs', name: 'Founder Buck', tattoo: 'FB1', sex: 'Male' });
  const gd1 = makeAnimal({ id: 'gd1', name: 'Matriarch A', tattoo: 'MA1', sex: 'Female' });
  const gd2 = makeAnimal({ id: 'gd2', name: 'Matriarch B', tattoo: 'MB1', sex: 'Female' });
  const sire = makeAnimal({
    id: 's1',
    name: 'Sire One',
    tattoo: 'S1',
    sex: 'Male',
    sireId: 'gs',
    damId: 'gd1',
  });
  const dam = makeAnimal({
    id: 'd1',
    name: 'Dam One',
    tattoo: 'D1',
    sex: 'Female',
    sireId: 'gs',
    damId: 'gd2',
  });
  const subject = makeAnimal({
    id: 'sub',
    name: 'Show Star',
    tattoo: 'SS26-01',
    sex: 'Female',
    sireId: 's1',
    damId: 'd1',
    registrationNumber: 'REG-123',
    grandChampionNumber: 'GC-45',
    legsCount: 3,
    genotypeRaw: 'aa B_ C_ D_ ee',
  });
  const unrelated = makeAnimal({
    id: 'other',
    name: 'Unrelated Herd Mate',
    tattoo: 'ZZ9',
    sex: 'Male',
  });
  return [sharedGs, gd1, gd2, sire, dam, subject, unrelated];
}

describe('transferPacket (WO-10)', () => {
  it('builds a valid 3/4-gen packet, dedupes linebred ancestors, and excludes every private field', () => {
    const animals = makeLinebredHerd();
    const packet = buildAnimalTransferPacket({ animals, animalPhotos: [] }, 'sub', {
      maxGenerations: 4,
      includePhoto: true,
      subjectPhotoDataUrl: VALID_PNG_DATA_URL,
      nowIso: '2026-06-01T12:00:00.000Z',
    });

    expect(packet.format).toBe(TRANSFER_PACKET_FORMAT);
    expect(packet.version).toBe(TRANSFER_PACKET_VERSION);
    expect(packet.maxGenerations).toBe(4);
    expect(packet.nodes).toHaveLength(6); // sub + sire + dam + sharedGs (once!) + gd1 + gd2
    expect(packet.nodes.map((n) => n.name)).not.toContain('Unrelated Herd Mate');
    expect(packet.nodes[0].photoDataUrl).toBe(VALID_PNG_DATA_URL);
    expect(packet.nodes.slice(1).every((n) => n.photoDataUrl === undefined)).toBe(true);

    // Enumerated zero-private-field privacy check.
    const serialized = JSON.stringify(packet);
    const forbiddenFields = [
      'buyerName',
      'salePriceCents',
      'purchaseCostCents',
      'askingPriceCents',
      'saleNotes',
      'ownerName',
      'notes',
      'cageLocation',
      'Secret Buyer',
      'DO NOT EXPORT SALE NOTE',
      'DO NOT EXPORT PRIVATE NOTE',
      'Private Owner',
    ];
    for (const token of forbiddenFields) {
      expect(serialized).not.toContain(token);
    }

    const validated = validateTransferPacket(serialized);
    expect(validated.ok).toBe(true);
    expect(buildTransferPacketFileName('Show Star', 'SS26-01')).toBe(
      'show-star-ss26-01.pedigree-transfer.json'
    );
  });

  it('never fabricates homozygosity when genotype is absent', () => {
    const animals = [makeAnimal({ id: 'a1', name: 'Plain Bunny', genotypeRaw: '' })];
    const packet = buildAnimalTransferPacket({ animals, animalPhotos: [] }, 'a1', {
      maxGenerations: 3,
    });
    expect(packet.nodes[0].genotypeText).toBeUndefined();
  });

  it('rejects hostile inputs: version, size, spoofed MIME, __proto__, and ancestor cycles', () => {
    const valid = buildAnimalTransferPacket(
      { animals: makeLinebredHerd(), animalPhotos: [] },
      'sub',
      { maxGenerations: 3, nowIso: '2026-06-01T12:00:00.000Z' }
    );

    // Newer version
    expect(validateTransferPacket({ ...valid, version: 99 }).ok).toBe(false);

    // Oversized (> 2 MB)
    const oversized = JSON.stringify({ ...valid, pad: 'x'.repeat(MAX_TRANSFER_PACKET_BYTES + 10) });
    expect(validateTransferPacket(oversized).ok).toBe(false);

    // Spoofed photo MIME (SVG disguised as PNG)
    const svgBase64 = 'PHN2Zy8+AAAAAAAAAAAA';
    const spoofed = {
      ...valid,
      nodes: [{ ...valid.nodes[0], photoDataUrl: `data:image/png;base64,${svgBase64}` }, ...valid.nodes.slice(1)],
    };
    expect(validateTransferPacket(spoofed).ok).toBe(false);

    // Photo on non-subject node
    const ancestorPhoto = {
      ...valid,
      nodes: [valid.nodes[0], { ...valid.nodes[1], photoDataUrl: VALID_PNG_DATA_URL }, ...valid.nodes.slice(2)],
    };
    expect(validateTransferPacket(ancestorPhoto).ok).toBe(false);

    // Prototype pollution key in raw JSON
    const pollutedJson = JSON.stringify(valid).replace(
      '"format":',
      '"__proto__":{"polluted":true},"format":'
    );
    expect(validateTransferPacket(pollutedJson).ok).toBe(false);

    // Ancestor cycle (p1 -> p2 -> p1)
    const cyclic = {
      ...valid,
      nodes: [
        { packetLocalId: 'p1', name: 'A', species: 'Rabbit', sireLocalId: 'p2' },
        { packetLocalId: 'p2', name: 'B', species: 'Rabbit', sireLocalId: 'p1' },
      ],
    };
    const cycleRes = validateTransferPacket(cyclic);
    expect(cycleRes.ok).toBe(false);
    if (!cycleRes.ok) {
      expect(cycleRes.error).toMatch(/loop/i);
    }
  });

  it('refuses species mismatch, remaps IDs, clamps future dates, and flags duplicates/sample ancestors', () => {
    const packet = buildAnimalTransferPacket(
      { animals: makeLinebredHerd(), animalPhotos: [] },
      'sub',
      { maxGenerations: 3, nowIso: '2099-01-01T00:00:00.000Z' }
    );

    const mismatch = planTransferPacketImport(packet, 'Goat', []);
    expect(mismatch.ok).toBe(false);

    const existing = [
      makeAnimal({ id: 'seed-sample-1', name: 'Founder Buck', tattoo: 'FB1' }),
    ];
    let counter = 0;
    const plan = planTransferPacketImport(packet, 'Rabbit', existing, {
      nowMs: Date.parse('2026-12-01T00:00:00.000Z'),
      generateId: () => `new_${++counter}`,
    });
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;

    expect(plan.timestampClamped).toBe(true);
    expect(plan.exportedAt).toBe('2026-12-01T00:00:00.000Z');
    expect(plan.subjectAnimalId).toBe('new_1');
    expect(plan.duplicateMatches).toHaveLength(1);
    expect(plan.duplicateMatches[0].isSampleMatch).toBe(true);
    expect(plan.sampleAncestorWarnings).toHaveLength(1);

    const preview = buildTransferPacketImportPreview(packet, plan, 'show-star.pedigree-transfer.json');
    expect(preview.animals).toHaveLength(6);
    expect(preview.parentLinksResolved).toBeGreaterThan(0);
  });

  it('builds concise emergency printable herd summary rows', () => {
    const rows = buildEmergencyHerdSummaryRows(makeLinebredHerd(), 'Rabbit');
    expect(rows.length).toBe(7);
    const star = rows.find((r) => r.id === 'sub');
    expect(star?.sireLabel).toBe('Sire One (S1)');
    expect(star?.damLabel).toBe('Dam One (D1)');
  });

  it('accepts real JPEG, PNG and WebP bytes and rejects bad or spoofed photo data', () => {
    const b64 = (bytes: number[]) => Buffer.from(bytes).toString('base64');
    const jpeg = `data:image/jpeg;base64,${b64([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])}`;
    const webp = `data:image/webp;base64,${b64([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])}`;
    expect(isValidTransferPhotoDataUrl(VALID_PNG_DATA_URL)).toBe(true);
    expect(isValidTransferPhotoDataUrl(jpeg)).toBe(true);
    expect(isValidTransferPhotoDataUrl(webp)).toBe(true);
    expect(isValidTransferPhotoDataUrl('not-a-data-url')).toBe(false);
    expect(isValidTransferPhotoDataUrl('data:image/gif;base64,AAAA')).toBe(false);
    expect(isValidTransferPhotoDataUrl('data:image/png;base64,@@@')).toBe(false);
    expect(isValidTransferPhotoDataUrl('data:image/png;base64,AAAA')).toBe(false);
    expect(
      isValidTransferPhotoDataUrl(
        `data:image/jpeg;base64,${b64([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])}`
      )
    ).toBe(false);
    expect(
      isValidTransferPhotoDataUrl(
        `data:image/webp;base64,${b64([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0, 0, 0, 0])}`
      )
    ).toBe(false);
  });

  it('returns plain errors for every malformed packet field', () => {
    const valid = buildAnimalTransferPacket(
      { animals: makeLinebredHerd(), animalPhotos: [] },
      'sub',
      { maxGenerations: 3, nowIso: '2026-06-01T12:00:00.000Z' }
    );
    const err = (raw: unknown): string => {
      const res = validateTransferPacket(raw);
      expect(res.ok).toBe(false);
      return res.ok ? '' : res.error;
    };
    expect(err('{not json')).toMatch(/not valid JSON/);
    expect(err('[]')).toMatch(/must be a JSON object/);
    expect(err(null)).toMatch(/must be a JSON object/);
    expect(err({ ...valid, format: 'other' })).toMatch(/not a Free Pedigree transfer packet/);
    expect(err({ ...valid, version: 0 })).toBe('This transfer packet version is not supported.');
    expect(err({ ...valid, version: 99 })).toMatch(/newer version/);
    expect(err({ ...valid, maxGenerations: 5 })).toMatch(/must be 3 or 4/);
    expect(err({ ...valid, species: '  ' })).toMatch(/missing its species/);
    expect(err({ ...valid, exportedAt: 'bad' })).toMatch(/invalid export date/);
    expect(err({ ...valid, subjectLocalId: ' ' })).toMatch(/missing the subject animal ID/);
    expect(err({ ...valid, nodes: [] })).toMatch(/does not contain any animal records/);
    expect(
      err({
        ...valid,
        nodes: Array.from({ length: 16 }, (_, i) => ({
          packetLocalId: `p${i + 1}`,
          name: `A${i}`,
          species: 'Rabbit',
        })),
      })
    ).toMatch(/too many animals/);
    expect(err({ ...valid, species: 'Rabbit', nodes: ['bad'] })).toMatch(/malformed animal record/);
    expect(err({ ...valid, nodes: [{ ...valid.nodes[0], packetLocalId: ' ' }] })).toMatch(
      /missing its local ID/
    );
    expect(
      err({
        ...valid,
        nodes: [valid.nodes[0], { ...valid.nodes[1], packetLocalId: valid.nodes[0].packetLocalId }],
      })
    ).toMatch(/Duplicate local ID/);
    expect(err({ ...valid, nodes: [{ ...valid.nodes[0], name: ' ' }] })).toMatch(/missing a name/);
    expect(err({ ...valid, nodes: [{ ...valid.nodes[0], species: ' ' }] })).toMatch(
      /missing its species/
    );
    expect(err({ ...valid, nodes: [{ ...valid.nodes[0], species: 'Goat' }] })).toMatch(
      /does not match packet species/
    );
    const photoNode = { ...valid.nodes[0], photoDataUrl: 'data:image/png;base64,AAAA' };
    expect(err({ ...valid, nodes: [photoNode] })).toMatch(/unsupported or invalid format/);
    expect(
      err({
        ...valid,
        nodes: [{ ...valid.nodes[0], sireLocalId: 'missing', damLocalId: undefined }],
      })
    ).toMatch(/missing sire/);
    expect(
      err({
        ...valid,
        nodes: [{ ...valid.nodes[0], sireLocalId: undefined, damLocalId: 'missing' }],
      })
    ).toMatch(/missing dam/);
    expect(
      err({
        ...valid,
        nodes: [
          {
            ...valid.nodes[0],
            sireLocalId: valid.nodes[0].packetLocalId,
            damLocalId: undefined,
          },
        ],
      })
    ).toMatch(/cannot list itself as a parent/);
    expect(err({ ...valid, subjectLocalId: 'not-there' })).toMatch(/subject ID was not found/);
    expect(err({ ...valid, ['__proto__']: { polluted: true } })).toMatch(/unsafe property names/);
    expect(err({ ...valid, pad: 'x'.repeat(MAX_TRANSFER_PACKET_BYTES) })).toMatch(/too large/);
  });

  it('builds packet fields from animal data and drops an oversized photo', () => {
    const hugePhoto = `${VALID_PNG_DATA_URL}${'A'.repeat(MAX_TRANSFER_PACKET_BYTES + 10)}`;
    const herd = [
      makeAnimal({
        id: 'sub',
        name: 'Show Star',
        tattoo: 'SS26-01',
        weightGrams: 1650,
        registrationNumber: 'REG-1',
        breederName: 'Clover Creek',
        grandChampionNumber: 'GC-45',
        legsCount: 3,
        sex: 'Female',
        genotypeRaw: 'aa B_',
      }),
      makeAnimal({ id: 'blank-name', name: '', tattoo: 'BT-1', sex: '' as never, weightGrams: 0 }),
    ];
    const packet = buildAnimalTransferPacket(
      { animals: herd, animalPhotos: [] },
      'sub',
      { maxGenerations: 4, includePhoto: true, subjectPhotoDataUrl: hugePhoto }
    );
    expect(packet.maxGenerations).toBe(4);
    expect(packet.nodes[0].photoDataUrl).toBeUndefined();
    expect(packet.nodes[0]).toMatchObject({
      weight: '1650g',
      regNumber: 'REG-1',
      sourceFarm: 'Clover Creek',
      genotypeText: 'aa B_',
    });
    expect(packet.nodes[0].showHonors?.length).toBe(2);
    expect(packet.nodes[0].carrierDisclosures).toBeUndefined();

    const unnamed = buildAnimalTransferPacket(
      { animals: herd, animalPhotos: [] },
      'blank-name',
      { maxGenerations: 3 }
    );
    expect(unnamed.nodes[0].name).toBe('BT-1');

    const bare = buildAnimalTransferPacket(
      { animals: [makeAnimal({ id: 'bare', name: 'Bare', tattoo: '' })], animalPhotos: [] },
      'bare',
      { maxGenerations: 3 }
    );
    expect(bare.nodes[0].name).toBe('Bare');
    const nameless = makeAnimal({ id: 'nameless', name: '', tattoo: '' });
    expect(
      buildAnimalTransferPacket({ animals: [nameless], animalPhotos: [] }, 'nameless', {
        maxGenerations: 3,
      }).nodes[0].name
    ).toBe('Unnamed');
    expect(() =>
      buildAnimalTransferPacket({ animals: [], animalPhotos: [] }, 'missing', { maxGenerations: 3 })
    ).toThrow(/not found/);
    expect(buildTransferPacketFileName('  ', '  ')).toBe('animal.pedigree-transfer.json');
    expect(buildTransferPacketFileName('Big Name', '')).toBe('big-name.pedigree-transfer.json');
  });

  it('uses a primary photo when allowed and stages the decoded photo in the import preview', () => {
    const herd = makeLinebredHerd();
    const packet = buildAnimalTransferPacket(
      {
        animals: herd,
        animalPhotos: [
          {
            id: 'ph-other',
            species: 'Rabbit',
            animalId: 'sub',
            isPrimary: false,
            sortOrder: 0,
            caption: '',
            originalFileName: 'other.jpg',
            mimeType: 'image/jpeg',
            width: 1,
            height: 1,
            originalBytes: 1,
            storedBytes: 1,
            thumbnailDataUrl: VALID_PNG_DATA_URL,
            dataUrl: 'data:image/jpeg;base64,AAAA',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: 'ph-main',
            species: 'Rabbit',
            animalId: 'sub',
            isPrimary: true,
            sortOrder: 0,
            caption: '',
            originalFileName: 'main.png',
            mimeType: 'image/png',
            width: 1,
            height: 1,
            originalBytes: 1,
            storedBytes: 1,
            thumbnailDataUrl: VALID_PNG_DATA_URL,
            dataUrl: VALID_PNG_DATA_URL,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      },
      'sub',
      { maxGenerations: 3, includePhoto: true, nowIso: '2026-06-01T12:00:00.000Z' }
    );
    expect(packet.nodes[0].photoDataUrl).toBe(VALID_PNG_DATA_URL);

    const existing = [
      makeAnimal({ id: 'seed-1', name: 'Existing', tattoo: 'SS26-01' }),
      makeAnimal({ id: 'real-1', name: 'Show Star', tattoo: 'ZZZ' }),
      makeAnimal({ id: 'real-2', name: 'Sire One', tattoo: 'ZZZ2' }),
    ];
    const plan = planTransferPacketImport(packet, 'Rabbit', existing, {
      nowMs: Date.parse('2026-07-01T00:00:00.000Z'),
      generateId: (() => {
        let n = 0;
        return () => `id_${++n}`;
      })(),
    });
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    expect(plan.timestampClamped).toBe(false);
    expect(plan.duplicateMatches).toHaveLength(2);
    expect(plan.duplicateMatches.map((m) => m.matchReason).sort()).toEqual(['name', 'tattoo']);
    expect(plan.duplicateMatches.find((m) => m.matchReason === 'name')?.incomingName).toBe('Sire One');
    expect(plan.animals[0]).toMatchObject({
      status: 'Active',
      archived: false,
      weightGrams: 1650,
    });
    expect(plan.animals[1]).toMatchObject({ status: 'Archived', archived: true });
    expect(plan.parentLinksResolved).toBeGreaterThan(0);

    const preview = buildTransferPacketImportPreview(packet, plan, 'star.pedigree-transfer.json');
    expect(preview.stagedPhotos).toHaveLength(1);
    expect(preview.stagedPhotos[0]).toMatchObject({
      mimeHint: 'image/png',
      originalFileName: 'show-star.png',
      isPrimary: true,
    });
    expect(preview.stagedPhotosRawBytes).toBeGreaterThan(0);
    expect(preview.warnings.some((w) => w.includes('matched an existing tattoo or name'))).toBe(true);
  });

  it('warns about a clamped future date and a sample-match and handles summary gaps', () => {
    const packet = buildAnimalTransferPacket(
      { animals: makeLinebredHerd(), animalPhotos: [] },
      'sub',
      { maxGenerations: 3, nowIso: '2099-01-01T00:00:00.000Z' }
    );
    const plan = planTransferPacketImport(packet, 'Rabbit', [], {
      nowMs: Date.parse('2026-12-01T00:00:00.000Z'),
      generateId: () => 'x',
    });
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    const preview = buildTransferPacketImportPreview(packet, plan, 'p.json');
    expect(preview.warnings).toContain('Future export date on this packet was adjusted to today.');
    expect(preview.stagedPhotos).toEqual([]);
    expect(preview.schemaDiagnosticReport).toContain('Transfer Packet v1 · 3-gen · 6 nodes');

    const gap = makeAnimal({
      id: 'gap',
      name: 'Gap',
      tattoo: '',
      birthDateIso: '',
      sireId: '',
      damId: 'ghost',
      archived: true,
    });
    const parentNoTag = makeAnimal({ id: 'nt', name: 'No Tag', tattoo: 'T', sex: 'Male' });
    const rows = buildEmergencyHerdSummaryRows([gap, parentNoTag], 'Rabbit');
    const gapRow = rows.find((r) => r.id === 'gap');
    expect(gapRow).toMatchObject({
      tattoo: '—',
      birthDateIso: '—',
      sireLabel: '—',
      damLabel: '—',
      status: 'Archived',
    });
    expect(rows.find((r) => r.id === 'nt')?.status).toBe('Active');
  });
});
