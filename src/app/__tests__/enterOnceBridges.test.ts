/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks the shared "enter once" handoff helpers: labeled contact lines,
 * breeding fee and feed receipt ledger payloads, show expense payloads and show mileage drafts.
 * PART 2 — FOR AI / DEVELOPERS: Unit tests for `src/app/enterOnceBridges.ts`.
 */
import { describe, expect, it } from 'vitest';
import {
  buildBreedingFeeHandoff,
  buildFeedReceiptHandoff,
  buildSharedContacts,
  buildShowExpenseHandoff,
  buildShowMileageHandoff,
  collectEnterOnceHandoffs,
} from '../enterOnceBridges';
import type { ShowEvent } from '../../domain/models';

const show: ShowEvent = {
  id: 'show-1',
  species: 'Rabbit',
  name: 'Spring Classic',
  location: 'County Fairgrounds',
  sanctioningBody: 'ARBA',
  eventDateIso: '2026-04-12',
  entryDeadlineIso: '',
  enteredAnimalIds: [],
  notes: '',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const breedingBase = {
  id: 'breeding-1',
  species: 'Rabbit',
  sireId: 'sire-1',
  damId: 'dam-1',
  sireName: 'Comet',
  damName: 'Blossom',
  bredDateIso: '2026-02-01',
  serviceFeeCents: 2500,
  serviceFeeDirection: 'paid' as const,
};

describe('enterOnceBridges', () => {
  it('labels the four shared contact lines and says which are filled', () => {
    const contacts = buildSharedContacts({
      breederName: 'Kim',
      breederPhone: '555-0100',
      breederEmail: '',
      breederAddress: '12 Farm Road',
      vetContact: { name: 'Dr. Rivera', phone: '555-0200' },
      emergencyContact: undefined,
      backupSitterContact: { email: 'sitter@example.org' },
    });
    expect(contacts.map((c) => c.label)).toEqual([
      'Owner',
      'Vet',
      'Emergency Contact',
      'Backup Sitter',
    ]);
    expect(contacts[0]).toMatchObject({ isSet: true, name: 'Kim', phone: '555-0100' });
    expect(contacts[1]).toMatchObject({ isSet: true, name: 'Dr. Rivera' });
    expect(contacts[2]).toMatchObject({ isSet: false, name: '' });
    expect(contacts[3]).toMatchObject({ isSet: true, email: 'sitter@example.org' });
  });

  it('builds a breeding fee ledger handoff in the right direction', () => {
    const paid = buildBreedingFeeHandoff(breedingBase);
    expect(paid).toMatchObject({
      source: 'breeding',
      sourceId: 'breeding-1',
      entryType: 'expense',
      category: 'stud_fee',
      amountCents: 2500,
      linkedBreedingId: 'breeding-1',
      dateIso: '2026-02-01',
    });

    const earned = buildBreedingFeeHandoff({
      ...breedingBase,
      serviceFeeDirection: 'earned',
      serviceFeeCents: 1800,
    });
    expect(earned).toMatchObject({ entryType: 'income', amountCents: 1800 });

    expect(buildBreedingFeeHandoff({ ...breedingBase, serviceFeeCents: 0 })).toBeNull();
    expect(buildBreedingFeeHandoff({ ...breedingBase, serviceFeeDirection: 'none' })).toBeNull();
  });

  it('builds show expense and mileage handoffs from one show', () => {
    const expense = buildShowExpenseHandoff(show, 1500, { vendorOrParty: 'Show Secretary' });
    expect(expense).toMatchObject({
      source: 'shows',
      sourceId: 'show-1',
      entryType: 'expense',
      category: 'show_entry',
      amountCents: 1500,
      vendorOrParty: 'Show Secretary',
      dateIso: '2026-04-12',
    });
    expect(buildShowExpenseHandoff(show, 0)).toBeNull();

    const mileage = buildShowMileageHandoff(show, { origin: 'Home' });
    expect(mileage.source).toBe('shows');
    expect(mileage.sourceId).toBe('show-1');
    expect(mileage.draft).toMatchObject({
      purpose: 'Show Travel',
      origin: 'Home',
      destination: 'County Fairgrounds',
      linkedShowId: 'show-1',
      dateIso: '2026-04-12',
      roundTrip: true,
    });
  });

  it('builds a feed receipt ledger handoff and collects all offers', () => {
    const feed = buildFeedReceiptHandoff({
      id: 'batch-1',
      species: 'Rabbit',
      brand: 'Mill Co',
      productName: 'Pellets',
      lotNumber: 'LOT-7',
      purchaseDateIso: '2026-03-05',
      totalCostCents: 4650,
      supplierName: 'Farm Store',
    });
    expect(feed).toMatchObject({
      source: 'feed',
      sourceId: 'batch-1',
      entryType: 'expense',
      category: 'feed',
      amountCents: 4650,
      vendorOrParty: 'Farm Store',
      linkedFeedBatchId: 'batch-1',
      dateIso: '2026-03-05',
      notes: 'Feed lot LOT-7',
    });
    expect(
      buildFeedReceiptHandoff({
        id: 'batch-1',
        species: 'Rabbit',
        brand: 'Mill Co',
        productName: 'Pellets',
        lotNumber: '',
        purchaseDateIso: '2026-03-05',
        supplierName: 'Farm Store',
      })
    ).toBeNull();

    const all = collectEnterOnceHandoffs({
      breeding: breedingBase,
      show,
      showExpenseCents: 500,
      feedBatch: {
        id: 'batch-1',
        species: 'Rabbit',
        brand: 'Mill Co',
        productName: 'Pellets',
        lotNumber: 'LOT-7',
        purchaseDateIso: '2026-03-05',
        totalCostCents: 4650,
        supplierName: 'Farm Store',
      },
    });
    expect(all.contacts).toHaveLength(4);
    expect(all.ledger).toHaveLength(3);
    expect(all.mileage).toHaveLength(1);
  });
});
