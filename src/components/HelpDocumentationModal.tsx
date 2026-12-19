/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The in-app documentation and species guides. The guides are not written yet,
 * so this screen says that in one calm line and shows no guide content, instead of showing placeholder
 * text that reads like a finished manual.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * In-App Documentation & Species Guides modal (`HelpDocumentationModal`), in its own lazy chunk.
 *
 * The keyboard-shortcut quick reference used to share this file; it moved to `ShortcutsHelpDialog.tsx`
 * so that hiding the `documentation` module stubs this file alone and leaves the shortcuts dialog in
 * the release.
 *
 * The section is a route-less module (`documentation`) that ships hidden, so a release build replaces
 * this file with an empty stand-in. The sentence below is the honest state of the guides, not a
 * placeholder: it stays true until the guides are written.
 */

import { BookOpen, X } from 'lucide-react';

import type { SpeciesProfile } from '../domain/models';
import { useAccessibleDialog } from '../utils/useAccessibleDialog';
import { DialogShell } from './DialogShell';

interface HelpDocumentationModalProps {
  speciesProfiles: SpeciesProfile[];
  activeSpeciesName?: string;
  onClose: () => void;
}

/** The one sentence the screen shows while the guides are unwritten. */
export const DOCS_SECTION_NOTICE =
  'The documentation and species guides are still being written, so this screen shows no guide content yet.';

/** One keeper-facing help doc, written into the documentation module's own data for later display. */
export interface KeeperHelpDoc {
  readonly id: string;
  /** The page title, also the first heading in `markdown`. */
  readonly title: string;
  /** Plain-language Markdown body. */
  readonly markdown: string;
}

/**
 * The drafted keeper help docs.
 *
 * These are kept here, inside the `documentation` module, so they are found when the guides are
 * built. The modal does not render them yet and keeps its honest notice. The module ships hidden
 * and its modal file is stubbed out of the keeper build, so no keeper sees this content yet.
 */
export const KEEPER_HELP_DOCS: readonly KeeperHelpDoc[] = Object.freeze([
  Object.freeze({
    id: 'active-archived-retired',
    title: 'Active, Archived, and Retired',
    markdown: [
      '# Active, Archived, and Retired',
      '',
      'Active and Archived are places. Retired and the cull types are flags. Archived never competes with Retired as a status.',
      '',
      '## Active',
      '',
      'Active is an animal we are actively feeding or routinely editing. Active can include:',
      '',
      '- a retired animal;',
      '- an animal going to a soft cull, usually for sale;',
      '- an animal going to a hard cull (a terminal cull: butchered, put down or euthanized), but not yet done.',
      '',
      '## Archived',
      '',
      'Archived is a storage box of notebooks. It is a place for records of animals we are no longer feeding or routinely editing. Their entries are kept.',
      '',
      'After an animal is sold, soft culled, hard culled or otherwise done, it moves to Archived. Archive is a storage unit, a box of records.',
      '',
      '## Retired',
      '',
      'Retired is a flag. A retired animal is still fed and cared for, so it is still active. It does not surface in the breeding dropdown for new breeding pairs. A keeper can still find it with a filter if an accident needs it. How Retired displays is not fully decided yet.',
      '',
      '## Example',
      '',
      'A show steer is active, retired (flag) and future terminal cull (flag).',
    ].join('\n'),
  }),
  Object.freeze({
    id: 'backups-restore-and-snapshots',
    title: 'Backups, Restore and Snapshots',
    markdown: [
      '# Backups, Restore and Snapshots',
      '',
      'A backup is a copy you keep. A snapshot is a fast internal rescue copy the app keeps for stability. They are not the same thing.',
      '',
      '## Backups',
      '',
      'A backup is a full copy of your workspace in a file you keep. The app writes the file to your browser’s Downloads folder, or the place you save it. It is your file: the app never locks it, and it stays outside the app.',
      '',
      'The app writes these files in Import / Export, 01 · System Backup:',
      '',
      '- **Complete Archive (.ZIP)**: the whole workspace, with records, photos as image files, printable binders, a `pedigree-backup.json` copy, `records/animals.csv` and `photos/manifest.json`.',
      '- **Photos Folder Archive (.ZIP)**: the animal photos only, in viewable image files with `photos/manifest.json`. Merge it to put those photos back onto matching animals.',
      '- **Timestamped Full Backup (.JSON)**: the whole workspace with photos embedded.',
      '- **Database Only (.JSON, Skip Photos)**: all records as one compact `.JSON` without full-size photos.',
      '- **Download Raw .SQLITE DB**: the raw database file. It keeps the full database even when sample data is left out of other backups.',
      '- **Herd (.CSV)**: the herd roster as a spreadsheet for Excel, Sheets or LibreOffice. It is not a backup and cannot be restored.',
      '',
      'You can passphrase-encrypt a `.ZIP` or `.JSON` system backup before it is saved. An encrypted `.ZIP` or `.JSON` asks for its passphrase before it is inspected.',
      '',
      'The app can read these files back:',
      '',
      '- `.JSON` backups and database-only `.JSON` files, including a legacy v4 demo backup;',
      '- Complete `.ZIP` archives, and photos-only `.ZIP` archives (merged onto matching animals);',
      '- Raw `.SQLITE` database files made by this app, where SQLite is available in the browser.',
      '',
      'A `.CSV` cannot be restored.',
      '',
      '## Snapshots',
      '',
      'A snapshot is a fast internal rescue copy the app makes for stability. Keepers do not manage it. It lives inside this browser (or the app’s own storage), not in a file you keep. It can go when the browser clears its data, and erasing everything removes the rolling and internal backups with the rest.',
      '',
      'A snapshot is no substitute for a backup. Do not rely on snapshots to get records back.',
      '',
      '## Restore',
      '',
      'Open Import / Export, 02 · Imports, 2A · Native Restore, Merge & Herd CSV. Pick one:',
      '',
      '- **Merge (.JSON / .ZIP)**: adds new animals and photos and matches existing ones. A matched record is replaced only when the copy in the file is newer; otherwise the copy already here stays.',
      '- **Restore / Replace (.JSON / .ZIP)**: replaces the current workspace with the backup.',
      '- **Load .SQLITE File**: loads a raw `.SQLITE` file.',
      '',
      'Before anything changes, the Pre-Restore Inspector shows the file name and format, the workspace name, the mode (`Replace Current App Data` or `Merge Into Current App Data`), the animals (active and archived), photos, breedings and tasks, shows, and integrity checks. In Replace mode it shows the current workspace beside the incoming backup, names any existing animals that are not in the backup, and says `A safety backup of your current workspace is saved first.` Press `Confirm & Replace App Data` or `Confirm & Merge Into App Data`, or `Cancel`.',
      '',
      'On a replace, your current records are replaced by the records in the backup. The safety backup saved first stays in this browser; it is not a file you hold. After the restore, the app reads the records back and checks them. If they do not match the file, it puts your previous workspace back and says `Restore verification failed`.',
      '',
      'The restored workspace takes the workspace name and settings from the backup. Backup history on this device is cleared and shows the restore you just made. A cold-store animal in the backup lands in your herd instead of as an offloaded record.',
      '',
      '## Files the app refuses',
      '',
      'Before anything changes, the app refuses these files and leaves your records as they were. It says one clear sentence that names the reason:',
      '',
      '- an older backup it cannot upgrade: `"old.json" was written by an older version of the app (schema v1), and this build cannot open it because there is no upgrade path. Nothing in your records were changed. Pick another backup.`',
      '- a newer backup: `"newer.json" was written by a newer version of the app (schema v99; this build reads up to v6). Update the app, then open the file again. Nothing in your records were changed.`',
      '- a file that is not a backup from this app: `"not-a-backup.json" is not a backup file from this app. Choose a .JSON, .ZIP or .SQLITE backup. Nothing in your records were changed.`',
      '- a spreadsheet from another program at a backup door: `"herd.csv" is a spreadsheet, not an app backup. Other programs\' spreadsheets go in section 2B below, or pick the app\'s own JSON/ZIP/SQLITE backup. Nothing in your records were changed.`',
      '- an Evans `.XPEDX` file: `"file.XPEDX" is an Evans .XPEDX pedigree file, not an app backup. The .XPEDX reader is not built yet. Nothing in your records were changed.`',
      '- a `.ZIP` with no app backup inside: `"file.zip" is not a backup file from this app. Choose a .JSON, .ZIP or .SQLITE backup. Nothing in your records were changed.`',
      '- a SQLite database from another program: `"file.sqlite" is a SQLite database from another program, not a backup from this app. Nothing in your records were changed.`',
      '- a cut-short or too-small `.SQLITE` backup: `"short.sqlite" is only 60 bytes, too small to be a complete SQLite backup. Pick the complete backup file. Nothing in your records were changed.` / `"cut.sqlite" is cut short: its header names 4096 bytes and the file holds 100. Pick the complete backup file. Nothing in your records were changed.`',
      '- an empty, half-written or empty-structure backup: `"empty.json" is empty (0 bytes) and cannot be imported.` / `"half.json" is only half a backup: it starts like one and stops partway. Nothing in your records were changed. Try that file again, or pick another backup.` / `"header.json" contains no animals, settings or other workspace records, so it is not a usable backup. Nothing in your records were changed. Pick another backup.`',
      '',
      '## A backup is a copy, not a promise',
      '',
      'A backup is a copy, not a promise. The app cannot keep a copy safe for you, and a snapshot is not a copy you hold. Keep your own backup file outside this browser, and keep more than one copy in more than one place. Make a fresh backup after big changes.',
      '',
      '## Before a restore or an erase',
      '',
      '- **Download a fresh backup first.** Use Complete Archive (.ZIP) or Timestamped Full Backup (.JSON) in Import / Export, 01 · System Backup. Save it outside this browser, for example in your phone’s Files or on a computer.',
      '- **Check the preview before a restore.** In the Pre-Restore Inspector, check the file name, the mode, the animal counts and, in Replace mode, the animals that are not in the backup. Pick Merge when you want to keep the records already here. Pick Replace only when the backup should take the place of the workspace.',
      '- **Know where the safety backup lives.** A replace saves a safety backup of the current workspace first, but it stays in this browser. Download your own file if you want a copy that survives the browser.',
      '- **Before an erase, save a file.** Settings has `Start over: erase everything in this browser` at the bottom of the page. Its confirm step has `Download a backup first`, then type `erase everything` to confirm `Erase everything, permanently`. Erasing removes everything this app keeps in this browser: your records, photos, notes, settings, backups, offloaded animals, logs, diagnostics, rolling and internal backups, and the cached app build. It cannot be undone.',
    ].join('\n'),
  }),
]);

export function HelpDocumentationModal({ onClose }: HelpDocumentationModalProps) {
  const modalRef = useAccessibleDialog({
    isOpen: true,
    onClose,
  });

  return (
    <DialogShell
      dialogRef={modalRef}
      onBackdropDismiss={onClose}
      ariaLabelledBy="help-docs-modal-title"
      className="fixed inset-0 kb-overlay z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center"
    >
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-2xl flex flex-col overflow-hidden focus:outline-none">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--workspace-border)] flex flex-wrap items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <h2 id="help-docs-modal-title" className="font-display text-xl font-semibold">
                Documentation &amp; Species Guides
              </h2>
            </div>
            <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
              In-app guides for everyday workflows and each species.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close documentation and species guides"
            className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* The honest state: no guide content until the guides are written. */}
        <div className="p-5 space-y-2">
          <p className="text-sm font-medium text-[var(--workspace-ink)]">{DOCS_SECTION_NOTICE}</p>
          <p className="text-xs text-[var(--workspace-muted)]">
            Nothing here is a care or breeding reference yet. Use your breed club or veterinarian
            material for those decisions.
          </p>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[var(--workspace-border)] bg-[var(--workspace-canvas)] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <span className="text-[var(--workspace-muted)]">
            The species care notes and app guides will arrive in a later release.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-4 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold"
          >
            Close Guide
          </button>
        </div>
      </div>
    </DialogShell>
  );
}
