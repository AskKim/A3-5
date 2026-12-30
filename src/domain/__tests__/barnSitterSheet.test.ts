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
});
