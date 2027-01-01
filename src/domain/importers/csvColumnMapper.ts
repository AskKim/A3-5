/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lets you match the columns in a spreadsheet to the fields the app uses.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Interactive CSV Column Mapper (`src/domain/importers/csvColumnMapper.ts`).
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with zero browser DOM dependencies.
 */

import { isSafeRecordKey, sanitizeSingleLineText } from '../inputSanitization';
import { CUSTOM_FIELD_CSV_PREFIX } from '../customSpeciesFields';
import { normalizeColumnKey } from '@engine/codecs/archiveAndCsvUtils';
import type {
  CsvColumnMappingSelection,
  CsvColumnPreviewItem,
  CsvTargetFieldKey,
  CsvWeightUnitHint,
} from './importerTypes';

interface CsvTargetFieldOption {
  key: CsvTargetFieldKey;
  label: string;
  group: 'identity' | 'pedigree' | 'details';
  aliases: string[];
}

/**
 * Columns the app's own roster export writes that are derived, not stored, so the importer
 * recognizes the header, deliberately leaves it unmapped, and the app rebuilds its value from the
 * records it already has. Keyed by `normalizeColumnKey(header)`. Every entry states why.
 *
 * `Lineage_Potential_Carriers`: computed from the pedigree by `analyzeAnimalCarrierLineage`, and
 * the parents travel in the same roster file, so the lineage is recomputed after the merge.
 * `COI_Percent`, `COI_3Gen_Ancestors` and `COI_3Gen_Percent`: computed from the same pedigree on
 * import; they are shown for reading, not stored on the animal.
 */
const COI_REBUILT_REASON = 'Computed from the pedigree on import — rebuilt from the parents in this file.';
export const CSV_REBUILT_COLUMN_REASONS: Readonly<Record<string, string>> = {
  lineagepotentialcarriers:
    'Computed from the pedigree, not stored — rebuilt from the parents in this file.',
  coipercent: COI_REBUILT_REASON,
  coi3genancestors: COI_REBUILT_REASON,
  coi3genpercent: COI_REBUILT_REASON,
};

export const CSV_TARGET_FIELD_OPTIONS: readonly CsvTargetFieldOption[] = [
  {
    key: 'name',
    label: 'Animal Name',
    group: 'identity',
    aliases: ['name', 'animalname', 'registeredname', 'callname', 'rabbitname', 'goatname', 'animal'],
  },
  {
    key: 'tattoo',
    label: 'Ear ID / Tattoo / Tag',
    group: 'identity',
    aliases: [
      'earid',
      'earnumber',
      'tattoo',
      'tattooid',
      'eartattoo',
      'eartag',
      'primarytag',
      'tag',
      'tagnumber',
      'id',
      'animalid',
      'eid',
    ],
  },
  {
    key: 'sex',
    label: 'Sex / Gender',
    group: 'identity',
    aliases: ['sex', 'gender'],
  },
  {
    key: 'birthDateIso',
    label: 'Birth Date',
    group: 'identity',
    aliases: ['dob', 'birthdate', 'dateofbirth', 'born', 'whelped', 'kindled'],
  },
  {
    key: 'species',
    label: 'Species',
    group: 'identity',
    aliases: ['species', 'animaltype', 'type', 'livestock'],
  },
  {
    key: 'breed',
    label: 'Breed',
    group: 'identity',
    aliases: ['breed', 'primarybreed'],
  },
  {
    key: 'variety',
    label: 'Variety / Color',
    group: 'identity',
    aliases: ['variety', 'color', 'coatcolor', 'coat', 'markings'],
  },
  {
    key: 'weight',
    label: 'Weight',
    group: 'details',
    aliases: ['weight', 'wt', 'weightlbs', 'weightkg', 'currentweight', 'lbs'],
  },
  {
    key: 'weightUnit',
    label: 'Weight Unit',
    group: 'details',
    aliases: ['weightunit', 'wtunit', 'unit'],
  },
  {
    key: 'sire',
    label: 'Sire (Father / Buck)',
    group: 'pedigree',
    aliases: [
      'sireid',
      'siretattooid',
      'sire',
      'sirename',
      'siretag',
      'father',
      'fatherid',
      'fathername',
      'buck',
      'ram',
      'bull',
      'stallion',
      'stud',
    ],
  },
  {
    key: 'dam',
    label: 'Dam (Mother / Doe)',
    group: 'pedigree',
    aliases: [
      'damid',
      'damtattooid',
      'dam',
      'damname',
      'damtag',
      'mother',
      'motherid',
      'mothername',
      'doe',
      'ewe',
      'cow',
      'mare',
    ],
  },
  {
    key: 'pgs',
    label: 'Paternal Grandsire (PGS)',
    group: 'pedigree',
    aliases: ['pgs', 'siresire', 'siressire', 'paternalgrandsire', 'fatherfather', 'fathersfather', 'ss', 'ff', 'g2s1'],
  },
  {
    key: 'pgd',
    label: 'Paternal Granddam (PGD)',
    group: 'pedigree',
    aliases: ['pgd', 'siredam', 'siresdam', 'paternalgranddam', 'fathermother', 'fathersmother', 'sd', 'fm', 'g2d1'],
  },
  {
    key: 'mgs',
    label: 'Maternal Grandsire (MGS)',
    group: 'pedigree',
    aliases: ['mgs', 'damsire', 'damssire', 'maternalgrandsire', 'motherfather', 'mothersfather', 'ds', 'mf', 'g2s2'],
  },
  {
    key: 'mgd',
    label: 'Maternal Granddam (MGD)',
    group: 'pedigree',
    aliases: ['mgd', 'damdam', 'damsdam', 'maternalgranddam', 'mothermother', 'mothersmother', 'dd', 'mm', 'g2d2'],
  },
  {
    key: 'sss',
    label: "Sire's Paternal Grandsire (SSS)",
    group: 'pedigree',
    aliases: ['sss', 'fff', 'pgssire', 'siresiresire'],
  },
  {
    key: 'ssd',
    label: "Sire's Paternal Granddam (SSD)",
    group: 'pedigree',
    aliases: ['ssd', 'ffm', 'pgsdam', 'siresiredam'],
  },
  {
    key: 'sds',
    label: "Sire's Maternal Grandsire (SDS)",
    group: 'pedigree',
    aliases: ['sds', 'fmf', 'pgdsire', 'siredamsire'],
  },
  {
    key: 'sdd',
    label: "Sire's Maternal Granddam (SDD)",
    group: 'pedigree',
    aliases: ['sdd', 'fmm', 'pgddam', 'siredamdam'],
  },
  {
    key: 'dss',
    label: "Dam's Paternal Grandsire (DSS)",
    group: 'pedigree',
    aliases: ['dss', 'mff', 'mgssire', 'damsiresire'],
  },
  {
    key: 'dsd',
    label: "Dam's Paternal Granddam (DSD)",
    group: 'pedigree',
    aliases: ['dsd', 'mfm', 'mgsdam', 'damsiredam'],
  },
  {
    key: 'dds',
    label: "Dam's Maternal Grandsire (DDS)",
    group: 'pedigree',
    aliases: ['dds', 'mmf', 'mgdsire', 'damdamsire'],
  },
  {
    key: 'ddd',
    label: "Dam's Maternal Granddam (DDD)",
    group: 'pedigree',
    aliases: ['ddd', 'mmm', 'mgddam', 'damdamdam'],
  },
  {
    key: 'registrationNumber',
    label: 'Registration No.',
    group: 'details',
    aliases: ['registrationnumber', 'registrationno', 'regnumber', 'regno', 'reg', 'arbareg'],
  },
  {
    key: 'grandChampionNumber',
    label: 'Grand Champion No.',
    group: 'details',
    aliases: ['grandchampionnumber', 'grandchampionno', 'gcnumber', 'gcno', 'gc'],
  },
  {
    key: 'legsCount',
    label: 'Show Legs',
    group: 'details',
    aliases: ['legs', 'legscount', 'showlegs'],
  },
  {
    key: 'genotypeRaw',
    label: 'Genotype / Color Code',
    group: 'details',
    aliases: ['genotype', 'genotyperaw', 'colorcode'],
  },
  {
    key: 'status',
    label: 'Status (Active / Archived / Sold)',
    group: 'details',
    aliases: ['status', 'animalstatus', 'state'],
  },
  {
    key: 'cageLocation',
    label: 'Cage / Pen Location',
    group: 'details',
    aliases: ['cagelocation', 'cage', 'pen', 'hutch', 'location', 'stall'],
  },
  {
    key: 'breederName',
    label: 'Breeder Name',
    group: 'details',
    aliases: ['breeder', 'breedername'],
  },
  {
    key: 'ownerName',
    label: 'Owner Name',
    group: 'details',
    aliases: ['owner', 'ownername'],
  },
  {
    key: 'notes',
    label: 'Notes / Comments',
    group: 'details',
    aliases: ['notes', 'comments', 'remarks', 'memo'],
  },
  {
    key: 'confirmedCarrierOf',
    label: 'Confirmed Carrier Of',
    group: 'details',
    aliases: ['confirmedcarrierof', 'confirmedcarriers', 'confirmedcarrier'],
  },
  {
    key: 'suspectedCarrierOf',
    label: 'Suspected Carrier Of',
    group: 'details',
    aliases: ['suspectedcarrierof', 'suspectedcarriers', 'suspectedcarrier'],
  },
  {
    key: 'clearedCarrierOf',
    label: 'Cleared Carrier Of',
    group: 'details',
    aliases: ['clearedcarrierof', 'clearedcarriers', 'clearedcarrier'],
  },
  {
    key: 'weightGrams',
    label: 'Weight (exact grams)',
    group: 'details',
    aliases: ['weightgrams', 'gramsweight', 'weightingrams'],
  },
  {
    key: 'rufusLevel',
    label: 'Rufus Intensity',
    group: 'details',
    aliases: ['rufusintensity', 'rufuslevel', 'rufus'],
  },
  {
    key: 'needsAttention',
    label: 'Needs Attention',
    group: 'details',
    aliases: ['needsattention', 'attention', 'flagged'],
  },
  {
    key: 'ownershipType',
    label: 'Ownership',
    group: 'details',
    aliases: ['ownership', 'ownershiptype', 'ownershipstatus'],
  },
  {
    key: 'archived',
    label: 'Archived',
    group: 'details',
    aliases: ['archived', 'isarchived', 'archiveflag'],
  },
  {
    key: 'culled',
    label: 'Culled',
    group: 'details',
    aliases: ['culled', 'isculled', 'cullflag'],
  },
  {
    key: 'cullDateIso',
    label: 'Cull Date',
    group: 'details',
    aliases: ['culldate', 'dateculled', 'culleddate'],
  },
  {
    key: 'cullReason',
    label: 'Cull Reason',
    group: 'details',
    aliases: ['cullreason', 'reasonculled', 'cullnote'],
  },
  {
    key: 'cullKind',
    label: 'Cull Kind',
    group: 'details',
    aliases: ['cullkind'],
  },
  {
    key: 'forSale',
    label: 'For Sale',
    group: 'details',
    aliases: ['forsale'],
  },
  {
    key: 'askingPriceCents',
    label: 'Asking Price',
    group: 'details',
    aliases: ['askingprice'],
  },
  {
    key: 'saleNotes',
    label: 'Sale Notes',
    group: 'details',
    aliases: ['salenotes'],
  },
  {
    key: 'photoCount',
    label: 'Photo Count',
    group: 'details',
    aliases: ['photocount'],
  },
  {
    key: 'primaryPhotoFile',
    label: 'Primary Photo File',
    group: 'details',
    aliases: ['primaryphotofile'],
  },
  {
    key: 'soldDateIso',
    label: 'Sold Date',
    group: 'details',
    aliases: ['solddate', 'datesold', 'saledate', 'dateofsale'],
  },
  {
    key: 'salePriceCents',
    label: 'Sale Price',
    group: 'details',
    aliases: ['saleprice', 'saleamount', 'salepricecents', 'soldprice'],
  },
  {
    key: 'buyerName',
    label: 'Buyer',
    group: 'details',
    aliases: ['buyer', 'buyername', 'purchaser'],
  },
  {
    key: 'deceasedDateIso',
    label: 'Deceased Date',
    group: 'details',
    aliases: ['deceaseddate', 'deathdate', 'dateofdeath'],
  },
  {
    key: 'deathCause',
    label: 'Death Cause',
    group: 'details',
    aliases: ['deathcause', 'causeofdeath', 'deathreason'],
  },
  {
    key: 'updatedAt',
    label: 'Updated At (UTC)',
    group: 'details',
    aliases: ['updatedatutc', 'updatedat', 'lastupdated'],
  },
];

const ALIAS_TO_FIELD_MAP: Map<string, { field: CsvTargetFieldKey; priority: number }> = (() => {
  const map = new Map<string, { field: CsvTargetFieldKey; priority: number }>();
  for (const spec of CSV_TARGET_FIELD_OPTIONS) {
    spec.aliases.forEach((alias, idx) => {
      if (!map.has(alias)) {
        map.set(alias, { field: spec.key, priority: idx });
      }
    });
  }
  return map;
})();

/**
 * The unit a weight column names in its own header, e.g. `Weight (kg)` or `Weight_Grams`. A keeper
 * who writes kg means kg: read as pounds the number would put a wrong weight in a pedigree, so the
 * header decides unless the hand mapping or a unit column says otherwise.
 */
export function detectWeightUnitHint(header: string): CsvWeightUnitHint | undefined {
  const text = (header || '').toLowerCase();
  if (!text) return undefined;
  if (/\(\s*kg\s*\)|\bkg\b|\bkilograms?\b/.test(text)) return 'kg';
  if (/\(\s*g\s*\)|\bgrams?\b|\bgrammes?\b|_grams?\b|_g\b/.test(text)) return 'g';
  if (/\(\s*lbs?\s*\)|\blbs?\b|\bpounds?\b/.test(text)) return 'lb';
  return undefined;
}

export function makeCsvColumnOverrideKey(entryPath: string, header: string): string {
  return `${entryPath}::${header}`;
}

function autoMatchCsvHeader(header: string): CsvTargetFieldKey | '' {
  const nk = normalizeColumnKey(header);
  if (!nk) return '';
  return ALIAS_TO_FIELD_MAP.get(nk)?.field || '';
}

export interface CsvTableColumnResolution {
  columns: CsvColumnPreviewItem[];
  headersByField: Map<CsvTargetFieldKey, string[]>;
  matchedColumns: string[];
  unmappedColumns: string[];
  /** Headers the app recognizes and rebuilds instead of reading back (CSV-ROUNDTRIP-1). */
  rebuiltColumns: string[];
  /** The unit the column read as `weight` names in its header, if any. */
  weightUnitHint?: CsvWeightUnitHint;
}

export function resolveCsvColumnAssignments(
  headers: string[],
  rows: Array<Record<string, string>>,
  customMapping?: Record<string, CsvColumnMappingSelection>,
  entryPath?: string
): CsvTableColumnResolution {
  const columns: CsvColumnPreviewItem[] = [];
  const headersByField = new Map<CsvTargetFieldKey, string[]>();

  for (const header of headers) {
    const normalizedKey = normalizeColumnKey(header);
    const autoMatchedField = autoMatchCsvHeader(header);

    const scopedKey = entryPath ? makeCsvColumnOverrideKey(entryPath, header) : '';
    const ownOverride = (key: string) =>
      customMapping && Object.prototype.hasOwnProperty.call(customMapping, key)
        ? customMapping[key]
        : undefined;
    const override = (scopedKey && ownOverride(scopedKey)) || ownOverride(header) || undefined;

    let assignedField: CsvTargetFieldKey | '' = autoMatchedField;
    let isUserOverride = false;
    if (override === '__ignore__') {
      assignedField = '';
      isUserOverride = true;
    } else if (override) {
      assignedField = override;
      isUserOverride = override !== autoMatchedField;
    }

    const sampleValues: string[] = [];
    if (isSafeRecordKey(header)) {
      for (let i = 0; i < rows.length && sampleValues.length < 3; i++) {
        const cell = rows[i] && Object.prototype.hasOwnProperty.call(rows[i], header)
          ? rows[i][header]
          : '';
        const sampleText = (typeof cell === 'string' ? cell : '').trim();
        if (!sampleText) continue;
        const cleanSample = sanitizeSingleLineText(sampleText, 48);
        if (cleanSample && !sampleValues.includes(cleanSample)) {
          sampleValues.push(cleanSample);
        }
      }
    }

    // Only a column read as a weight carries a unit: `Weight_Grams` is grams by its own target, and
    // a header mapped to anything else says nothing about weight.
    const weightUnitHint =
      assignedField === 'weight' || assignedField === 'weightGrams'
        ? detectWeightUnitHint(header)
        : undefined;
    if (assignedField === 'weightGrams' && !weightUnitHint) {
      // The target itself is grams, so the reader already reads it as grams.
    }
    const rebuiltReason =
      !assignedField && override !== '__ignore__'
        ? (Object.prototype.hasOwnProperty.call(CSV_REBUILT_COLUMN_REASONS, normalizedKey)
            ? CSV_REBUILT_COLUMN_REASONS[normalizedKey]
            : undefined)
        : undefined;
    // The app's own roster writes species custom fields as `custom:<id>`. They are data, not
    // unknown columns: keep the id so the reader saves each value back on the animal.
    const customFieldId =
      !assignedField &&
      override !== '__ignore__' &&
      !rebuiltReason &&
      header.startsWith(CUSTOM_FIELD_CSV_PREFIX) &&
      header.length > CUSTOM_FIELD_CSV_PREFIX.length
        ? header.slice(CUSTOM_FIELD_CSV_PREFIX.length)
        : undefined;

    columns.push({
      header,
      normalizedKey,
      assignedField,
      autoMatchedField,
      isUserOverride,
      sampleValues,
      ...(weightUnitHint ? { weightUnitHint } : {}),
      ...(rebuiltReason ? { rebuiltByApp: rebuiltReason } : {}),
      ...(customFieldId ? { customFieldId } : {}),
    });

    if (assignedField) {
      const existing = headersByField.get(assignedField) || [];
      existing.push(header);
      headersByField.set(assignedField, existing);
    }
  }

  // Sort headers per field so user overrides come first, then earlier alias priority
  for (const [field, fieldHeaders] of headersByField.entries()) {
    if (fieldHeaders.length <= 1) continue;
    const spec = CSV_TARGET_FIELD_OPTIONS.find((opt) => opt.key === field);
    const aliasOrder = spec?.aliases || [];
    fieldHeaders.sort((a, b) => {
      const colA = columns.find((c) => c.header === a);
      const colB = columns.find((c) => c.header === b);
      const ovA = colA?.isUserOverride ? 0 : 1;
      const ovB = colB?.isUserOverride ? 0 : 1;
      if (ovA !== ovB) return ovA - ovB;
      const idxA = aliasOrder.indexOf(normalizeColumnKey(a));
      const idxB = aliasOrder.indexOf(normalizeColumnKey(b));
      const rankA = idxA === -1 ? 999 : idxA;
      const rankB = idxB === -1 ? 999 : idxB;
      return rankA - rankB;
    });
  }

  const matchedColumns = columns
    .filter((c) => c.assignedField !== '' || c.customFieldId)
    .map((c) => c.header);
  const rebuiltColumns = columns.filter((c) => c.rebuiltByApp).map((c) => c.header);
  const unmappedColumns = columns
    .filter((c) => c.assignedField === '' && !c.rebuiltByApp && !c.customFieldId)
    .map((c) => c.header);
  // The first header the keeper left on `weight` decides the unit; a unit column still wins when one
  // is mapped, because the reader asks for it first.
  const weightHeaders = headersByField.get('weight') || [];
  const weightUnitHint = weightHeaders
    .map((h) => columns.find((c) => c.header === h)?.weightUnitHint)
    .find((hint) => Boolean(hint));

  return {
    columns,
    headersByField,
    matchedColumns,
    unmappedColumns,
    rebuiltColumns,
    ...(weightUnitHint ? { weightUnitHint } : {}),
  };
}
