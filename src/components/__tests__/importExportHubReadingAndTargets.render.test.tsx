// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Import / Export hub reading size and hit area: keeper sentences are 16 px, the main actions keep
 * a 44 px minimum at every width, and the small chips, eyebrows and mono badges stay small on
 * purpose (IMPORT-HUB-WALK-1 findings 6 and 7).
 */
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderHub } from './support/hubFixture';

const assertTarget44 = (el: HTMLElement | null) => {
  expect(el).toBeTruthy();
  const cls = el?.className ?? '';
  expect(cls).toContain('min-h-[44px]');
  expect(cls).not.toMatch(/min-h-\[(?:[0-9]|[1-3][0-9]|4[0-3])px\]/);
};

describe('Import / Export hub reading size', () => {
  it('sets body and helper sentences at 16 px', () => {
    renderHub({ section: 'all' });
    const intro = screen.getByText(/Collaborate across multiple devices with zero-cloud sync/);
    expect(intro.className).toContain('text-base');
    const tidyHelp = screen.getByText(/Tidy removes finished chores older than 12 months/);
    expect(tidyHelp.className).toContain('text-base');
    const sqliteLine = screen.getByText(
      'This replaces everything on this device. It cannot merge two herds.'
    );
    expect(sqliteLine.className).toContain('text-base');
    const exportersIntro = screen.getByText(/Generate the open formats below/);
    expect(exportersIntro.className).toContain('text-base');
    const dateWindowHelp = screen.getByText(
      'No date range is set. Every row in the spreadsheet comes into the review.'
    );
    expect(dateWindowHelp.className).toContain('text-base');
  });

  it('keeps chips, section eyebrows and mono format badges small', () => {
    renderHub({ section: 'all' });
    const eyebrow = screen.getByText('Section 01 · Redundant Disaster Protection');
    expect(eyebrow.className).toContain('text-[11px]');
    expect(eyebrow.className).not.toContain('text-base');
    const pill = screen.getByText('Not needed for most keepers');
    expect(pill.className).toContain('text-[10px]');
    expect(pill.className).not.toContain('text-base');
    const formatBadge = screen
      .getAllByText('.CSV')
      .find((el) => el.className.includes('font-mono') && el.className.includes('rounded'));
    expect(formatBadge?.className).toContain('text-[11px]');
    expect(formatBadge?.className).not.toContain('text-base');
  });
});

describe('Import / Export hub main action hit areas', () => {
  it('gives the backup, import, tidy and vault actions a 44 px floor on every width', () => {
    renderHub({ section: 'all' });
    for (const name of [
      /Merge \(\.JSON \/ \.ZIP\)/,
      /Restore \/ Replace \(\.JSON \/ \.ZIP\)/,
      /Import Herd \(\.CSV\)/,
      /Review a Calendar \(\.ICS\) File/,
      /^Tidy$/,
      /^Offloaded animals/,
      /Save Local Backup Now/,
      /Open Backup Copy from Device/,
      /Connect Backup Folder/,
    ]) {
      assertTarget44(screen.getByRole('button', { name }));
    }
    for (const role of ['button'] as const) {
      for (const el of screen.getAllByRole(role, { name: /^Export Rabbit / })) {
        assertTarget44(el);
      }
    }
  });

  it('gives the hub selectors a 44 px floor at desktop width too', () => {
    renderHub({ section: 'all' });
    assertTarget44(screen.getByLabelText('File type'));
    assertTarget44(screen.getByLabelText('Date window'));
    assertTarget44(screen.getByLabelText('Export Species Scope'));
    assertTarget44(screen.getByLabelText(/Pedigree Depth/));
  });
});
