/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Vet PDF folder metadata normalization and PDF list filtering.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Vet PDF folder metadata and PDF list helpers moved verbatim out of
 * `src/domain/healthReference.ts` (R10(a)).
 */

import { foldSearchText, sanitizeSingleLineText } from '../inputSanitization';
import type { VetDocFileEntry, VetDocsFolderMeta } from './shared';
import { DEFAULT_VET_DOCS_REMINDER_INTERVAL_DAYS, normalizeReminderIntervalDays } from './shared';

export function createDefaultVetDocsFolderMeta(): VetDocsFolderMeta {

  return {

    folderName: null,

    folderLocationNote: '',

    configuredAtIso: null,

    pdfCount: null,

    lastScannedAtIso: null,

    lastBackedUpAtIso: null,

    reminderIntervalDays: DEFAULT_VET_DOCS_REMINDER_INTERVAL_DAYS,

    snoozedUntilMs: 0,

  };

}



export function normalizeVetDocsFolderMeta(raw: unknown): VetDocsFolderMeta {

  const fallback = createDefaultVetDocsFolderMeta();

  if (!raw || typeof raw !== 'object') return fallback;

  const obj = raw as Partial<VetDocsFolderMeta>;



  const folderName =

    typeof obj.folderName === 'string' && sanitizeSingleLineText(obj.folderName, 140)

      ? sanitizeSingleLineText(obj.folderName, 140)

      : null;



  const folderLocationNote = sanitizeSingleLineText(obj.folderLocationNote ?? '', 180);



  const normalizeOptionalIso = (val: unknown): string | null => {

    if (typeof val !== 'string' || !val.trim()) return null;

    const ms = new Date(val).getTime();

    return Number.isNaN(ms) ? null : val.trim();

  };



  const pdfCount =

    typeof obj.pdfCount === 'number' && Number.isFinite(obj.pdfCount) && obj.pdfCount >= 0

      ? Math.round(obj.pdfCount)

      : null;



  const snoozedUntilMs =

    typeof obj.snoozedUntilMs === 'number' && Number.isFinite(obj.snoozedUntilMs) && obj.snoozedUntilMs > 0

      ? obj.snoozedUntilMs

      : 0;



  return {

    folderName,

    folderLocationNote,

    configuredAtIso: normalizeOptionalIso(obj.configuredAtIso),

    pdfCount,

    lastScannedAtIso: normalizeOptionalIso(obj.lastScannedAtIso),

    lastBackedUpAtIso: normalizeOptionalIso(obj.lastBackedUpAtIso),

    reminderIntervalDays: normalizeReminderIntervalDays(obj.reminderIntervalDays),

    snoozedUntilMs,

  };

}



export function isPdfFileName(fileName: string, mimeType?: string): boolean {

  const cleanName = (fileName || '').trim().toLowerCase();

  if (cleanName.endsWith('.pdf')) return true;

  if (mimeType && mimeType.trim().toLowerCase() === 'application/pdf') return true;

  return false;

}



export function filterAndSortVetPdfEntries(

  entries: ReadonlyArray<VetDocFileEntry>,

  query: string

): VetDocFileEntry[] {

  const q = foldSearchText(query);

  const filtered = q

    ? entries.filter(

        (item) =>

          foldSearchText(item.name).includes(q) ||

          foldSearchText(item.relativePath).includes(q)

      )

    : entries.slice();



  return filtered.sort((a, b) => {

    const pathCmp = a.relativePath.localeCompare(b.relativePath, undefined, {

      sensitivity: 'base',

    });

    if (pathCmp !== 0) return pathCmp;

    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

  });

}
