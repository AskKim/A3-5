// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BUYER_MESSAGE_TEMPLATE_STORAGE_KEY,
  DEFAULT_BUYER_MESSAGE_TEMPLATES,
  buildBuyerMailtoHref,
  buildBuyerSmsHref,
  fillBuyerMessageTemplate,
  formatBuyerAnimalLabel,
  formatBuyerBalanceDue,
  formatBuyerPickupDate,
  isValidBuyerMessageDateIso,
  normalizeBuyerMessageTemplates,
  readBuyerMessageTemplates,
  renderBuyerMessage,
  updateBuyerMessageTemplate,
  writeBuyerMessageTemplates,
} from '../buyerMessageTemplates';

const sampleContext = {
  buyerName: 'Ada Lovelace',
  animalName: 'Clover',
  animalTattoo: 'A12',
  balanceDueCents: 12550,
  currencyCode: 'USD',
  pickupDateIso: '2026-11-14',
};

afterEach(() => {
  vi.unstubAllGlobals();
  try {
    localStorage.clear();
  } catch {
    // jsdom always has localStorage; this guard only matters in non-DOM runs.
  }
});

describe('buyerMessageTemplates defaults', () => {
  it('offers the four required templates, each with all four placeholders', () => {
    expect(DEFAULT_BUYER_MESSAGE_TEMPLATES.map((t) => t.label)).toEqual([
      'Waitlist Match Found',
      'Deposit Received',
      'Pickup Ready',
      'Post-Sale Check-In',
    ]);
    for (const template of DEFAULT_BUYER_MESSAGE_TEMPLATES) {
      expect(template.body).toContain('{buyerName}');
      expect(template.body).toContain('{animal}');
      expect(template.body).toContain('{balanceDue}');
      expect(template.body).toContain('{pickupDate}');
    }
  });
});

describe('buyerMessageTemplates filling', () => {
  it('fills every default template with buyer, animal, balance and pickup date', () => {
    for (const template of DEFAULT_BUYER_MESSAGE_TEMPLATES) {
      const rendered = renderBuyerMessage(template, sampleContext);
      expect(rendered.templateId).toBe(template.id);
      expect(rendered.subject).toBe(template.subject);
      expect(rendered.body).toContain('Ada Lovelace');
      expect(rendered.body).toContain('Clover (#A12)');
      expect(rendered.body).toContain('$125.50');
      expect(rendered.body).toContain('Nov 14, 2026');
      expect(rendered.body).not.toMatch(/\{(?:buyerName|animal|balanceDue|pickupDate)\}/);
    }
  });

  it('formats animal labels for name, tattoo, both and neither', () => {
    expect(formatBuyerAnimalLabel('Clover', 'A12')).toBe('Clover (#A12)');
    expect(formatBuyerAnimalLabel('Clover', '')).toBe('Clover');
    expect(formatBuyerAnimalLabel('  ', 'A12')).toBe('#A12');
    expect(formatBuyerAnimalLabel(null, null)).toBe('your animal');
  });

  it('formats balance due with boundaries and invalid values', () => {
    expect(formatBuyerBalanceDue(0, 'USD')).toBe('$0.00');
    expect(formatBuyerBalanceDue(12550, 'USD')).toBe('$125.50');
    expect(formatBuyerBalanceDue(12550, 'EUR')).toBe('€125.50');
    expect(formatBuyerBalanceDue(undefined, 'USD')).toBe('TBD');
    expect(formatBuyerBalanceDue(null, 'USD')).toBe('TBD');
    expect(formatBuyerBalanceDue(-5, 'USD')).toBe('TBD');
    expect(formatBuyerBalanceDue(Number.NaN, 'USD')).toBe('TBD');
    expect(formatBuyerBalanceDue(Number.POSITIVE_INFINITY, 'USD')).toBe('TBD');
  });

  it('formats pickup date with strict UTC date checks', () => {
    expect(isValidBuyerMessageDateIso('2026-11-14')).toBe(true);
    expect(isValidBuyerMessageDateIso('2026-02-29')).toBe(false);
    expect(isValidBuyerMessageDateIso('2024-02-29')).toBe(true);
    expect(isValidBuyerMessageDateIso('2026-13-01')).toBe(false);
    expect(isValidBuyerMessageDateIso('11/14/2026')).toBe(false);
    expect(isValidBuyerMessageDateIso(null)).toBe(false);
    expect(formatBuyerPickupDate('2026-11-14')).toBe('Nov 14, 2026');
    expect(formatBuyerPickupDate('')).toBe('TBD');
    expect(formatBuyerPickupDate('bad-date')).toBe('TBD');
    expect(formatBuyerPickupDate(null)).toBe('TBD');
  });

  it('keeps empty and sparse contexts safe', () => {
    const body = fillBuyerMessageTemplate(
      'Hi {buyerName}, {animal} / {balanceDue} / {pickupDate}',
      {}
    );
    expect(body).toBe('Hi there, your animal / TBD / TBD');
  });

  it('leaves unknown placeholders alone and returns an empty string for non-string bodies', () => {
    expect(fillBuyerMessageTemplate('Hello {buyerName} {unknown}', sampleContext)).toBe(
      'Hello Ada Lovelace {unknown}'
    );
    expect(fillBuyerMessageTemplate(null as unknown as string, sampleContext)).toBe('');
  });
});

describe('buyerMessageTemplates links', () => {
  it('builds sms: links from digits only and refuses an empty phone', () => {
    const href = buildBuyerSmsHref('+1 (207) 555-0100', 'Hi Ada');
    expect(href).toBe(`sms:+12075550100?body=${encodeURIComponent('Hi Ada')}`);
    expect(buildBuyerSmsHref('', 'Hi Ada')).toBe('');
    expect(buildBuyerSmsHref(null, 'Hi Ada')).toBe('');
  });

  it('builds mailto: links with encoded subject and body and refuses an empty email', () => {
    const href = buildBuyerMailtoHref('buyer@example.test', 'Pickup ready', 'Hi Ada');
    expect(href).toBe(
      'mailto:buyer%40example.test?subject=Pickup%20ready&body=Hi%20Ada'
    );
    expect(buildBuyerMailtoHref('  ', 'Pickup ready', 'Hi Ada')).toBe('');
  });
});

describe('buyerMessageTemplates editing and storage', () => {
  it('updates one template body and ignores unknown ids or blank bodies', () => {
    const updated = updateBuyerMessageTemplate(
      DEFAULT_BUYER_MESSAGE_TEMPLATES,
      'pickup_ready',
      'Custom {buyerName}: {animal} {balanceDue} {pickupDate}'
    );
    expect(updated.find((t) => t.id === 'pickup_ready')?.body).toContain('Custom');
    expect(updated.find((t) => t.id === 'deposit_received')?.body).toBe(
      DEFAULT_BUYER_MESSAGE_TEMPLATES.find((t) => t.id === 'deposit_received')?.body
    );

    const blank = updateBuyerMessageTemplate(updated, 'pickup_ready', '   ');
    expect(blank.find((t) => t.id === 'pickup_ready')?.body).toContain('Custom');

    const unknown = updateBuyerMessageTemplate(
      updated,
      'missing' as never,
      'Should not apply'
    );
    expect(unknown.some((t) => t.body === 'Should not apply')).toBe(false);
  });

  it('normalizes sparse, corrupt and unknown stored values onto defaults', () => {
    const fromArray = normalizeBuyerMessageTemplates([
      { id: 'pickup_ready', body: 'Saved array body' },
      { id: 'unknown', body: 'Ignored' },
      { id: 'deposit_received', body: '   ' },
      null,
    ]);
    expect(fromArray.find((t) => t.id === 'pickup_ready')?.body).toBe('Saved array body');
    expect(fromArray.find((t) => t.id === 'deposit_received')?.body).toBe(
      DEFAULT_BUYER_MESSAGE_TEMPLATES.find((t) => t.id === 'deposit_received')?.body
    );

    const fromRecord = normalizeBuyerMessageTemplates({
      post_sale_check_in: 'Saved record body',
      random: 'Ignored',
    });
    expect(fromRecord.find((t) => t.id === 'post_sale_check_in')?.body).toBe(
      'Saved record body'
    );

    expect(normalizeBuyerMessageTemplates('not-an-object')).toEqual(
      DEFAULT_BUYER_MESSAGE_TEMPLATES.map((t) => ({ ...t }))
    );
    expect(normalizeBuyerMessageTemplates(null)).toEqual(
      DEFAULT_BUYER_MESSAGE_TEMPLATES.map((t) => ({ ...t }))
    );
  });

  it('reads and writes templates through localStorage safely', () => {
    expect(readBuyerMessageTemplates().map((t) => t.body)).toEqual(
      DEFAULT_BUYER_MESSAGE_TEMPLATES.map((t) => t.body)
    );

    const updated = updateBuyerMessageTemplate(
      DEFAULT_BUYER_MESSAGE_TEMPLATES,
      'deposit_received',
      'Hi {buyerName}, deposit saved for {animal}. {balanceDue} {pickupDate}'
    );
    writeBuyerMessageTemplates(updated);
    expect(readBuyerMessageTemplates().find((t) => t.id === 'deposit_received')?.body).toBe(
      'Hi {buyerName}, deposit saved for {animal}. {balanceDue} {pickupDate}'
    );

    localStorage.setItem(BUYER_MESSAGE_TEMPLATE_STORAGE_KEY, '{not json');
    expect(readBuyerMessageTemplates()).toEqual(
      DEFAULT_BUYER_MESSAGE_TEMPLATES.map((t) => ({ ...t }))
    );
  });

  it('falls back to defaults when localStorage is missing or throws', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(readBuyerMessageTemplates()).toEqual(
      DEFAULT_BUYER_MESSAGE_TEMPLATES.map((t) => ({ ...t }))
    );
    expect(() => writeBuyerMessageTemplates(DEFAULT_BUYER_MESSAGE_TEMPLATES)).not.toThrow();

    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    });
    expect(readBuyerMessageTemplates()).toEqual(
      DEFAULT_BUYER_MESSAGE_TEMPLATES.map((t) => ({ ...t }))
    );
    expect(() => writeBuyerMessageTemplates(DEFAULT_BUYER_MESSAGE_TEMPLATES)).not.toThrow();
  });
});
