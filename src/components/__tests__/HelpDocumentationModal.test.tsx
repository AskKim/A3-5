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
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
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

  it('keeps the backups, restore and snapshots doc in the module data', () => {
    const doc = KEEPER_HELP_DOCS.find(
      (entry) => entry.id === 'backups-restore-and-snapshots',
    );
    expect(doc).toBeTruthy();
    if (!doc) throw new Error('the backups, restore and snapshots doc is missing');

    expect(KEEPER_HELP_DOCS.map((entry) => entry.id)).toEqual([
      'active-archived-retired',
      'backups-restore-and-snapshots',
    ]);
    expect(doc.title).toBe('Backups, Restore and Snapshots');
    expect(doc.markdown.startsWith(`# ${doc.title}\n`)).toBe(true);
    expect(doc.markdown).toContain('A backup is a copy you keep.');
    expect(doc.markdown).toContain('the app never locks it');
    expect(doc.markdown).toContain('Keepers do not manage it.');
    expect(doc.markdown).toContain('A snapshot is no substitute for a backup.');
    expect(doc.markdown).toContain('Do not rely on snapshots to get records back.');
    expect(doc.markdown).toContain('A backup is a copy, not a promise.');
    expect(doc.markdown).toContain('A safety backup of your current workspace is saved first.');
    expect(doc.markdown).toContain('Restore verification failed');
    expect(doc.markdown).toContain('Erase everything, permanently');
    expect(doc.markdown).toContain('"old.json" was written by an older version of the app');
    expect(doc.markdown).toContain('"not-a-backup.json" is not a backup file from this app.');
    expect(doc.markdown).toContain('"file.sqlite" is a SQLite database from another program, not a backup from this app.');
    expect(doc.markdown).toContain('"short.sqlite" is only 60 bytes, too small to be a complete SQLite backup.');
    expect(doc.markdown).toContain('"cut.sqlite" is cut short: its header names 4096 bytes and the file holds 100.');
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
