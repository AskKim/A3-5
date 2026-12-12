/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finds the text on a pedigree or certificate that the built-in PDF font cannot
 * print, and names the field, the value and the characters, so a breeder hears about it before the
 * file is made instead of after a buyer sees a gap.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The writer prints with the base-14 Helvetica and WinAnsiEncoding. Latin-1 letters and the CP1252
 * punctuation print as themselves; Latin Extended-A letters fold to a plain letter; every other
 * character prints as `?`. This module decides which of those apply to a document's real text.
 * It walks the same records the exporter walks (the subject and the ancestors inside the requested
 * depth, or the certificate's own fields), and it never edits the text — the caller decides whether
 * to warn, cancel, or print with the marks.
 */
import type { Animal, BreedingRecord } from './models';
import { scanPdfTextLimits } from './pdf/pdfPrimitives';

export type PdfPrintIssueKind = 'unsupported' | 'folded';

/** One field whose text the built-in font cannot print as written. */
export interface PdfPrintIssue {
  /** Plain words for the breeder, e.g. `Dam name` or `Ancestor name (Gen 6)`. */
  field: string;
  value: string;
  /** The characters that print wrong, in reading order and without repeats. */
  characters: string[];
  /** `unsupported` prints as `?`; `folded` prints as the plain letter plus `?`. */
  kind: PdfPrintIssueKind;
}

function collect(list: PdfPrintIssue[], field: string, value: string | undefined): void {
  const text = (value ?? '').trim();
  if (!text) return;
  const limits = scanPdfTextLimits(text);
  if (limits.unsupported.length > 0) {
    list.push({ field, value: text, characters: limits.unsupported, kind: 'unsupported' });
  }
  if (limits.folded.length > 0) {
    list.push({ field, value: text, characters: limits.folded, kind: 'folded' });
  }
}

/** Walks the ancestors the exporter prints: the subject's parents down to the requested depth. */
export function collectPedigreePrintIssues(params: {
  subject: Animal;
  allAnimals: Animal[];
  generations: number;
  workspaceName?: string;
  breederName?: string;
}): PdfPrintIssue[] {
  const issues: PdfPrintIssue[] = [];
  const byId = new Map(params.allAnimals.map((animal) => [animal.id, animal]));
  const { subject } = params;

  collect(issues, 'Subject name', subject.name);
  collect(issues, 'Subject tattoo / ID', subject.tattoo);
  collect(issues, 'Breed & variety', [subject.breed, subject.variety].filter(Boolean).join(' '));
  collect(issues, 'Registration #', subject.registrationNumber);
  collect(issues, 'Workspace name', params.workspaceName);
  collect(issues, 'Breeder name', params.breederName);

  let frontier: Animal[] = [subject];
  const depth = Math.max(1, Math.min(8, Math.floor(params.generations) || 1));
  for (let gen = 1; gen <= depth; gen++) {
    const next: Animal[] = [];
    for (const parent of frontier) {
      for (const id of [parent.sireId, parent.damId]) {
        const animal = id ? byId.get(id) : undefined;
        if (!animal) continue;
        next.push(animal);
        collect(issues, `Ancestor name (Gen ${gen})`, animal.name);
        collect(issues, `Ancestor tattoo / ID (Gen ${gen})`, animal.tattoo);
      }
    }
    frontier = next;
    if (frontier.length === 0) break;
  }
  return issues;
}

/** The fields the certificate draws: two animal cards, the breeding facts and the page frame. */
export function collectCertificatePrintIssues(params: {
  breeding: BreedingRecord;
  sire?: Animal;
  dam?: Animal;
  workspaceName?: string;
  breederName?: string;
  serviceNotes?: string;
}): PdfPrintIssue[] {
  const issues: PdfPrintIssue[] = [];
  const { breeding, sire, dam } = params;
  const card = (role: string, animal: Animal | undefined, fallbackName: string) => {
    collect(issues, `${role} name`, animal?.name || fallbackName);
    collect(issues, `${role} tattoo / ID`, animal?.tattoo);
    collect(issues, `${role} breed & variety`, [animal?.breed, animal?.variety].filter(Boolean).join(' '));
    collect(issues, `${role} registration #`, animal?.registrationNumber);
    collect(issues, `${role} breeder`, animal?.breederName);
    collect(issues, `${role} owner`, animal?.ownerName);
  };
  card('Sire (buck)', sire, breeding.sireName);
  card('Dam (doe)', dam, breeding.damName);
  collect(issues, 'Workspace name', params.workspaceName);
  collect(issues, 'Breeder name', params.breederName);
  collect(issues, 'Service notes', params.serviceNotes);
  return issues;
}

/**
 * The fields the pet Birth Certificate keepsake draws: the companion's own record, its parents, the
 * adopter's name and the welcome note. The page carries no breeder contact line by design.
 */
export function collectPetBirthCertificatePrintIssues(params: {
  animal: Animal;
  sire?: Animal;
  dam?: Animal;
  speciesName?: string;
  companionFamilyName?: string;
  keepsakeMessage?: string;
}): PdfPrintIssue[] {
  const issues: PdfPrintIssue[] = [];
  const { animal, sire, dam } = params;
  collect(issues, 'Companion name', animal.name);
  collect(issues, 'Companion breed & variety', [animal.breed, animal.variety].filter(Boolean).join(' '));
  collect(issues, 'Companion tattoo / ID', animal.tattoo);
  collect(issues, 'Companion registration #', animal.registrationNumber);
  collect(issues, 'Species name', params.speciesName);
  collect(issues, 'Sire name', sire?.name);
  collect(issues, 'Dam name', dam?.name);
  collect(issues, 'Companion family name', params.companionFamilyName);
  collect(issues, 'Keepsake message', params.keepsakeMessage);
  return issues;
}

/** Plain words for one issue's characters: `“И”, “в”, “а”`. */
export function describePdfPrintCharacters(characters: string[]): string {
  return characters.map((ch) => `“${ch}”`).join(', ');
}

/** Plain words for what happens to one issue in the printed file. */
export function describePdfPrintLoss(kind: PdfPrintIssueKind): string {
  return kind === 'folded'
    ? 'the accent mark cannot print; the letter prints without it'
    : 'cannot print; each one prints as “?”';
}
