/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
// SQLite row mapper coverage part 2

import { describe, expect, it } from 'vitest';
import {
  mapAnimalReservationRow,
  mapClientContactRow,
  mapFeedAllocationRow,
  mapFeedBatchRow,
  mapJournalEntryRow,
  mapJudgeAssignmentRow,
  mapJudgeClubRow,
  mapJudgeExpenseRow,
  mapLedgerEntryRow,
  mapMileageLogRow,
  mapProcessingLogRow,
  mapWaitlistEntryRow,
  mapWoolHarvestRow,
  mapYouthProjectBookRow,
  makeHarness,
  VALID_PHOTO,
} from './sqliteRowMappersCoverage.helper';


describe('mapFeedBatchRow and mapFeedAllocationRow', () => {
  it('reads every feed batch field and photo fallback', () => {
    const { ctx } = makeHarness();
    const full = mapFeedBatchRow(
      {
        id: 'fb-1',
        species: 'Rabbit',
        brand: 'Brand',
        product_name: 'Pellets',
        lot_number: 'L1',
        mill_code: 'M1',
        manufacture_date_iso: '2025-12-01',
        purchase_date_iso: '2026-01-01',
        bag_count: '2',
        bag_weight_value: '50',
        bag_weight_unit: 'kg',
        total_quantity: '100',
        remaining_quantity: '80',
        low_stock_threshold: '10',
        total_cost_cents: '123.6',
        supplier_name: 'Feed Co',
        protein_percent: '16.5',
        notes: 'dry',
        tag_photo_data_url: VALID_PHOTO,
        tag_photo_thumbnail_data_url: 'not-an-image',
        tag_photo_mime_type: 'image/png',
        tag_photo_bytes: '1000',
        tag_photo_captured_date_iso: '2026-01-01',
        tag_photo_purged_at_iso: '2026-02-01',
        tag_photo_bytes_reclaimed: '400',
        ocr_raw_text: 'raw',
        ocr_confidence: '0.9',
        ocr_manual_override: 1,
        recall_flagged: 1,
        recall_note: 'check',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.brand).toBe('Brand');
    expect(full.totalCostCents).toBe(124);
    expect(full.proteinPercent).toBe(16.5);
    expect(full.tagPhotoDataUrl).toBe(VALID_PHOTO);
    expect(full.tagPhotoThumbnailDataUrl).toBe(VALID_PHOTO);
    expect(full.tagPhotoMimeType).toBe('image/png');
    expect(full.tagPhotoBytes).toBe(1000);
    expect(full.tagPhotoCapturedDateIso).toBe('2026-01-01');
    expect(full.tagPhotoPurgedAtIso).toBe('2026-02-01');
    expect(full.tagPhotoBytesReclaimed).toBe(400);
    expect(full.ocrRawText).toBe('raw');
    expect(full.ocrConfidence).toBe(0.9);
    expect(full.ocrManualOverride).toBe(true);
    expect(full.recallFlagged).toBe(true);
    expect(full.recallNote).toBe('check');

    const lightweight = mapFeedBatchRow(
      {
        id: 'fb-2',
        species: 'Rabbit',
        product_name: 'Pellets',
        tag_photo_data_url: VALID_PHOTO,
        tag_photo_thumbnail_data_url: VALID_PHOTO,
      },
      ctx,
      true
    );
    expect(lightweight.tagPhotoDataUrl).toBeUndefined();
    expect(lightweight.tagPhotoThumbnailDataUrl).toBe(VALID_PHOTO);

    const sparse = mapFeedBatchRow({ id: 'fb-3', species: 'Rabbit', product_name: 'Pellets' }, ctx);
    expect(sparse.brand).toBe('');
    expect(sparse.bagWeightUnit).toBe('lbs');
    expect(sparse.supplierName).toBe('');
    expect(sparse.notes).toBe('');
    expect(sparse.tagPhotoDataUrl).toBeUndefined();

    const badPhoto = mapFeedBatchRow(
      {
        id: 'fb-4',
        species: 'Rabbit',
        product_name: 'Pellets',
        tag_photo_data_url: 'nope',
        tag_photo_thumbnail_data_url: 'nope',
      },
      ctx
    );
    expect(badPhoto.tagPhotoDataUrl).toBeUndefined();
    expect(badPhoto.tagPhotoThumbnailDataUrl).toBeUndefined();
  });

  it('reads feed allocation targets and falls back to general', () => {
    const { ctx } = makeHarness();
    const cage = mapFeedAllocationRow(
      {
        id: 'fa-1',
        species: 'Rabbit',
        feed_batch_id: 'fb-1',
        target_type: 'cage',
        target_id: 'c-1',
        target_label: 'Hutch 1',
        date_iso: '2026-01-01',
        quantity: '2',
        unit: 'kg',
        notes: 'morning',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(cage.targetType).toBe('cage');
    expect(cage.targetId).toBe('c-1');
    expect(cage.targetLabel).toBe('Hutch 1');
    expect(cage.unit).toBe('kg');
    expect(cage.notes).toBe('morning');

    const litter = mapFeedAllocationRow(
      { id: 'fa-2', species: 'Rabbit', feed_batch_id: 'fb-1', target_type: 'litter' },
      ctx
    );
    expect(litter.targetType).toBe('litter');
    const animal = mapFeedAllocationRow(
      { id: 'fa-3', species: 'Rabbit', feed_batch_id: 'fb-1', target_type: 'animal' },
      ctx
    );
    expect(animal.targetType).toBe('animal');
    const invalid = mapFeedAllocationRow(
      { id: 'fa-4', species: 'Rabbit', feed_batch_id: 'fb-1', target_type: 'bogus' },
      ctx
    );
    expect(invalid.targetType).toBe('general');
    expect(invalid.targetLabel).toBe('');
    expect(invalid.unit).toBe('lbs');
    expect(invalid.notes).toBe('');
    const missing = mapFeedAllocationRow(
      { id: 'fa-5', species: 'Rabbit', feed_batch_id: 'fb-1' },
      ctx
    );
    expect(missing.targetType).toBe('general');
  });
});


describe('mapLedgerEntryRow and mapProcessingLogRow', () => {
  it('reads ledger links, receipt fields and lightweight fallbacks', () => {
    const { ctx } = makeHarness();
    const full = mapLedgerEntryRow(
      {
        id: 'le-1',
        species: 'Rabbit',
        date_iso: '2026-01-01',
        entry_type: 'expense',
        category: 'feed',
        amount_cents: '100.4',
        title: 'Feed',
        vendor_or_party: 'Feed Co',
        linked_animal_id: 'a-1',
        linked_breeding_id: 'b-1',
        linked_feed_batch_id: 'fb-1',
        linked_project_id: 'yp-1',
        receipt_photo_data_url: VALID_PHOTO,
        receipt_photo_thumbnail_data_url: 'bad-thumb',
        receipt_photo_mime_type: 'image/png',
        receipt_photo_bytes: '500',
        notes: 'paid',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.amountCents).toBe(100);
    expect(full.title).toBe('Feed');
    expect(full.vendorOrParty).toBe('Feed Co');
    expect(full.linkedAnimalId).toBe('a-1');
    expect(full.linkedBreedingId).toBe('b-1');
    expect(full.linkedFeedBatchId).toBe('fb-1');
    expect(full.linkedProjectId).toBe('yp-1');
    expect(full.receiptPhotoDataUrl).toBe(VALID_PHOTO);
    expect(full.receiptPhotoThumbnailDataUrl).toBe(VALID_PHOTO);
    expect(full.receiptPhotoMimeType).toBe('image/png');
    expect(full.receiptPhotoBytes).toBe(500);

    const lightweight = mapLedgerEntryRow(
      {
        id: 'le-2',
        species: 'Rabbit',
        receipt_photo_data_url: VALID_PHOTO,
        receipt_photo_thumbnail_data_url: '',
      },
      ctx,
      true
    );
    expect(lightweight.dateIso).toBe('');
    expect(lightweight.title).toBe('');
    expect(lightweight.vendorOrParty).toBe('');
    expect(lightweight.linkedAnimalId).toBeUndefined();
    expect(lightweight.receiptPhotoDataUrl).toBeUndefined();
    expect(lightweight.receiptPhotoThumbnailDataUrl).toBeUndefined();
    expect(lightweight.receiptPhotoMimeType).toBeUndefined();
    expect(lightweight.receiptPhotoBytes).toBeUndefined();
    expect(lightweight.notes).toBe('');

    const badReceipt = mapLedgerEntryRow(
      { id: 'le-3', species: 'Rabbit', receipt_photo_data_url: 'not-an-image' },
      ctx
    );
    expect(badReceipt.receiptPhotoDataUrl).toBeUndefined();
  });

  it('reads processing log values and omits zero optional amounts', () => {
    const { ctx } = makeHarness();
    const full = mapProcessingLogRow(
      {
        id: 'pl-1',
        species: 'Rabbit',
        title: 'Butcher day',
        linked_animal_id: 'a-1',
        linked_breeding_id: 'b-1',
        scheduled_date_iso: '2026-01-01',
        harvest_date_iso: '2026-01-02',
        status: 'Scheduled',
        animal_count: '3',
        live_weight_grams: '2000',
        dressed_weight_grams: '1100',
        dress_out_percent: '55',
        pelt_count: '1',
        pelt_grade: 'Prime',
        pelt_color_notes: 'dark',
        processing_cost_cents: '100.4',
        meat_value_cents: '250',
        pelt_value_cents: '30.6',
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.title).toBe('Butcher day');
    expect(full.linkedAnimalId).toBe('a-1');
    expect(full.linkedBreedingId).toBe('b-1');
    expect(full.status).toBe('Scheduled');
    expect(full.animalCount).toBe(3);
    expect(full.dressOutPercent).toBe(55);
    expect(full.processingCostCents).toBe(100);
    expect(full.meatValueCents).toBe(250);
    expect(full.peltValueCents).toBe(31);

    const sparse = mapProcessingLogRow({ id: 'pl-2', species: 'Rabbit' }, ctx);
    expect(sparse.title).toBe('');
    expect(sparse.linkedAnimalId).toBeUndefined();
    expect(sparse.linkedBreedingId).toBeUndefined();
    expect(sparse.animalCount).toBe(1);
    expect(sparse.dressOutPercent).toBeUndefined();
    expect(sparse.processingCostCents).toBeUndefined();
    expect(sparse.meatValueCents).toBeUndefined();
    expect(sparse.peltValueCents).toBeUndefined();
  });
});


describe('mapYouthProjectBookRow and mapClientContactRow', () => {
  it('reads youth project arrays, status and optional text', () => {
    const { ctx } = makeHarness();
    const full = mapYouthProjectBookRow(
      {
        id: 'yp-1',
        species: 'Rabbit',
        organization: '4-H',
        project_title: 'Meat Pen',
        member_name: 'Sam',
        club_or_chapter: 'County',
        leader_or_advisor: 'Pat',
        project_year: '2026',
        start_date_iso: '2026-01-01',
        end_date_iso: '2026-08-01',
        status: 'Completed',
        linked_animal_ids_json: '["a1"]',
        linked_breeding_ids_json: '["b1"]',
        starting_inventory_value_cents: '100',
        ending_inventory_value_cents: '250.6',
        feed_logs_json: '[]',
        goals_and_reflection: 'learned',
        show_and_community_notes: 'won',
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.status).toBe('Completed');
    expect(full.linkedAnimalIds).toEqual(['a1']);
    expect(full.linkedBreedingIds).toEqual(['b1']);
    expect(full.endingInventoryValueCents).toBe(251);
    expect(full.feedLogs).toEqual([]);
    expect(full.goalsAndReflection).toBe('learned');
    expect(full.showAndCommunityNotes).toBe('won');

    const sparse = mapYouthProjectBookRow({ id: 'yp-2', species: 'Rabbit' }, ctx);
    expect(sparse.status).toBe('Active');
    expect(sparse.linkedAnimalIds).toEqual([]);
    expect(sparse.linkedBreedingIds).toEqual([]);
    expect(sparse.feedLogs).toEqual([]);
    expect(sparse.projectTitle).toBe('');
    expect(sparse.memberName).toBe('');
    expect(sparse.clubOrChapter).toBe('');
    expect(sparse.leaderOrAdvisor).toBe('');
    expect(sparse.projectYear).toBe('');
    expect(sparse.startDateIso).toBe('');
    expect(sparse.endDateIso).toBe('');
    expect(sparse.goalsAndReflection).toBe('');
    expect(sparse.showAndCommunityNotes).toBe('');
    expect(sparse.notes).toBe('');
  });

  it('trims and filters client contact tags', () => {
    const { ctx } = makeHarness();
    const full = mapClientContactRow(
      {
        id: 'cc-1',
        species: 'Rabbit',
        full_name: 'Alex',
        ranch_or_herd_name: 'Hill',
        email: 'a@example.com',
        phone: '555',
        preferred_contact: 'email',
        client_kind: 'show_breeder',
        city_state: 'Anytown, ST',
        shipping_address: '1 Road',
        tags_json: '[" show ", "", "   ", 42, "pet"]',
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.tags).toEqual(['show', 'pet']);
    expect(full.fullName).toBe('Alex');
    expect(full.ranchOrHerdName).toBe('Hill');
    expect(full.email).toBe('a@example.com');
    expect(full.phone).toBe('555');
    expect(full.preferredContact).toBe('email');
    expect(full.clientKind).toBe('show_breeder');
    expect(full.cityState).toBe('Anytown, ST');
    expect(full.shippingAddress).toBe('1 Road');
    expect(full.notes).toBe('n');

    const sparse = mapClientContactRow({ id: 'cc-2', species: 'Rabbit' }, ctx);
    expect(sparse.tags).toEqual([]);
    expect(sparse.fullName).toBe('');
    expect(sparse.ranchOrHerdName).toBe('');
    expect(sparse.email).toBe('');
    expect(sparse.phone).toBe('');
    expect(sparse.preferredContact).toBe('sms');
    expect(sparse.clientKind).toBe('pet_buyer');
    expect(sparse.cityState).toBe('');
    expect(sparse.shippingAddress).toBe('');
    expect(sparse.notes).toBe('');
  });
});


describe('mapWaitlistEntryRow and mapAnimalReservationRow', () => {
  it('reads waitlist fields and normalises preferred sex', () => {
    const { ctx } = makeHarness();
    const full = mapWaitlistEntryRow(
      {
        id: 'w-1',
        species: 'Rabbit',
        client_id: 'cc-1',
        client_name: 'Alex',
        priority_rank: '3',
        status: 'Matched',
        intent: 'Pet / Companion',
        desired_breed: 'Mini Rex',
        desired_variety: 'Castor',
        preferred_sex: 'Female',
        preferred_breeding_id: 'b-1',
        requested_by_date_iso: '2026-06-01',
        inquiry_date_iso: '2026-01-01',
        follow_up_date_iso: '2026-02-01',
        last_contacted_date_iso: '2026-01-15',
        max_budget_cents: '50000',
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.clientId).toBe('cc-1');
    expect(full.clientName).toBe('Alex');
    expect(full.priorityRank).toBe(3);
    expect(full.status).toBe('Matched');
    expect(full.intent).toBe('Pet / Companion');
    expect(full.preferredSex).toBe('Female');
    expect(full.preferredBreedingId).toBe('b-1');
    expect(full.inquiryDateIso).toBe('2026-01-01');
    expect(full.maxBudgetCents).toBe(50000);

    const sparse = mapWaitlistEntryRow({ id: 'w-2', species: 'Rabbit' }, ctx);
    expect(sparse.clientId).toBe('');
    expect(sparse.clientName).toBe('');
    expect(sparse.priorityRank).toBe(1);
    expect(sparse.status).toBe('Active');
    expect(sparse.intent).toBe('Show / Breeding');
    expect(sparse.preferredSex).toBe('Any');
    expect(sparse.preferredBreedingId).toBeUndefined();
    expect(sparse.inquiryDateIso).toBe('');
    expect(sparse.maxBudgetCents).toBeUndefined();

    const other = mapWaitlistEntryRow(
      { id: 'w-3', species: 'Rabbit', preferred_sex: 'Other' },
      ctx
    );
    expect(other.preferredSex).toBe('Any');
  });

  it('reads reservation links, pick order and money values', () => {
    const { ctx } = makeHarness();
    const full = mapAnimalReservationRow(
      {
        id: 'r-1',
        species: 'Rabbit',
        agreement_number: 'AG-1',
        client_id: 'cc-1',
        client_name: 'Alex',
        waitlist_entry_id: 'w-1',
        animal_id: 'a-1',
        breeding_id: 'b-1',
        pick_order: '2',
        item_label: 'Castor doe',
        status: 'Deposit Paid',
        reserved_date_iso: '2026-01-01',
        hold_expires_date_iso: '2026-01-10',
        total_price_cents: '15000',
        deposit_required_cents: '5000',
        deposit_paid_cents: '5000',
        deposit_due_date_iso: '2026-01-05',
        deposit_paid_date_iso: '2026-01-05',
        pickup_scheduled_date_iso: '2026-02-01',
        completed_date_iso: '2026-02-01',
        balance_reminder_date_iso: '2026-01-20',
        payment_method: 'cash',
        ledger_entry_id: 'le-1',
        terms_summary: 'terms',
        health_guarantee_notes: 'healthy',
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.agreementNumber).toBe('AG-1');
    expect(full.clientId).toBe('cc-1');
    expect(full.clientName).toBe('Alex');
    expect(full.waitlistEntryId).toBe('w-1');
    expect(full.animalId).toBe('a-1');
    expect(full.breedingId).toBe('b-1');
    expect(full.pickOrder).toBe(2);
    expect(full.itemLabel).toBe('Castor doe');
    expect(full.reservedDateIso).toBe('2026-01-01');
    expect(full.totalPriceCents).toBe(15000);
    expect(full.ledgerEntryId).toBe('le-1');

    const sparse = mapAnimalReservationRow({ id: 'r-2', species: 'Rabbit' }, ctx);
    expect(sparse.agreementNumber).toBe('');
    expect(sparse.clientId).toBe('');
    expect(sparse.clientName).toBe('');
    expect(sparse.waitlistEntryId).toBeUndefined();
    expect(sparse.animalId).toBeUndefined();
    expect(sparse.breedingId).toBeUndefined();
    expect(sparse.pickOrder).toBeUndefined();
    expect(sparse.itemLabel).toBe('');
    expect(sparse.status).toBe('Pending Deposit');
    expect(sparse.reservedDateIso).toBe('');
    expect(sparse.ledgerEntryId).toBeUndefined();
  });
});


describe('mapWoolHarvestRow and mapMileageLogRow', () => {
  it('reads wool harvest values and scorecards, skipping empty score JSON', () => {
    const { ctx } = makeHarness();
    const full = mapWoolHarvestRow(
      {
        id: 'wh-1',
        species: 'Sheep',
        animal_id: 'a-1',
        harvest_date_iso: '2026-05-01',
        shearing_interval_days: '365',
        prime_weight_grams: '1200',
        grade_weight_grams: '900',
        harvest_method: 'Pluck',
        staple_length_mm: '80',
        iagarb_score_json: JSON.stringify({
          weightPts: 18,
          bodyTypePts: 17,
          densityLengthPts: 12,
          uniformityPts: 9,
          texturePts: 10,
          furnishingsPts: 6,
          conditionPts: 4,
          evaluatorName: 'Judge',
          evaluationDateIso: '2026-05-01',
        }),
        witnessed_by: 'Sample Witness',
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.animalId).toBe('a-1');
    expect(full.harvestDateIso).toBe('2026-05-01');
    expect(full.shearingIntervalDays).toBe(365);
    expect(full.stapleLengthMm).toBe(80);
    expect(full.harvestMethod).toBe('Pluck');
    expect(full.iagarbScore?.totalPts).toBe(76);
    expect(full.witnessedBy).toBe('Sample Witness');

    const emptyScore = mapWoolHarvestRow(
      { id: 'wh-2', species: 'Sheep', iagarb_score_json: '{}' },
      ctx
    );
    expect(emptyScore.animalId).toBe('');
    expect(emptyScore.harvestDateIso).toBe('');
    expect(emptyScore.iagarbScore).toBeUndefined();

    const missing = mapWoolHarvestRow({ id: 'wh-3', species: 'Sheep' }, ctx);
    expect(missing.iagarbScore).toBeUndefined();
    expect(missing.shearingIntervalDays).toBeUndefined();
    expect(missing.stapleLengthMm).toBeUndefined();
  });

  it('reads mileage fields and omits every invalid odometer value', () => {
    const { ctx } = makeHarness();
    const full = mapMileageLogRow(
      {
        id: 'ml-1',
        species: 'Rabbit',
        date_iso: '2026-03-01',
        purpose: 'Feed Pickup',
        origin: 'Home',
        destination: 'Feed Co',
        round_trip: 1,
        miles: '12.34',
        odometer_start: '100.04',
        odometer_end: '200.06',
        rate_cents_per_mile: '70',
        parking_and_tolls_cents: '5.4',
        linked_show_id: 'sh-1',
        linked_client_id: 'cc-1',
        vehicle_label: 'Truck',
        tax_deductible: 1,
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.dateIso).toBe('2026-03-01');
    expect(full.origin).toBe('Home');
    expect(full.destination).toBe('Feed Co');
    expect(full.miles).toBe(12.3);
    expect(full.odometerStart).toBe(100);
    expect(full.odometerEnd).toBe(200.1);
    expect(full.parkingAndTollsCents).toBe(5);
    expect(full.linkedShowId).toBe('sh-1');
    expect(full.linkedClientId).toBe('cc-1');
    expect(full.vehicleLabel).toBe('Truck');
    expect(full.roundTrip).toBe(true);
    expect(full.taxDeductible).toBe(true);

    const sparse = mapMileageLogRow({ id: 'ml-2', species: 'Rabbit' }, ctx);
    expect(sparse.dateIso).toBe('');
    expect(sparse.origin).toBe('');
    expect(sparse.destination).toBe('');
    expect(sparse.odometerStart).toBeUndefined();
    expect(sparse.odometerEnd).toBeUndefined();
    expect(sparse.parkingAndTollsCents).toBeUndefined();
    expect(sparse.linkedShowId).toBeUndefined();
    expect(sparse.linkedClientId).toBeUndefined();
    expect(sparse.vehicleLabel).toBeUndefined();
    expect(sparse.notes).toBe('');

    const badOdometers: Array<Record<string, unknown>> = [
      { odometer_start: null, odometer_end: null },
      { odometer_start: undefined, odometer_end: undefined },
      { odometer_start: '', odometer_end: '' },
      { odometer_start: 'abc', odometer_end: 'abc' },
      { odometer_start: '-5', odometer_end: '-5' },
    ];
    for (const row of badOdometers) {
      const mapped = mapMileageLogRow({ id: 'ml-3', species: 'Rabbit', ...row }, ctx);
      expect(mapped.odometerStart).toBeUndefined();
      expect(mapped.odometerEnd).toBeUndefined();
    }
  });
});


describe('mapJournalEntryRow', () => {
  it('filters linked animal ids and trims nothing on the way', () => {
    const { ctx } = makeHarness();
    const full = mapJournalEntryRow(
      {
        id: 'j-1',
        species: 'Rabbit',
        entry_date_iso: '2026-01-01',
        title: 'Note',
        body: 'text',
        color_category: 'blue',
        star_rating: '4',
        tags_json: '["health"]',
        pinned: 1,
        linked_animal_ids_json: '["a1", 5, "", "   ", "a2"]',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.entryDateIso).toBe('2026-01-01');
    expect(full.title).toBe('Note');
    expect(full.linkedAnimalIds).toEqual(['a1', 'a2']);
    expect(full.pinned).toBe(true);

    const nonArray = mapJournalEntryRow(
      {
        id: 'j-2',
        species: 'Rabbit',
        linked_animal_ids_json: '{"not":"an array"}',
      },
      ctx
    );
    expect(nonArray.entryDateIso).toBe('');
    expect(nonArray.title).toBe('Journal Entry');
    expect(nonArray.linkedAnimalIds).toBeUndefined();

    const sparse = mapJournalEntryRow({ id: 'j-3', species: 'Rabbit' }, ctx);
    expect(sparse.tags).toEqual([]);
    expect(sparse.linkedAnimalIds).toBeUndefined();
  });
});


describe('judge row mappers', () => {
  it('reads a full judge club and falls back on missing optional fields', () => {
    const full = mapJudgeClubRow({
      id: 'jc-1',
      species: 'Goat',
      club_name: 'County Club',
      sanctioning_body: 'ADGA',
      contact_person: 'Pat',
      role_title: 'Secretary',
      email: 'pat@example.com',
      phone: '555',
      city_state: 'Anytown, ST',
      venue_name: 'Hall',
      notes: 'n',
      created_at: '2026-01-01',
      updated_at: '2026-01-02',
    });
    expect(full).not.toBeNull();
    expect(full?.species).toBe('Goat');
    expect(full?.clubName).toBe('County Club');
    expect(full?.sanctioningBody).toBe('ADGA');
    expect(full?.contactPerson).toBe('Pat');

    const sparse = mapJudgeClubRow({ id: 'jc-2', club_name: 'Local Club' });
    expect(sparse).not.toBeNull();
    expect(sparse?.species).toBe('Rabbit');
    expect(sparse?.sanctioningBody).toBe('ARBA');
    expect(sparse?.contactPerson).toBe('');

    expect(mapJudgeClubRow({ id: 'jc-3', club_name: '' })).toBeNull();
  });

  it('reads a full judge assignment and falls back on missing optional fields', () => {
    const { ctx } = makeHarness();
    const full = mapJudgeAssignmentRow(
      {
        id: 'ja-1',
        species: 'Goat',
        show_name: 'Spring Show',
        club_id: 'jc-1',
        club_name: 'County Club',
        sanctioning_body: 'ADGA',
        show_date_iso: '2026-04-01',
        end_date_iso: '2026-04-02',
        location: 'Hall',
        venue_address: '1 Road',
        assignment_role: 'Judge',
        breeds_assigned: 'Nigerian Dwarf',
        bid_status: 'Submitted',
        bid_submitted_date_iso: '2026-01-01',
        bid_response_due_iso: '2026-02-01',
        contract_status: 'Signed',
        contract_number: 'C-1',
        contract_signed_date_iso: '2026-01-15',
        judging_fee_cents: '20000',
        per_diem_cents: '5000',
        hotel_provided: 1,
        mileage_reimbursement_rate_cents: '70',
        estimated_miles: '120.06',
        actual_miles: '125.04',
        linked_mileage_log_id: 'ml-1',
        fee_paid: 1,
        fee_paid_date_iso: '2026-04-02',
        contract_terms_summary: 'terms',
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full).not.toBeNull();
    expect(full?.species).toBe('Goat');
    expect(full?.showName).toBe('Spring Show');
    expect(full?.clubId).toBe('jc-1');
    expect(full?.sanctioningBody).toBe('ADGA');
    expect(full?.showDateIso).toBe('2026-04-01');
    expect(full?.linkedMileageLogId).toBe('ml-1');
    expect(full?.judgingFeeCents).toBe(20000);
    expect(full?.hotelProvided).toBe(true);

    const sparse = mapJudgeAssignmentRow(
      { id: 'ja-2', show_name: 'Local Show' },
      ctx
    );
    expect(sparse).not.toBeNull();
    expect(sparse?.species).toBe('Rabbit');
    expect(sparse?.sanctioningBody).toBe('ARBA');
    expect(sparse?.clubId).toBeUndefined();
    expect(sparse?.showDateIso).not.toBe('');
    expect(sparse?.linkedMileageLogId).toBeUndefined();

    expect(mapJudgeAssignmentRow({ id: 'ja-3', show_name: '' }, ctx)).toBeNull();
  });

  it('reads a full judge expense and falls back on missing optional fields', () => {
    const { ctx } = makeHarness();
    const full = mapJudgeExpenseRow(
      {
        id: 'je-1',
        species: 'Goat',
        assignment_id: 'ja-1',
        date_iso: '2026-04-01',
        category: 'travel',
        description: 'Fuel',
        vendor: 'Gas Co',
        amount_cents: '45.6',
        reimbursable: 1,
        reimbursed: 1,
        reimbursed_date_iso: '2026-04-10',
        tax_deductible: 1,
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full).not.toBeNull();
    expect(full?.species).toBe('Goat');
    expect(full?.assignmentId).toBe('ja-1');
    expect(full?.dateIso).toBe('2026-04-01');
    expect(full?.description).toBe('Fuel');
    expect(full?.amountCents).toBe(46);
    expect(full?.reimbursable).toBe(true);
    expect(full?.reimbursed).toBe(true);

    const sparse = mapJudgeExpenseRow({ id: 'je-2', description: 'Entry' }, ctx);
    expect(sparse).not.toBeNull();
    expect(sparse?.species).toBe('Rabbit');
    expect(sparse?.assignmentId).toBeUndefined();
    expect(sparse?.dateIso).not.toBe('');
    expect(sparse?.description).toBe('Entry');
    expect(sparse?.amountCents).toBe(0);

    expect(mapJudgeExpenseRow({ id: 'je-3', description: '' }, ctx)).toBeNull();
  });
});
