import { describe, expect, it } from 'vitest';
import { Animal } from '../models';
import {
  buildPairingComparisonMatrix,
  MAX_MATRIX_CANDIDATES,
  selectDefaultMatrixCandidateIds,
} from '../pairingMatrix';
import { makeAnimal } from './testFixtures';

function toHerdMap(animals: Animal[]): Map<string, Animal> {
  return new Map(animals.map((a) => [a.id, a]));
}

function buildLineageFixture(): {
  dam: Animal;
  outcrossSire: Animal;
  halfSibSire: Animal;
  fullSibSire: Animal;
  charlieRiskSire: Animal;
  herdById: Map<string, Animal>;
} {
  const founderBuck = makeAnimal('founder-buck', {
    name: 'King Crimson',
    tattoo: 'KC-01',
    sex: 'Male',
    breed: 'New Zealand',
    variety: 'Red',
    genotypeRaw: 'AA BB CC DD ee ww enen',
    confirmedCarrierOf: ['REW / Ruby-Eyed White (cc)'],
  });

  const founderDoeA = makeAnimal('founder-doe-a', {
    name: 'Maple Queen',
    tattoo: 'MQ-01',
    sex: 'Female',
    breed: 'New Zealand',
    variety: 'Red',
    genotypeRaw: 'AA BB CC DD ee ww enen',
  });

  const founderDoeB = makeAnimal('founder-doe-b', {
    name: 'Clover Belle',
    tattoo: 'CB-01',
    sex: 'Female',
    breed: 'New Zealand',
    variety: 'Red',
    genotypeRaw: 'AA BB CC DD ee ww enen',
  });

  // Dam: daughter of King Crimson x Maple Queen, Confirmed Dilute carrier + Broken (Enen)
  const dam = makeAnimal('dam-1', {
    name: 'Amber Rose',
    tattoo: 'AR-10',
    sex: 'Female',
    breed: 'New Zealand',
    variety: 'Broken Red',
    sireId: founderBuck.id,
    damId: founderDoeA.id,
    genotypeRaw: 'AA BB Cc DD ee ww Enen',
    confirmedCarrierOf: ['Dilute / Blue-Lilac-Fawn (dd)'],
  });

  // Outcross Sire: unrelated, cleared of Dilute, solid black
  const outcrossSire = makeAnimal('sire-outcross', {
    name: 'Shadow Oak',
    tattoo: 'SO-02',
    sex: 'Male',
    breed: 'New Zealand',
    variety: 'Black',
    genotypeRaw: 'aa BB CC DD EE ww enen',
    clearedCarrierOf: [{ trait: 'Dilute / Blue-Lilac-Fawn (dd)', proofType: 'dna_tested' }],
  });

  // Half-sibling Sire: shares King Crimson (COI = 12.5%) and Suspected Dilute
  const halfSibSire = makeAnimal('sire-halfsib', {
    name: 'Copper Ridge',
    tattoo: 'CR-05',
    sex: 'Male',
    breed: 'New Zealand',
    variety: 'Red',
    sireId: founderBuck.id,
    damId: founderDoeB.id,
    genotypeRaw: 'AA BB CC DD ee ww enen',
    suspectedCarrierOf: ['Dilute / Blue-Lilac-Fawn (dd)'],
  });

  // Full-sibling Sire: shares King Crimson & Maple Queen (COI = 25%) + Confirmed Dilute (Danger!)
  const fullSibSire = makeAnimal('sire-fullsib', {
    name: 'Scarlet Blaze',
    tattoo: 'SB-09',
    sex: 'Male',
    breed: 'New Zealand',
    variety: 'Red',
    sireId: founderBuck.id,
    damId: founderDoeA.id,
    genotypeRaw: 'AA BB CC DD ee ww enen',
    confirmedCarrierOf: ['Dilute / Blue-Lilac-Fawn (dd)'],
  });

  // Unrelated Broken Sire: 0% COI, but Enen x Enen triggers 25% Charlie (EnEn) genetic danger
  const charlieRiskSire = makeAnimal('sire-charlie', {
    name: 'Spotty Jack',
    tattoo: 'SJ-07',
    sex: 'Male',
    breed: 'Rex',
    variety: 'Broken Red',
    genotypeRaw: 'AA BB CC DD ee ww Enen',
  });

  const herdById = toHerdMap([
    founderBuck,
    founderDoeA,
    founderDoeB,
    dam,
    outcrossSire,
    halfSibSire,
    fullSibSire,
    charlieRiskSire,
  ]);

  return { dam, outcrossSire, halfSibSire, fullSibSire, charlieRiskSire, herdById };
}

describe('pairingMatrix — multi-candidate side-by-side breeding comparison', () => {
  it('compares 1 dam against multiple candidate sires with exact COI, bottleneck ancestors, carrier/genetic risks, and coat varieties', () => {
    const { dam, outcrossSire, halfSibSire, fullSibSire, charlieRiskSire, herdById } =
      buildLineageFixture();

    const result = buildPairingComparisonMatrix({
      anchor: dam,
      anchorRole: 'dam',
      candidates: [fullSibSire, halfSibSire, charlieRiskSire, outcrossSire],
      herdById,
      speciesName: 'Rabbit',
      sortBy: 'best_match',
    });

    expect(result.anchorRole).toBe('dam');
    expect(result.anchor.id).toBe(dam.id);
    expect(result.rows).toHaveLength(4);

    // Best match puts 0-danger outcross first, then 0-danger half-sib (12.5% COI), then danger rows
    expect(result.rows[0].candidate.id).toBe(outcrossSire.id);
    expect(result.rows[0].coiPercent).toBeCloseTo(0, 4);
    expect(result.rows[0].isRecommendedLowestRisk).toBe(true);
    expect(result.rows[0].topBottlenecks).toHaveLength(0);
    expect(result.rows[0].riskSummary.totalDangerCount).toBe(0);
    expect(result.rows[0].topVarieties.length).toBeGreaterThan(0);

    // Half-sib row: 12.5% COI via King Crimson bottleneck + Dilute warning (Confirmed x Suspected)
    const halfSibRow = result.rows.find((r) => r.candidate.id === halfSibSire.id)!;
    expect(halfSibRow.coiPercent).toBeCloseTo(12.5, 2);
    expect(halfSibRow.topBottlenecks).toHaveLength(1);
    expect(halfSibRow.topBottlenecks[0].name).toBe('King Crimson');
    expect(halfSibRow.topBottlenecks[0].coiContributionPercent).toBeCloseTo(12.5, 2);
    expect(halfSibRow.riskSummary.carrierDangerCount).toBe(0);
    expect(halfSibRow.riskSummary.carrierWarningCount).toBeGreaterThanOrEqual(1);

    // Full-sib row: 25% COI via 2 shared bottlenecks + Confirmed x Confirmed Dilute danger
    const fullSibRow = result.rows.find((r) => r.candidate.id === fullSibSire.id)!;
    expect(fullSibRow.coiPercent).toBeCloseTo(25.0, 2);
    expect(fullSibRow.topBottlenecks).toHaveLength(2);
    expect(fullSibRow.riskSummary.carrierDangerCount).toBe(1);
    expect(fullSibRow.riskSummary.totalDangerCount).toBe(1);

    // Charlie risk row: 0% COI but 25% EnEn genetic danger alert
    const charlieRow = result.rows.find((r) => r.candidate.id === charlieRiskSire.id)!;
    expect(charlieRow.coiPercent).toBeCloseTo(0, 4);
    expect(charlieRow.riskSummary.geneticDangerCount).toBe(1);
    expect(charlieRow.riskSummary.totalDangerCount).toBe(1);
    expect(charlieRow.sameBreed).toBe(false);
    expect(
      charlieRow.riskSummary.geneticAlerts.some((a) => a.title.includes('Charlie'))
    ).toBe(true);

    // Summary stats
    expect(result.summary.totalEvaluated).toBe(4);
    expect(result.summary.dangerRiskCount).toBe(2);
    expect(result.summary.lowCoiCount).toBe(1);
    expect(result.summary.lowestCoiPercent).toBeCloseTo(0, 4);
    expect(result.summary.highestCoiPercent).toBeCloseTo(25, 2);
  });

  it('supports reverse mode (1 anchor sire vs. multiple candidate dams)', () => {
    const { dam, halfSibSire, herdById } = buildLineageFixture();
    const unrelatedDam = makeAnimal('dam-unrelated', {
      name: 'Willow Snow',
      tattoo: 'WS-04',
      sex: 'Female',
      breed: 'New Zealand',
      variety: 'Red',
      genotypeRaw: 'AA BB CC DD ee ww enen',
    });
    herdById.set(unrelatedDam.id, unrelatedDam);

    const result = buildPairingComparisonMatrix({
      anchor: halfSibSire,
      anchorRole: 'sire',
      candidates: [dam, unrelatedDam],
      herdById,
      speciesName: 'Rabbit',
    });

    expect(result.anchorRole).toBe('sire');
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0].sire.id).toBe(halfSibSire.id);
    expect(result.rows[0].dam.id).toBe(unrelatedDam.id);
    expect(result.rows[0].coiPercent).toBeCloseTo(0, 4);
    expect(result.rows[1].dam.id).toBe(dam.id);
    expect(result.rows[1].coiPercent).toBeCloseTo(12.5, 2);
  });

  it('supports sorting modes and hideDangerRisks / maxCoiPercent filters', () => {
    const { dam, outcrossSire, halfSibSire, fullSibSire, charlieRiskSire, herdById } =
      buildLineageFixture();

    const byCoiDesc = buildPairingComparisonMatrix({
      anchor: dam,
      anchorRole: 'dam',
      candidates: [outcrossSire, halfSibSire, fullSibSire, charlieRiskSire],
      herdById,
      sortBy: 'coi_desc',
    });
    expect(byCoiDesc.rows[0].candidate.id).toBe(fullSibSire.id);
    expect(byCoiDesc.rows[1].candidate.id).toBe(halfSibSire.id);

    const filteredSafeLowCoi = buildPairingComparisonMatrix({
      anchor: dam,
      anchorRole: 'dam',
      candidates: [outcrossSire, halfSibSire, fullSibSire, charlieRiskSire],
      herdById,
      hideDangerRisks: true,
      maxCoiPercent: 10,
    });
    expect(filteredSafeLowCoi.rows.map((r) => r.candidate.id)).toEqual([outcrossSire.id]);
    expect(filteredSafeLowCoi.summary.totalEvaluated).toBe(4);
    expect(filteredSafeLowCoi.summary.totalMatchingFilters).toBe(1);
  });

  it('isolates custom species without bleeding Rabbit coat color formulas and enforces species boundary / deduplication / cap', () => {
    const customDam = makeAnimal('yak-dam', {
      name: 'Tibetan Star',
      tattoo: 'YS-1',
      species: 'Yak',
      sex: 'Female',
      genotypeRaw: 'Trim-White / Polled',
    });
    const customSire = makeAnimal('yak-sire', {
      name: 'Summit Bull',
      tattoo: 'YS-2',
      species: 'Yak',
      sex: 'Male',
      genotypeRaw: 'Royal Black',
    });
    const wrongSpeciesSire = makeAnimal('rabbit-intruder', {
      name: 'Rabbit Intruder',
      tattoo: 'RB-9',
      species: 'Rabbit',
      sex: 'Male',
      genotypeRaw: 'AA BB CC DD ee',
    });

    const herdById = toHerdMap([customDam, customSire, wrongSpeciesSire]);
    const result = buildPairingComparisonMatrix({
      anchor: customDam,
      anchorRole: 'dam',
      candidates: [customDam, customSire, customSire, wrongSpeciesSire],
      herdById,
      speciesName: 'Yak',
    });

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].candidate.id).toBe(customSire.id);
    expect(result.rows[0].genetics.isCustomSpeciesFallback).toBe(true);
    expect(result.rows[0].topVarieties).toHaveLength(0);

    // Cap enforcement test
    const manySires: Animal[] = Array.from({ length: MAX_MATRIX_CANDIDATES + 5 }, (_, i) =>
      makeAnimal(`yak-s-${i}`, {
        name: `Bull ${i}`,
        tattoo: `B-${i}`,
        species: 'Yak',
        sex: 'Male',
      })
    );
    const cappedResult = buildPairingComparisonMatrix({
      anchor: customDam,
      anchorRole: 'dam',
      candidates: manySires,
      herdById: toHerdMap([customDam, ...manySires]),
      speciesName: 'Yak',
    });
    expect(cappedResult.summary.totalRequested).toBe(MAX_MATRIX_CANDIDATES + 5);
    expect(cappedResult.summary.totalEvaluated).toBe(MAX_MATRIX_CANDIDATES);
    expect(cappedResult.summary.truncatedCount).toBe(5);
  });

  it('selects default candidates prioritizing active same-breed animals before different breeds and archived stock', () => {
    const anchor = makeAnimal('d-1', {
      name: 'Anchor',
      sex: 'Female',
      breed: 'Holland Lop',
    });
    const archivedSame = makeAnimal('s-arch', {
      name: 'Alpha Archived',
      sex: 'Male',
      breed: 'Holland Lop',
      status: 'Archived',
      archived: true,
    });
    const diffBreed = makeAnimal('s-diff', {
      name: 'Beta Rex',
      sex: 'Male',
      breed: 'Mini Rex',
    });
    const sameBreedActive = makeAnimal('s-same', {
      name: 'Zeta Lop',
      sex: 'Male',
      breed: 'Holland Lop',
    });

    const ids = selectDefaultMatrixCandidateIds(
      anchor,
      [archivedSame, diffBreed, sameBreedActive],
      2
    );
    expect(ids).toEqual(['s-same', 's-diff']);
  });

  it('handles empty default selections, invalid entries, species boundaries, blank breeds, archived ties and tattoo tiebreaks', () => {
    const anchor = makeAnimal('anchor', {
      name: 'Same Name',
      tattoo: 'Z-9',
      sex: 'Female',
      breed: '',
    });
    const activeOne = makeAnimal('active-1', {
      name: 'Same Name',
      tattoo: 'A-1',
      sex: 'Male',
      breed: '',
    });
    const activeTwo = makeAnimal('active-2', {
      name: 'Same Name',
      tattoo: 'B-2',
      sex: 'Male',
      breed: '',
    });
    const archivedOne = makeAnimal('archived-1', {
      name: 'Same Name',
      tattoo: 'C-3',
      sex: 'Male',
      status: 'Archived',
      archived: true,
    });
    const archivedTwo = makeAnimal('archived-2', {
      name: 'Same Name',
      tattoo: 'D-4',
      sex: 'Male',
      status: 'Archived',
      archived: true,
    });
    const blankId = makeAnimal('', { name: 'No Id', sex: 'Male' });
    const wrongSpecies = makeAnimal('wrong-species', {
      name: 'Goat Mate',
      species: 'Goat',
      sex: 'Male',
    });

    expect(selectDefaultMatrixCandidateIds(null, [activeOne])).toEqual([]);
    expect(selectDefaultMatrixCandidateIds(undefined, [activeOne])).toEqual([]);
    expect(selectDefaultMatrixCandidateIds(anchor, [])).toEqual([]);
    expect(selectDefaultMatrixCandidateIds(anchor, [activeOne], 0)).toEqual([]);

    const ids = selectDefaultMatrixCandidateIds(
      anchor,
      [
        activeOne,
        anchor,
        blankId,
        wrongSpecies,
        archivedOne,
        activeTwo,
        archivedTwo,
        activeOne,
      ],
      10
    );
    expect(ids).toEqual(['active-1', 'active-2', 'archived-1', 'archived-2']);
  });

  it('sorts by candidate name and uses tattoo as the final tie-break', () => {
    const anchor = makeAnimal('anchor', { name: 'Anchor', breed: 'New Zealand' });
    const twinB = makeAnimal('twin-b', { name: 'Twin', tattoo: 'B-2', sex: 'Male' });
    const twinA = makeAnimal('twin-a', { name: 'Twin', tattoo: 'A-1', sex: 'Male' });
    const result = buildPairingComparisonMatrix({
      anchor,
      anchorRole: 'dam',
      candidates: [twinB, twinA],
      herdById: toHerdMap([anchor, twinB, twinA]),
      speciesName: 'Rabbit',
      sortBy: 'name_asc',
    });
    expect(result.rows.map((r) => r.candidate.id)).toEqual(['twin-a', 'twin-b']);
  });

  it('sorts by coi_asc, breaking equal COI by danger count and then name', () => {
    const { dam, outcrossSire, halfSibSire, fullSibSire, herdById } = buildLineageFixture();
    const byCoiAsc = buildPairingComparisonMatrix({
      anchor: dam,
      anchorRole: 'dam',
      candidates: [fullSibSire, halfSibSire, outcrossSire],
      herdById,
      speciesName: 'Rabbit',
      sortBy: 'coi_asc',
    });
    expect(byCoiAsc.rows.map((r) => r.candidate.id)).toEqual([
      outcrossSire.id,
      halfSibSire.id,
      fullSibSire.id,
    ]);

    const carrierDam = makeAnimal('carrier-dam', {
      name: 'Carrier Dam',
      sex: 'Female',
      breed: 'New Zealand',
      confirmedCarrierOf: ['Dilute / Blue-Lilac-Fawn (dd)'],
    });
    const dangerSire = makeAnimal('danger-sire', {
      name: 'Danger Sire',
      sex: 'Male',
      breed: 'New Zealand',
      confirmedCarrierOf: ['Dilute / Blue-Lilac-Fawn (dd)'],
    });
    const safeSire = makeAnimal('safe-sire', {
      name: 'Safe Sire',
      sex: 'Male',
      breed: 'New Zealand',
    });
    const sortedTie = buildPairingComparisonMatrix({
      anchor: carrierDam,
      anchorRole: 'dam',
      candidates: [dangerSire, safeSire],
      herdById: toHerdMap([carrierDam, dangerSire, safeSire]),
      speciesName: 'Rabbit',
      sortBy: 'coi_asc',
    });
    expect(sortedTie.rows.map((r) => r.candidate.id)).toEqual(['safe-sire', 'danger-sire']);

    const plainDam = makeAnimal('plain-dam', { name: 'Plain Dam', sex: 'Female' });
    const zed = makeAnimal('zed', { name: 'Zed', sex: 'Male' });
    const amy = makeAnimal('amy', { name: 'Amy', sex: 'Male' });
    const sortedByName = buildPairingComparisonMatrix({
      anchor: plainDam,
      anchorRole: 'dam',
      candidates: [zed, amy],
      herdById: toHerdMap([plainDam, zed, amy]),
      speciesName: 'Rabbit',
      sortBy: 'coi_asc',
    });
    expect(sortedByName.rows.map((r) => r.candidate.id)).toEqual(['amy', 'zed']);
  });

  it('sorts by risk_asc across danger, warning, info, COI and name tie-breaks', () => {
    const carrierDam = makeAnimal('carrier-dam', {
      name: 'Carrier Dam',
      sex: 'Female',
      confirmedCarrierOf: ['Dilute / Blue-Lilac-Fawn (dd)'],
    });
    const confirmedSire = makeAnimal('confirmed-sire', {
      name: 'Confirmed Sire',
      sex: 'Male',
      confirmedCarrierOf: ['Dilute / Blue-Lilac-Fawn (dd)'],
    });
    const suspectedSire = makeAnimal('suspected-sire', {
      name: 'Suspected Sire',
      sex: 'Male',
      suspectedCarrierOf: ['Dilute / Blue-Lilac-Fawn (dd)'],
    });
    const plainSire = makeAnimal('plain-sire', { name: 'Plain Sire', sex: 'Male' });

    const byDanger = buildPairingComparisonMatrix({
      anchor: carrierDam,
      anchorRole: 'dam',
      candidates: [confirmedSire, plainSire],
      herdById: toHerdMap([carrierDam, confirmedSire, plainSire]),
      speciesName: 'Rabbit',
      sortBy: 'risk_asc',
    });
    expect(byDanger.rows.map((r) => r.candidate.id)).toEqual(['plain-sire', 'confirmed-sire']);

    const byWarning = buildPairingComparisonMatrix({
      anchor: carrierDam,
      anchorRole: 'dam',
      candidates: [suspectedSire, plainSire],
      herdById: toHerdMap([carrierDam, suspectedSire, plainSire]),
      speciesName: 'Rabbit',
      sortBy: 'risk_asc',
    });
    expect(byWarning.rows.map((r) => r.candidate.id)).toEqual(['plain-sire', 'suspected-sire']);

    const cleanDam = makeAnimal('clean-dam', { name: 'Clean Dam', sex: 'Female' });
    const infoSire = makeAnimal('info-sire', {
      name: 'Info Sire',
      sex: 'Male',
      confirmedCarrierOf: ['Dilute / Blue-Lilac-Fawn (dd)'],
    });
    const noInfoSire = makeAnimal('no-info-sire', { name: 'No Info Sire', sex: 'Male' });
    const byInfo = buildPairingComparisonMatrix({
      anchor: cleanDam,
      anchorRole: 'dam',
      candidates: [infoSire, noInfoSire],
      herdById: toHerdMap([cleanDam, infoSire, noInfoSire]),
      speciesName: 'Rabbit',
      sortBy: 'risk_asc',
    });
    expect(byInfo.rows.map((r) => r.candidate.id)).toEqual(['no-info-sire', 'info-sire']);

    const founderBuck = makeAnimal('risk-founder-buck', {
      name: 'Risk Founder Buck',
      sex: 'Male',
      breed: 'New Zealand',
      genotypeRaw: 'AA BB CC DD EE ww enen',
    });
    const founderDoe = makeAnimal('risk-founder-doe', {
      name: 'Risk Founder Doe',
      sex: 'Female',
      breed: 'New Zealand',
      genotypeRaw: 'AA BB CC DD EE ww enen',
    });
    const relatedDam = makeAnimal('related-dam', {
      name: 'Related Dam',
      sex: 'Female',
      breed: 'New Zealand',
      sireId: founderBuck.id,
      damId: founderDoe.id,
      genotypeRaw: 'AA BB CC DD EE ww enen',
    });
    const relatedSire = makeAnimal('related-sire', {
      name: 'Related Sire',
      sex: 'Male',
      breed: 'New Zealand',
      sireId: founderBuck.id,
      damId: founderDoe.id,
      genotypeRaw: 'AA BB CC DD EE ww enen',
    });
    const outcrossSire = makeAnimal('risk-outcross-sire', {
      name: 'Risk Outcross Sire',
      sex: 'Male',
      breed: 'Rex',
      genotypeRaw: 'AA BB CC DD EE ww enen',
    });
    const byCoi = buildPairingComparisonMatrix({
      anchor: relatedDam,
      anchorRole: 'dam',
      candidates: [relatedSire, outcrossSire],
      herdById: toHerdMap([founderBuck, founderDoe, relatedDam, relatedSire, outcrossSire]),
      speciesName: 'Rabbit',
      sortBy: 'risk_asc',
    });
    expect(byCoi.rows.map((r) => r.candidate.id)).toEqual([
      'risk-outcross-sire',
      'related-sire',
    ]);

    const zed = makeAnimal('zed', { name: 'Zed', sex: 'Male' });
    const amy = makeAnimal('amy', { name: 'Amy', sex: 'Male' });
    const byName = buildPairingComparisonMatrix({
      anchor: cleanDam,
      anchorRole: 'dam',
      candidates: [zed, amy],
      herdById: toHerdMap([cleanDam, zed, amy]),
      speciesName: 'Rabbit',
      sortBy: 'risk_asc',
    });
    expect(byName.rows.map((r) => r.candidate.id)).toEqual(['amy', 'zed']);
  });

  it('sorts best_match by warning count and breed match after equal danger and COI', () => {
    const carrierDam = makeAnimal('carrier-dam', {
      name: 'Carrier Dam',
      sex: 'Female',
      confirmedCarrierOf: ['Dilute / Blue-Lilac-Fawn (dd)'],
    });
    const suspectedSire = makeAnimal('suspected-sire', {
      name: 'Suspected Sire',
      sex: 'Male',
      suspectedCarrierOf: ['Dilute / Blue-Lilac-Fawn (dd)'],
    });
    const plainSire = makeAnimal('plain-sire', { name: 'Plain Sire', sex: 'Male' });
    const byWarning = buildPairingComparisonMatrix({
      anchor: carrierDam,
      anchorRole: 'dam',
      candidates: [suspectedSire, plainSire],
      herdById: toHerdMap([carrierDam, suspectedSire, plainSire]),
      speciesName: 'Rabbit',
      sortBy: 'best_match',
    });
    expect(byWarning.rows.map((r) => r.candidate.id)).toEqual(['plain-sire', 'suspected-sire']);

    const breedDam = makeAnimal('breed-dam', {
      name: 'Breed Dam',
      sex: 'Female',
      breed: 'New Zealand',
    });
    const sameBreedSire = makeAnimal('same-breed-sire', {
      name: 'Same Breed Sire',
      sex: 'Male',
      breed: 'new zealand ',
    });
    const otherBreedSire = makeAnimal('other-breed-sire', {
      name: 'Other Breed Sire',
      sex: 'Male',
      breed: 'Rex',
    });
    const herdById = toHerdMap([breedDam, sameBreedSire, otherBreedSire]);
    const sameFirst = buildPairingComparisonMatrix({
      anchor: breedDam,
      anchorRole: 'dam',
      candidates: [sameBreedSire, otherBreedSire],
      herdById,
      speciesName: 'Rabbit',
      sortBy: 'best_match',
    });
    expect(sameFirst.rows.map((r) => r.candidate.id)).toEqual([
      'same-breed-sire',
      'other-breed-sire',
    ]);
    const otherFirst = buildPairingComparisonMatrix({
      anchor: breedDam,
      anchorRole: 'dam',
      candidates: [otherBreedSire, sameBreedSire],
      herdById,
      speciesName: 'Rabbit',
      sortBy: 'best_match',
    });
    expect(otherFirst.rows.map((r) => r.candidate.id)).toEqual([
      'same-breed-sire',
      'other-breed-sire',
    ]);
  });

  it('falls back to Rabbit when the anchor species is blank and adds a missing anchor to the evaluator map', () => {
    const anchor = makeAnimal('blank-species-anchor', {
      name: 'Blank Species Anchor',
      sex: 'Female',
      species: '',
    });
    const mate = makeAnimal('rabbit-mate', {
      name: 'Rabbit Mate',
      sex: 'Male',
      species: 'Rabbit',
    });
    const result = buildPairingComparisonMatrix({
      anchor,
      anchorRole: 'dam',
      candidates: [mate],
      herdById: new Map(),
    });
    expect(result.speciesName).toBe('Rabbit');
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].candidate.id).toBe('rabbit-mate');
    expect(result.rows[0].coiPercent).toBe(0);
  });

  it('marks no candidate as lowest risk when every row is dangerous or at least 12.5% COI', () => {
    const { dam, halfSibSire, fullSibSire, herdById } = buildLineageFixture();
    const result = buildPairingComparisonMatrix({
      anchor: dam,
      anchorRole: 'dam',
      candidates: [halfSibSire, fullSibSire],
      herdById,
      speciesName: 'Rabbit',
      sortBy: 'best_match',
    });
    expect(result.rows).toHaveLength(2);
    expect(result.rows.every((r) => r.isRecommendedLowestRisk === false)).toBe(true);
  });
});
