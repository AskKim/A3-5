import { describe, expect, it } from 'vitest';
import {
  evaluateBaseline,
  maskSource,
  scanSource,
  type BaselineFile,
} from '../../../scripts/verify-silent-catches';

describe('verify-silent-catches', () => {
  it('ignores catch keywords inside strings and comments when masking', () => {
    const src = `
      const msg = "catch (e) { // not a clause }";
      // catch (e) { }
      export function ok() { return msg; }
    `;
    const { masked } = maskSource(src);
    expect(scanSource(src)).toEqual([]);
    expect(masked).not.toContain('not a clause');
  });

  it('classifies uncommented silent, commented silent, reporting, and rethrowing catches', () => {
    const src = `
      function a() { try { x(); } catch { return 1; } }
      function b() { try { x(); } catch { /* reason */ return 2; } }
      function c() { try { x(); } catch (e) { console.warn(e); } }
      function d() { try { x(); } catch (e) { throw e; } }
    `;
    const clauses = scanSource(src);
    expect(clauses).toHaveLength(4);
    expect(clauses[0]).toMatchObject({ silent: true, hasReason: false });
    expect(clauses[1]).toMatchObject({ silent: true, hasReason: true });
    expect(clauses[2]).toMatchObject({ silent: false, hasReason: true });
    expect(clauses[3]).toMatchObject({ silent: false, hasReason: true });
  });

  it('evaluates violations against a baseline and reports growth or shrink opportunities', () => {
    const baseline: BaselineFile = {
      version: 1,
      measuredOn: '2026-12-05',
      rule: 'shrink-only',
      counts: { 'src/a.ts': 2, 'src/b.ts': 1 },
    };
    const within = evaluateBaseline(
      new Map([
        ['src/a.ts', [10]],
        ['src/b.ts', [20]],
      ]),
      baseline
    );
    expect(within.failures).toEqual([]);
    expect(within.shrinkable).toEqual([
      '[verify:silent-catches] baseline can shrink: src/a.ts 2 → 1',
    ]);

    const grown = evaluateBaseline(
      new Map([
        ['src/a.ts', [10, 20, 30]],
        ['src/c.ts', [5]],
      ]),
      baseline
    );
    expect(grown.failures.some((f) => f.includes('src/a.ts:30'))).toBe(true);
    expect(grown.failures.some((f) => f.includes('src/c.ts:5'))).toBe(true);
  });
});
