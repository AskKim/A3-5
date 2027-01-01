import { describe, expect, it } from 'vitest';
import { makeAnimal, makeSettings } from './testFixtures';
import {
  buildBarnSitterSheetHtml,
  buildBarnSitterSheetRows,
} from '../barnSitterSheet';

describe('barnSitterSheet rows', () => {
  it('orders by cage row and keeps care fields', () => {
    const animals = [
      makeAnimal('b', { name: 'Birch', cageLocation: 'Hutch B', waterNotes: 'Water twice daily' } as any),
      makeAnimal('a', { name: 'Amber', cageLocation: 'Hutch A' }),
    ];
    const cages = [
      { id: 'c-a', species: 'Rabbit', label: 'Hutch A', section: 'Row 1', capacity: 1, notes: 'Shade', dailyRationNote: '4 oz pellets', createdAt: '', updatedAt: '' },
      { id: 'c-b', species: 'Rabbit', label: 'Hutch B', section: 'Row 2', capacity: 1, notes: 'Water bowl', dailyRationNote: '2 oz pellets', createdAt: '', updatedAt: '' },
    ] as any;
    const rows = buildBarnSitterSheetRows({ animals, cages, speciesName: 'Rabbit' });
    expect(rows.map((r) => r.name)).toEqual(['Amber', 'Birch']);
    expect(rows[0].feedScoopAmount).toBe('4 oz pellets');
    expect(rows[1].waterNotes).toBe('Water twice daily');
  });

  it('includes active medications with dosing times', () => {
    const animals = [makeAnimal('a', { name: 'Amber', cageLocation: 'Hutch A' })];
    const logs = [
      { id: 'l1', species: 'Rabbit', animalId: 'a', dateIso: '2026-01-01', type: 'Health / Vet', title: 'Health / Vet', weightGrams: 0, showLegEarned: false, medicationName: 'Ivermectin', dosage: '0.1 ml', administrationRoute: 'oral', dosingTime: '08:00', notes: '', createdAt: '', updatedAt: '' },
    ] as any;
    const rows = buildBarnSitterSheetRows({ animals, careLogs: logs, speciesName: 'Rabbit' });
    expect(rows[0].medications).toHaveLength(1);
    expect(rows[0].medications[0]).toMatchObject({ name: 'Ivermectin', dosage: '0.1 ml', route: 'oral', time: '08:00' });
  });

  it('is empty-safe and invalid-input safe', () => {
    expect(buildBarnSitterSheetRows(undefined as any).length).toBe(0);
    const doc = buildBarnSitterSheetHtml(null as any);
    expect(doc.empty).toBe(true);
    expect(doc.rows).toEqual([]);
  });

  it('renders emergency contacts and no financial fields', () => {
    const settings = makeSettings({ breederName: 'Vet Clinic', breederPhone: '555-1234' });
    const animals = [makeAnimal('a', { name: 'Amber', salePriceCents: 12345, buyerName: 'Buyer' } as any)];
    const doc = buildBarnSitterSheetHtml({ animals, settings, emergencyContacts: [{ name: 'Emergency Vet', phone: '555-9999' }], speciesName: 'Rabbit', workspaceName: settings.workspaceName });
    expect(doc.html).toContain('Emergency Vet');
    expect(doc.html).toContain('555-9999');
    // ensure phone still allowed
    expect(doc.html).not.toContain('12345');
    expect(doc.html).not.toContain('Buyer');
  });

  it('filters care logs to active medications the sitter must give today', () => {
    const animals = [makeAnimal('a', { name: 'Amber', cageLocation: 'Hutch A' })];
    const base = {
      species: 'Rabbit',
      animalId: 'a',
      dateIso: '2026-01-01',
      type: 'Health / Vet',
      title: 'Health / Vet',
      weightGrams: 0,
      showLegEarned: false,
      notes: '',
      createdAt: '',
      updatedAt: '',
    };
    const logs = [
      { ...base, id: 'deleted', medicationName: 'Deleted Med', deletedAtIso: '2026-01-02' },
      { ...base, id: 'archived', medicationName: 'Archived Med', archived: true },
      { ...base, id: 'expired', medicationName: 'Expired Med', withdrawalClearDateIso: '2020-01-01' },
      { ...base, id: 'note', type: 'Journal Note', title: '', dosage: '' },
      {
        ...base,
        id: 'active',
        medicationName: 'Ivermectin',
        dosage: '0.1 ml',
        administrationRoute: 'Oral',
        doseTime: '08:00',
        withdrawalClearDateIso: '2099-01-02',
      },
      {
        ...base,
        id: 'duplicate',
        medicationName: 'ivermectin',
        dosage: '0.1 ML',
        administrationRoute: 'Oral',
        time: '08:00',
      },
      {
        ...base,
        id: 'dose-only',
        medicationName: '',
        dosage: '2 scoops',
        activeMedication: true,
      },
    ];
    const rows = buildBarnSitterSheetRows({ animals, careLogs: logs, speciesName: 'Rabbit' });
    expect(rows[0].medications).toEqual([
      {
        name: 'Ivermectin',
        dosage: '0.1 ml',
        route: 'Oral',
        time: '08:00',
        clearOnIso: '2099-01-02',
      },
      { name: 'Medication', dosage: '2 scoops', route: '', time: '', clearOnIso: '' },
    ]);
  });

  it('includes animal-level medication arrays and keeps the first whole-record duplicate', () => {
    const animal = makeAnimal('a', {
      name: 'Amber',
      medications: [
        { name: 'Penicillin', dosage: '1 ml', route: 'IM', dosingTime: '07:00', clearOnIso: '2099-02-01' },
        { medication: 'Penicillin', dose: '1 ml', time: '07:00', clearOnIso: '2099-02-01' },
        null,
      ],
    } as any);
    const rows = buildBarnSitterSheetRows({ animals: [animal] });
    expect(rows[0].medications).toEqual([
      { name: 'Penicillin', dosage: '1 ml', route: 'IM', time: '07:00', clearOnIso: '2099-02-01' },
    ]);
  });

  it('prefers the primary photo, then the first photo, and falls back through photo fields', () => {
    const animals = [
      makeAnimal('a', { name: 'Amber' }),
      makeAnimal('b', { name: 'Birch' }),
      makeAnimal('c', { name: 'Cedar' }),
      makeAnimal('d', { name: 'Dune' }),
    ];
    const photos = [
      { animalId: 'a', isPrimary: false, dataUrl: 'first' },
      { animalId: 'a', isPrimary: true, dataUrl: 'primary' },
      { animalId: 'b', isPrimary: false, thumbnailDataUrl: 'thumb' },
      { animalId: 'c', isPrimary: false, photoDataUrl: 'photo' },
      { animalId: 'd', isPrimary: false, url: 'url' },
    ];
    const rows = buildBarnSitterSheetRows({ animals, animalPhotos: photos });
    expect(rows.map((r) => r.photoDataUrl)).toEqual(['primary', 'thumb', 'photo', 'url']);
  });

  it('orders cage labels naturally, falls back names, and collects feed, water and diet fields', () => {
    const animals = [
      makeAnimal('b10', { name: '', tattoo: 'T10', cageLocation: 'Hutch 10', feedAmount: '3 scoops' } as any),
      makeAnimal('b2', { name: 'Amber', cageLocation: 'Hutch 2', dietNote: 'Grass hay' } as any),
      makeAnimal('b1', { name: 'Zoe', cageLocation: 'Hutch 2', soiled: 'x' } as any),
    ];
    const cages = [
      { id: 'c10', species: 'Rabbit', label: 'Hutch 10', section: 'Row 2', capacity: 1, notes: '', createdAt: '', updatedAt: '' },
      { id: 'c2', species: 'Rabbit', label: 'Hutch 2', section: 'Row 1', capacity: 2, notes: '', dailyRationNote: '1/2 cup', createdAt: '', updatedAt: '' },
    ] as any;
    const rows = buildBarnSitterSheetRows({ animals, cages, speciesName: 'Rabbit' });
    expect(rows.map((r) => r.animalId)).toEqual(['b2', 'b1', 'b10']);
    expect(rows[0]).toMatchObject({
      name: 'Amber',
      cageRow: 'Row 1',
      feedScoopAmount: '1/2 cup',
      dietNotes: 'Grass hay',
      waterNotes: '',
    });
    expect(rows[2]).toMatchObject({ name: 'Unnamed animal', feedScoopAmount: '3 scoops' });
  });

  it('renders the full printable sheet with escaping, filename, workspaces and empty states', () => {
    const animals = [
      makeAnimal('a', {
        name: '<b>Amber</b>',
        tattoo: 'T-1',
        cageLocation: 'Hutch A',
        notes: 'Likes <treats>',
        waterNotes: 'Fresh water',
      } as any),
    ];
    const cages = [
      { id: 'c-a', species: 'Rabbit', label: 'Hutch A', section: 'Row 1', capacity: 1, notes: '', dailyRationNote: '1/2 cup', createdAt: '', updatedAt: '' },
    ] as any;
    const logs = [
      {
        id: 'l1',
        species: 'Rabbit',
        animalId: 'a',
        dateIso: '2026-01-01',
        type: 'Health / Vet',
        title: 'Health / Vet',
        weightGrams: 0,
        showLegEarned: false,
        medicationName: 'Ivermectin',
        dosage: '0.1 ml',
        administrationRoute: 'Oral',
        dosingTime: '08:00',
        withdrawalClearDateIso: '2099-01-02',
        notes: '',
        createdAt: '',
        updatedAt: '',
      },
    ] as any;
    const doc = buildBarnSitterSheetHtml({
      animals,
      cages,
      careLogs: logs,
      speciesName: 'Rabbit',
      workspaceName: 'Maple & Farm',
      printedOnIso: '2026-12-27',
      emergencyContacts: [
        { fullName: 'Vet One', phoneNumber: '555-1111', emailAddress: 'vet@example.com', directions: 'North road', note: 'Call first' },
        { name: '', phone: '', email: '', address: '', notes: '' },
        'bad',
      ],
    });
    expect(doc.title).toBe('Rabbit Caregiver Sheet');
    expect(doc.filename).toBe('maple-farm-rabbit-caregiver-sheet-2026-12-27.htm');
    expect(doc.animalCount).toBe(1);
    expect(doc.emergencyContacts).toHaveLength(1);
    expect(doc.html).toContain('Maple &amp; Farm');
    expect(doc.html).not.toContain('<b>Amber</b>');
    expect(doc.html).toContain('&lt;b&gt;Amber&lt;/b&gt;');
    expect(doc.html).toContain('Hutch A');
    expect(doc.html).toContain('Row 1');
    expect(doc.html).toContain('Likes &lt;treats&gt;');
    expect(doc.html).toContain('Fresh water');
    expect(doc.html).toContain('dose: 0.1 ml');
    expect(doc.html).toContain('route: Oral');
    expect(doc.html).toContain('time: 08:00');
    expect(doc.html).toContain('clear on Jan 2, 2099');
    expect(doc.html).toContain('Vet One');
    expect(doc.html).toContain('555-1111');
    expect(doc.html).toContain('vet@example.com');
    expect(doc.html).toContain('North road');
    expect(doc.html).toContain('Call first');
    expect(doc.html).toContain('1 animal');
    expect(doc.html).toContain('workspace-print-fit');

    const empty = buildBarnSitterSheetHtml({ speciesName: 'Rabbit', printedOnIso: 'bad' });
    expect(empty.empty).toBe(true);
    expect(empty.printedOnIso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(empty.html).toContain('No animals on this care sheet.');
    expect(empty.html).toContain('Vet:');
    expect(empty.html).toContain('Emergency contact:');
    expect(empty.html).toContain('Barn sitter:');
    expect(empty.html).toContain('The Free Pedigree Project');
  });

  it('prints only the care notes inside the window and leaves blank sitter lines when asked', () => {
    const animal = makeAnimal('a', { name: 'Amber' });
    const base = {
      species: 'Rabbit',
      animalId: 'a',
      type: 'Journal Note' as const,
      title: 'Feeding',
      weightGrams: 0,
      showLegEarned: false,
      createdAt: '',
      updatedAt: '',
    };
    const careLogs = [
      { ...base, id: 'in', dateIso: '2027-01-01', notes: 'Ate well' },
      { ...base, id: 'edge', dateIso: '2026-12-30', notes: 'Water changed' },
      { ...base, id: 'just-out', dateIso: '2026-12-29', notes: 'Too old for three days' },
      { ...base, id: 'out', dateIso: '2026-12-01', notes: 'Old note' },
    ] as any;

    const doc = buildBarnSitterSheetHtml({
      animals: [animal],
      careLogs,
      printedOnIso: '2027-01-01',
      careWindowDays: 3,
      sitterNoteLines: 4,
    });

    expect(doc.rows[0].recentCare.map((n) => n.notes)).toEqual(['Ate well', 'Water changed']);
    expect(doc.html).toContain('Recent care');
    expect(doc.html).not.toContain('Old note');
    expect(doc.html).not.toContain('Too old for three days');
    expect(doc.html).toContain('What happened while you were gone');
    expect(doc.html.match(/<div class="care-note-line"><\/div>/g) ?? []).toHaveLength(4);

    const plain = buildBarnSitterSheetHtml({ animals: [animal], careLogs, printedOnIso: '2027-01-01' });
    expect(plain.rows[0].recentCare).toEqual([]);
    expect(plain.html).not.toContain('What happened while you were gone');
  });

  it('accepts positional arrays and takes contacts from the optional Settings contacts', () => {
    const animal = makeAnimal('a', { name: 'Amber', cageLocation: 'R-1' });
    const cage = { id: 'c1', species: 'Rabbit', label: 'R-1', section: 'Barn', capacity: 1, notes: '', createdAt: '', updatedAt: '' };
    const settings = makeSettings({
      breederName: 'Farm Breeder',
      breederPhone: '555-2222',
      breederEmail: 'farm@example.com',
      breederAddress: 'Lane 1',
      vetContact: { name: 'Dr Vale', phone: '555-3333' },
      emergencyContact: { name: 'Neighbour Nan', phone: '555-4444' },
      backupSitterContact: { name: 'Sam Sitter', phone: '555-5555' },
    });
    const doc = buildBarnSitterSheetHtml(
      [animal],
      [cage],
      [],
      [],
      [],
      '2026-12-27',
      { settings, speciesName: 'Rabbit', workspaceName: 'Meadow' }
    );
    expect(doc.rows).toHaveLength(1);
    expect(doc.rows[0].cageRow).toBe('Barn');
    expect(doc.emergencyContacts).toHaveLength(3);
    expect(doc.emergencyContacts[0]).toMatchObject({ name: 'Dr Vale', phone: '555-3333' });
    expect(doc.html).toContain('Dr Vale');
    expect(doc.html).toContain('Sam Sitter');
    // The owner's own details never stand in for an emergency contact.
    expect(doc.html).not.toContain('555-2222');
    expect(doc.html).not.toContain('farm@example.com');
  });
});
