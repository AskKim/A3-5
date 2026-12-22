// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The documentation screen shows no guide content while the guides are unwritten, so this pins the
 * honest state: the dialog opens under its name, says the guides are still being written, shows no
 * species guide, and closes from its button or its backdrop.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { localSaveNotice } from '../../app/localSaveNotice';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { setManualOfflineMode } from '../../storage/storageProtection';
import {
  DOCS_SECTION_NOTICE,
  HelpDocumentationModal,
  KEEPER_HELP_DOCS,
} from '../HelpDocumentationModal';

afterEach(cleanup);

const profiles = buildFullPredefinedSampleSnapshot().speciesProfiles;

function renderModal(activeSpeciesName?: string) {
  const onClose = vi.fn();
  const view = render(
    <HelpDocumentationModal
      speciesProfiles={profiles}
      activeSpeciesName={activeSpeciesName}
      onClose={onClose}
    />,
  );
  return { ...view, onClose };
}

describe('HelpDocumentationModal', () => {
  it('says the guides are unwritten and shows no species guide', () => {
    renderModal();

    expect(
      screen.getByRole('dialog', { name: 'Documentation & Species Guides' }),
    ).toBeTruthy();
    expect(screen.getByText(DOCS_SECTION_NOTICE)).toBeTruthy();
    expect(
      screen.queryByText('Per-Species Breeding & Management Guides'),
    ).toBeNull();
    expect(screen.queryByRole('button', { name: /^Species Guides \(/ })).toBeNull();
  });

  it('keeps the active, archived and retired doc in the module data', () => {
    const doc = KEEPER_HELP_DOCS.find((entry) => entry.id === 'active-archived-retired');
    expect(doc).toBeTruthy();
    if (!doc) throw new Error('the active, archived and retired doc is missing');

    expect(doc.title).toBe('Active, Archived, and Retired');
    expect(doc.markdown.startsWith(`# ${doc.title}\n`)).toBe(true);
    expect(doc.markdown).toContain('Archived is a storage box of notebooks.');
    expect(doc.markdown).toContain('Retired is a flag.');
    expect(doc.markdown).toContain('still fed and cared for, so it is still active');
    expect(doc.markdown).toContain('does not surface in the breeding dropdown for new breeding pairs');
    expect(doc.markdown).toContain('A show steer is active, retired (flag) and future terminal cull (flag).');
    expect(doc.markdown).toContain('Archived never competes with Retired as a status.');
  });

  it('keeps the backups, restore and Backup Copies doc in the module data', () => {
    const doc = KEEPER_HELP_DOCS.find(
      (entry) => entry.id === 'backups-restore-and-snapshots',
    );
    expect(doc).toBeTruthy();
    if (!doc) throw new Error('the backups, restore and snapshots doc is missing');

    expect(KEEPER_HELP_DOCS.map((entry) => entry.id)).toEqual([
      'active-archived-retired',
      'backups-restore-and-snapshots',
      'weights-and-weigh-ins',
      'breeding-and-kindling',
      'litters-and-kits',
      'tasks-and-master-task-list',
      'care-journal-entries',
    ]);
    expect(doc.title).toBe('Backups, Restore and Backup Copies');
    expect(doc.markdown.startsWith(`# ${doc.title}\n`)).toBe(true);
    expect(doc.markdown).toContain('A backup is a copy you keep.');
    expect(doc.markdown).toContain('the app never locks it');
    expect(doc.markdown).toContain('A Backup Copy is a real backup file the app makes automatically for stability.');
    expect(doc.markdown).toContain('A Backup Copy is a real backup file, but it is no substitute for a full backup export.');
    expect(doc.markdown).toContain('Do not rely on Backup Copies alone to get records back.');
    expect(doc.markdown).toContain('A backup is a copy, not a promise.');
    expect(doc.markdown).toContain(
      'A Backup Copy of your current workspace is saved first in Local Backups, under Section 01. Restore it from there.'
    );
    expect(doc.markdown).toContain('**Replace Workspace (.SQLITE)**');
    expect(doc.markdown).toContain('replaces everything on this device with the raw `.SQLITE` file. It cannot merge two herds.');
    expect(doc.markdown).not.toContain('Load .SQLITE File');
    expect(doc.markdown).toContain('Restore verification failed');
    expect(doc.markdown).toContain('Erase everything, permanently');
    expect(doc.markdown).toContain('"old.json" was written by an older version of the app');
    expect(doc.markdown).toContain('"not-a-backup.json" is not a backup file from this app.');
    expect(doc.markdown).toContain('"file.sqlite" is a SQLite database from another program, not a backup from this app.');
    expect(doc.markdown).toContain('"short.sqlite" is only 60 bytes, too small to be a complete SQLite backup.');
    expect(doc.markdown).toContain('"cut.sqlite" is cut short: its header names 4096 bytes and the file holds 100.');
    expect(doc.markdown).toContain('**Complete Backup (.ZIP)**');
    expect(doc.markdown).toContain('**Photos Folder Backup (.ZIP)**');
    expect(doc.markdown).toContain('Use Complete Backup (.ZIP) or Timestamped Full Backup (.JSON)');
    expect(doc.markdown).not.toContain('Complete Archive');
    expect(doc.markdown).not.toContain('Photos Folder Archive');
  });

  it('keeps the weights and weigh-ins doc in the module data', () => {
    const doc = KEEPER_HELP_DOCS.find((entry) => entry.id === 'weights-and-weigh-ins');
    expect(doc).toBeTruthy();
    if (!doc) throw new Error('the weights and weigh-ins doc is missing');

    expect(doc.title).toBe('Weights and Weigh-ins');
    expect(doc.markdown.startsWith(`# ${doc.title}\n`)).toBe(true);
    expect(doc.markdown).toContain('Every animal has one current weight.');
    expect(doc.markdown).toContain('Weigh-ins are saved on this device and work offline.');
    expect(doc.markdown).toContain('It does not add a journal entry.');
    expect(doc.markdown).toContain('With no weight, it reads `Unweighed`.');
    expect(doc.markdown).toContain('Default Weight Display Unit. A species can set its own unit.');
    expect(doc.markdown).toContain('Species Weight Unit Override');
    expect(doc.markdown).toContain('`Use main setting` follows the workspace unit.');
    expect(doc.markdown).toContain('`10.5` is 10 lb 5 oz, not 10.5 pounds.');
    expect(doc.markdown).toContain('Ounces must be 15 or less. Use 11.0.');
    expect(doc.markdown).toContain('`Weight Check logged.`');
    expect(doc.markdown).toContain(
      'Type a weight in pounds and ounces (for example 10.5 or 10#5 (10 lb 5 oz)). Nothing saved.'
    );
    expect(doc.markdown).toContain('Deleting a weight entry moves the current weight to the newest remaining weigh-in, or clears it when no weigh-in remains.');
    expect(doc.markdown).toContain('The chart uses journal entries only.');
    expect(doc.markdown).toContain('`Bench Weight Check`');
  });

  it('keeps the breeding and kindling doc in the module data with all its sections', () => {
    const doc = KEEPER_HELP_DOCS.find((entry) => entry.id === 'breeding-and-kindling');
    expect(doc).toBeTruthy();
    if (!doc) throw new Error('the breeding and kindling doc is missing');

    expect(doc.title).toBe('Breeding and Kindling');
    expect(doc.markdown.startsWith(`# ${doc.title}\n`)).toBe(true);
    expect(doc.markdown).toContain('## Start a breeding');
    expect(doc.markdown).toContain('## The due date');
    expect(doc.markdown).toContain('## Log the kindling');
    expect(doc.markdown).toContain('## After kindling');
    expect(doc.markdown).toContain('Open `Breeding Record` from the menu.');
    expect(doc.markdown).toContain('This guide uses Rabbit words: Buck, Doe, Kit and Kindling.');
    expect(doc.markdown).toContain('`Auto-cascade Master Task List tasks` is ticked.');
    expect(doc.markdown).toContain(
      'Press `Log Rabbit Breeding`. The app says `Logged Atlas × Briar and cascaded 6 tasks.`'
    );
    expect(doc.markdown).toContain('Rabbit uses 31 days.');
    expect(doc.markdown).toContain('The app says `Updated Atlas × Briar.`');
    expect(doc.markdown).toContain('`Kindling cannot come after today. Pick today or earlier.`');
    expect(doc.markdown).toContain('`Pick the actual kindling date before saving.`');
    expect(doc.markdown).toContain('`Due date cannot come before the bred date. Pick a later date.`');
    expect(doc.markdown).toContain(
      '`0 live and 0 stillborn means no kits at all. Is that what happened?`'
    );
    expect(doc.markdown).toContain('`Keep these kits in the herd as animals`');
    expect(doc.markdown).toContain(
      '`N kit records already in the herd — kept, nothing deleted.`'
    );
    expect(doc.markdown).toContain('`Add weaned kits to the herd`');
    expect(doc.markdown).toContain('`Breeding & linked tasks removed.`');
    expect(doc.markdown).toContain('It becomes `Junior` at 6 months for Rabbit');
  });

  it('keeps the litters and kits doc in the module data with all its sections', () => {
    const doc = KEEPER_HELP_DOCS.find((entry) => entry.id === 'litters-and-kits');
    expect(doc).toBeTruthy();
    if (!doc) throw new Error('the litters and kits doc is missing');

    expect(doc.title).toBe('Litters and Kits');
    expect(doc.markdown.startsWith(`# ${doc.title}\n`)).toBe(true);
    expect(doc.markdown).toContain('## Where a litter lives');
    expect(doc.markdown).toContain('## Find the kits');
    expect(doc.markdown).toContain('## Finish a kit record');
    expect(doc.markdown).toContain('## Weaning');
    expect(doc.markdown).toContain('A litter is not a separate record.');
    expect(doc.markdown).toContain('the app tells the two litters apart by the kindling date');
    expect(doc.markdown).toContain('The `Age` list opens on `Adults (n)`.');
    expect(doc.markdown).toContain('Pick `Kits (n)` to see the kits');
    expect(doc.markdown).toContain('`Auto-registered from Atlas × Briar litter.`');
    expect(doc.markdown).toContain('`Recorded Kits (<n>):`');
    expect(doc.markdown).toContain('It gets the kindling date as its `Birth Date`.');
    expect(doc.markdown).toContain('`Junior Age (Months, opt.)`');
    expect(doc.markdown).toContain('Became Junior automatically');
    expect(doc.markdown).toContain('`Delete Animal`');
    expect(doc.markdown).toContain('`Archive it (recommended)`');
    expect(doc.markdown).toContain('`Wean Kits`');
    expect(doc.markdown).toContain('`Record Weaning`');
    expect(doc.markdown).toContain(
      '`Enter 0 if no kits were weaned. Zero is saved as the answer.`'
    );
    expect(doc.markdown).toContain('`Saved N weaned for Briar.`');
    expect(doc.markdown).toContain('`Add weaned kits to the herd`');
    expect(doc.markdown).toContain('does not change a kit\'s `Herd Status`');
  });

  it('keeps the tasks and the master task list doc in the module data with all its sections', () => {
    const doc = KEEPER_HELP_DOCS.find((entry) => entry.id === 'tasks-and-master-task-list');
    expect(doc).toBeTruthy();
    if (!doc) throw new Error('the tasks and master task list doc is missing');

    expect(doc.title).toBe('Tasks and the Master Task List');
    expect(doc.markdown.startsWith(`# ${doc.title}\n`)).toBe(true);
    expect(doc.markdown).toContain('## Where tasks live');
    expect(doc.markdown).toContain('## Read the list');
    expect(doc.markdown).toContain('## Tick a task off');
    expect(doc.markdown).toContain('## Add, delete or clear tasks');
    expect(doc.markdown).toContain('## Print for the barn');
    expect(doc.markdown).toContain('The `Open Tasks` tile at the top of the hub opens `Tasks — Rabbit`.');
    expect(doc.markdown).toContain('This guide uses Rabbit words: Buck, Doe, Kit and Kindling.');
    expect(doc.markdown).toContain('`Tasks — Rabbit` opens on `Open`.');
    expect(doc.markdown).toContain('No tasks yet — press Add Task above to add one.');
    expect(doc.markdown).toContain(
      'No tasks are ticked off yet. Add a task above, tick it off when it is done, and it will show here.'
    );
    expect(doc.markdown).toContain('press the circle beside a task.');
    expect(doc.markdown).toContain('`Done: <title>.`');
    expect(doc.markdown).toContain(
      'Could not mark "<title>" done; it was not saved, so try again.'
    );
    expect(doc.markdown).toContain('`Record Weaning`');
    expect(doc.markdown).toContain('`Save Task`');
    expect(doc.markdown).toContain('`Task <title> saved.`');
    expect(doc.markdown).toContain('`Next due <date>.`');
    expect(doc.markdown).toContain('`Delete “<title>”? This cannot be undone.`');
    expect(doc.markdown).toContain(
      '`Clear N overdue (outdated) task(s)? It/They will be deleted.`'
    );
    expect(doc.markdown).toContain('`Cleared N outdated tasks.`');
    expect(doc.markdown).toContain('`Breeding Tick Sheet`');
    expect(doc.markdown).toContain('`Rabbit Breeding Tick Sheet`');
    expect(doc.markdown).toContain('`Print list`');
  });

  it('keeps the care journal entries doc in the module data with all its sections', () => {
    const doc = KEEPER_HELP_DOCS.find((entry) => entry.id === 'care-journal-entries');
    expect(doc).toBeTruthy();
    if (!doc) throw new Error('the care journal entries doc is missing');

    expect(doc.title).toBe('Care Journal Entries');
    expect(doc.markdown.startsWith(`# ${doc.title}\n`)).toBe(true);
    expect(doc.markdown).toContain('## Where care entries live');
    expect(doc.markdown).toContain('## Log a care entry');
    expect(doc.markdown).toContain('## Pick the entry type');
    expect(doc.markdown).toContain('## Medication withdrawal');
    expect(doc.markdown).toContain('## Read the journal');
    expect(doc.markdown).toContain('## Delete an entry');
    expect(doc.markdown).toContain('## Words that differ');
    expect(doc.markdown).toContain('This guide uses Rabbit words: Buck, Doe, Kit and Kindling.');
    expect(doc.markdown).toContain('Weights & Care Journal (<n> entries)');
    expect(doc.markdown).toContain('No care or weight entries yet. Use Log Weight / Care above to add the first entry.');
    expect(doc.markdown).toContain('`Health / Vet logged.`');
    expect(doc.markdown).toContain('`Not saved. Open the warning`');
    expect(doc.markdown).toContain('`Show / Leg` is left out while the shows module is off.');
    expect(doc.markdown).toContain('`BCS (1–9 scale)`');
    expect(doc.markdown).toContain('`Scan or palpation result`');
    expect(doc.markdown).toContain('`Withdrawal clears: <date>`');
    expect(doc.markdown).toContain('`Active Medication Withdrawal · <n> days remaining · Clears <date>`');
    expect(doc.markdown).toContain('The animal is clear on the clear date itself.');
    expect(doc.markdown).toContain('`Showing 30 of N care logs`');
    expect(doc.markdown).toContain('`Delete this <type> entry from <date>? This cannot be undone.`');
    expect(doc.markdown).toContain('but its saved row says `Scan: <result>`.');
    expect(doc.markdown).toContain('The save itself has no date check.');
  });

  it('pins the care save examples to the shared save-notice helper in both states', () => {
    const weights = KEEPER_HELP_DOCS.find(
      (entry) => entry.id === 'weights-and-weigh-ins',
    );
    const care = KEEPER_HELP_DOCS.find(
      (entry) => entry.id === 'care-journal-entries',
    );
    expect(weights).toBeTruthy();
    expect(care).toBeTruthy();
    if (!weights || !care) throw new Error('the care help docs are missing');

    const notices = (message: string) => {
      setManualOfflineMode(false);
      const online = localSaveNotice(message);
      setManualOfflineMode(true);
      try {
        return { online, offline: localSaveNotice(message) };
      } finally {
        setManualOfflineMode(false);
      }
    };

    const weightCheck = notices('Weight Check logged.');
    expect(weights.markdown).toContain(`\`${weightCheck.online}\``);
    expect(weights.markdown).toContain(`\`${weightCheck.offline}\``);

    const careLog = notices('<type> logged.');
    expect(care.markdown).toContain(`\`${careLog.online}\``);
    expect(care.markdown).toContain(`\`${careLog.offline}\``);

    const healthVet = notices('Health / Vet logged.');
    expect(care.markdown).toContain(`\`${healthVet.online}\``);
    expect(care.markdown).toContain(`\`${healthVet.offline}\``);
  });

  it('closes from the close button', () => {
    const { onClose } = renderModal();

    fireEvent.click(
      screen.getByLabelText('Close documentation and species guides'),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes when the backdrop is clicked, but not when the panel is', () => {
    const { container, onClose } = renderModal();

    fireEvent.click(screen.getByText(DOCS_SECTION_NOTICE));
    expect(onClose).not.toHaveBeenCalled();

    const backdrop = container.firstElementChild;
    if (!backdrop) throw new Error('the modal rendered no backdrop');
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
