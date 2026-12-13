/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * T2 of the round-trip order: a backup restore must keep the whole animal name the file holds.
 *
 * The app stores whatever name the editor is given and the spreadsheet reader keeps a name cell
 * whole, so the restore was the only door that cut one. A name longer than the restore's limit came
 * back shorter with no sentence, which is data loss a keeper cannot see.
 */

import { describe, expect, it } from 'vitest';
import { buildCompleteBackupZipArchive, parseBackupArchiveInput } from '../backupArchive';
import { makeAnimal, makeEmptySnapshot, makeSettings } from './testFixtures';

/** 193 plain characters plus the trailing emoji a keeper typed: 195 in the app's own count. */
const LONG_NAME = `${'Copper Creek Ruby Rose '.repeat(10).slice(0, 193)}🌿`;

function backupOf(name: string): Uint8Array {
  const snapshot = makeEmptySnapshot({
    animals: [makeAnimal('ani-long', { name, tattoo: 'C-9' })],
  });
  return buildCompleteBackupZipArchive(snapshot).bytes;
}

describe('a restore keeps a long animal name', () => {
  it('returns the same 195-character name, trailing emoji included', () => {
    expect(LONG_NAME.length).toBe(195);

    const parsed = parseBackupArchiveInput(
      backupOf(LONG_NAME),
      'import-audit-long-name-backup.zip',
      makeSettings()
    );
    expect(parsed.kind).toBe('full_snapshot');
    if (parsed.kind !== 'full_snapshot') return;

    expect(parsed.snapshot.animals).toHaveLength(1);
    expect(parsed.snapshot.animals[0].name).toBe(LONG_NAME);
  });

  it('says nothing about the name, because nothing was shortened', () => {
    const parsed = parseBackupArchiveInput(
      backupOf(LONG_NAME),
      'import-audit-long-name-backup.zip',
      makeSettings()
    );
    if (parsed.kind !== 'full_snapshot') throw new Error('expected a full snapshot');

    expect(parsed.readWarnings).toEqual([]);
  });
});
