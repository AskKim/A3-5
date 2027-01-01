import { describe, expect, it } from 'vitest';
import {
  NEW_BODY_CONDITION_SCALE,
  OLD_BODY_CONDITION_NOTE,
  resolveBodyConditionScale,
} from '../bodyConditionScale';

describe('body condition score scale defaults', () => {
  it('saves new scores on 1–9 and labels untagged old scores as the old 1–5 scale', () => {
    expect(NEW_BODY_CONDITION_SCALE).toBe(9);
    expect(resolveBodyConditionScale({})).toBe(5);
    expect(resolveBodyConditionScale({ bodyConditionScale: 9 })).toBe(9);
    expect(resolveBodyConditionScale({ bodyConditionScale: '1–9' })).toBe(9);
    expect(OLD_BODY_CONDITION_NOTE).toContain('old 1–5');
  });
});
