/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Unit tests for `src/domain/gcApplicationPacket.ts` (WO-107 Slice A).
 */
import { describe, expect, it } from 'vitest';
import {
  buildGcApplicationPacket,
  type GcApplicationInput,
  type GcApplicationLegInput,
} from '../gcApplicationPacket';

const TODAY = '2026-12-31';

function leg(overrides: Partial<GcApplicationLegInput> = {}): GcApplicationLegInput {
  return {
    showDateIso: '2026-06-01',
    judgeName: 'M. Rivera',
    certificateNumber: 'E-48219',
    certificatePhotos: ['photo-leg-1.jpg'],
    ...overrides,
  };
}

function fullInput(overrides: Partial<GcApplicationInput> = {}): GcApplicationInput {
  return {
    animal: {
      registeredName: 'Copper Creek Ember',
      earNumber: 'E-12',
      sex: 'Doe',
      variety: 'Himalayan',
      dateOfBirthIso: '2025-01-01',
      breeder: 'Copper Creek Rabbitry',
    },
    legs: [
      leg(),
      leg({
        showDateIso: '2026-07-01',
        judgeName: 'A. Patel',
        certificateNumber: 'E-48220',
        certificatePhotos: ['photo-leg-2.jpg'],
      }),
      leg({
        showDateIso: '2026-08-01',
        judgeName: 'J. Okafor',
        certificateNumber: 'E-48221',
        certificatePhotos: ['photo-leg-3.jpg'],
      }),
    ],
    ...overrides,
  };
}

describe('buildGcApplicationPacket', () => {
  it('is ready with three full legs and their certificate photos', () => {
    const packet = buildGcApplicationPacket(fullInput(), TODAY);
    expect(packet.readiness).toEqual({ status: 'ready', missing: [] });
    expect(packet.summary).toEqual({
      registeredName: 'Copper Creek Ember',
      earNumber: 'E-12',
      sex: 'Doe',
      variety: 'Himalayan',
      dateOfBirth: '2025-01-01',
      breeder: 'Copper Creek Rabbitry',
    });
    expect(packet.legs).toEqual([
      { legNumber: 1, showDate: '2026-06-01', judgeName: 'M. Rivera', certificateNumber: 'E-48219' },
      { legNumber: 2, showDate: '2026-07-01', judgeName: 'A. Patel', certificateNumber: 'E-48220' },
      { legNumber: 3, showDate: '2026-08-01', judgeName: 'J. Okafor', certificateNumber: 'E-48221' },
    ]);
    expect(packet.certificatePhotos).toEqual([
      'photo-leg-1.jpg',
      'photo-leg-2.jpg',
      'photo-leg-3.jpg',
    ]);
  });

  it('is notReady with the missing leg named when only two legs are present', () => {
    const input = fullInput();
    const packet = buildGcApplicationPacket({ ...input, legs: input.legs?.slice(0, 2) }, TODAY);
    expect(packet.readiness.status).toBe('notReady');
    expect(packet.readiness.missing).toContain('leg 3 is missing');
    expect(packet.legs).toHaveLength(3);
    expect(packet.legs[2]).toEqual({
      legNumber: 3,
      showDate: '',
      judgeName: '',
      certificateNumber: '',
    });
    expect(packet.certificatePhotos).toEqual(['photo-leg-1.jpg', 'photo-leg-2.jpg']);
  });

  it('names a leg with no judge name on its own line', () => {
    const input = fullInput();
    const legs = (input.legs ?? []).map((item, index) =>
      index === 1 ? { ...item, judgeName: '   ' } : item
    );
    const packet = buildGcApplicationPacket({ ...input, legs }, TODAY);
    expect(packet.readiness.status).toBe('notReady');
    expect(packet.readiness.missing).toEqual(['leg 2 has no judge name']);
    expect(packet.legs[1].judgeName).toBe('');
  });

  it('names an invalid show date and a future show date on their own lines', () => {
    const input = fullInput();
    const legs = (input.legs ?? []).map((item, index) => {
      if (index === 0) return { ...item, showDateIso: '2026-02-30' };
      if (index === 1) return { ...item, showDateIso: '2027-01-01' };
      return item;
    });
    const packet = buildGcApplicationPacket({ ...input, legs }, TODAY);
    expect(packet.readiness.status).toBe('notReady');
    expect(packet.readiness.missing).toEqual([
      'leg 1 show date is not a valid date',
      'leg 2 show date is in the future',
    ]);
    expect(packet.legs[0].showDate).toBe('');
    expect(packet.legs[1].showDate).toBe('2027-01-01');
  });

  it('gives one line per missing certificate photo when there are no photos', () => {
    const input = fullInput();
    const legs = (input.legs ?? []).map((item) => ({ ...item, certificatePhotos: [] }));
    const packet = buildGcApplicationPacket({ ...input, legs }, TODAY);
    expect(packet.readiness.status).toBe('notReady');
    expect(packet.readiness.missing).toEqual([
      'leg 1 has no certificate photo',
      'leg 2 has no certificate photo',
      'leg 3 has no certificate photo',
    ]);
    expect(packet.certificatePhotos).toEqual([]);
  });

  it('returns a safe notReady result for an animal with no registration fields and never throws', () => {
    const empty = buildGcApplicationPacket({ animal: {}, legs: [] }, TODAY);
    expect(empty.readiness.status).toBe('notReady');
    expect(empty.summary).toEqual({
      registeredName: '',
      earNumber: '',
      sex: '',
      variety: '',
      dateOfBirth: '',
      breeder: '',
    });
    expect(empty.readiness.missing).toEqual([
      'animal has no registered name',
      'animal has no ear number',
      'animal has no sex',
      'animal has no variety',
      'animal has no date of birth',
      'animal has no breeder',
      'leg 1 is missing',
      'leg 2 is missing',
      'leg 3 is missing',
    ]);
    expect(empty.certificatePhotos).toEqual([]);

    expect(() => buildGcApplicationPacket(undefined, TODAY)).not.toThrow();
    expect(() => buildGcApplicationPacket(null, TODAY)).not.toThrow();
    expect(buildGcApplicationPacket(null, TODAY).readiness.status).toBe('notReady');
  });
});
