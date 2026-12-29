/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Describes inbreeding risk in a percentage band and names the pedigree slots.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * COI risk descriptors, ancestor contributions, `CoiAnalysis` and `PedigreeSlot` shapes.
 */

import { Animal, BiologicalSex } from '../models';
type CoiRiskCode = 'OUTCROSS' | 'LOW' | 'MODERATE' | 'LINEBRED' | 'HIGH' | 'CYCLE' | 'UNKNOWN';

/** Band code, label and guidance for a COI percentage. */
export interface CoiRiskDescriptor {
  code: CoiRiskCode;
  label: string;
  guidance: string;
}

/** One shared ancestor's contribution to a pairing's COI. */
export interface AncestorContribution {
  ancestor: Animal;
  coiContributionPercent: number;
  sireAppearances: number;
  damAppearances: number;
}

/** Full COI result: percentage, risk band and ancestor breakdown. */
export interface CoiAnalysis {
  coiFraction: number;
  coiPercent: number;
  risk: CoiRiskDescriptor;
  sharedAncestors: AncestorContribution[];
  knownAncestorsIn3Gen: number;
  knownAncestorsIn4Gen: number;
  hasPedigreeCycle?: boolean;
  /** True when shared ancestors beyond the breakdown depth may be missing from `sharedAncestors`. */
  breakdownTruncated?: boolean;
}

/** One cell in a rendered pedigree grid. */
export interface PedigreeSlot {
  generation: number; // 0 = subject, 1 = parents, 2 = grandparents, 3 = great-grandparents, 4 = G4
  slotIndex: number; // 0..(2^generation - 1)
  animal: Animal | null;
  roleLabel: string;
  occurrenceCount: number;
  childAnimalId: string;
  expectedSex: BiologicalSex;
}

/**
 * Classifies a COI percentage into standard breeder risk tiers.
 */
export function describeCoiRisk(percent: number): CoiRiskDescriptor {
  if (!Number.isFinite(percent)) {
    return {
      code: 'UNKNOWN',
      label: 'Unknown',
      guidance: 'COI could not be calculated.',
    };
  }
  if (percent <= 0.0001) {
    return {
      code: 'OUTCROSS',
      label: 'Outcross',
      guidance: 'Zero shared ancestry detected across recorded generations.',
    };
  }
  if (percent < 6.25) {
    return {
      code: 'LOW',
      label: 'Low Inbreeding',
      guidance: 'High genetic diversity (< 6.25%, lighter than first cousins).',
    };
  }
  if (percent < 12.5) {
    return {
      code: 'MODERATE',
      label: 'Mild Linebreeding',
      guidance: 'Comparable to first-cousin or great-grandparent linebreeding (6.25% – 12.4%).',
    };
  }
  if (percent < 25.0) {
    return {
      code: 'LINEBRED',
      label: 'Close Linebreeding',
      guidance: 'Comparable to half-sibling or grandparent pairing (12.5% – 24.9%). Monitor vigor.',
    };
  }
  return {
    code: 'HIGH',
    label: 'Close Inbreeding',
    guidance: 'Comparable to parent-offspring or full-sibling pairing (>= 25%). High homozygosity.',
  };
}

/** Risk descriptor used when a pedigree cycle blocks calculation. */
/** A circular pedigree has no honest COI number: zeroed figures, cycle flag set. */
export function cycleCoiResult(g3: number, g4: number): CoiAnalysis {
  return {
    coiFraction: 0, coiPercent: 0, risk: describeCycleCoiRisk(), sharedAncestors: [],
    knownAncestorsIn3Gen: g3, knownAncestorsIn4Gen: g4, hasPedigreeCycle: true,
  };
}

export function describeCycleCoiRisk(): CoiRiskDescriptor {
  return {
    code: 'CYCLE',
    label: 'Cycle Detected (Invalid Lineage)',
    guidance:
      'Pedigree contains a circular parent-offspring link. Repair parent assignments before relying on COI.',
  };
}

