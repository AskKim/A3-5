import { describe, expect, it } from 'vitest';
import { founderDiversityLabel } from '../founderDiversityLabel';

describe('founderDiversityLabel', () => {
  it('rare line', () => {
    const r = founderDiversityLabel({
      sireFounderShares: [{ founderId: 'f1', sharePercent: 10 }],
      damFounderShares: [{ founderId: 'f1', sharePercent: 8 }],
      siteFounderUsage: { f1: 2 },
    });
    expect(r.label).toBe('preserves-rare-line');
    expect(r.rarestFounderId).toBe('f1');
  });

  it('top sire', () => {
    const r = founderDiversityLabel({
      sireFounderShares: [{ founderId: 'f1', sharePercent: 30 }],
      damFounderShares: [{ founderId: 'f1', sharePercent: 30 }],
      siteFounderUsage: { f1: 10 },
    });
    expect(r.label).toBe('concentrates-top-sire');
    expect(r.mostUsedFounderId).toBe('f1');
  });

  it('balanced', () => {
    const r = founderDiversityLabel({
      sireFounderShares: [{ founderId: 'f1', sharePercent: 10 }],
      damFounderShares: [{ founderId: 'f2', sharePercent: 10 }],
      siteFounderUsage: { f1: 5, f2: 5 },
    });
    expect(r.label).toBe('balanced');
  });

  it('empty', () => {
    const r = founderDiversityLabel({
      sireFounderShares: [],
      damFounderShares: [{ founderId: 'f1', sharePercent: 10 }],
      siteFounderUsage: {},
    });
    expect(r.label).toBe('no-founder-data');
  });

  it('null', () => {
    const r = founderDiversityLabel(null as any);
    expect(r.label).toBe('no-founder-data');
  });

  it('out of range share', () => {
    const r = founderDiversityLabel({
      sireFounderShares: [{ founderId: 'f1', sharePercent: 150 }],
      damFounderShares: [{ founderId: 'f1', sharePercent: 10 }],
      siteFounderUsage: { f1: 1 },
    });
    expect(r.label).toBe('no-founder-data');
  });

  it('missing usage map', () => {
    const r = founderDiversityLabel({
      sireFounderShares: [{ founderId: 'f1', sharePercent: 10 }],
      damFounderShares: [{ founderId: 'f1', sharePercent: 10 }],
    } as any);
    expect(r.label).toBe('preserves-rare-line');
  });

  it('single shared founder', () => {
    const r = founderDiversityLabel({
      sireFounderShares: [{ founderId: 'f1', sharePercent: 5 }],
      damFounderShares: [{ founderId: 'f1', sharePercent: 5 }],
      siteFounderUsage: { f1: 1 },
    });
    expect(r.label).toBe('preserves-rare-line');
  });
});