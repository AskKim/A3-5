/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
// SQLite row writer coverage part 2

import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  BAD_TEXT,
  FULL,
  THUMB,
  TS,
  closeTestDb,
  db,
  freshDb,
  initSqliteTestDb,
  makeBreeding,
  makeClient,
  makeJournal,
  makeJudgeAssignment,
  makeJudgeClub,
  makeJudgeExpense,
  makeMileage,
  makePhoto,
  makeProcessingLog,
  makeReservation,
  makeTask,
  makeWaitlist,
  makeWool,
  makeYouthBook,
  readRow,
  upsertAnimalPhotoRow,
  upsertAnimalReservationRow,
  upsertBreedingRow,
  upsertClientContactRow,
  upsertJournalEntryRow,
  upsertJudgeAssignmentRow,
  upsertJudgeClubRow,
  upsertJudgeExpenseRow,
  upsertMileageLogRow,
  upsertProcessingLogRow,
  upsertTaskRow,
  upsertWaitlistEntryRow,
  upsertWoolHarvestRow,
  upsertYouthProjectBookRow,
} from './sqliteRowWritersCoverage.helper';
import type { AnimalReservation, BreedingRecord, ClientContact, JournalEntry, JudgeAssignment, JudgeClubContact, JudgeExpense, MileageLog, ProcessingLog, WaitlistEntry, WoolHarvest, WorkspaceTask, YouthProjectBook } from './sqliteRowWritersCoverage.helper';

beforeAll(initSqliteTestDb);

afterEach(() => {
  closeTestDb();
});


describe('upsertAnimalPhotoRow', () => {
  it('keeps stored images on a blank incoming value and reads missing columns individually', () => {
    freshDb();
    upsertAnimalPhotoRow(db, makePhoto('p-1'));
    upsertAnimalPhotoRow(db, makePhoto('p-0', { dataUrl: '', thumbnailDataUrl: '', isPrimary: false }));
    expect(readRow('animal_photos', 'p-0').is_primary).toBe(0);
    upsertAnimalPhotoRow(db, makePhoto('p-0', { dataUrl: '', thumbnailDataUrl: '' }));
    expect(readRow('animal_photos', 'p-0').data_url).toBe('');
    expect(readRow('animal_photos', 'p-0').thumbnail_data_url).toBe('');
    expect(readRow('animal_photos', 'p-1').data_url).toBe(FULL);

    upsertAnimalPhotoRow(db, makePhoto('p-1', { dataUrl: '', thumbnailDataUrl: '' }));
    expect(readRow('animal_photos', 'p-1').data_url).toBe(FULL);
    expect(readRow('animal_photos', 'p-1').thumbnail_data_url).toBe(THUMB);

    upsertAnimalPhotoRow(db, makePhoto('p-1', { dataUrl: '', thumbnailDataUrl: THUMB }));
    expect(readRow('animal_photos', 'p-1').data_url).toBe(FULL);

    upsertAnimalPhotoRow(db, makePhoto('p-1', { dataUrl: FULL, thumbnailDataUrl: '' }));
    expect(readRow('animal_photos', 'p-1').thumbnail_data_url).toBe(THUMB);

    upsertAnimalPhotoRow(db, makePhoto('p-new', { dataUrl: '', thumbnailDataUrl: '' }));
    const row = readRow('animal_photos', 'p-new');
    expect(row.data_url).toBe('');
    expect(row.thumbnail_data_url).toBe('');
    expect(row.is_primary).toBe(1);
  });
});


describe('upsertBreedingRow', () => {
  it('writes blanks, invalid and negative values as defaults and rounds positives', () => {
    freshDb();
    upsertBreedingRow(db, {
      ...makeBreeding('b-1'),
      weanedDateIso: undefined,
      serviceFeeCents: undefined,
      serviceFeeDirection: undefined,
      ultrasoundDateIso: undefined,
      ultrasoundResult: undefined,
      ultrasoundFetalCount: undefined,
      ultrasoundProjectedDueIso: undefined,
      palpationDateIso: undefined,
      palpationResult: undefined,
      litterWeightMilestones: undefined,
    } as unknown as BreedingRecord);
    let row = readRow('breedings', 'b-1');
    expect(row.weaned_date_iso).toBe('');
    expect(row.service_fee_cents).toBe(0);
    expect(row.service_fee_direction).toBe('none');
    expect(row.ultrasound_fetal_count).toBe(0);
    expect(row.litter_weight_milestones_json).toBe('[]');

    upsertBreedingRow(db, {
      ...makeBreeding('b-2'),
      weanedDateIso: '2026-03-01',
      serviceFeeCents: -5,
      serviceFeeDirection: 'paid',
      ultrasoundDateIso: '2026-02-20',
      ultrasoundResult: 'Positive',
      ultrasoundFetalCount: -2,
      ultrasoundProjectedDueIso: '2026-03-04',
      palpationDateIso: '2026-02-15',
      palpationResult: 'Probably pregnant',
      litterWeightMilestones: [],
      offspringCreated: true,
    } as unknown as BreedingRecord);
    row = readRow('breedings', 'b-2');
    expect(row.service_fee_cents).toBe(0);
    expect(row.service_fee_direction).toBe('paid');
    expect(row.ultrasound_result).toBe('Positive');
    expect(row.ultrasound_fetal_count).toBe(0);
    expect(row.offspring_created).toBe(1);

    upsertBreedingRow(db, {
      ...makeBreeding('b-3'),
      serviceFeeCents: 150.6,
      ultrasoundFetalCount: 4.6,
    } as BreedingRecord);
    row = readRow('breedings', 'b-3');
    expect(row.service_fee_cents).toBe(151);
    expect(row.ultrasound_fetal_count).toBe(5);
  });
});


describe('upsertTaskRow', () => {
  it('writes a sparse task and a completed filled task', () => {
    freshDb();
    upsertTaskRow(db, {
      ...makeTask('t-1'),
      startDateIso: undefined,
      completed: false,
    } as unknown as WorkspaceTask);
    expect(readRow('workspace_tasks', 't-1').start_date_iso).toBe('');
    expect(readRow('workspace_tasks', 't-1').completed).toBe(0);

    upsertTaskRow(db, { ...makeTask('t-2'), startDateIso: '2026-02-01', completed: true });
    expect(readRow('workspace_tasks', 't-2').start_date_iso).toBe('2026-02-01');
    expect(readRow('workspace_tasks', 't-2').completed).toBe(1);
  });
});


describe('upsertProcessingLogRow', () => {
  it('defaults blanks, invalid values and out-of-range counts', () => {
    freshDb();
    upsertProcessingLogRow(db, {
      id: 'pl-1',
      species: 'Rabbit',
      title: undefined,
      linkedAnimalId: undefined,
      linkedBreedingId: undefined,
      scheduledDateIso: undefined,
      harvestDateIso: undefined,
      status: 'bogus',
      animalCount: BAD_TEXT,
      liveWeightGrams: BAD_TEXT,
      dressedWeightGrams: -1,
      dressOutPercent: BAD_TEXT,
      peltCount: -1,
      peltGrade: 'bogus',
      peltColorNotes: undefined,
      processingCostCents: undefined,
      meatValueCents: undefined,
      peltValueCents: undefined,
      notes: undefined,
      createdAt: TS,
      updatedAt: TS,
    } as unknown as ProcessingLog);
    const row = readRow('processing_logs', 'pl-1');
    expect(row.title).toBe('');
    expect(row.linked_animal_id).toBe('');
    expect(row.status).toBe('Processed');
    expect(row.animal_count).toBe(1);
    expect(row.live_weight_grams).toBe(0);
    expect(row.dressed_weight_grams).toBe(0);
    expect(row.dress_out_percent).toBe(0);
    expect(row.pelt_count).toBe(0);
    expect(row.pelt_grade).toBe('');
    expect(row.processing_cost_cents).toBe(0);
    expect(row.meat_value_cents).toBe(0);
    expect(row.pelt_value_cents).toBe(0);
  });

  it('rounds positive fields and treats a zero count and negative percent as defaults', () => {
    freshDb();
    upsertProcessingLogRow(db, {
      ...makeProcessingLog('pl-2'),
      animalCount: 0,
      dressOutPercent: -10,
      processingCostCents: -1,
      meatValueCents: -1,
      peltValueCents: -1,
    } as ProcessingLog);
    let row = readRow('processing_logs', 'pl-2');
    expect(row.animal_count).toBe(1);
    expect(row.dress_out_percent).toBe(0);
    expect(row.processing_cost_cents).toBe(0);
    expect(row.meat_value_cents).toBe(0);
    expect(row.pelt_value_cents).toBe(0);

    upsertProcessingLogRow(db, {
      ...makeProcessingLog('pl-3'),
      title: 'Batch',
      linkedAnimalId: 'a-1',
      linkedBreedingId: 'b-1',
      scheduledDateIso: '2026-02-01',
      harvestDateIso: '2026-02-02',
      status: 'Scheduled',
      animalCount: 2.6,
      liveWeightGrams: 4000.4,
      dressedWeightGrams: 2000.6,
      dressOutPercent: 50.5,
      peltCount: 2.4,
      peltGrade: 'Prime',
      peltColorNotes: 'white',
      processingCostCents: 100.6,
      meatValueCents: 200.4,
      peltValueCents: 50.5,
      notes: 'note',
    } as ProcessingLog);
    row = readRow('processing_logs', 'pl-3');
    expect(row.animal_count).toBe(3);
    expect(row.live_weight_grams).toBe(4000);
    expect(row.dressed_weight_grams).toBe(2001);
    expect(row.dress_out_percent).toBe(50.5);
    expect(row.pelt_grade).toBe('Prime');
    expect(row.processing_cost_cents).toBe(101);
    expect(row.meat_value_cents).toBe(200);
    expect(row.pelt_value_cents).toBe(51);
    expect(row.scheduled_date_iso).toBe('2026-02-01');
    expect(row.pelt_color_notes).toBe('white');
  });
});


describe('upsertYouthProjectBookRow', () => {
  it('defaults blanks, invalid numbers and non-array lists, then keeps completed values', () => {
    freshDb();
    upsertYouthProjectBookRow(db, {
      id: 'yp-1',
      species: 'Rabbit',
      organization: 'bogus',
      projectTitle: undefined,
      memberName: undefined,
      clubOrChapter: undefined,
      leaderOrAdvisor: undefined,
      projectYear: undefined,
      startDateIso: undefined,
      endDateIso: undefined,
      status: 'Active',
      linkedAnimalIds: 'nope',
      linkedBreedingIds: 'nope',
      startingInventoryValueCents: BAD_TEXT,
      endingInventoryValueCents: -1,
      feedLogs: 'nope',
      goalsAndReflection: undefined,
      showAndCommunityNotes: undefined,
      notes: undefined,
      createdAt: TS,
      updatedAt: TS,
    } as unknown as YouthProjectBook);
    let row = readRow('youth_project_books', 'yp-1');
    expect(row.organization).toBe('4-H');
    expect(row.project_title).toBe('');
    expect(row.member_name).toBe('');
    expect(row.status).toBe('Active');
    expect(row.linked_animal_ids_json).toBe('[]');
    expect(row.linked_breeding_ids_json).toBe('[]');
    expect(row.starting_inventory_value_cents).toBe(0);
    expect(row.ending_inventory_value_cents).toBe(0);
    expect(row.feed_logs_json).toBe('[]');

    upsertYouthProjectBookRow(db, {
      ...makeYouthBook('yp-2'),
      organization: 'FFA',
      projectTitle: 'Pen',
      memberName: 'Ada',
      clubOrChapter: 'Club',
      leaderOrAdvisor: 'Leader',
      projectYear: '2026',
      startDateIso: '2026-01-01',
      endDateIso: '2026-06-01',
      status: 'Completed',
      linkedAnimalIds: ['a-1'],
      linkedBreedingIds: ['b-1'],
      startingInventoryValueCents: 100.4,
      endingInventoryValueCents: 150.6,
      feedLogs: [],
      goalsAndReflection: 'goal',
      showAndCommunityNotes: 'show',
      notes: 'note',
    });
    row = readRow('youth_project_books', 'yp-2');
    expect(row.organization).toBe('FFA');
    expect(row.status).toBe('Completed');
    expect(row.linked_animal_ids_json).toBe('["a-1"]');
    expect(row.starting_inventory_value_cents).toBe(100);
    expect(row.ending_inventory_value_cents).toBe(151);
    expect(row.goals_and_reflection).toBe('goal');
  });
});


describe('upsertClientContactRow', () => {
  it('defaults blanks, invalid contact kinds and non-array tags, then keeps filled values', () => {
    freshDb();
    upsertClientContactRow(db, {
      id: 'cc-1',
      species: 'Rabbit',
      fullName: undefined,
      ranchOrHerdName: undefined,
      email: undefined,
      phone: undefined,
      preferredContact: 'bogus',
      clientKind: 'bogus',
      cityState: undefined,
      shippingAddress: undefined,
      tags: 'nope',
      notes: undefined,
      createdAt: TS,
      updatedAt: TS,
    } as unknown as ClientContact);
    let row = readRow('client_contacts', 'cc-1');
    expect(row.full_name).toBe('');
    expect(row.preferred_contact).toBe('sms');
    expect(row.client_kind).toBe('pet_buyer');
    expect(row.tags_json).toBe('[]');

    upsertClientContactRow(db, {
      ...makeClient('cc-2'),
      fullName: 'Ada',
      ranchOrHerdName: 'Ranch',
      email: 'a@b.test',
      phone: '555',
      preferredContact: 'email',
      clientKind: 'show_breeder',
      cityState: 'Town, ST',
      shippingAddress: '1 Road',
      tags: ['repeat'],
      notes: 'note',
    });
    row = readRow('client_contacts', 'cc-2');
    expect(row.full_name).toBe('Ada');
    expect(row.preferred_contact).toBe('email');
    expect(row.client_kind).toBe('show_breeder');
    expect(row.tags_json).toBe('["repeat"]');
    expect(row.shipping_address).toBe('1 Road');
  });
});


describe('upsertWaitlistEntryRow', () => {
  it('normalises sex, rank, status, intent and budget for invalid and filled values', () => {
    freshDb();
    upsertWaitlistEntryRow(db, {
      id: 'wl-1',
      species: 'Rabbit',
      clientId: undefined,
      clientName: undefined,
      priorityRank: BAD_TEXT,
      status: 'bogus',
      intent: 'bogus',
      desiredBreed: undefined,
      desiredVariety: undefined,
      preferredSex: 'Any',
      preferredBreedingId: undefined,
      requestedByDateIso: undefined,
      inquiryDateIso: undefined,
      followUpDateIso: undefined,
      lastContactedDateIso: undefined,
      maxBudgetCents: undefined,
      notes: undefined,
      createdAt: TS,
      updatedAt: TS,
    } as unknown as WaitlistEntry);
    let row = readRow('waitlist_entries', 'wl-1');
    expect(row.client_id).toBe('');
    expect(row.priority_rank).toBe(1);
    expect(row.status).toBe('Active');
    expect(row.intent).toBe('Show / Breeding');
    expect(row.preferred_sex).toBe('Any');
    expect(row.max_budget_cents).toBe(0);

    upsertWaitlistEntryRow(db, {
      ...makeWaitlist('wl-2'),
      priorityRank: -2,
      preferredSex: 'Other' as never,
      maxBudgetCents: -5,
      clientId: 'c-1',
      clientName: 'Ada',
      desiredBreed: 'Rex',
      desiredVariety: 'Castor',
      preferredBreedingId: 'b-1',
      requestedByDateIso: '2026-02-01',
      inquiryDateIso: '2026-02-02',
      followUpDateIso: '2026-02-03',
      lastContactedDateIso: '2026-02-04',
      notes: 'note',
    } as WaitlistEntry);
    row = readRow('waitlist_entries', 'wl-2');
    expect(row.priority_rank).toBe(1);
    expect(row.preferred_sex).toBe('Any');
    expect(row.max_budget_cents).toBe(0);
    expect(row.desired_breed).toBe('Rex');
    expect(row.last_contacted_date_iso).toBe('2026-02-04');

    for (const [id, sex] of [['wl-3', 'Male'], ['wl-4', 'Female']] as const) {
      upsertWaitlistEntryRow(db, { ...makeWaitlist(id), preferredSex: sex });
      expect(readRow('waitlist_entries', id).preferred_sex).toBe(sex);
    }

    upsertWaitlistEntryRow(db, {
      ...makeWaitlist('wl-5'),
      priorityRank: 3.6,
      maxBudgetCents: 5000.6,
    });
    row = readRow('waitlist_entries', 'wl-5');
    expect(row.priority_rank).toBe(4);
    expect(row.max_budget_cents).toBe(5001);
  });
});


describe('upsertAnimalReservationRow', () => {
  it('defaults blanks and invalid numbers, and keeps rounded filled values', () => {
    freshDb();
    upsertAnimalReservationRow(db, {
      id: 'ar-1',
      species: 'Rabbit',
      agreementNumber: undefined,
      clientId: undefined,
      clientName: undefined,
      waitlistEntryId: undefined,
      animalId: undefined,
      breedingId: undefined,
      pickOrder: 0,
      itemLabel: undefined,
      status: 'bogus',
      reservedDateIso: undefined,
      holdExpiresDateIso: undefined,
      totalPriceCents: BAD_TEXT,
      depositRequiredCents: -1,
      depositPaidCents: BAD_TEXT,
      depositDueDateIso: undefined,
      depositPaidDateIso: undefined,
      pickupScheduledDateIso: undefined,
      completedDateIso: undefined,
      balanceReminderDateIso: undefined,
      paymentMethod: undefined,
      ledgerEntryId: undefined,
      termsSummary: undefined,
      healthGuaranteeNotes: undefined,
      notes: undefined,
      createdAt: TS,
      updatedAt: TS,
    } as unknown as AnimalReservation);
    let row = readRow('animal_reservations', 'ar-1');
    expect(row.agreement_number).toBe('');
    expect(row.pick_order).toBe(0);
    expect(row.status).toBe('Pending Deposit');
    expect(row.total_price_cents).toBe(0);
    expect(row.deposit_required_cents).toBe(0);
    expect(row.deposit_paid_cents).toBe(0);

    upsertAnimalReservationRow(db, {
      ...makeReservation('ar-2'),
      agreementNumber: 'SA-2',
      clientId: 'c-1',
      clientName: 'Ada',
      waitlistEntryId: 'wl-1',
      animalId: 'a-1',
      breedingId: 'b-1',
      pickOrder: -2,
      itemLabel: 'Pick',
      status: 'Picked Up / Completed',
      reservedDateIso: '2026-02-01',
      holdExpiresDateIso: '2026-02-08',
      totalPriceCents: 6000.4,
      depositRequiredCents: 5000.6,
      depositPaidCents: 2500.4,
      depositDueDateIso: '2026-02-02',
      depositPaidDateIso: '2026-02-03',
      pickupScheduledDateIso: '2026-03-01',
      completedDateIso: '2026-03-02',
      balanceReminderDateIso: '2026-02-20',
      paymentMethod: 'cash',
      ledgerEntryId: 'le-1',
      termsSummary: 'terms',
      healthGuaranteeNotes: 'health',
      notes: 'note',
    });
    row = readRow('animal_reservations', 'ar-2');
    expect(row.pick_order).toBe(0);
    expect(row.status).toBe('Picked Up / Completed');
    expect(row.total_price_cents).toBe(6000);
    expect(row.deposit_required_cents).toBe(5001);
    expect(row.deposit_paid_cents).toBe(2500);
    expect(row.payment_method).toBe('cash');
    expect(row.health_guarantee_notes).toBe('health');

    upsertAnimalReservationRow(db, { ...makeReservation('ar-3'), pickOrder: 2.6 });
    expect(readRow('animal_reservations', 'ar-3').pick_order).toBe(3);
  });
});


describe('upsertWoolHarvestRow', () => {
  it('defaults blanks, invalid and negative values, and keeps positive measurements', () => {
    freshDb();
    upsertWoolHarvestRow(db, {
      id: 'wh-1',
      species: 'Rabbit',
      animalId: undefined,
      harvestDateIso: undefined,
      shearingIntervalDays: '5' as unknown as number,
      primeWeightGrams: BAD_TEXT,
      gradeWeightGrams: -1,
      harvestMethod: 'bogus',
      stapleLengthMm: '20' as unknown as number,
      iagarbScore: undefined,
      witnessedBy: undefined,
      notes: undefined,
      createdAt: TS,
      updatedAt: TS,
    } as unknown as WoolHarvest);
    let row = readRow('wool_harvests', 'wh-1');
    expect(row.animal_id).toBe('');
    expect(row.shearing_interval_days).toBe(0);
    expect(row.prime_weight_grams).toBe(0);
    expect(row.grade_weight_grams).toBe(0);
    expect(row.harvest_method).toBe('Shear');
    expect(row.staple_length_mm).toBe(0);
    expect(row.iagarb_score_json).toBe('{}');

    upsertWoolHarvestRow(db, {
      ...makeWool('wh-2'),
      shearingIntervalDays: -1,
      stapleLengthMm: -1,
      primeWeightGrams: -1,
      gradeWeightGrams: 0,
      iagarbScore: { weightPts: 20 } as never,
    } as unknown as WoolHarvest);
    row = readRow('wool_harvests', 'wh-2');
    expect(row.shearing_interval_days).toBe(0);
    expect(row.staple_length_mm).toBe(0);
    expect(row.prime_weight_grams).toBe(0);
    expect(row.iagarb_score_json).not.toBe('{}');

    upsertWoolHarvestRow(db, {
      ...makeWool('wh-3'),
      animalId: 'a-1',
      harvestDateIso: '2026-02-01',
      shearingIntervalDays: 180.6,
      primeWeightGrams: 100.4,
      gradeWeightGrams: 20.6,
      harvestMethod: 'Brush / Comb',
      stapleLengthMm: 25.5,
      iagarbScore: { weightPts: 20 } as never,
      witnessedBy: 'Ada',
      notes: 'note',
    } as WoolHarvest);
    row = readRow('wool_harvests', 'wh-3');
    expect(row.shearing_interval_days).toBe(181);
    expect(row.prime_weight_grams).toBe(100);
    expect(row.grade_weight_grams).toBe(21);
    expect(row.harvest_method).toBe('Brush / Comb');
    expect(row.staple_length_mm).toBe(25.5);
    expect(row.witnessed_by).toBe('Ada');
  });
});


describe('upsertMileageLogRow', () => {
  it('defaults blanks, invalid and negative values, and keeps rounded filled values', () => {
    freshDb();
    upsertMileageLogRow(db, {
      id: 'ml-1',
      species: 'Rabbit',
      dateIso: undefined,
      purpose: 'bogus',
      origin: undefined,
      destination: undefined,
      roundTrip: false,
      miles: BAD_TEXT,
      odometerStart: undefined,
      odometerEnd: null as unknown as number,
      rateCentsPerMile: BAD_TEXT,
      parkingAndTollsCents: undefined,
      linkedShowId: undefined,
      linkedClientId: undefined,
      vehicleLabel: undefined,
      taxDeductible: false,
      notes: undefined,
      createdAt: TS,
      updatedAt: TS,
    } as unknown as MileageLog);
    let row = readRow('mileage_logs', 'ml-1');
    expect(row.date_iso).toBe('');
    expect(row.purpose).toBe('Show Travel');
    expect(row.origin).toBe('');
    expect(row.round_trip).toBe(0);
    expect(row.miles).toBe(0);
    expect(row.odometer_start).toBeNull();
    expect(row.odometer_end).toBeNull();
    expect(row.rate_cents_per_mile).toBe(70);
    expect(row.parking_and_tolls_cents).toBe(0);
    expect(row.tax_deductible).toBe(0);

    upsertMileageLogRow(db, {
      ...makeMileage('ml-2'),
      roundTrip: false,
      miles: -1,
      odometerStart: -1,
      odometerEnd: 'abc' as unknown as number,
      rateCentsPerMile: -2,
      parkingAndTollsCents: -3,
      taxDeductible: true,
    } as MileageLog);
    row = readRow('mileage_logs', 'ml-2');
    expect(row.round_trip).toBe(0);
    expect(row.miles).toBe(0);
    expect(row.odometer_start).toBeNull();
    expect(row.odometer_end).toBeNull();
    expect(row.rate_cents_per_mile).toBe(70);
    expect(row.parking_and_tolls_cents).toBe(0);
    expect(row.tax_deductible).toBe(1);

    upsertMileageLogRow(db, {
      ...makeMileage('ml-3'),
      dateIso: '2026-02-01',
      purpose: 'Show Travel',
      origin: 'Home',
      destination: 'Fair',
      roundTrip: true,
      miles: 12.345,
      odometerStart: 100.25,
      odometerEnd: 112.6,
      rateCentsPerMile: 67.6,
      parkingAndTollsCents: 5.6,
      linkedShowId: 's-1',
      linkedClientId: 'c-1',
      vehicleLabel: 'Truck',
      notes: 'note',
      taxDeductible: undefined as unknown as boolean,
    });
    row = readRow('mileage_logs', 'ml-3');
    expect(row.round_trip).toBe(1);
    expect(row.miles).toBe(12.3);
    expect(row.odometer_start).toBe(100.3);
    expect(row.odometer_end).toBe(112.6);
    expect(row.rate_cents_per_mile).toBe(68);
    expect(row.parking_and_tolls_cents).toBe(6);
    expect(row.linked_show_id).toBe('s-1');
    expect(row.vehicle_label).toBe('Truck');
    expect(row.tax_deductible).toBe(1);

    upsertMileageLogRow(db, { ...makeMileage('ml-4'), rateCentsPerMile: 0, parkingAndTollsCents: 0 });
    row = readRow('mileage_logs', 'ml-4');
    expect(row.rate_cents_per_mile).toBe(0);
    expect(row.parking_and_tolls_cents).toBe(0);
  });
});


describe('upsertJournalEntryRow', () => {
  it('defaults blanks, invalid categories and non-array lists, then keeps filled values', () => {
    freshDb();
    upsertJournalEntryRow(db, {
      id: 'je-1',
      species: 'Rabbit',
      entryDateIso: undefined,
      title: undefined,
      body: undefined,
      colorCategory: 'bogus',
      starRating: 'bogus' as unknown as number,
      tags: 'nope',
      pinned: false,
      linkedAnimalIds: 'nope',
      createdAt: TS,
      updatedAt: TS,
    } as unknown as JournalEntry);
    let row = readRow('journal_entries', 'je-1');
    expect(row.entry_date_iso).toBe('');
    expect(row.title).toBe('Journal Entry');
    expect(row.body).toBe('');
    expect(row.color_category).toBe('sage');
    expect(row.star_rating).toBe(0);
    expect(row.tags_json).toBe('["nope"]');
    expect(row.pinned).toBe(0);
    expect(row.linked_animal_ids_json).toBe('[]');

    upsertJournalEntryRow(db, {
      ...makeJournal('je-2'),
      entryDateIso: '2026-02-01',
      title: 'Note',
      body: 'Body',
      colorCategory: 'sky',
      starRating: 4,
      tags: ['tag'],
      pinned: true,
      linkedAnimalIds: ['a-1'],
    } as JournalEntry);
    row = readRow('journal_entries', 'je-2');
    expect(row.title).toBe('Note');
    expect(row.body).toBe('Body');
    expect(row.color_category).toBe('sky');
    expect(row.star_rating).toBe(4);
    expect(row.tags_json).toBe('["tag"]');
    expect(row.pinned).toBe(1);
    expect(row.linked_animal_ids_json).toBe('["a-1"]');
  });
});


describe('judge writers', () => {
  it('writes normalized judge clubs and falls back when the normalizer rejects the row', () => {
    freshDb();
    upsertJudgeClubRow(db, makeJudgeClub('jc-1'));
    let row = readRow('judge_clubs', 'jc-1');
    expect(row.club_name).toBe('River Valley');
    expect(row.sanctioning_body).toBe('ARBA');

    upsertJudgeClubRow(db, {
      ...makeJudgeClub('jc-2'),
      sanctioningBody: undefined,
      contactPerson: undefined,
      roleTitle: undefined,
      email: undefined,
      phone: undefined,
      cityState: undefined,
      venueName: undefined,
      notes: undefined,
      clubName: '',
    } as unknown as JudgeClubContact);
    row = readRow('judge_clubs', 'jc-2');
    expect(row.club_name).toBe('');
    expect(row.sanctioning_body).toBe('ARBA');
    expect(row.contact_person).toBe('');
  });

  it('writes normalized judge assignments and falls back when the normalizer rejects the row', () => {
    freshDb();
    upsertJudgeAssignmentRow(db, {
      ...makeJudgeAssignment('ja-1'),
      clubId: 'jc-1',
      clubName: 'River Valley',
      location: 'Fair',
      venueAddress: '1 Road',
      assignmentRole: 'Judge',
      breedsAssigned: 'Rex',
      bidSubmittedDateIso: '2026-01-01',
      bidResponseDueIso: '2026-01-15',
      contractNumber: 'C-1',
      contractSignedDateIso: '2026-01-20',
      judgingFeeCents: 50000,
      perDiemCents: 5000,
      hotelProvided: true,
      linkedMileageLogId: 'ml-1',
      feePaid: true,
      feePaidDateIso: '2026-04-02',
      contractTermsSummary: 'terms',
      notes: 'note',
    });
    let row = readRow('judge_assignments', 'ja-1');
    expect(row.club_id).toBe('jc-1');
    expect(row.hotel_provided).toBe(1);
    expect(row.fee_paid).toBe(1);
    expect(row.linked_mileage_log_id).toBe('ml-1');
    expect(row.contract_terms_summary).toBe('terms');

    upsertJudgeAssignmentRow(db, {
      ...makeJudgeAssignment('ja-2'),
      showName: '',
      sanctioningBody: undefined,
      clubId: undefined,
      clubName: undefined,
      showDateIso: undefined,
      endDateIso: undefined,
      location: undefined,
      venueAddress: undefined,
      assignmentRole: undefined,
      breedsAssigned: undefined,
      bidSubmittedDateIso: undefined,
      bidResponseDueIso: undefined,
      contractNumber: undefined,
      contractSignedDateIso: undefined,
      linkedMileageLogId: undefined,
      feePaidDateIso: undefined,
      contractTermsSummary: undefined,
      notes: undefined,
      hotelProvided: false,
      feePaid: false,
    } as unknown as JudgeAssignment);
    row = readRow('judge_assignments', 'ja-2');
    expect(row.show_name).toBe('');
    expect(row.sanctioning_body).toBe('ARBA');
    expect(row.hotel_provided).toBe(0);
    expect(row.fee_paid).toBe(0);
    expect(row.club_id).toBe('');
  });

  it('writes normalized judge expenses and falls back when the normalizer rejects the row', () => {
    freshDb();
    upsertJudgeExpenseRow(db, {
      ...makeJudgeExpense('jx-1'),
      assignmentId: 'ja-1',
      dateIso: '2026-02-01',
      category: 'Lodging / Hotel',
      description: 'Hotel',
      vendor: 'Hotel Co',
      amountCents: 1500,
      reimbursable: true,
      reimbursed: true,
      reimbursedDateIso: '2026-02-10',
      taxDeductible: true,
      notes: 'note',
    });
    let row = readRow('judge_expenses', 'jx-1');
    expect(row.assignment_id).toBe('ja-1');
    expect(row.vendor).toBe('Hotel Co');
    expect(row.amount_cents).toBe(1500);
    expect(row.reimbursable).toBe(1);
    expect(row.reimbursed).toBe(1);
    expect(row.tax_deductible).toBe(1);

    upsertJudgeExpenseRow(db, {
      ...makeJudgeExpense('jx-2'),
      description: '',
      assignmentId: undefined,
      dateIso: undefined,
      category: 'Other',
      vendor: undefined,
      reimbursable: false,
      reimbursed: false,
      reimbursedDateIso: undefined,
      taxDeductible: false,
      notes: undefined,
    } as unknown as JudgeExpense);
    row = readRow('judge_expenses', 'jx-2');
    expect(row.description).toBe('');
    expect(row.assignment_id).toBe('');
    expect(row.reimbursable).toBe(0);
    expect(row.reimbursed).toBe(0);
    expect(row.tax_deductible).toBe(0);
  });
});
