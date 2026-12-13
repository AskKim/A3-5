/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The pack is one download with three named files, and the README must name the columns of both
 * spreadsheets, because it is what a stranger reads when the app is gone.
 */

import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { buildHandoverPackFiles, buildHandoverPackZip, HANDOVER_README } from '../handoverPack';
import type { WorkspaceSnapshot } from '../models';

const snapshot = {
  animals: [
    { id: 'a1', name: 'Doe', species: 'Rabbit', sex: 'Female', tattoo: 'R1' },
    { id: 'a2', name: 'Buck', species: 'Rabbit', sex: 'Male', tattoo: 'R2' },
  ],
  breedings: [
    {
      id: 'b1',
      species: 'Rabbit',
      damId: 'a1',
      sireId: 'a2',
      damName: 'Doe',
      sireName: 'Buck',
      bredDateIso: '2026-01-01',
      status: 'Born',
      liveCount: 3,
      stillbornCount: 0,
    },
  ],
  speciesProfiles: [{ name: 'Rabbit' }],
  settings: { workspaceName: 'Test Barn' },
} as unknown as WorkspaceSnapshot;

describe('handover pack', () => {
  it('holds the herd CSV, the kindling CSV and a README in one zip', () => {
    const { bytes, animalCount, litterCount } = buildHandoverPackZip(snapshot);
    const entries = unzipSync(bytes);

    expect(Object.keys(entries).sort()).toEqual(['README.txt', 'herd.csv', 'kindling.csv']);
    expect(strFromU8(entries['herd.csv'])).toContain('Species');
    expect(strFromU8(entries['kindling.csv'])).toContain('Bred_Date');
    expect(animalCount).toBe(2);
    expect(litterCount).toBe(1);
  });

  it('names each file and its columns in the README', () => {
    const files = buildHandoverPackFiles(snapshot);

    expect(files['README.txt']).toBe(HANDOVER_README);
    expect(HANDOVER_README).toContain('herd.csv');
    expect(HANDOVER_README).toContain('kindling.csv');
    expect(HANDOVER_README).toContain('Live_Born');
    expect(HANDOVER_README).toContain('A spreadsheet is not a backup');
  });
});
