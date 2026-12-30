/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * Batch 4 (genetics/domain honesty): red-first tests for audit-3 genetics +
 * Helium 8-1..8-10. Inference must not fabricate homozygosity, unknown loci
 * must not read as certain dominant, cycles must not yield a precise COI,
 * and Infinity/impossible dates must not poison domain math.
 */
import { describe, expect, it } from 'vitest';
import { inferHiddenAlleles } from '../genetics/alleleInference';
import { parseGenotypeString, parseGenotypeStringWithUnmatchedTokens } from '../genetics/genotypeParsing';
import { evaluateSingleGenotypeSandbox, simulatePairingGenetics } from '../genetics/pairingSimulation';
import { getSpeciesVarietyPresets } from '../genetics/speciesSpecs';
import {
  buildPedigreeSlots,
  calculatePairingCoi,
  createSpeciesCoiEvaluator,
  describeCoiRisk,
} from '../pedigreeCalculator';
import { analyzePedigreeTree } from '../pedigreeAnalysis';
import { analyzeAnimalFounderContributions, analyzeSpeciesFounderLoss } from '../pedigreeAnalytics';
import {
  computeFeedAllocationCostCents,
  computeLitterProfitMargins,
  evaluateProcessingSummary,
  evaluateYouthProjectSummary,
} from '@askkim/pedigree-economics/economicsLedger';
import { addDaysIso, formatWeight, kindlingBeforeParentBirthMessage, recordDateRefusalMessage } from '../models/helpers';
import { isIsoDateBefore } from '../models/breedingDateRules';
import { formatWeightInputValue, getWeightInputError } from '../models/weightInput';
import { evaluateTaskPriorityEscalation, resizeTaskStartDateByDays, shiftTaskDatesByDays } from '../scheduler';
import { evaluateFeedInventorySummary, extractFeedTagDetailsFromOcrText, traceFeedLotToCagesAndLitters } from '@askkim/pedigree-feed/feedInventory';
import { computeGregorianEasterDateIso, normalizeWeatherForecastBundle, shiftMonthKey } from '../breedingCalendar';
import type {
  Animal, BreedingRecord, CageLocation, FeedAllocation, FeedBatch, LedgerEntry,
  ProcessingLog, WorkspaceTask, YouthProjectBook,
} from '../models';
import { makeAnimal } from './testFixtures';

const TS = '2026-01-15T12:00:00.000Z';
const geno = (id: string, raw: string, over: Partial<Animal> = {}) =>
  makeAnimal(id, { genotypeRaw: raw, genotype: parseGenotypeString(raw, over.species ?? 'Rabbit'), ...over });
const herd = (...animals: Animal[]) => new Map(animals.map((a) => [a.id, a]));
const pairOf = (pairs: { locus: string; allele1: string; allele2: string }[], locus: string) =>
  pairs.find((p) => p.locus === locus);

describe('batch4 allele inference honesty (8-6 + audit3)', () => {
  it('one homozygous parent proves one slot only: __ + BB sire -> B_, never BB', () => {
    const sire = geno('sire', 'BB', { sex: 'Male' });
    const subject = geno('sub', '__', { sireId: 'sire' });
    const res = inferHiddenAlleles(subject, herd(sire, subject), [subject], 'Rabbit');
    expect(pairOf(res.updatedPairs, 'A')).toMatchObject({ allele1: '_', allele2: '_' });
    // '__' positional is locus A; use explicit B-locus subject instead:
    const sub2 = makeAnimal('sub2', {
      sireId: 'sire', genotypeRaw: '', genotype: [{ locus: 'B', allele1: '_', allele2: '_' }],
    });
    const res2 = inferHiddenAlleles(sub2, herd(sire, sub2), [sub2], 'Rabbit');
    expect(pairOf(res2.updatedPairs, 'B')).toMatchObject({ allele1: 'B', allele2: '_' });
    expect(res2.formatted).not.toContain('BB');
  });

  it('homozygous kit proves one carried copy only: __ + bb kit -> b_', () => {
    const subject = makeAnimal('sub', { genotype: [{ locus: 'B', allele1: '_', allele2: '_' }] });
    const kit = geno('kit', 'aa bb', { sireId: 'sub' });
    const res = inferHiddenAlleles(subject, herd(subject, kit), [subject, kit], 'Rabbit');
    expect(pairOf(res.updatedPairs, 'B')).toMatchObject({ allele1: 'b', allele2: '_' });
  });

  it('X-linked sire proves one slot of a __ daughter, and unnormalized Y/O sire is read as OY', () => {
    const sire = makeAnimal('tom', {
      species: 'Cat', sex: 'Male',
      genotype: [{ locus: 'O', allele1: 'Y', allele2: 'O' }],
    });
    const daughter = makeAnimal('queen', {
      species: 'Cat', sex: 'Female', sireId: 'tom',
      genotype: [{ locus: 'O', allele1: '_', allele2: '_' }],
    });
    const res = inferHiddenAlleles(daughter, herd(sire, daughter), [daughter], 'Cat');
    expect(pairOf(res.updatedPairs, 'O')).toMatchObject({ allele1: 'O', allele2: '_' });
  });

  it('self-parenting animal is not its own offspring; unnormalized kit pair is normalized', () => {
    const subject = makeAnimal('sub', {
      sireId: 'sub', genotype: [{ locus: 'B', allele1: 'B', allele2: '_' }],
    });
    // As its own "kit" B_ proves nothing; no conflict, no fill.
    const res = inferHiddenAlleles(subject, herd(subject), [subject], 'Rabbit');
    expect(res.conflicts).toEqual([]);
    expect(pairOf(res.updatedPairs, 'B')).toMatchObject({ allele1: 'B', allele2: '_' });

    const dam = makeAnimal('dam', { genotype: [{ locus: 'B', allele1: '_', allele2: '_' }] });
    const kit = makeAnimal('kit', {
      damId: 'dam', genotype: [{ locus: 'B', allele1: '_', allele2: 'b' }],
    });
    const res2 = inferHiddenAlleles(dam, herd(dam, kit), [dam, kit], 'Rabbit');
    // b_ kit proves nothing about dam (other parent could supply b).
    expect(pairOf(res2.updatedPairs, 'B')).toMatchObject({ allele1: '_', allele2: '_' });
    expect(res2.conflicts).toEqual([]);
  });

  it('parentage exclusion is a full check, not only homozygous-parent cases', () => {
    // C locus alleles C > chd > chl > ch > c. Sire Cchd x Dam Cchd cannot make chc.
    const sire = geno('sire', 'AA BB Cchd', { sex: 'Male' });
    const dam = geno('dam', 'AA BB Cchd', { sex: 'Female' });
    const subject = geno('sub', 'AA BB chc', { sireId: 'sire', damId: 'dam' });
    const res = inferHiddenAlleles(subject, herd(sire, dam, subject), [subject], 'Rabbit');
    expect(res.conflicts.some((c) => c.includes('(C)'))).toBe(true);

    // One known parent sharing no allele with a fully-known subject is impossible.
    const sub2 = geno('sub2', 'AA BB chc', { sireId: 'sire' });
    const res2 = inferHiddenAlleles(sub2, herd(sire, sub2), [sub2], 'Rabbit');
    expect(res2.conflicts.some((c) => c.includes('(C)'))).toBe(true);

    // Subject Cchd cannot be a parent of chc kit (shares neither allele).
    const parent = geno('parent', 'AA BB Cchd');
    const kit = geno('kit', 'AA BB chc', { sireId: 'parent' });
    const res3 = inferHiddenAlleles(parent, herd(parent, kit), [parent, kit], 'Rabbit');
    expect(res3.conflicts.some((c) => c.includes('(C)'))).toBe(true);

    // Possible combos stay silent.
    const ok = geno('ok', 'AA BB Cch', { sireId: 'sire', damId: 'dam' });
    // Cch also impossible from Cchd x Cchd (no ch anywhere) -> conflict; chdchd is fine.
    expect(inferHiddenAlleles(ok, herd(sire, dam, ok), [ok], 'Rabbit').conflicts.length).toBeGreaterThan(0);
    const ok2 = geno('ok2', 'AA BB chdchd', { sireId: 'sire', damId: 'dam' });
    expect(inferHiddenAlleles(ok2, herd(sire, dam, ok2), [ok2], 'Rabbit').conflicts).toEqual([]);
  });
});

describe('batch4 pairing simulation honesty (8-4, 8-5, unknown loci, truncation)', () => {
  it('unknown core loci are not 100% dominant certainty', () => {
    const sire = makeAnimal('sire', { sex: 'Male', genotype: [{ locus: 'B', allele1: 'B', allele2: 'B' }] });
    const dam = makeAnimal('dam', { sex: 'Female', genotype: [{ locus: 'B', allele1: 'B', allele2: 'B' }] });
    const sim = simulatePairingGenetics(sire, dam, 'Rabbit');
    expect(sim.hasUnknownAlleles).toBe(true);
    expect(sim.uncertainLociNotes.some((n) => /not recorded|unrecorded/i.test(n))).toBe(true);
    expect(sim.predictedPhenotypes.length).toBeGreaterThan(0);
    expect(sim.predictedPhenotypes.every((p) => p.hasUnknownCarrier)).toBe(true);
  });

  it('phenotype truncation keeps an Other row so rows sum to ~100', () => {
    const raw = 'Aat Bb Cchd Dd Ee Ww Enen Vv Dudu';
    const sire = geno('sire', raw, { sex: 'Male' });
    const dam = geno('dam', raw, { sex: 'Female' });
    const sim = simulatePairingGenetics(sire, dam, 'Rabbit');
    const total = sim.predictedPhenotypes.reduce((s, p) => s + p.probabilityPercent, 0);
    expect(total).toBeCloseTo(100, 0);
    expect(sim.predictedPhenotypes.some((p) => /^Other/.test(p.label))).toBe(true);
  });

  it('X-linked unnormalized sire {Y,O} emits no YY/YO outcomes', () => {
    const sire = makeAnimal('tom', {
      species: 'Cat', sex: 'Male', genotype: [{ locus: 'O', allele1: 'Y', allele2: 'O' }],
    });
    const dam = makeAnimal('queen', {
      species: 'Cat', sex: 'Female', genotype: [{ locus: 'O', allele1: 'o', allele2: 'o' }],
    });
    const sim = simulatePairingGenetics(sire, dam, 'Cat');
    const o = sim.locusBreakdowns.find((l) => l.locus === 'O');
    expect(o?.sirePair).toBe('OY');
    expect(o?.sexSplitOutcomes?.female).toEqual([
      { genotype: 'Oo', probabilityPercent: 100, hasUnknownCarrier: false },
    ]);
    expect(o?.sexSplitOutcomes?.male[0].genotype).toBe('oY');
    expect(JSON.stringify(o)).not.toContain('YY');
  });

  it('Waardenburg alerts require an explicit Pa/Bl allele', () => {
    const blank = (id: string, sex: 'Male' | 'Female') =>
      makeAnimal(id, { species: 'Ferret', sex, genotype: parseGenotypeString('B_ C_ __ __', 'Ferret') });
    const simBlank = simulatePairingGenetics(blank('a', 'Male'), blank('b', 'Female'), 'Ferret');
    expect(simBlank.lethalOrHealthAlerts.some((a) => /Waardenburg/.test(a.title))).toBe(false);

    const paSire = geno('c', 'B_ C_ Papa blbl', { species: 'Ferret', sex: 'Male' });
    const paDam = geno('d', 'B_ C_ papa blbl', { species: 'Ferret', sex: 'Female' });
    const simPa = simulatePairingGenetics(paSire, paDam, 'Ferret');
    expect(simPa.lethalOrHealthAlerts.some((a) => /Waardenburg/.test(a.title))).toBe(true);

    // Single-animal: pa_ / bl_ / __ do not alert; Papa does.
    expect(evaluateSingleGenotypeSandbox('B_ C_ pa_ bl_', 'Ferret').healthAlerts
      .some((a) => /Waardenburg/.test(a.title))).toBe(false);
    expect(evaluateSingleGenotypeSandbox('B_ C_ __ __', 'Ferret').healthAlerts
      .some((a) => /Waardenburg/.test(a.title))).toBe(false);
    expect(evaluateSingleGenotypeSandbox('B_ C_ Papa blbl', 'Ferret').healthAlerts
      .some((a) => /Waardenburg/.test(a.title))).toBe(true);
  });

  it('excess __ tokens are unmatched, dog preset has no dropped K_, cat b1_ is not plain Chocolate', () => {
    const many = Array.from({ length: 30 }, () => '__').join(' ');
    const outcome = parseGenotypeStringWithUnmatchedTokens(many, 'Rabbit');
    expect(outcome.pairs.some((p) => /^L\d+$/.test(p.locus))).toBe(false);
    expect(outcome.unmatchedTokens.length).toBeGreaterThan(0);

    const dogPreset = getSpeciesVarietyPresets('Dog').find((p) => p.variety === 'Recessive Red / Yellow');
    expect(dogPreset).toBeDefined();
    expect(parseGenotypeStringWithUnmatchedTokens(dogPreset!.conservativeGenotype, 'Dog').unmatchedTokens).toEqual([]);

    const cat = evaluateSingleGenotypeSandbox('aa b1_ CC DD oo ww ii', 'Cat', 'Female');
    expect(cat.predictedVariety).not.toMatch(/^Chocolate/);
    expect(cat.predictedVariety).toMatch(/Cinnamon/);
  });
});

describe('batch4 COI cycle / NaN / depth / slots (8-1, 8-3, 8-9)', () => {
  const cyclic = () => {
    const a = makeAnimal('a', { sex: 'Male', sireId: 'b', damId: 'c' });
    const b = makeAnimal('b', { sex: 'Male', sireId: 'a', damId: 'c' });
    const c = makeAnimal('c', { sex: 'Female' });
    const d = makeAnimal('d', { sex: 'Female' });
    return { a, b, c, d, map: herd(a, b, c, d) };
  };

  it('cyclic pairing returns no precise COI number and no shared ancestors', () => {
    const { map } = cyclic();
    const res = calculatePairingCoi('a', 'd', map);
    expect(res.hasPedigreeCycle).toBe(true);
    expect(res.risk.code).toBe('CYCLE');
    expect(res.coiPercent).toBe(0);
    expect(res.coiFraction).toBe(0);
    expect(res.sharedAncestors).toEqual([]);
  });

  it('a cyclic evaluation does not poison the shared evaluator for later pairings', () => {
    const { map } = cyclic();
    const sire = makeAnimal('sire', { sex: 'Male' });
    const dam = makeAnimal('dam', { sex: 'Female' });
    const sib1 = makeAnimal('sib1', { sex: 'Male', sireId: 'sire', damId: 'dam' });
    const sib2 = makeAnimal('sib2', { sex: 'Female', sireId: 'sire', damId: 'dam' });
    for (const x of [sire, dam, sib1, sib2]) map.set(x.id, x);
    const evaluator = createSpeciesCoiEvaluator(map);
    evaluator.calculatePairingCoi('a', 'd');
    evaluator.calculatePairingCoi('a', 'b');
    const sibs = evaluator.calculatePairingCoi('sib1', 'sib2');
    expect(sibs.hasPedigreeCycle).toBe(false);
    expect(sibs.coiPercent).toBeCloseTo(25, 5);
  });

  it('describeCoiRisk(NaN/Infinity) is not HIGH', () => {
    expect(describeCoiRisk(Number.NaN).code).not.toBe('HIGH');
    expect(describeCoiRisk(Number.POSITIVE_INFINITY).code).not.toBe('HIGH');
  });

  it('deep shared-ancestor breakdown truncation is flagged, not silent', () => {
    // Two 10-deep chains from sire/dam up to one shared founder.
    const animals: Animal[] = [makeAnimal('founder', { sex: 'Male' })];
    const chain = (prefix: string, sex: 'Male' | 'Female') => {
      let parentId = 'founder';
      for (let i = 9; i >= 1; i--) {
        animals.push(makeAnimal(`${prefix}${i}`, { sex, sireId: parentId, damId: '' }));
        parentId = `${prefix}${i}`;
      }
      return parentId;
    };
    const sireId = chain('s', 'Male');
    const damId = chain('d', 'Female');
    const res = calculatePairingCoi(sireId, damId, herd(...animals));
    expect(res.coiPercent).toBeGreaterThan(0);
    const breakdownSum = res.sharedAncestors.reduce((s, x) => s + x.coiContributionPercent, 0);
    // Either the breakdown accounts for the COI or the truncation is explicit.
    expect(breakdownSum >= res.coiPercent - 0.001 || res.breakdownTruncated === true).toBe(true);
  });

  it('pedigree slots stop at a cycle instead of counting 14/14 complete', () => {
    const subject = makeAnimal('sub', { sireId: 'b', damId: 'c' });
    const b = makeAnimal('b', { sex: 'Male', sireId: 'sub', damId: 'c' });
    const c = makeAnimal('c', { sex: 'Female', sireId: 'b', damId: 'c' });
    const map = herd(subject, b, c);
    const slots = buildPedigreeSlots(subject, map, 3);
    const ancestors = slots.filter((s) => s.generation >= 1 && s.animal);
    expect(ancestors.some((s) => s.animal?.id === 'sub')).toBe(false);
    const analysis = analyzePedigreeTree(subject, slots, 'Rabbit');
    expect(analysis.subjectKnown3Gen).toBeLessThan(14);
  });
});

describe('batch4 founder cutoff honesty (audit3)', () => {
  it('cutoff occurrence does not double-count an ancestor also reached shallower', () => {
    const f1 = makeAnimal('f1'); const f2 = makeAnimal('f2');
    const x = makeAnimal('x', { sireId: 'f1', damId: 'f2' });
    const aF = makeAnimal('af'); const bF = makeAnimal('bf'); const cF = makeAnimal('cf');
    const p = makeAnimal('p', { sex: 'Male', sireId: 'x', damId: 'af' });
    const r = makeAnimal('r', { sex: 'Male', sireId: 'x', damId: 'cf' });
    const q = makeAnimal('q', { sex: 'Female', sireId: 'r', damId: 'bf' });
    const subject = makeAnimal('sub', { sireId: 'p', damId: 'q' });
    const map = herd(f1, f2, x, aF, bF, cF, p, r, q, subject);
    const res = analyzeAnimalFounderContributions(subject, map, { maxDepth: 3 });
    const founderSum = res.founders.reduce((s, f) => s + f.contributionPercent, 0);
    expect(founderSum).toBeLessThanOrEqual(100.001);
    expect(res.knownLineagePercent).toBeLessThanOrEqual(100);
    const xRow = res.founders.find((f) => f.animal.id === 'x');
    // Only the depth-3 cutoff occurrence (12.5%) is founder-boundary mass.
    expect(xRow?.contributionPercent ?? 0).toBeCloseTo(12.5, 5);
  });

  it('species founder ledger invents no founders at the cutoff', () => {
    const f1 = makeAnimal('f1'); const f2 = makeAnimal('f2');
    const x = makeAnimal('x', { sireId: 'f1', damId: 'f2' });
    const p = makeAnimal('p', { sex: 'Male', sireId: 'x', damId: 'f2' });
    const q = makeAnimal('q', { sex: 'Female', sireId: 'x', damId: 'f1' });
    const subject = makeAnimal('sub', { sireId: 'p', damId: 'q' });
    const report = analyzeSpeciesFounderLoss([f1, f2, x, p, q, subject], 'Rabbit', { maxDepth: 3 });
    const ledgerIds = report.founderLedger.map((row) => row.founder.id).sort();
    expect(ledgerIds).toEqual(['f1', 'f2']);
  });
});

const breeding = (over: Partial<BreedingRecord> = {}): BreedingRecord => ({
  id: 'br-1', species: 'Rabbit', sireId: 'buck', damId: 'doe', sireName: 'Buck', damName: 'Doe',
  bredDateIso: '2026-05-01', expectedDueDateIso: '2026-06-01', actualBirthDateIso: '2026-06-01',
  projectedCoiPercent: 0, liveCount: 6, stillbornCount: 0, fosteredCount: 0, weanedCount: 5,
  offspringCreated: true, status: 'Weaned', notes: '', createdAt: TS, updatedAt: TS, ...over,
});
const ledgerEntry = (over: Partial<LedgerEntry> = {}): LedgerEntry => ({
  id: 'le-1', species: 'Rabbit', dateIso: '2026-06-15', entryType: 'expense', category: 'bedding',
  amountCents: 1200, title: 'Shavings', vendorOrParty: '', linkedBreedingId: 'br-1',
  notes: '', createdAt: TS, updatedAt: TS, ...over,
});
const feedBatch = (over: Partial<FeedBatch> = {}): FeedBatch => ({
  id: 'fb-1', species: 'Rabbit', brand: 'Purina', productName: 'Pellet', lotNumber: 'A12',
  millCode: 'M1', manufactureDateIso: '2026-06-01', purchaseDateIso: '2026-06-02', bagCount: 2,
  bagWeightValue: 50, bagWeightUnit: 'lbs', totalQuantity: 100, remainingQuantity: 50,
  lowStockThreshold: 20, totalCostCents: 5000, supplierName: '', notes: '',
  createdAt: TS, updatedAt: TS, ...over,
});
const alloc = (over: Partial<FeedAllocation> = {}): FeedAllocation => ({
  id: 'fa-1', species: 'Rabbit', feedBatchId: 'fb-1', targetType: 'litter', targetId: 'br-1',
  targetLabel: 'Litter', quantity: 20, unit: 'lbs', dateIso: '2026-06-20', notes: '',
  createdAt: TS, updatedAt: TS, ...over,
});
const procLog = (over: Partial<ProcessingLog> = {}): ProcessingLog => ({
  id: 'pl-1', species: 'Rabbit', title: 'Harvest', linkedBreedingId: 'br-1',
  scheduledDateIso: '2026-08-20', harvestDateIso: '2026-08-20', status: 'Processed',
  animalCount: 2, liveWeightGrams: 5000, dressedWeightGrams: 2900, peltCount: 2,
  peltGrade: 'Prime', peltColorNotes: '', processingCostCents: 800, meatValueCents: 3200, peltValueCents: 1400,
  notes: '', createdAt: TS, updatedAt: TS, ...over,
});

describe('batch4 economics (8-2, 8-7)', () => {
  it('dress-out uses matched pairs only and pelt grades match pelt totals', () => {
    const summary = evaluateProcessingSummary([
      procLog({ id: 'p1', liveWeightGrams: 1000, dressedWeightGrams: 600, peltCount: 1 }),
      procLog({ id: 'p2', liveWeightGrams: 0, dressedWeightGrams: 900, peltCount: 0, peltGrade: 'Prime' }),
      procLog({ id: 'p3', liveWeightGrams: Number.POSITIVE_INFINITY, dressedWeightGrams: Number.POSITIVE_INFINITY, peltCount: Number.POSITIVE_INFINITY, meatValueCents: Number.POSITIVE_INFINITY }),
    ]);
    expect(summary.averageDressOutPercent).toBe(60);
    expect(summary.totalPelts).toBe(1);
    expect(summary.peltGradeCounts).toEqual({ Prime: 1 });
    expect(Number.isFinite(summary.totalDressedWeightGrams)).toBe(true);
    expect(Number.isFinite(summary.totalMeatValueCents)).toBe(true);
  });

  it('litter P&L date-filters sub-records and Infinity cannot poison totals', () => {
    const rows = computeLitterProfitMargins({
      animals: [], breedings: [breeding()],
      ledgerEntries: [
        ledgerEntry({ id: 'in', dateIso: '2026-06-15', amountCents: 1000 }),
        ledgerEntry({ id: 'out', dateIso: '2025-01-15', amountCents: 9000 }),
        ledgerEntry({ id: 'inf', dateIso: '2026-06-16', amountCents: Number.POSITIVE_INFINITY }),
      ],
      feedBatches: [feedBatch()],
      feedAllocations: [alloc({ dateIso: '2025-01-20' }), alloc({ id: 'fa-2', quantity: Number.POSITIVE_INFINITY })],
      processingLogs: [procLog({ harvestDateIso: '2025-02-01', scheduledDateIso: '2025-02-01' })],
      dateFromIso: '2026-06-01', dateToIso: '2026-06-30',
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].ledgerExpenseCents).toBe(1000);
    expect(rows[0].allocatedFeedCostCents).toBe(0);
    expect(rows[0].processingCostCents).toBe(0);
    expect(Number.isFinite(rows[0].netProfitCents)).toBe(true);
    expect(computeFeedAllocationCostCents(alloc({ quantity: Number.POSITIVE_INFINITY }), new Map([['fb-1', feedBatch()]]))).toBe(0);
  });

  it('youth summary clamps Infinity/negative quantities and money', () => {
    const project: YouthProjectBook = {
      id: 'yp-1', species: 'Rabbit', organization: '4-H', projectTitle: 'Rabbits', memberName: 'Kid',
      clubOrChapter: '', leaderOrAdvisor: '', projectYear: '2026', startDateIso: '2026-01-01',
      endDateIso: '', status: 'Active', linkedAnimalIds: ['a1'], linkedBreedingIds: [],
      startingInventoryValueCents: Number.POSITIVE_INFINITY, endingInventoryValueCents: -500,
      feedLogs: [{ id: 'f1', dateIso: '2026-02-01', quantity: -3, unit: 'lbs', feedType: 'Pellet', costCents: Number.POSITIVE_INFINITY, notes: '' }],
      goalsAndReflection: '', showAndCommunityNotes: '', notes: '', createdAt: TS, updatedAt: TS,
    };
    const animal = makeAnimal('a1', { salePriceCents: Number.POSITIVE_INFINITY, purchaseCostCents: -100, status: 'Sold' });
    const summary = evaluateYouthProjectSummary(project, { animals: [animal], breedings: [], ledgerEntries: [] });
    expect(summary.totalFeedQuantity).toBe(0);
    expect(Number.isFinite(summary.netProjectProfitCents)).toBe(true);
    expect(summary.enrolledAnimalSalesCents).toBe(0);
    expect(summary.enrolledAnimalPurchaseCents).toBe(0);
  });
});

describe('batch4 dates (8-8)', () => {
  it('addDaysIso refuses impossible base dates and overflow offsets', () => {
    expect(addDaysIso('2026-02-31', 1)).toBe('');
    expect(addDaysIso('2026-13-01', 1)).toBe('');
    expect(addDaysIso('2026-01-01', 1e12)).toBe('');
    expect(addDaysIso('2026-02-28', 1)).toBe('2026-03-01');
  });

  it('impossible dates are not comparable dates anywhere', () => {
    expect(isIsoDateBefore('2026-02-31', '2026-03-01')).toBe(false);
    expect(isIsoDateBefore('2026-02-01', '2026-03-01')).toBe(true);
    expect(recordDateRefusalMessage('2026-02-31', '2026-02-15', '2026-02-20')).toBeNull();
    expect(kindlingBeforeParentBirthMessage('2026-02-31',
      [{ id: 'dam', name: 'Doe', birthDateIso: '2026-03-01' }], { damId: 'dam' })).toBeNull();
    expect(extractFeedTagDetailsFromOcrText('MFG 2026-02-31 LOT AB1234').manufactureDateIso).toBe('');
    expect(extractFeedTagDetailsFromOcrText('MFG 04/31/2026 LOT AB1234').manufactureDateIso).toBe('');
  });

  it('scheduler: invalid today does not escalate; overflow shifts refuse', () => {
    const task: WorkspaceTask = {
      id: 't1', species: 'Rabbit', title: 'Nestbox', category: 'Nestbox', priority: 'Low',
      dueDateIso: '2026-06-01', linkedAnimalId: '', linkedAnimalName: '', linkedBreedingId: '',
      completed: false, createdAt: TS, updatedAt: TS,
    };
    const res = evaluateTaskPriorityEscalation(task, '2026-02-31');
    expect(res.daysUntilDue).toBeNull();
    expect(res.isEscalated).toBe(false);
    expect(shiftTaskDatesByDays(task, 1e12, TS)).toBeNull();
    expect(resizeTaskStartDateByDays({ ...task, startDateIso: '2026-05-30' }, -1e12, TS)).toBeNull();
  });
});

describe('batch4 weight / weather / feed (8-10)', () => {
  it('weight formatting and ounce-overflow messages are finite and carry correctly', () => {
    expect(formatWeight(Number.POSITIVE_INFINITY, 'lbs_oz')).toBe('Unweighed');
    expect(formatWeightInputValue(Number.POSITIVE_INFINITY, 'lbs')).toBe('');
    expect(getWeightInputError('4 lb 16.5 oz', 'lbs_oz')).toContain('5 lb 0.5 oz');
    expect(getWeightInputError('4 # 16', 'lbs_oz')).toContain('5#0');
    expect(getWeightInputError('10#18', 'lbs_oz')).toContain('11#2');
  });

  it('weather normalization does not coerce null/empty/false to zero', () => {
    expect(normalizeWeatherForecastBundle({
      latitude: null, longitude: -89,
      days: [{ dateIso: '2026-06-01', tempMaxC: 20, tempMinC: 10 }],
    })).toBeNull();
    const bundle = normalizeWeatherForecastBundle({
      latitude: 38.5, longitude: -89.1,
      days: [
        { dateIso: '2026-06-01', tempMaxC: null, tempMinC: 10 },
        { dateIso: '2026-06-02', tempMaxC: 22, tempMinC: '', precipitationProbabilityMax: '' },
        { dateIso: '2026-06-03', tempMaxC: 24, tempMinC: 12, precipitationProbabilityMax: false, weatherCode: null },
      ],
    });
    expect(bundle?.days.map((d) => d.dateIso)).toEqual(['2026-06-03']);
    expect(bundle?.days[0].precipitationProbabilityMax).toBeNull();
    expect(shiftMonthKey('2026-06', Number.POSITIVE_INFINITY)).toBe('2026-06');
    expect(computeGregorianEasterDateIso(Number.NaN)).toBe('');
  });

  it('feed summary/trace guard Infinity, mixed units, and substring lot matches', () => {
    const summary = evaluateFeedInventorySummary({
      batches: [feedBatch({
        remainingQuantity: Number.POSITIVE_INFINITY, totalQuantity: Number.POSITIVE_INFINITY,
        totalCostCents: Number.POSITIVE_INFINITY, lowStockThreshold: Number.POSITIVE_INFINITY,
      })],
      allocations: [], speciesName: 'Rabbit', purgeWindowDays: 30, todayIso: '2026-06-10',
    });
    expect(Number.isFinite(summary.totalSpendCents)).toBe(true);
    expect(summary.totalsByUnit.every((u) => Number.isFinite(u.remaining) && Number.isFinite(u.total))).toBe(true);

    const cage = (id: string, feedLotName: string): CageLocation => ({
      id, species: 'Rabbit', label: id, section: '', capacity: 1, notes: '', feedLotName,
      createdAt: TS, updatedAt: TS,
    });
    const traces = traceFeedLotToCagesAndLitters({
      lotQuery: 'A12',
      batches: [feedBatch()],
      allocations: [
        alloc({ id: 'a1', targetType: 'cage', targetId: 'c1', quantity: 10, unit: 'lbs' }),
        alloc({ id: 'a2', targetType: 'cage', targetId: 'c1', quantity: 5, unit: 'kg' }),
        alloc({ id: 'a3', targetType: 'cage', targetId: 'c1', quantity: Number.POSITIVE_INFINITY, unit: 'lbs' }),
      ],
      cages: [cage('c1', ''), cage('c2', 'A123'), cage('c3', 'Lot A12 north')],
      breedings: [], animals: [],
    });
    expect(traces).toHaveLength(1);
    expect(traces[0].allocatedByUnit).toEqual([
      { unit: 'lbs', quantity: 10 },
      { unit: 'kg', quantity: 5 },
    ]);
    expect(traces[0].linkedCages.map((c) => c.id).sort()).toEqual(['c1', 'c3']);
  });
});
