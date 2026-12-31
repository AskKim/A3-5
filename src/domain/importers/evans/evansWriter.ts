/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Writes the same Evans XML export shape the reader reads, so a herd can go
 * out in the format it came in. Only fields the animal has are written; an empty field stays out.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Evans XML writer (`src/domain/importers/evans/evansWriter.ts`), EVANS-READER-1 part 2 row 4.
 *
 * Pure TypeScript, no DOM: the exporters registry turns the string into a file. The output is the
 * `ExportedData` shape read by `evansReader.ts`: a `Header`, then the nine sections, with one
 * `<Record>` in `Animals` per animal of the chosen species. Every other section is written empty
 * because the app does not carry Evans's contact, litter, show or picture-map rows. `CID` is the
 * animal's herd id and `SireKey`/`DamKey` are its sire/dam herd ids, so the keys resolve on
 * re-import. Empty strings, zero weights and zero legs are left out, matching the sparse reader.
 */
import {
  isAnimalArchived,
  isSameSpecies,
  nowIsoUtc,
  type Animal,
  type WorkspaceSnapshot,
} from '../../models';

/** The nine sections an Evans XML export carries, in file order (Animals is written; the rest empty). */
const EMPTY_SECTIONS = [
  'Contacts',
  'Winnings',
  'Litters',
  'CritterWeights',
  'LitterWeights',
  'Mileage',
  'PictureMap',
  'Wool',
] as const;

interface EvansXmlWriteOptions {
  /** The species to write; the export is one species per file. */
  speciesName?: string;
}

function escapeXmlText(raw: string): string {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sexForEvans(sex: Animal['sex']): string {
  if (sex === 'Male') return 'Buck';
  if (sex === 'Female') return 'Doe';
  return 'Unknown';
}

function nonEmpty(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? value : undefined;
}

/** The `<Record>` lines for one animal: only the fields the animal carries. */
function animalRecordLines(animal: Animal): string[] {
  const fields: Array<[string, string | undefined]> = [
    ['CID', animal.id],
    ['Breed', nonEmpty(animal.breed)],
    ['Storage_Area', isAnimalArchived(animal) ? 'Arch._I:Archive' : 'Active_I:Active'],
    ['Ear_Num', nonEmpty(animal.tattoo)],
    ['Name', nonEmpty(animal.name)],
    ['Sex', sexForEvans(animal.sex)],
    ['Variety', nonEmpty(animal.variety)],
    ['Reg_', nonEmpty(animal.registrationNumber)],
    ['DOB', nonEmpty(animal.birthDateIso)],
    ['Weight', animal.weightGrams > 0 ? String(animal.weightGrams) : undefined],
    ['Legs', animal.legsCount > 0 ? String(animal.legsCount) : undefined],
    ['Grand_Ch.__Num', nonEmpty(animal.grandChampionNumber)],
    ['DateSold', nonEmpty(animal.soldDateIso)],
    ['Cage', nonEmpty(animal.cageLocation)],
    ['Breeder1', nonEmpty(animal.breederName)],
    ['Comments', nonEmpty(animal.notes)],
    ['SireKey', nonEmpty(animal.sireId)],
    ['DamKey', nonEmpty(animal.damId)],
  ];
  const lines: string[] = ['<Record>'];
  for (const [tag, value] of fields) {
    if (value === undefined) continue;
    lines.push(`<${tag}>${escapeXmlText(value)}</${tag}>`);
  }
  lines.push('</Record>');
  return lines;
}


/** The species to write, or undefined when the workspace names one nowhere. Never invents Rabbit. */
function resolveEvansSpecies(
  snapshot: WorkspaceSnapshot,
  requested: string | undefined
): string | undefined {
  const candidates = [
    requested?.trim(),
    snapshot.settings.defaultSpecies?.trim(),
    snapshot.speciesProfiles[0]?.name?.trim(),
  ];
  return candidates.find((name) => name !== undefined && name.length > 0);
}

/**
 * Builds the Evans XML text for one species of a workspace. The header names the species; the
 * animals are sorted by name, ear number and id so two runs of one workspace write the same file.
 */
export function buildEvansXml(
  snapshot: WorkspaceSnapshot,
  options: EvansXmlWriteOptions = {}
): string {
  const targetSpecies = resolveEvansSpecies(snapshot, options.speciesName);
  if (targetSpecies === undefined) {
    throw new Error(
      'Evans XML export needs a species. Choose a species before you export; no Rabbit default is written.'
    );
  }
  const animals = snapshot.animals
    .filter((animal) => !animal.deletedAtIso && isSameSpecies(animal.species, targetSpecies))
    .slice()
    .sort(
      (a, b) =>
        a.name.localeCompare(b.name) ||
        a.tattoo.localeCompare(b.tattoo, undefined, { numeric: true }) ||
        a.id.localeCompare(b.id)
    );

  const lines: string[] = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<ExportedData>',
    '<Header>',
    '<ExportTarget>Creatures</ExportTarget>',
    `<Species>${escapeXmlText(targetSpecies)}</Species>`,
    `<ExportDate>${escapeXmlText(nowIsoUtc())}</ExportDate>`,
    '<XMLExportVersion>15.003</XMLExportVersion>',
    '</Header>',
    '<Animals>',
  ];
  for (const animal of animals) {
    lines.push(...animalRecordLines(animal));
  }
  lines.push('</Animals>');
  for (const section of EMPTY_SECTIONS) {
    lines.push(`<${section}>`, `</${section}>`);
  }
  lines.push('</ExportedData>');
  return `${lines.join('\n')}\n`;
}
