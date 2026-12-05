import { describe, expect, it } from 'vitest';
import { findZeroCovered } from '../../../scripts/verify-zero-coverage';

const st = (total: number, covered: number) => ({ statements: { total, covered } });

describe('findZeroCovered', () => {
  it('flags only large src files at 0%', () => {
    const summary = {
      total: st(500, 100),
      '/r/src/a.ts': st(60, 0),
      '/r/src/small.ts': st(10, 0),
      '/r/src/ok.ts': st(80, 1),
      '/r/scripts/x.ts': st(90, 0),
    };
    expect(findZeroCovered(summary, '/r')).toEqual(['src/a.ts']);
  });
});
