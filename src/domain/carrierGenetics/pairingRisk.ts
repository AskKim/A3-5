/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Works out what carrier traits a pairing could pass to offspring.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pairing carrier risk analysis from one or two lineage analyses, including shared risks and proof labels.
 */

import { Animal } from '../models';
import { normalizeCarrierTraitList, matchesTraitOrRule } from './shared';
import { formatClearedProofBadge } from './carrierDisclosures';
import { AnimalCarrierLineageAnalysis, analyzeAnimalCarrierLineage } from './lineage';

// ─── Breeding Pairing Shared Carrier Analysis ──────────────────────────────────

/** Carrier risk for one trait in a pairing. */
export interface PairingCarrierRisk {
  trait: string;
  severity: 'danger' | 'warning' | 'info';
  sireStatus: string;
  damStatus: string;
  summary: string;
}

function getTraitStatusForParent(
  analysis: AnimalCarrierLineageAnalysis,
  trait: string
): { level: 'confirmed' | 'suspected' | 'lineage' | 'cleared' | 'none'; label: string } {
  if (analysis.confirmed.some((t) => matchesTraitOrRule(t, trait))) {
    return { level: 'confirmed', label: 'Confirmed Carrier' };
  }
  if (analysis.suspected.some((t) => matchesTraitOrRule(t, trait))) {
    return { level: 'suspected', label: 'Suspected Carrier' };
  }
  const lin = analysis.lineagePotential.find((l) => matchesTraitOrRule(l.trait, trait));
  if (lin) {
    return {
      level: 'lineage',
      label: `Lineage Potential (${lin.viaBranches.join(' & ')})`,
    };
  }
  const clr = analysis.cleared.find((c) => matchesTraitOrRule(c.trait, trait));
  if (clr) {
    return { level: 'cleared', label: `Cleared (${formatClearedProofBadge(clr)})` };
  }
  const genoClr = analysis.genotypeCleared.find((g) => matchesTraitOrRule(g.trait, trait));
  if (genoClr) {
    return { level: 'cleared', label: `Cleared (${genoClr.pair})` };
  }
  return { level: 'none', label: 'Not recorded' };
}

/**
 * Evaluates shared Confirmed, Suspected, and Lineage-Potential carrier risks from
 * pre-computed Sire and Dam lineage analyses (O(1) pedigree walk for batch matrices).
 */
export function analyzePairingCarrierRisksFromAnalyses(
  sAnalysis: AnimalCarrierLineageAnalysis,
  dAnalysis: AnimalCarrierLineageAnalysis
): PairingCarrierRisk[] {
  const candidateTraits: string[] = normalizeCarrierTraitList([
    ...sAnalysis.confirmed,
    ...sAnalysis.suspected,
    ...sAnalysis.lineagePotential.map((l) => l.trait),
    ...dAnalysis.confirmed,
    ...dAnalysis.suspected,
    ...dAnalysis.lineagePotential.map((l) => l.trait),
  ]);

  const seenRules: string[] = [];
  const risks: PairingCarrierRisk[] = [];

  for (const trait of candidateTraits) {
    if (seenRules.some((prev) => matchesTraitOrRule(prev, trait))) continue;
    seenRules.push(trait);

    const sSt = getTraitStatusForParent(sAnalysis, trait);
    const dSt = getTraitStatusForParent(dAnalysis, trait);
    const sRisky = sSt.level === 'confirmed' || sSt.level === 'suspected' || sSt.level === 'lineage';
    const dRisky = dSt.level === 'confirmed' || dSt.level === 'suspected' || dSt.level === 'lineage';

    if (!sRisky && !dRisky) continue;

    if (sSt.level === 'confirmed' && dSt.level === 'confirmed') {
      risks.push({
        trait,
        severity: 'danger',
        sireStatus: sSt.label,
        damStatus: dSt.label,
        summary: `Both parents are Confirmed Carriers (~25%+ chance offspring express homozygous ${trait}).`,
      });
    } else if (sRisky && dRisky) {
      risks.push({
        trait,
        severity: 'warning',
        sireStatus: sSt.label,
        damStatus: dSt.label,
        summary: `Shared trait on both sides (${sSt.label} × ${dSt.label}) — offspring may express or carry ${trait}.`,
      });
    } else {
      risks.push({
        trait,
        severity: 'info',
        sireStatus: sSt.label,
        damStatus: dSt.label,
        summary: `Single-side disclosure (${sRisky ? `Sire: ${sSt.label}` : `Dam: ${dSt.label}`}). Offspring may carry ${trait} hidden.`,
      });
    }
  }

  return risks.sort((a, b) => {
    const rank = { danger: 0, warning: 1, info: 2 };
    return rank[a.severity] - rank[b.severity] || a.trait.localeCompare(b.trait);
  });
}

/**
 * Evaluates shared Confirmed, Suspected, and Lineage-Potential carrier risks between Sire and Dam.
 */
export function analyzePairingCarrierRisks(
  sire: Animal,
  dam: Animal,
  herdById: Map<string, Animal>
): PairingCarrierRisk[] {
  const sAnalysis = analyzeAnimalCarrierLineage(sire, herdById);
  const dAnalysis = analyzeAnimalCarrierLineage(dam, herdById);
  return analyzePairingCarrierRisksFromAnalyses(sAnalysis, dAnalysis);
}

