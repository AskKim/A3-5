import { describe, expect, it } from 'vitest';
import { makeAnimal, makeSettings } from './testFixtures';
import { buildBarnSitterCompanionHtml } from '../barnSitterCompanionHtml';

describe('barnSitterCompanionHtml', () => {
  it('escapes script tags in user strings', () => {
    const animals = [makeAnimal('a', { name: '<script>alert(1)</script>' })];
    const doc = buildBarnSitterCompanionHtml({ animals, speciesName: 'Rabbit' });
    expect(doc.html).not.toContain('<script>alert(1)</script>');
    expect(doc.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('escapes quote injection', () => {
    const animals = [makeAnimal('a', { name: 'O"Brien' })];
    const doc = buildBarnSitterCompanionHtml({ animals, speciesName: 'Rabbit' });
    expect(doc.html).toContain('O&quot;Brien');
  });

  it('shows trip-end expiry banner logic', () => {
    const animals = [makeAnimal('a', { name: 'Amber' })];
    const doc = buildBarnSitterCompanionHtml({ animals, speciesName: 'Rabbit' }, { tripEndIso: '2020-01-01' });
    expect(doc.tripEndIso).toBe('2020-01-01');
    expect(doc.html).toContain("var tripEnd = \"2020-01-01\"");
  });

  it('omits prices, buyers, genetics', () => {
    const settings = makeSettings({ breederName: 'Vet Clinic', breederPhone: '555-1234' });
    const animals = [makeAnimal('a', { name: 'Amber', salePriceCents: 12345, buyerName: 'Buyer X', geneticsNotes: 'GENETIC_SECRET' } as any)];
    const doc = buildBarnSitterCompanionHtml({ animals, settings, speciesName: 'Rabbit', workspaceName: settings.workspaceName });
    expect(doc.html).not.toContain('12345');
    expect(doc.html).not.toContain('Buyer X');
    expect(doc.html).not.toContain('GENETIC_SECRET');
  });

  it('is a self-contained html document', () => {
    const animals = [makeAnimal('a', { name: 'Amber' })];
    const doc = buildBarnSitterCompanionHtml({ animals, speciesName: 'Rabbit' });
    expect(doc.html).toContain('<!DOCTYPE html>');
    expect(doc.html).not.toMatch(/src=["']https?:/);
    expect(doc.html).not.toMatch(/href=["']https?:/);
  });
});