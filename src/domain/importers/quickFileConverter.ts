/**
 * PART 1 — FOR HUMANS
 * Turns an outside file into a clean herd table and keeps it in memory. The keeper reads the
 * table, then saves it or drops it. Nothing here touches the saved herd, the browser storage or
 * the photo store, so a wrong file can never overwrite anything.
 *
 * PART 2 — FOR AI / DEVELOPERS
 * The heavy lifting stays in the existing importers: this module only chooses one of them, runs
 * its parse over the raw bytes, and hands the parsed animals to the same CSV writer the
 * export screen uses. The returned object is plain data, so callers can show it, download it,
 * or throw it away.
 */

import type { WorkspaceSnapshot } from '../models';
import { exportAnimalsCsv } from '../csvExport';
import { UniversalPedigreeImporter } from './csvPedigreeImporter';
import { HerdBossImporter } from './herdBossImporter';
import { EvansXmlImporter } from './evans/evansImporter';
import type { PlatformImporter, RawArchiveInput } from './importerTypes';

/** Which outside program a file came from. The keeper picks this, never a guess from bytes. */
export type QuickConverterKind = 'other-program' | 'herd-boss' | 'evans';

export const QUICK_CONVERTER_LABEL: Record<QuickConverterKind, string> = {
  'other-program': 'A spreadsheet or JSON from another program',
  'herd-boss': 'Herd Boss',
  evans: 'Evans software',
};

const IMPORTERS: Record<QuickConverterKind, PlatformImporter> = {
  'other-program': UniversalPedigreeImporter,
  'herd-boss': HerdBossImporter,
  evans: EvansXmlImporter,
};

export interface QuickConversionResult {
  /** File the keeper downloads, always ending in `.csv`. */
  fileName: string;
  /** The herd table, in the app's own Herd (.CSV) columns. */
  csvText: string;
  animalCount: number;
  speciesNames: string[];
  /** Rows the parser could not use, so the keeper knows what did not come across. */
  skippedRowCount: number;
  /** Plain sentences for the panel, already fit to show. */
  notes: string[];
}

function csvFileNameFor(files: readonly RawArchiveInput[]): string {
  const first = files[0]?.fileName ?? 'converted';
  const stem = first.replace(/\.[^.]*$/, '');
  const safe = stem.replace(/[^A-Za-z0-9 _-]/g, '').trim() || 'converted';
  return `${safe} - converted to herd table.csv`;
}

function fallbackSpeciesName(snapshot: WorkspaceSnapshot): string {
  const named = snapshot.speciesProfiles.find((profile) => profile.name.trim().length > 0);
  return named ? named.name : 'Rabbit';
}

/**
 * Converts outside files to a herd table in memory.
 * Throws nothing for a bad file: a refusal is reported through `notes` and a zero count.
 */
export function convertFilesToHerdCsv(
  files: readonly RawArchiveInput[],
  snapshot: WorkspaceSnapshot,
  kind: QuickConverterKind = 'other-program'
): QuickConversionResult {
  const importer = IMPORTERS[kind];
  const notes: string[] = [];

  if (files.length === 0) {
    notes.push('Add a file first, then the table appears here.');
    return {
      fileName: 'converted to herd table.csv',
      csvText: '',
      animalCount: 0,
      speciesNames: [],
      skippedRowCount: 0,
      notes,
    };
  }

  let preview: ReturnType<PlatformImporter['parse']> | null = null;
  try {
    preview = importer.parse(
      files.map((file) => ({ fileName: file.fileName, bytes: file.bytes })),
      snapshot,
      { fallbackSpeciesName: fallbackSpeciesName(snapshot) }
    );
  } catch {
    // A file the importer cannot read becomes a calm note and an empty table.
    notes.push(
      `${importer.name} could not read ${files[0].fileName}. The file is unchanged, and nothing was saved.`
    );
    return {
      fileName: csvFileNameFor(files),
      csvText: '',
      animalCount: 0,
      speciesNames: [],
      skippedRowCount: 0,
      notes,
    };
  }

  const animals = preview.animals ?? [];
  if (animals.length === 0) {
    notes.push(
      `${files[0].fileName} has no animal rows that ${importer.name} can use. Pick another program, or fix the file and try again. Nothing was saved.`
    );
  }

  const speciesNames: string[] = [];
  for (const animal of animals) {
    const name = (animal.species ?? '').trim();
    if (name && !speciesNames.includes(name)) speciesNames.push(name);
  }

  const skippedRowCount = preview.diagnostics.reduce(
    (total, diagnostic) => total + Math.max(0, diagnostic.refusedRowCount ?? 0),
    0
  );

  if (skippedRowCount > 0) {
    notes.push(
      `${skippedRowCount} ${skippedRowCount === 1 ? 'row' : 'rows'} could not be read, so ${skippedRowCount === 1 ? 'it is' : 'they are'} left out.`
    );
  }
  if (preview.stagedPhotos.length > 0) {
    notes.push(
      `${preview.stagedPhotos.length} ${preview.stagedPhotos.length === 1 ? 'photo is' : 'photos are'} left out. This table holds text only.`
    );
  }

  const csvText =
    animals.length > 0
      ? exportAnimalsCsv(animals, snapshot.speciesProfiles, snapshot.settings)
      : '';

  return {
    fileName: csvFileNameFor(files),
    csvText,
    animalCount: animals.length,
    speciesNames,
    skippedRowCount,
    notes,
  };
}
