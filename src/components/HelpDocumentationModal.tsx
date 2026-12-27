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

import { localSaveNoticeStates } from '../app/localSaveNotice';
import { getSpeciesParentLabels } from '../domain/models';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogShell } from './DialogShell';

interface HelpDocumentationModalProps {
  onClose: () => void;
}

const rabbitParentLabels = getSpeciesParentLabels('Rabbit');
const weightCheckSaveNotice = localSaveNoticeStates('Weight Check logged.');
const careLogSaveNotice = localSaveNoticeStates('<type> logged.');
const healthVetSaveNotice = localSaveNoticeStates('Health / Vet logged.');

/** The one sentence the screen shows while the guides are unwritten. */
export const DOCS_SECTION_NOTICE =
  'The documentation and species guides are still being written, so this screen shows no guide content yet.';

/** One keeper-facing help doc, written into the documentation module's own data for later display. */
interface KeeperHelpDoc {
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
      '',
      'A cull-flagged animal leaves Active and waits in `Cull list (n)`.',
      '',
      '## Archived',
      '',
      'Archived is a storage box of notebooks. It is a place for records of animals we are no longer feeding or routinely editing. Their entries are kept.',
      '',
      'After an animal is sold or otherwise done, it moves to Archived. A soft-culled animal waits in `Cull list (n)` until it is sold. A hard-culled animal waits there until the cull is finished. Then it moves to Archived. Archive is a storage unit, a box of records.',
      '',
      '## Retired',
      '',
      'Retired is a flag. A retired animal is still fed and cared for, so it is still active. It does not surface in the breeding dropdown for new breeding pairs. It stays under Active and shows `Retired` on its row. There is no Retired filter. How Retired displays is not fully decided yet.',
      '',
      '## Example',
      '',
      'A show steer is retired (flag) and stays in Active. A steer going to a terminal cull waits in `Cull list (n)`.',
    ].join('\n'),
  }),
  Object.freeze({
    id: 'backups-restore-and-snapshots',
    title: 'Backups, Restore and Backup Copies',
    markdown: [
      '# Backups, Restore and Backup Copies',
      '',
      'A backup is a copy you keep. A Backup Copy is a real backup file the app keeps for you inside this browser. A full backup export is still the one to keep.',
      '',
      '## Backups',
      '',
      'A backup is a full copy of your workspace in a file you keep. The app writes the file to your browser’s Downloads folder, or the place you save it. It is your file: the app never locks it, and it stays outside the app.',
      '',
      'The app writes these files in Import / Export, 01 · System Backup:',
      '',
      '- **Complete Backup (.ZIP)**: the whole workspace, with records, photos as image files, printable binders, a `pedigree-backup.json` copy, `records/animals.csv` and `photos/manifest.json`.',
      '- **Photos Folder Backup (.ZIP)**: the animal photos only, in viewable image files with `photos/manifest.json`. Merge it to put those photos back onto matching animals.',
      '- **Timestamped Full Backup (.JSON)**: the whole workspace with photos embedded.',
      '- **Database Only (.JSON, Skip Photos)**: all records as one compact `.JSON` without full-size photos.',
      '- **Download Database**: the raw database file. It keeps the full database even when sample data is left out of other backups.',
      '- **Herd (.CSV)**: the herd roster as a spreadsheet for Excel, Sheets or LibreOffice. It is not a backup and cannot be restored.',
      '',
      'You can passphrase-encrypt a `.ZIP` or `.JSON` system backup before it is saved. An encrypted `.ZIP` or `.JSON` asks for its passphrase before it is inspected.',
      '',
      'The app can read these files back:',
      '',
      '- `.JSON` backups and database-only `.JSON` files, including a legacy v4 demo backup;',
      '- Complete `.ZIP` backups, and photos-only `.ZIP` backups (merged onto matching animals);',
      '- Raw `.SQLITE` database files made by this app, where SQLite is available in the browser.',
      '',
      'A `.CSV` cannot be restored.',
      '',
      '## Backup Copies',
      '',
      'A Backup Copy is a real backup file the app makes automatically for stability. It lives inside this browser (or the app’s own storage), not in a file you keep. It can go when the browser clears its data, and erasing everything removes the automatic Backup Copies with the rest.',
      '',
      'A Backup Copy is a real backup file, but it is no substitute for a full backup export. Do not rely on Backup Copies alone to get records back. Keep a full backup export outside this browser.',
      '',
      '## Restore',
      '',
      'Open Import / Export, 02 · Imports, 2A · Native Restore & Herd CSV. Pick one:',
      '',
      '- **Merge (.JSON / .ZIP)**: adds new animals and photos and matches existing ones. A matched record is replaced only when the copy in the file is newer; otherwise the copy already here stays.',
      '- **Restore / Replace (.JSON / .ZIP)**: replaces the current workspace with the backup.',
      '- **Replace Workspace (.SQLITE)**: replaces everything on this device with the raw `.SQLITE` file. It cannot merge two herds.',
      '',
      'Before anything changes, the Backup check shows the file name and format, the workspace name, what the backup will do (`Replace all data in this app` or `Add to this app`), the animals (active and archived), photos, breedings and tasks, shows, and record checks. When replacing all data it shows the current workspace beside the incoming backup, names any existing animals that are not in the backup, and says `A Backup Copy of your current workspace is saved first in Local Backups, under Section 01. Restore it from there.` Press `Confirm & Replace App Data` or `Confirm & Merge Into App Data`, or `Cancel`.',
      '',
      'On a replace, your current records are replaced by the records in the backup. The Backup Copy saved first is a real backup file, but it stays in this browser; it is not a file you hold. After the restore, the app reads the records back and checks them. If they do not match the file, it puts your previous workspace back and says `Restore verification failed`.',
      '',
      'The restored workspace takes the workspace name and settings from the backup. Backup history on this device is cleared and shows the restore you just made. A cold-store animal in the backup lands in your herd instead of as an offloaded record.',
      '',
      '## Files the app refuses',
      '',
      'Before anything changes, the app refuses these files and leaves your records as they were. It says one clear sentence that names the reason:',
      '',
      '- an older backup it cannot upgrade: `"old.json" was written by an older version of the app (schema v1), and this build cannot open it because there is no upgrade path. Nothing in your records was changed. Pick another backup.`',
      '- a newer backup: `"newer.json" was written by a newer version of the app (schema v99; this build reads up to v6). Update the app, then open the file again. Nothing in your records was changed.`',
      '- a file that is not a backup from this app: `"not-a-backup.json" is not a backup file from this app. Choose a .JSON, .ZIP or .SQLITE backup. Nothing in your records was changed.`',
      '- a CSV spreadsheet at a backup door: `"herd.csv" is a spreadsheet, not an app backup. The app\'s 41-column Herd export goes in Import Herd (.CSV) in 2A. The 15-column starter template and other programs\' spreadsheets belong in section 2B below. Or pick the app\'s own JSON/ZIP/SQLITE backup. Nothing in your records was changed.`',
      '- an Evans `.XPEDX` file: `"file.XPEDX" is an Evans .XPEDX pedigree file, not an app backup. Pick an app backup instead; nothing was changed.`',
      '- a `.ZIP` with no app backup inside: `"file.zip" is not a backup file from this app. Choose a .JSON, .ZIP or .SQLITE backup. Nothing in your records was changed.`',
      '- a SQLite database from another program: `"file.sqlite" is a SQLite database from another program, not a backup from this app. Nothing in your records was changed.`',
      '- a cut-short or too-small `.SQLITE` backup: `"short.sqlite" is only 60 bytes, too small to be a complete SQLite backup. Pick the complete backup file. Nothing in your records was changed.` / `"cut.sqlite" is cut short: its header names 4096 bytes and the file holds 100. Pick the complete backup file. Nothing in your records was changed.`',
      '- an empty, half-written or empty-structure backup: `"empty.json" is empty (0 bytes) and cannot be imported.` / `"half.json" is only half a backup: it starts like one and stops partway. Nothing in your records was changed. Try that file again, or pick another backup.` / `"header.json" contains no animals, settings or other workspace records, so it is not a usable backup. Nothing in your records was changed. Pick another backup.`',
      '',
      '## A backup is a copy, not a promise',
      '',
      'A backup is a copy, not a promise. The app cannot keep a copy safe for you. A Backup Copy is a real backup file, but a full backup export is still the one to keep. Keep your own backup file outside this browser, and keep more than one copy in more than one place. Make a fresh backup after big changes.',
      '',
      '## Before a restore or an erase',
      '',
      '- **Download a fresh backup first.** Use Complete Backup (.ZIP) or Timestamped Full Backup (.JSON) in Import / Export, 01 · System Backup. Save it outside this browser, for example in your phone’s Files or on a computer.',
      '- **Check the preview before a restore.** In the Backup check, check the file name, what the backup will do, the animal counts and, when replacing all data, the animals that are not in the backup. Pick Merge when you want to keep the records already here. Pick Replace only when the backup should take the place of the workspace.',
      '- **Know where the Backup Copy lives.** A replace saves a Backup Copy of the current workspace first, but it stays in this browser. Download your own file if you want a copy that survives the browser.',
      '- **Before an erase, save a file.** Settings has `Start over: erase everything in this browser` at the bottom of the page. Its confirm step has `Download a backup first`, then type `erase everything` to confirm `Erase everything, permanently`. Erasing removes everything this app keeps in this browser: your records, photos, notes, settings, backups, offloaded animals, logs, diagnostics, rolling and internal Backup Copies, and the cached app build. It cannot be undone.',
    ].join('\n'),
  }),
  Object.freeze({
    id: 'weights-and-weigh-ins',
    title: 'Weights and Weigh-ins',
    markdown: [
      '# Weights and Weigh-ins',
      '',
      'Every animal has one current weight. The app stores each weight in grams and shows it in the unit you choose. Weigh-ins are saved on this device and work offline.',
      '',
      '## Where a weight lives',
      '',
      'A weight can sit in two places:',
      '',
      '- **Current weight.** The main weight on the animal. It shows on the herd list row and on the animal page. With no weight, it reads `Unweighed`.',
      '- **Journal entries.** Each dated entry in `Weights & Care Journal` can hold a weight. A `Weight Check` entry is one weigh-in.',
      '',
      'The Weight box on `Add <animal>` and `Edit <name>` sets the current weight. It does not add a journal entry. The `Edit` button is on the animal page.',
      '',
      '`Log weight or care` on the animal page adds a journal entry. When the entry has a weight, it also sets the current weight to that number.',
      '',
      'A weight in a spreadsheet import lands on the animal as its current weight. It does not add a journal entry.',
      '',
      '## Pick the unit',
      '',
      'Open Settings, then `2. Species & Pedigree Standards`. Under `Default Weight Display Unit. A species can set its own unit.`, pick one:',
      '',
      '- Imperial: `Pounds & Oz`, `Pounds # Oz (7#6)` or `Decimal Pounds`.',
      '- Metric: `Kilograms (Metric)` or `Grams (Metric)`.',
      '',
      'A species can use its own unit. Open the species editor and set `Species Weight Unit Override`. `Use main setting` follows the workspace unit.',
      '',
      'The Add and Edit form also has a unit list next to the Weight box. If you change it after typing a number, the app converts the typed weight to the new unit. When you save, that unit becomes the species default.',
      '',
      'Changing the unit changes how a weight is shown. It does not change the stored weight.',
      '',
      '## Type a weight',
      '',
      'The weight box takes a number in the chosen unit. It shows an example for that unit.',
      '',
      '| Unit | Examples | What it means |',
      '| --- | --- | --- |',
      '| Pounds & Oz / Pounds # Oz | `10#5` or `10.5` | 10 lb 5 oz, or 10.5 lb |',
      '| Decimal Pounds | `10.5` or `7#6` | 10.5 lb or 7 lb 6 oz |',
      '| Kilograms (Metric) | `1.2` | 1.2 kg |',
      '| Grams (Metric) | `450` | 450 g |',
      '',
      '- A number with a unit word is read as written: `450 g`, `1.2 kg`, `7 oz`, `7 lb`.',
      '- A bare number is read in the chosen unit.',
      '- A dot is always a decimal point. `10.5` is 10.5 pounds (or kg); pounds and ounces need #: `10#5`.',
      '- If the ounces are 16 or more, the app says `Ounces must be 15 or less. Use 10#4.` for `9#20`. It will not save the weight.',
      '',
      '## Log a weigh-in',
      '',
      '1. Open Herd and tap the animal.',
      '2. In `Weights & Care Journal (<n> entries)`, press `Log weight or care`.',
      '3. Keep the entry type on `Weight Check`.',
      '4. Check `Entry date`. It starts on today. The date box offers no date before the birth date of the animal and no date after today.',
      '5. Type the weight in the `Weight` box. The box uses the species unit. `Short note (optional)` and `More details (optional)` are optional.',
      '6. Press `Save Entry`.',
      '',
      `The app says \`${weightCheckSaveNotice.online}\` when online and \`${weightCheckSaveNotice.offline}\` when offline. The entry shows the weight, date and type. The current weight becomes the new number.`,
      '',
      'If the Weight box has no readable weight, the app says one plain line and saves nothing. In `Pounds & Oz` it reads `Type a weight in pounds and ounces (for example 10#5 or 10.5 lb). Nothing saved.` The form stays open with your typed entries.',
      '',
      'You can remove a journal entry. Press the trash icon, then `Yes, delete` or `Keep`. Deleting a weigh-in sets the newest weight or clears it.',
      '',
      '## The weight chart',
      '',
      'When the Growth module is on and the animal has two or more journal entries with a weight, a small chart shows above the journal. The Growth module is off in this build, so no chart shows. It reads the entries in date order. Above the chart, the app shows `Start: <weight> (<date>)` and `Latest: <weight> (<date>)`.',
      '',
      'The chart uses journal entries only. A weight typed on Add, Edit or a spreadsheet import does not add a point. Log a weigh-in to add a point.',
      '',
      '## Bench',
      '',
      'Press `Bench` on the Herd screen to open fast entry for one animal after another.',
      '',
      'For the animal on the form, the `Weight` block shows `Current: <weight>`. Type the new weight, or press `Same Wt` to copy the current weight. When the number is readable, a line shows `Will save: <weight> (<n> g)`.',
      '',
      'Press `Save & Next Cage` (when cages are in use), `Save & Next Animal`, or `Save Entry`. The save adds a `Weight Check` entry named `Bench Weight Check` and sets the current weight. The app says `Saved <name>. Next: <name>.`, `Saved <name>. Queue finished.` or `Saved <name>.`',
    ].join('\n'),
  }),
  Object.freeze({
    id: 'breeding-and-kindling',
    title: 'Breeding and Kindling',
    markdown: [
      '# Breeding and Kindling',
      '',
      'Breeding records one mating. Kindling records the litter that arrives. The app works out the due date from the breeding date and can add care chores to your task list. Records stay on this device and work offline.',
      '',
      'This guide uses Rabbit words: Buck, Doe, Kit and Kindling. The app uses the matching words for each species, such as Kidded for Goat.',
      '',
      '## Start a breeding',
      '',
      'Open `Breeding Record` from the menu. You can also open the doe in Herd and press `Start a breeding`. That opens the screen with her picked as Dam.',
      '',
      `The pairing form is called \`<species> Breeding Record\`. Pick the \`${rabbitParentLabels.sire}\` and the \`${rabbitParentLabels.dam}\`. The lists hold male and female animals of this species. They leave out retired animals and young animals. To pick an archived parent, tick \`Include Archived (<n>)\`.`,
      '',
      'Press `Or type a new name` to type a parent that is not in the herd yet. The helper line says `Auto-adds to Rabbit Herd as Buck (Needs Attention)`. When you save, that animal joins the herd with the `Needs Attention` flag.',
      '',
      '`Breeding Date` starts on today. Pick the day the doe was bred. `Initial Status` starts on `Bred`. The other choices are `Planned pairing` and `Pregnancy check / confirmed pregnant`.',
      '',
      '`Breeding notes` is optional.',
      '',
      '`Schedule 6 tasks` is ticked. When the chores are not ready, the box says `Schedule tasks`. The line says the expected date, for example `(Expected Kindling: Jan 15, 2027)`. The box below lists each chore and its date. For Rabbit, the six chores are:',
      '',
      '- `Palpation Check` — 14 days after the breeding date.',
      '- `Place Nestbox` — 3 days before the due date.',
      '- `Expected Kindling Check & Kit Count` — on the due date.',
      '- `Remove & Clean Nestbox` — 21 days after the due date.',
      '- `Rebreed Readiness Check` — 28 days after the due date.',
      '- `Wean Kits` — 42 days after the due date.',
      '',
      'To add no chores, untick the box.',
      '',
      'Press `Log Rabbit Breeding`. The app says `Logged Atlas × Briar and scheduled 6 tasks.` With the box unticked, it says `Logged Atlas × Briar.` A quick-typed parent joins the herd at the same time, and the message adds `Added <name> to the Herd. Check its details.`',
      '',
      '## The due date',
      '',
      'The due date is the breeding date plus the species gestation days. Rabbit uses 31 days. A per-breed schedule in the species editor can set its own gestation and weaning days. The app uses that breed’s numbers when they exist.',
      '',
      'You can see the date in four places:',
      '',
      '- The `Breeding Record` ledger row shows `Bred <date> · Due <date>`.',
      '- The species hub block `Upcoming Kindlings & Breeding Record` shows `Bred <date> · Expected Kindling: <date>`.',
      '- The doe’s record, in its `Breeding` section, shows `Bred <date> · Due <date> · Kindling: not yet`.',
      '- `Tasks` lists each linked chore with its own date.',
      '',
      'To fix a wrong pairing, tap its row on the species hub or press `Edit`. The form shows `Editing this pairing.` Change the parents, date, status or notes, then press `Save Pairing Changes`. The app says `Updated Atlas × Briar.` The same pairing is updated, and its linked chores move with the new date.',
      '',
      '## Log the kindling',
      '',
      '1. Open `Breeding Record`. In the `Rabbit Breeding & Kindling Ledger (<n>)`, find the pairing and press `Record births / counts`.',
      '2. The dialog `Update Kindling: Briar × Atlas` opens. `Status` starts on `Kindled`. `Kindling date` starts blank. Pick the day the litter arrived. If you change `Status` to `Kindled` or `Weaned` while the date is blank, the app fills today.',
      '3. Type the counts: `Born (kits)`, `Stillborn (kits)`, `Fostered kits (use + for in, − for out)` and `Weaned (kits)`. All start on 0. `Weaning Date` is optional.',
      '4. Check the dates. The app refuses a date that cannot be true and shows the sentence beside the date field. `Save kindling outcome` does not save.',
      '5. `Pregnancy scan confirmed (optional)` is folded closed for Rabbit. Open it to record `Scan Date`, `Scan Result`, `Est. Fetal Count` and `Ultrasound Due Date Override`.',
      '',
      'The date sentences are:',
      '',
      '- A blank kindling date: `Pick the actual kindling date before saving.`',
      '- Before breeding: `Kindling cannot come before the breeding date. Pick a later date.`',
      '- After today: `Kindling cannot come after today. Pick today or earlier.`',
      '- Before kindling: `Weaning cannot come before the kindling date. Pick a later date.`',
      '- Due before breeding: `Due date cannot come before the bred date. Pick a later date.`',
      '',
      'If the kindling date is more than 7 days before or after the due date, the app shows a warning such as `Jan 25, 2027 is 10 days after the due date (Jan 15, 2027).` You can still save.',
      '',
      '`Add these kits to the herd` is ticked. The line under it says `N kit records will be added to your herd.` The count is live born (`Born` minus `Stillborn`) minus kits fostered out. Once `Weaned` is above 0, weaned plus died must account for every live kit in this herd; otherwise the app asks what happened to the missing kit and does not save. The app makes up to 16 kit rows.',
      '',
      'In `Review Kit Names, IDs & Sex`, each row is a kit. The app starts with a kit name, an ID and a sex. Change the name, ID or sex if you need to. The note above the rows says these are quick placeholder kits, to finish on the Herd page.',
      '',
      'If a kit ID repeats another animal’s ID for the same sex in this species, the app shows `Duplicate ID detected for same sex within Rabbit` and lists the rows. Change the ID, or type `override` in the box to allow it.',
      '',
      'Untick `Add these kits to the herd` to save the counts with no animal records.',
      '',
      'Press `Save kindling outcome`. If `Born` and `Stillborn` are both 0, the app asks first: `0 live and 0 stillborn means no kits at all. Is that what happened?` It adds `Nothing has been saved yet. It will be recorded as Kindled with 0 live and 0 stillborn. If that is wrong, go back and type the counts.` Press `Go back and fix the counts` or `Yes, no kits — save it`.',
      '',
      'After a save, the app says `Litter updated & 4 kit records created.` The message names how many records were created or updated. If linked post-birth chores no longer match the kindling date, the dialog shows `Shift N uncompleted post-birth tasks (weaning, rebreed & post-birth milestones) to <date>` and the save message adds `(shifted N post-birth tasks to <date>).` With no kit records, it says `Litter outcome saved.`',
      '',
      'Each new kit joins the Herd as `Kit` on the kindling date, with the pairing’s sire and dam. It becomes `Junior` at 6 months for Rabbit, as set for the species in Settings.',
      '',
      '## After kindling',
      '',
      'Open `Record births / counts` on the same pairing to change counts, dates or kit rows. The existing kits are filled in. The checkbox now says `Keep these kits in the herd as animals`. The line reads `N kit records in your herd will be updated.` or `N kit records in your herd will be updated and M added.` The app also says `N kit records already in the herd — kept, nothing deleted.` A save updates the existing kits and adds any new ones. It does not make a second set.',
      '',
      'If you lower the counts, the app does not remove kits already in the herd. It keeps them. If the lower counts leave a live-born kit unaccounted for, the app asks what happened to the missing kit and does not save.',
      '',
      'When `Weaned` is above 0 and more kits are counted than are in the herd, the ledger shows `Add weaned kits to the herd`. Press it to add the missing kit records. The app says `Added N weaned kits to the herd.`',
      '',
      'If the pairing did not produce a litter, open `Record births / counts`, set `Status` to `Missed` and press `Save kindling outcome`. If linked chores are still open, the dialog warns `Saving as Missed will automatically clear N pending nestbox, kindling, weaning, and rebreed tasks linked to this pairing.` The app then says `Marked Briar × Atlas Missed and cleared N pending tasks.` or `Marked Briar × Atlas Missed.`',
      '',
      'To remove a pairing, press the trash icon on its ledger row. The app asks `Delete the pairing of Briar and Atlas bred Dec 15, 2026? Its linked post-birth tasks are removed too. This cannot be undone.` Press `Yes, delete` or `Keep`. The app then says `Breeding & linked tasks removed.` Kits already in the herd stay.',
    ].join('\n'),
  }),
  Object.freeze({
    id: 'litters-and-kits',
    title: 'Litters and Kits',
    markdown: [
      '# Litters and Kits',
      '',
      'A litter is the group of kits from one kindling. A kit is an animal in the Herd. The app saves the litter on the pairing and saves each kit as its own animal record. Records stay on this device and work offline.',
      '',
      'This guide uses Rabbit words: Buck, Doe, Kit and Kindling. The app uses the matching words for each species.',
      '',
      '## Where a litter lives',
      '',
      'A litter is not a separate record. It sits on the pairing in `Breeding Record`. There it holds the kindling date, the counts, the weaning date and the notes.',
      '',
      'Open `Breeding Record` from the menu. In the `Rabbit Breeding & Kindling Ledger (<n>)`, each row is one pairing. A kindled row shows `Kindled`, the `Bred`, `Due` and `Kindling` dates, its live, stillborn and weaned counts, and `N kits in the herd` when kit records exist.',
      '',
      'The same litter shows on the species hub under `Upcoming Kindlings & Breeding Record`, with `Kindling: <date>`, its live kit count and `N kits in the herd`. The doe\'s record also has a `Breeding` section for her pairings.',
      '',
      'To change the counts or dates of a litter, press `Record births / counts` on its ledger row. The Breeding and Kindling guide covers that dialog.',
      '',
      'If the same pair has a second litter on another kindling date, the app tells the two litters apart by the kindling date.',
      '',
      '## Find the kits',
      '',
      'Each kit is an animal. Open `Herd`. The `Age` list opens on `All ages`, so a new kit is already visible. Pick `Kits (n)` to see the kits, or `Juniors (n)` to see juniors.',
      '',
      'A kit row shows its sex, breed and variety if set, and `Kit`. For example: `Doe · New Zealand Red · Kit`.',
      '',
      `Tap the kit row to open its record. The top shows the name, sex, breed and variety if set, the \`Birth Date\`, and \`Kit\` in the ID line. \`Parents and Offspring\` shows \`${rabbitParentLabels.sire}\` and \`${rabbitParentLabels.dam}\` with a link to each parent. The \`Rabbit Note\` at the bottom shows \`Auto-registered from Atlas × Briar litter.\``,
      '',
      'The dam\'s record and the sire\'s record list `Kits recorded (<n>):` with a link to each kit they parent.',
      '',
      'Kits and Juniors are left out of the `Sire` and `Dam` lists on `Breeding Record`. The lists also leave out young animals and retired animals. The Breeding and Kindling guide covers the rest.',
      '',
      '## Finish a kit record',
      '',
      'A new kit starts as a quick placeholder. It has a name, an ID and a sex from the kindling dialog. It gets the kindling date as its `Birth Date`. It gets the dam\'s breed and variety when the dam has them, and the sire\'s when the dam does not.',
      '',
      'Open the kit in Herd and press `Edit`. Change the name, ID, sex, breed, variety or `Herd Status`. Press `Save Rabbit`. The save checks a duplicate ID for the same sex and species first.',
      '',
      'A kit\'s `Herd Status` starts on `Kit`. You can set it to `Junior` yourself. If you leave it, the app changes `Kit` to `Junior` on the next load after the kit passes the species junior age. For Rabbit, that age is 6 months. Set the age in the species editor as `Junior Age (Months, opt.)`.',
      '',
      'When the app does that, it adds a line to the kit\'s Rabbit Note: `[<date>] Became Junior automatically (past the 6-month junior age).`',
      '',
      'The Edit form also has `Delete Animal`. The app asks first and offers `Archive it (recommended)` before `Delete its details`. Its breeding history stays linked to a marker that keeps its name, ID and registration number. Read the ask before you choose.',
      '',
      '## Weaning',
      '',
      'Weaning is a date and a count on the litter. It is not a separate animal record and it does not change a kit\'s `Herd Status`.',
      '',
      'There are two doors to save it:',
      '',
      '- In `Breeding Record`, press `Record births / counts` on the pairing. Set `Status` to `Weaned`, type `Weaned (kits)`, pick `Weaning Date` and press `Save kindling outcome`. A weaning date before kindling is refused: `Weaning cannot come before the kindling date. Pick a later date.`',
      '- On the species hub, open the `Tasks` tab. In `Tasks — Rabbit`, find the `Wean Kits` chore for the litter and press `Record Weaning`. The tray asks for `Weaning Date` (it starts on today) and `Weaned (kits)` (it starts on the saved count, or 0). The note says `Enter 0 if no kits were weaned. Zero is saved as the answer.` Press `Save`. The chore is marked done and the row says `Saved N weaned for Briar.`',
      '',
      'If the weaned count is more than the kits in the herd, the ledger row shows `Add weaned kits to the herd`. Press it to add the missing kit records. The app says `Added N weaned kits to the herd.`',
      '',
      'Lowering a count does not remove kits already in the herd. Use `Edit` on a kit to fix its record.',
    ].join('\n'),
  }),
  Object.freeze({
    id: 'tasks-and-master-task-list',
    title: 'Tasks and the Master Task List',
    markdown: [
      '# Tasks and the Master Task List',
      '',
      'A task is one job to do for a species. Some tasks come from a breeding. Some you add yourself. Tasks are saved on this device and work offline.',
      '',
      'This guide uses Rabbit words: Buck, Doe, Kit and Kindling. The app uses the matching words for each species.',
      '',
      '## Where tasks live',
      '',
      'Tasks belong to one species. Open that species hub. The `Tasks — Rabbit` block shows that species’ tasks for the hub. The `Open Tasks` tile at the top of the hub opens `Tasks — Rabbit`. The `Tasks` button on the hub opens it too.',
      '',
      '`Tasks — Rabbit` has `Back to Rabbit Hub` at the top. Under the heading, a line reads `N open · M done. Overdue tasks first; tick one off or link it to an animal.`',
      '',
      'A breeding can add tasks for its species. The Breeding and Kindling guide lists the six Rabbit tasks. A task can also be linked to one animal.',
      '',
      '## Read the list',
      '',
      '`Tasks — Rabbit` opens on `Open`. The other filters are `Done` and `All`. Open tasks come first, soonest due date first. A task with no due date comes last.',
      '',
      'Each row on `Tasks — Rabbit` shows:',
      '',
      '- the title;',
      '- its date: `Overdue: <date>`, `Today: <date>`, `Due <date>` or `No due date`;',
      '- its category;',
      '- its priority when it is not `Normal`: `High` or `Low`;',
      '- a linked animal button with the animal’s name, when one is linked. Press it to open the animal in `Herd`.',
      '',
      'When a linked animal is `Sold` or `Archived`, the row says so beside its name. An open task linked to a sold or archived animal stays listed. A line above the list says `1 open task belongs to a sold or archived animal. It stays listed; close or delete it here.` Use the plural `tasks` and `them` when there is more than one.',
      '',
      'When the `Open` list has no rows, it says `No tasks yet — press Add Task above to add one.` The `Done` list says `No tasks are ticked off yet. Add a task above, tick it off when it is done, and it will show here.` when it is empty.',
      '',
      'The hub `Tasks — Rabbit` has `List` and `Gantt` buttons, `Print list`, `Clear outdated and overdue tasks`, `Add Task`, and `Open (n)` and `Done (n)` filters. `Gantt` shows the tasks on a date timeline instead of a list. Its rows show the title, category, due date (`Overdue: <date>`, `Due <date>` or `No due date`), `High priority` when the priority is High, the linked animal and `Done` with `Undo` when completed. An empty list says `All rabbit tasks are caught up. Press Add Task above to add one.` on `Open`, or `No completed tasks yet. Add a task above and tick it off when it is done, and it will show here.` on `Done`.',
      '',
      '## Tick a task off',
      '',
      'On `Tasks — Rabbit`, press the circle beside a task. The app marks it done and says `Done: <title>.` The row shows `Completed` and an `Undo` button. The row stays on `Open` until you dismiss the notice or change the filter. Press `Undo` to open the task again.',
      '',
      'If the save fails, the row stays as it was and names the task. It says `Could not mark "<title>" done; it was not saved, so try again.` A failed reopen says `Could not reopen "<title>"; it was not saved, so try again.`',
      '',
      '`Tasks — Rabbit` only changes the task’s done mark. The hub `Tasks — Rabbit` also has buttons for a task linked to a breeding (not a `Missed` one):',
      '',
      '- A palpation task has `Palpate` and `Missed / Open`. `Palpate` offers `Probably pregnant`, `Probably not` and `Unsure`.',
      '- A kindling task has `Record Kindling` and `Missed / False`. (The app uses the species birth word, such as `Record Kidding`.)',
      '- A weaning task has `Record Weaning`. On the hub, pressing the row’s checkbox on a weaning task also opens the weaning tray.',
      '',
      'Those buttons save the outcome on the breeding as well as marking the task done. On the hub, the success line says `Done: <title>.` and a failed tick says `Could not mark "<title>" done; it was not saved, so try again.` The `Tasks` screen has none of these breeding buttons.',
      '',
      '## Add, delete or clear tasks',
      '',
      'Press `Add Task` on `Tasks — Rabbit` or on the hub block. The form has:',
      '',
      '- `Task title`, required. A blank title or only spaces is not saved.',
      '- `Task due date`, which starts on today.',
      '- `Task category`, which starts on `Care`. The choices are `Care`, `Palpation`, `Nestbox`, `Birth Check`, `Weaning`, `Rebreed`, `Health`, `Show Prep` and `Other`.',
      '- `Task priority`, which starts on `Normal`. The list shows `High Priority`, `Normal Priority` and `Low Priority`.',
      '- `Linked animal`, which starts on `No linked animal`. The list holds the active animals of this species, shown as `<name> (<tattoo>)`.',
      '',
      'Press `Save Task` (it shows `Saving...` while it works). The app says `Task <title> saved.` (with `Next due <date>.` when the task has a due date) and the form closes. The title clears, the linked animal goes back to `No linked animal`, and the due date goes back to today. The category and priority stay as you left them. If the save is refused, the form stays open with your title.',
      '',
      'To delete one task on `Tasks — Rabbit`, press its trash icon. The app asks `Delete “<title>”? This cannot be undone.` Press `Yes, delete` or `Keep`. Escape also cancels. On the hub `Tasks — Rabbit`, the trash icon deletes the task at once, with no question.',
      '',
      '`Clear outdated and overdue tasks` deletes the open tasks whose due date is before today. It is disabled when there are none. On `Tasks — Rabbit`, the confirm asks `Clear N overdue (outdated) task(s)? It/They will be deleted.`, lists the tasks, and says `Only open tasks due before today are deleted. Completed tasks, tasks due today or later, tasks with no due date, and animals are not touched.` The buttons are `Clear N task(s)` and `Cancel`. When it finishes, it says `Cleared N overdue tasks.` If a delete fails, it says `Could not clear all overdue tasks. Try again.`',
      '',
      'On the hub, the same button and confirm use `outdated` where `Tasks — Rabbit` uses `overdue`. The confirm asks `Clear N outdated (overdue) task(s)? It/They will be deleted.` and success says `Cleared N outdated tasks.` A failure says `Could not clear all outdated tasks. Try again.` Clearing deletes task records only. Animals and breeding records stay.',
      '',
      '## Print for the barn',
      '',
      'On `Tasks — Rabbit`, pick `Last` `35 days` (the start choice) or `60 days`, then press `Breeding Tick Sheet`. The preview is called `Rabbit Breeding Tick Sheet`. It prints the breedings from that window, newest bred first: one line each with a tick box, sire, dam, bred date and due date. When none fall in the window, it says `No breedings in the last 35 days. Record a breeding in Breeding, then print the sheet again.` (or `60`). The paper does not come back into the app. `Tasks — Rabbit` also has `Print task list`. It opens a print preview of the tasks shown on the screen.',
      '',
      'On the hub `Tasks — Rabbit`, press `Print list`. It opens a print preview of the open tasks, soonest due date first, with a tick box and room to write. Overdue rows say `1 day late` or `N days late`, and a task due today says `Due today`. That paper does not come back into the app either.',
    ].join('\n'),
  }),
  Object.freeze({
    id: 'care-journal-entries',
    title: 'Care Journal Entries',
    markdown: [
      '# Care Journal Entries',
      '',
      'A care journal entry is one dated note on an animal. It can hold a health check, a vet visit, a medicine, a body score, a scan result or a grooming note. Entries stay on this device and work offline.',
      '',
      'This guide uses Rabbit words: Buck, Doe, Kit and Kindling. The app uses the matching words for each species.',
      '',
      '## Where care entries live',
      '',
      'Every entry belongs to one animal. Open `Herd` and tap the animal. Scroll to `Weights & Care Journal (<n> entries)`. The number is how many entries that animal has.',
      '',
      'In this build the section has one button, `Log weight or care`. The `Growth Chart` and `Health Wikis & Vet PDFs` buttons belong to modules that are off in this build. The `Weight Check` type is a weigh-in. The Weights and Weigh-ins guide covers it.',
      '',
      'When the animal has no entries, the section says `No care or weight entries yet. Use Log weight or care above to add the first entry.`',
      '',
      '## Log a care entry',
      '',
      '1. Open `Herd` and tap the animal.',
      '2. In `Weights & Care Journal`, press `Log weight or care`.',
      '3. Pick the type in `Care or weight log entry type`. It starts on `Weight Check`.',
      '4. Check `Entry date`. It starts on today. The date box sets the animal’s birth date as its first day and today as its last day. A blank date saves as today.',
      '5. Type a weight in `Weight` if you have one. The box uses the species unit. A `Weight Check` needs a readable weight. Other types can save without a weight. When an entry has a weight, it also sets the current weight to that number.',
      '6. Fill the boxes for the type you picked. The next section lists them. `Short note (optional)` and `More details (optional)` show for every type.',
      '7. Press `Save Entry`. It shows `Saving...` while it works.',
      '',
      `The app says \`${careLogSaveNotice.online}\` when online and \`${careLogSaveNotice.offline}\` when offline. For example, \`${healthVetSaveNotice.online}\` online and \`${healthVetSaveNotice.offline}\` offline. The form closes and clears. The type goes back to \`Weight Check\` and the date goes back to today. The new entry joins the list, newest date first.`,
      '',
      'If the save fails, the form stays open with your typed entries. A line says `Not saved. Open the warning`. Nothing is added.',
      '',
      '`Cancel` closes the form and clears it. Opening another animal also closes the form and clears it.',
      '',
      '## Pick the entry type',
      '',
      'The type list holds `Weight Check`, `Palpation`, `Ultrasound`, `Health / Vet`, `Health Score / BCS`, `Grooming & Hoof` and `Journal Note`. `Show / Leg` is left out while the shows module is off.',
      '',
      '- **`Weight Check`**: needs `Weight`. The Weights and Weigh-ins guide covers weight entry and the chart.',
      '- **`Health / Vet`**: opens `Medication & Withdrawal Details`. It has `Medication / vaccine name`, `Dosage (e.g. 0.5 mL)`, `Route (e.g. Oral, SubQ)` and `Withdrawal days` (0 to 365). The Route box suggests `Oral`, `SubQ`, `IM`, `Topical` and `Ear / Drops`. When `Withdrawal days` is above 0, the form says `Withdrawal clears: <date>`.',
      '- **`Health Score / BCS`**: opens `Body Condition & Parasite Scores`. It has `BCS (1–9 scale)`, `FAMACHA eye score (1–5)` and `Fecal Egg Count (EPG)`. The BCS box steps by 0.5. The note says `1–9 scale: 1 = thin, 5 = ideal, 9 = obese`. These score boxes show for every species, including Rabbit.',
      '- **`Palpation`**: opens `Palpation Finding`. It has `Scan or palpation result` and `Estimated offspring count (optional)`.',
      '- **`Ultrasound`**: opens `Ultrasound Scan Result`. It has the same two boxes.',
      '- **`Grooming & Hoof`** and **`Journal Note`**: add no extra boxes. They use the weight, summary and notes boxes.',
      '',
      'The result list for `Palpation` and `Ultrasound` reads `Not recorded`, `Positive (Pregnant)`, `Negative (Open)` and `Inconclusive / Recheck`. `Estimated offspring count` is optional.',
      '',
      'A new `Health Score / BCS` entry uses the 1–9 scale. An older entry saved without a scale shows its score out of 5 and the line `Saved on the old 1–5 scale. Enter a new score to move it to 1–9.`',
      '',
      '## Medication withdrawal',
      '',
      'A `Health / Vet` entry with `Withdrawal days` above 0 sets a clear date. The clear date is the entry date plus the days. The form shows `Withdrawal clears: <date>`. The saved row shows `Withdrawal <n>d (clears <date>)`.',
      '',
      'While the clear date is still ahead of today, the top of the animal page shows a warning: `Active Medication Withdrawal · <n> days remaining · Clears <date>`. It says `1 day remaining` when one day is left. Under it, the page says `Medications: <names>. Hold off on processing, sale without disclosure, or exhibition overlapping the withdrawal window.`',
      '',
      'When more than one entry is active, the warning uses the latest clear date and lists the medicine names. The animal is clear on the clear date itself.',
      '',
      'If `Medication / vaccine name` is blank, the warning uses the `Short note` as the medicine name. If both are blank, it says `Medication`.',
      '',
      '## Read the journal',
      '',
      'Entries show newest date first. Each row shows the title. It shows the weight in the species unit when the entry has one. The line under it shows `<date> · <type>` and any saved details, joined by ` · `:',
      '',
      '- medicine name, dosage and route;',
      '- `Withdrawal <n>d (clears <date>)`;',
      '- `BCS <score>/9`;',
      '- `FAMACHA <score>`;',
      '- `FEC <count> EPG`;',
      '- `Scan: <result>` and `(est. <count>)` when an estimate is saved;',
      '- the notes.',
      '',
      'Only the first 30 entries show at first. When there are more, the bottom says `Showing 30 of N care logs`, with `Show Next 30` and `Show All`. `Show All` shows the rest, and the footer goes away. Opening another animal starts the list at 30 entries again.',
      '',
      'Each entry has an Edit pencil. Press it to open the form, change the fields and press `Save Entry` to update the entry.',
      '',
      '## Delete an entry',
      '',
      'Press the trash icon on the row. The app asks `Delete this <type> entry from <date>? This cannot be undone.` Press `Yes, delete` or `Keep`. The row goes when you delete it.',
      '',
      'Deleting a weigh-in sets the newest weight or clears it. Deleting a `Health / Vet` entry removes its withdrawal. If no other active entry holds the animal, the withdrawal warning goes too.',
      '',
      '## Words that differ',
      '',
      '- The heading calls each row an entry. The `Show Next 30` footer calls them care logs: `Showing 30 of N care logs`.',
      '- A `Palpation` entry opens with the heading `Palpation Finding`, but its saved row says `Scan: <result>`.',
      '- The `Health / Vet` form has a separate `Medication / vaccine name` box. When that box is blank, the withdrawal warning uses the `Short note` as the medicine name.',
      '- The `Entry date` box sets the birth date and today as its limits. The save refuses a date before the birth date or after today.',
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
      className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-center justify-center"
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
