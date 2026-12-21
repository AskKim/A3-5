import { describe, expect, it } from 'vitest';
import { withHidden } from '../../../scripts/hidden-build-flip';

/**
 * `npm run verify:hidden-builds` flips live modules in `MODULE_STATUS` by text replacement.
 * The table now writes statuses with the `ACTIVE` constant, so the matcher must accept that
 * spelling as well as a literal `'active'` and still refuse a missing or ambiguous line.
 */
const TABLE = [
  'export const MODULE_STATUS = Object.freeze({',
  '  bench: ACTIVE,',
  '  breeding: ACTIVE,',
  '  growth: HIDDEN,',
  "  memo: 'active',",
  '});',
].join('\n');

describe('withHidden', () => {
  it('flips live-screen lines written with the ACTIVE constant', () => {
    const next = withHidden(TABLE, ['breeding', 'bench', 'memo']);

    expect(next).toContain("  'breeding': 'hidden',");
    expect(next).toContain("  'bench': 'hidden',");
    expect(next).toContain("  'memo': 'hidden',");
    expect(next).toContain('  growth: HIDDEN,');
  });

  it('refuses an active id whose status line is missing', () => {
    expect(() => withHidden(TABLE, ['herd'])).toThrow(
      'expected exactly one MODULE_STATUS line for "herd", found 0'
    );
  });
});
