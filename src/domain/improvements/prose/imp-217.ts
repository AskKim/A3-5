/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-217, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_217: ImprovementProse = {
  summary: 'Fixes the Development screen probe sentence that wrapped mid-name and renames the iCalendar `prodId` to `-//The Free Pedigree Project//BarnTasks//EN` (later clipped to `-//pedigree//calendar//EN` in IMP-222). The download names a user actually sees keep the full brand (`free-pedigree-starter-template.csv`, `free-pedigree-<species>-template.csv`), while the two File System Access picker ids the browser only remembers internally are `pedigree-vet-pdfs` and `pedigree-backup-sync` (IMP-219). No persisted data format changes here: the stored format tags and IndexedDB database names still carry the old spelling so existing herds and backups keep working, and that migration is a separate decision.',
  userIntent: 'A sweep for the old name turned up four places the rename missed because the string was not always written cleanly: a JSX sentence split across two lines, an iCalendar producer id with no space, the app slug, and the filenames and folder-picker ids the browser shows the user.',
  restorePlaybook: [
    'Search for the old brand with `grep -rIn "community" --include=*.ts --include=*.tsx src` and classify each hit before renaming: brand strings belong to this entry, the ordinary word (community-service notes, community watch, GitHub community operations) does not.',
    'Do not rename the persisted format tags or IndexedDB database names as part of a display rename; old backups carry the old tags and old installs hold the old database names. That move is IMP-218, and it is only safe because of the legacy constants and the copy migration it added.',
    'The picker ids (`pedigree-vet-pdfs`, `pedigree-backup-sync`) are internal: changing one only makes the browser forget which folder was chosen last, because the stored directory handle is keyed separately, so existing grants keep working.',
  ],
};
