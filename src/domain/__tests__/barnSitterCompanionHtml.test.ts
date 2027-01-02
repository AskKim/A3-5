/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Guard tests for the offline Barn-Sitter companion file (T4-01 slice c).
 * The file leaves the app and opens on a stranger's phone, so escaping, the trip-end banner and
 * privacy are the things worth pinning.
 */

import { describe, expect, it } from 'vitest';
import {
  buildBarnSitterCompanionHtml,
  isCompanionExpired,
} from '../barnSitterCompanionHtml';
import type { BarnSitterSheetDocument, BarnSitterSheetRow } from '../barnSitterSheet';

function row(overrides: Partial<BarnSitterSheetRow> = {}): BarnSitterSheetRow {
  return {
    animalId: 'a-1',
    name: 'Clover',
    tattoo: 'C1',
    photoDataUrl: '',
    cage: 'Pen 3',
    cageRow: 'Top',
    feedScoopAmount: '1 scoop',
    waterNotes: 'Fresh water',
    dietNotes: 'Hay',
    notes: 'Friendly',
    medications: [],
    recentCare: [],
    ...overrides,
  };
}

function sheet(overrides: Partial<BarnSitterSheetDocument> = {}): BarnSitterSheetDocument {
  return {
    title: 'Barn-Sitter Sheet',
    filename: 'sheet.html',
    html: '',
    rows: [row()],
    printedOnIso: '2027-01-01',
    animalCount: 1,
    emergencyContacts: [],
    empty: false,
    careWindowDays: 0,
    sitterNoteLines: 0,
    ...overrides,
  };
}

describe('buildBarnSitterCompanionHtml', () => {
  it('escapes a script tag in an animal name', () => {
    const doc = buildBarnSitterCompanionHtml({
      sheet: sheet({ rows: [row({ name: '<script>alert(1)</script>' })] }),
      todayIso: '2027-01-01',
    });
    expect(doc.html).not.toContain('<script>alert(1)</script>');
    expect(doc.html).toContain('&lt;script&gt;');
  });

  it('escapes a quote injection in a note', () => {
    const doc = buildBarnSitterCompanionHtml({
      sheet: sheet({ rows: [row({ notes: '"><img src=x onerror=alert(1)>' })] }),
      todayIso: '2027-01-01',
    });
    expect(doc.html).not.toContain('<img src=x');
    expect(doc.html).toContain('&quot;&gt;&lt;img');
  });

  it('carries no financial, buyer or genetics section', () => {
    const doc = buildBarnSitterCompanionHtml({ sheet: sheet(), todayIso: '2027-01-01' });
    const lower = doc.html.toLowerCase();
    for (const word of ['price', 'cost', 'buyer', 'sale', 'genotype', 'backup']) {
      expect(lower).not.toContain(word);
    }
    expect(lower).not.toMatch(/\bfee\b/);
    expect(doc.html).not.toContain('data:image');
  });

  it('shows the trip-end banner only after the trip ends', () => {
    const input = {
      sheet: sheet(),
      tripEndIso: '2027-01-05',
    };
    const during = buildBarnSitterCompanionHtml({ ...input, todayIso: '2027-01-05' });
    const after = buildBarnSitterCompanionHtml({ ...input, todayIso: '2027-01-06' });
    expect(during.expired).toBe(false);
    expect(during.html).not.toContain('Trip window ended');
    expect(after.expired).toBe(true);
    expect(after.html).toContain('Trip window ended');
    expect(after.html).toContain('before relying on medications');
  });

  it('carries a HOLD warning as icon plus text for an active medication', () => {
    const doc = buildBarnSitterCompanionHtml({
      sheet: sheet({
        rows: [
          row({
            medications: [
              {
                name: 'Ivermectin',
                dosage: '0.2 ml',
                route: 'oral',
                time: 'evening',
                clearOnIso: '2027-02-01',
              },
            ],
          }),
        ],
      }),
      todayIso: '2027-01-01',
    });
    expect(doc.html).toContain('HOLD');
    expect(doc.html).toContain('Ivermectin');
    expect(doc.html).toContain('Clear on');
    expect(doc.html).toContain('hold-icon');
  });

  it('leaves feed out when feed is off, and keeps it when on', () => {
    const off = buildBarnSitterCompanionHtml({
      sheet: sheet(),
      todayIso: '2027-01-01',
      feedEnabled: false,
    });
    const on = buildBarnSitterCompanionHtml({ sheet: sheet(), todayIso: '2027-01-01' });
    expect(off.html).not.toContain('1 scoop');
    expect(on.html).toContain('1 scoop');
  });

  it('makes a tel: link only from a saved contact', () => {
    const doc = buildBarnSitterCompanionHtml({
      sheet: sheet({
        emergencyContacts: [{ name: 'Dr Lee', phone: '(555) 010-2030' }],
      }),
      todayIso: '2027-01-01',
    });
    expect(doc.html).toContain('href="tel:5550102030"');
  });

  it('adds no remote script, font or stylesheet', () => {
    const doc = buildBarnSitterCompanionHtml({ sheet: sheet(), todayIso: '2027-01-01' });
    expect(doc.html).not.toContain('http://');
    expect(doc.html).not.toContain('https://');
    expect(doc.html).not.toContain('<link');
  });

  it('says so plainly when the sheet has no animals', () => {
    const doc = buildBarnSitterCompanionHtml({
      sheet: sheet({ rows: [], animalCount: 0, empty: true }),
      todayIso: '2027-01-01',
    });
    expect(doc.empty).toBe(true);
    expect(doc.html).toContain('No animals on this sheet');
  });
});

describe('isCompanionExpired', () => {
  it('ignores a missing or malformed date', () => {
    expect(isCompanionExpired('', '2027-01-02')).toBe(false);
    expect(isCompanionExpired('2027-1-5', '2027-01-06')).toBe(false);
    expect(isCompanionExpired('2027-01-05', '')).toBe(false);
  });
});
