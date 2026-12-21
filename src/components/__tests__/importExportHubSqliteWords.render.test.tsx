// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Import / Export hub SQLITE door: the label must say the action replaces the workspace, and the
 * line under the button must say what it does to records already on this device. The help entry
 * uses the same name and the same two facts. Old label words must be gone from the panel.
 */
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderHub } from './support/hubFixture';
import { KEEPER_HELP_DOCS } from '../HelpDocumentationModal';

const NEW_LABEL = 'Replace Workspace (.SQLITE)';
const NEW_LINE = 'This replaces everything on this device. It cannot merge two herds.';

describe('Import / Export hub — SQLITE door words', () => {
  it('labels the SQLITE door as replace, puts the line under it and drops the old label', () => {
    const { container } = renderHub({ section: 'imports' });

    const sqliteButton = screen.getByRole('button', { name: NEW_LABEL });
    expect(sqliteButton).toBeTruthy();

    const line = screen.getByText(NEW_LINE);
    expect(line.textContent).toBe(NEW_LINE);
    expect(line.className).toContain('text-[11px]');
    expect(sqliteButton.nextElementSibling).toBe(line);

    expect(container.textContent).not.toContain('Load .SQLITE File');
    expect(container.textContent).not.toContain('asks for a safety copy');
  });

  it('uses the same name and the same two facts in the help entry', () => {
    const doc = KEEPER_HELP_DOCS.find((entry) => entry.id === 'backups-restore-and-snapshots');
    expect(doc).toBeTruthy();
    if (!doc) throw new Error('the backups, restore and snapshots doc is missing');

    expect(doc.markdown).toContain(`**${NEW_LABEL}**`);
    expect(doc.markdown).toContain('replaces everything on this device');
    expect(doc.markdown).toContain('It cannot merge two herds.');
    expect(doc.markdown).not.toContain('Load .SQLITE File');
  });
});
