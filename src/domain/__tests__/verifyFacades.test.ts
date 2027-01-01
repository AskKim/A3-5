import { describe, expect, it } from 'vitest';
import { facadeDoorProblems } from '../../../scripts/verify-facades';

describe('verify-facades', () => {
  it('fails on an empty file list instead of going green', () => {
    expect(facadeDoorProblems([]).length).toBeGreaterThan(0);
  });

  it('passes a clean component file list', () => {
    expect(
      facadeDoorProblems([{ relative: 'src/components/Foo.tsx', text: 'export const Foo = 1;' }])
    ).toEqual([]);
  });
});
