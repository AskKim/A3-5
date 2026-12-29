/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import {
  PRINT_CARD_LABELS,
  PRINT_CARD_LOCALES,
  applyPrintCardLabels,
  getPrintCardLabels,
  type PrintCardLanguage,
} from '../printCardTranslations';
import { generateShareablePedigreeCardHtml } from '../shareablePedigreeCard';
import { generateBreederShowcaseHtml } from '../breederShowcase';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from './testFixtures';

function localized(lang: PrintCardLanguage, html: string): string {
  return applyPrintCardLabels(html, getPrintCardLabels(lang), lang);
}

describe('print-only card translations', () => {
  it('offers English, Spanish, French and German labels', () => {
    expect(PRINT_CARD_LOCALES.map((entry) => entry.value)).toEqual(['en', 'es', 'fr', 'de']);
    expect(PRINT_CARD_LOCALES.map((entry) => entry.label)).toEqual([
      'English',
      'Español',
      'Français',
      'Deutsch',
    ]);
  });

  it('has a non-empty entry for every English key in every locale', () => {
    const keys = Object.keys(PRINT_CARD_LABELS.en);
    for (const locale of PRINT_CARD_LOCALES) {
      const labels = getPrintCardLabels(locale.value);
      expect(Object.keys(labels)).toEqual(keys);
      for (const key of keys as (keyof typeof labels)[]) {
        expect(labels[key].trim().length, `${locale.value}.${key}`).toBeGreaterThan(0);
      }
    }
  });

  it('falls back to English for unknown or missing locales', () => {
    expect(getPrintCardLabels('xx' as PrintCardLanguage)).toEqual(PRINT_CARD_LABELS.en);
    expect(getPrintCardLabels(undefined)).toEqual(PRINT_CARD_LABELS.en);
    expect(getPrintCardLabels('es').parents).not.toBe(PRINT_CARD_LABELS.en.parents);
    expect(getPrintCardLabels('es').parents.length).toBeGreaterThan(0);
  });

  it('translates shareable pedigree headers while keeping animal names and notes untouched', () => {
    const subject = makeAnimal('sub-es', {
      name: 'Willow',
      sex: 'Female',
      tattoo: 'WLW-1',
    });
    const html = localized(
      'es',
      generateShareablePedigreeCardHtml(
        subject,
        [subject],
        [makeSpeciesProfile('Rabbit')],
        makeSettings({ workspaceName: 'Meadowbrook Rabbitry' }),
        3
      )
    );
    expect(html).toContain('<html lang="es">');
    expect(html).toContain('<strong>Peso:</strong>');
    expect(html).toContain('Padres (Gen 1)');
    expect(html).not.toContain('<strong>DOB:</strong>');
    expect(html).not.toContain('Parents (Gen 1)');
    expect(html).toContain('Willow');
    expect(html).toContain('Meadowbrook Rabbitry');
  });

  it('translates sale-card labels without touching stored names, breeder or notes', () => {
    const animal = makeAnimal('sale-es', {
      name: 'Briar Patch Comet',
      forSale: true,
      askingPriceCents: 15_000,
      saleNotes: 'Keep DOB Weight Sire note text intact.',
    });
    const snapshot = makeEmptySnapshot({
      settings: makeSettings({ workspaceName: 'Briar Patch Homestead' }),
      animals: [animal],
    });
    const html = localized(
      'de',
      generateBreederShowcaseHtml(snapshot, { todayIso: '2026-11-23' })
    );
    expect(html).toContain('<html lang="de">');
    expect(html).toContain('<div class="ped-role">Vater</div>');
    expect(html).toContain('<th>Tier / ID</th>');
    expect(html).toContain('Angebotspreis');
    expect(html).not.toContain('<div class="ped-role">Sire</div>');
    expect(html).toContain('Briar Patch Comet');
    expect(html).toContain('Briar Patch Homestead');
    expect(html).toContain('Keep DOB Weight Sire note text intact.');
  });
});
