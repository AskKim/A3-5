import { describe, expect, it } from 'vitest';
import { suggestShowClassLabel } from '../showDocuments';
import { calendarMonthsBetweenIso } from '../woolFiber';
import { makeAnimal } from './testFixtures';

/**
 * ARBA brackets are written in calendar months ("three months and over"), so the anniversary day
 * itself already belongs to the older class. Dividing days by an average month length made every
 * exact anniversary one bracket too young.
 */
describe('show class age brackets — calendar months, not average months', () => {
  const bracketOn = (birthDateIso: string, showDateIso: string) =>
    suggestShowClassLabel(makeAnimal('a1', { birthDateIso }), showDateIso);

  it('counts whole calendar months and clamps at month ends', () => {
    expect(calendarMonthsBetweenIso('2025-02-10', '2025-08-10')).toBe(6);
    expect(calendarMonthsBetweenIso('2025-02-10', '2025-08-09')).toBe(5);
    expect(calendarMonthsBetweenIso('2025-01-31', '2025-02-28')).toBe(1);
    expect(calendarMonthsBetweenIso('2025-01-31', '2025-03-01')).toBe(1);
    expect(calendarMonthsBetweenIso('2025-03-01', '2025-01-01')).toBe(-2);
    expect(calendarMonthsBetweenIso('not-a-date', '2025-01-01')).toBeNull();
  });

  it('promotes on the exact three, six and eight month anniversaries', () => {
    expect(bracketOn('2025-12-05', '2026-03-05')).toBe('Junior');
    expect(bracketOn('2025-12-05', '2026-03-04')).toBe('Pre-Junior');
    expect(bracketOn('2025-02-10', '2025-08-10')).toBe('Intermediate');
    expect(bracketOn('2025-02-10', '2025-08-09')).toBe('Junior');
    expect(bracketOn('2025-02-10', '2025-10-10')).toBe('Senior');
    expect(bracketOn('2025-02-10', '2025-10-09')).toBe('Intermediate');
  });

  it('keeps the older assertions for a mid-month show date', () => {
    expect(bracketOn('2025-01-01', '2026-05-01')).toBe('Senior');
    expect(bracketOn('2026-01-01', '2026-05-01')).toBe('Junior');
  });

  it('reports Open / Verify for a birth date after the show date, and for no birth date', () => {
    expect(bracketOn('2026-06-01', '2026-05-01')).toBe('Open / Verify');
    expect(suggestShowClassLabel(makeAnimal('a2', { birthDateIso: '' }), '2026-05-01')).toBe(
      'Open / Verify'
    );
  });
});
