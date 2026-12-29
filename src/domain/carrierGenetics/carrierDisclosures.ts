/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shows an animal confirmed, suspected and cleared carrier traits in plain words.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species trait suggestions and compact disclosure formatting; re-exports shared disclosure helpers.
 */

import {
  Animal,
} from '../models';
import { formatClearedProofBadge, getAnimalCarrierDisclosures } from './shared';
import { analyzeAnimalCarrierLineage } from './lineage';

const SPECIES_CARRIER_TRAIT_PRESETS: Record<string, readonly string[]> = {
  rabbit: [
    'REW / Ruby-Eyed White (cc)',
    'BEW / Vienna (vv)',
    'Dilute / Blue-Lilac-Fawn (dd)',
    'Chocolate / Brown (bb)',
    'Self (aa)',
    'Non-Extension / Red-Tort (ee)',
    'Wide Band (ww)',
    'Satin Coat (sa)',
    'Rex Coat (r)',
    'Angora / Wool (l)',
    'Chinchilla (chd)',
    'Sable / Pointed (chl / ch)',
    'Tan / Otter Pattern (at)',
    'Harlequin / Tricolor (ej)',
    'Dutch Pattern (du)',
    'Megacolon / Charlie Risk (EnEn)',
    'Dwarf Gene (dw)',
    'Max Factor',
    'Moon Eye / Glaucoma',
    'Splay Leg',
  ],
  goat: [
    'Polled (P)',
    'Wattles',
    'Blue Eyes',
    'Moonspots',
    'Recessive Black / Red',
    'Alpha-s1 Casein Variant',
    'G6S Deficiency',
    'Myotonia Congenita',
    'Spider / Hernia History',
  ],
  sheep: [
    'Scrapie Resistance (RR / QR)',
    'Spider Lamb Syndrome (SLS)',
    'Black / Moorit Recessive',
    'Spotted / Piebald',
    'Polled / Horns',
    'Double Muscling (Myostatin)',
    'Entropion Eyelid',
  ],
  'swine / pig': [
    'Stress Gene / Halothane (HAL)',
    'Rendement Napole (RN-)',
    'Wattles',
    'Red / Duroc Recessive',
    'Umbilical / Scrotal Hernia',
    'Atresia Ani Risk',
  ],
  cattle: [
    'Polled / Horned',
    'Red Factor (e)',
    'Dilute (Dc)',
    'Chondrodysplasia (Bulldog Dwarf)',
    'PHA (Pulmonary Hypoplasia)',
    'Tibial Hemimelia (TH)',
    'Arthrogryposis Multiplex (AM)',
    'Alpha-Mannosidosis',
  ],
  'guinea pig': [
    'Lethal White / Roan (Wh)',
    'Satin (sa)',
    'Skinny / Hairless',
    'Self / PEW (cc)',
    'Dilute / Lilac (pp / dd)',
    'Chocolate (bb)',
    'Dalmatian Pattern',
  ],
  chinchilla: [
    'Lethal White Factor',
    'Violet (vv)',
    'Sapphire (ss)',
    'Ebony Factor',
    'Charcoal',
    'Beige (Bb)',
    'Tooth / Malocclusion Line',
  ],
  ferret: [
    'Waardenburg / Blaze Deafness Risk',
    'Albino (cc)',
    'Angora Coat',
    'DEW / Black-Eyed White',
    'Cinnamon / Chocolate',
  ],
  alpaca: [
    'Blue-Eyed White (BEW)',
    'Roan / Grey Classic',
    'Suri Fleece',
    'Choanal Atresia Risk',
  ],
  dog: [
    'Dilute (dd)',
    'Chocolate / Liver (bb)',
    'Recessive Red / Cream (ee)',
    'Merle (M)',
    'MDR1 Drug Sensitivity',
    'DM (Degenerative Myelopathy)',
    'vWD (von Willebrand Disease)',
    'PRA (Progressive Retinal Atrophy)',
    'CEA (Collie Eye Anomaly)',
  ],
  cat: [
    'Dilute (dd)',
    'Chocolate / Cinnamon (b / bl)',
    'Colorpoint / Siamese (cs)',
    'Longhair Recessive (l)',
    'White Spotting / Deafness Risk',
    'PKD (Polycystic Kidney Disease)',
    'HCM Marker',
    'PRA (rdAc / Cep290)',
  ],
};

const GENERAL_FALLBACK_TRAITS: readonly string[] = [
  'Albino / White Recessive',
  'Dilute Coat Color',
  'Chocolate / Brown Recessive',
  'Long Coat / Wool',
  'Satin / Coat Variant',
  'Polled / Hornless',
];

/**
 * Returns suggested carrier trait labels tailored to a livestock species (case-insensitive).
 */
export function getCarrierTraitSuggestionsForSpecies(speciesName?: string): string[] {
  const key = (speciesName || '').trim().toLowerCase();
  const preset = SPECIES_CARRIER_TRAIT_PRESETS[key];
  if (preset) return [...preset];
  return [...GENERAL_FALLBACK_TRAITS];
}



export { formatClearedProofBadge, getAnimalCarrierDisclosures } from './shared';
export type { CarrierDisclosureParts } from './shared';


function shortenTraitForTightCell(label: string): string {
  const parenMatch = label.match(/^([^(]{2,34}?)\s*\(([^)]+)\)$/);
  if (parenMatch) {
    const base = parenMatch[1].trim();
    const slashIdx = base.indexOf('/');
    const shortBase = slashIdx > 0 ? base.slice(0, slashIdx).trim() : base;
    return `${shortBase} (${parenMatch[2].trim()})`;
  }
  return label.length > 26 ? `${label.slice(0, 24).trimEnd()}…` : label;
}

/** Options for the compact carrier disclosure line. */
interface CompactCarrierFormatOptions {
  /** Use ultra-short prefix (`Conf:` / `Susp:` vs `Confirmed:` / `Suspected:`) and trim long labels. */
  ultraCompact?: boolean;
  /** Cap how many items render inline before `+N` summary (default: show all). */
  maxItemsPerGroup?: number;
  /** Optional herd map to automatically compute Lineage Potential (respecting Cleared firewalls). */
  herdById?: Map<string, Animal>;
  /** Include explicit `Cleared:` items cleanly (default true when `clearedCarrierOf` is present). */
  includeCleared?: boolean;
  /** Include `Lineage:` potential risks (requires `herdById`). */
  includeLineage?: boolean;
}

/**
 * Formats a concise single-line carrier disclosure string suitable for pedigree subject banners
 * and ancestor cells. Returns `""` when no traits or lineage risks apply.
 */
export function formatCompactCarrierDisclosure(
  animal:
    | Partial<
        Pick<
          Animal,
          | 'id'
          | 'sireId'
          | 'damId'
          | 'genotype'
          | 'genotypeRaw'
          | 'species'
          | 'confirmedCarrierOf'
          | 'suspectedCarrierOf'
          | 'clearedCarrierOf'
        >
      >
    | null
    | undefined,
  options?: CompactCarrierFormatOptions
): string {
  if (!animal) return '';
  const ultra = Boolean(options?.ultraCompact);
  const maxItems = options?.maxItemsPerGroup ?? Infinity;
  const includeCleared = options?.includeCleared ?? true;
  const includeLineage = Boolean(options?.includeLineage && options?.herdById);

  const direct = getAnimalCarrierDisclosures(animal);
  const lineage =
    includeLineage && options?.herdById && animal.id
      ? analyzeAnimalCarrierLineage(animal as Animal, options.herdById)
      : null;

  const clearedStrings = includeCleared
    ? direct.cleared.map((c) => `${c.trait} (${formatClearedProofBadge(c)})`)
    : [];
  const lineageStrings = lineage
    ? lineage.lineagePotential.map((l) =>
        ultra ? l.trait : `${l.trait} (${l.viaBranches.join('/')})`
      )
    : [];

  if (
    direct.confirmed.length === 0 &&
    direct.suspected.length === 0 &&
    clearedStrings.length === 0 &&
    lineageStrings.length === 0
  ) {
    return '';
  }

  const formatGroup = (prefixFull: string, prefixShort: string, items: string[]): string => {
    if (items.length === 0) return '';
    const mapped = ultra ? items.map(shortenTraitForTightCell) : items;
    const visible = mapped.slice(0, maxItems);
    const hiddenCount = mapped.length - visible.length;
    const suffix = hiddenCount > 0 ? ` +${hiddenCount}` : '';
    return `${ultra ? prefixShort : prefixFull}: ${visible.join(', ')}${suffix}`;
  };

  const parts = [
    formatGroup('Confirmed', 'Conf', direct.confirmed),
    formatGroup('Suspected', 'Susp', direct.suspected),
    formatGroup('Lineage Potential', 'Lin', lineageStrings),
    formatGroup('Cleared', 'Clr', clearedStrings),
  ].filter(Boolean);

  return parts.join(' · ');
}

