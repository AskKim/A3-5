import { describe, expect, it } from 'vitest';

import { growthTargetStatus } from '../growthTargetStatus';

describe('growthTargetStatus', () => {
  it('exact point', () => {
    expect(
      growthTargetStatus({
        animal: { birthDateIso: '2026-01-01', weightGrams: 100 },
        targetCurve: [{ ageDays: 10, weightGrams: 100 }],
        asOfDate: '2026-01-11',
        thresholdPercent: 5,
      })
    ).toEqual({
      status: 'on-track',
      targetGrams: 100,
      actualGrams: 100,
      shortfallGrams: 0,
      shortfallPercent: 0,
    });
  });

  it('between points', () => {
    expect(
      growthTargetStatus({
        animal: { birthDateIso: '2026-01-01', weightGrams: 140 },
        targetCurve: [
          { ageDays: 0, weightGrams: 100 },
          { ageDays: 10, weightGrams: 200 },
        ],
        asOfDate: '2026-01-06',
        thresholdPercent: 5,
      })
    ).toEqual({
      status: 'behind',
      targetGrams: 150,
      actualGrams: 140,
      shortfallGrams: 10,
      shortfallPercent: 6.666666666666667,
    });
  });

  it('below start', () => {
    expect(
      growthTargetStatus({
        animal: { birthDateIso: '2026-01-01', weightGrams: 100 },
        targetCurve: [
          { ageDays: 10, weightGrams: 100 },
          { ageDays: 20, weightGrams: 200 },
        ],
        asOfDate: '2026-01-06',
        thresholdPercent: 5,
      })
    ).toEqual({
      status: 'on-track',
      targetGrams: 100,
      actualGrams: 100,
      shortfallGrams: 0,
      shortfallPercent: 0,
    });
  });

  it('above end', () => {
    expect(
      growthTargetStatus({
        animal: { birthDateIso: '2026-01-01', weightGrams: 200 },
        targetCurve: [
          { ageDays: 0, weightGrams: 100 },
          { ageDays: 10, weightGrams: 200 },
        ],
        asOfDate: '2026-01-16',
        thresholdPercent: 5,
      })
    ).toEqual({
      status: 'on-track',
      targetGrams: 200,
      actualGrams: 200,
      shortfallGrams: 0,
      shortfallPercent: 0,
    });
  });

  it('no curve', () => {
    expect(
      growthTargetStatus({
        animal: { birthDateIso: '2026-01-01', weightGrams: 100 },
        targetCurve: [],
        asOfDate: '2026-01-11',
        thresholdPercent: 5,
      })
    ).toEqual({
      status: 'no-target',
      targetGrams: 0,
      actualGrams: 100,
      shortfallGrams: 0,
      shortfallPercent: 0,
    });
  });

  it('no weight', () => {
    expect(
      growthTargetStatus({
        animal: { birthDateIso: '2026-01-01' },
        targetCurve: [{ ageDays: 10, weightGrams: 100 }],
        asOfDate: '2026-01-11',
        thresholdPercent: 5,
      })
    ).toEqual({
      status: 'no-weight',
      targetGrams: 100,
      actualGrams: 0,
      shortfallGrams: 0,
      shortfallPercent: 0,
    });
  });

  it('bad threshold', () => {
    expect(
      growthTargetStatus({
        animal: { birthDateIso: '2026-01-01', weightGrams: 80 },
        targetCurve: [{ ageDays: 10, weightGrams: 100 }],
        asOfDate: '2026-01-11',
        thresholdPercent: Number.NaN,
      })
    ).toEqual({
      status: 'behind',
      targetGrams: 100,
      actualGrams: 80,
      shortfallGrams: 20,
      shortfallPercent: 20,
    });
  });

  it('null input', () => {
    expect(growthTargetStatus(null)).toEqual({
      status: 'no-target',
      targetGrams: 0,
      actualGrams: 0,
      shortfallGrams: 0,
      shortfallPercent: 0,
    });
  });
});
