/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The walk's one dead end, pinned to the walk's own file — a keeper opens the
 * import page, picks the Evans importer, chooses the chart, and gets the chart's animals.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * D1 of `docs/agent/FIRST_TEN_MINUTES_WALK.md`: this build hid `evans-importer`, so the import page
 * offered no Evans importer while its rows still pointed at one, and an Evans `.HTM` chart could not
 * come in at all. The test reads `docs/fixtures/import-samples/evans-copper-cp-1.htm` — the walk's
 * own file, not a copy — through the reader the import page's platform list resolves, and asserts the
 * animals and parent links it produces. If the module is switched off again, the first two
 * assertions fail, which is the gate: a keeper must be able to bring an Evans chart in.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isAppRouteEnabled, MODULE_STATUS } from '../ModuleHider';
import { getPlatformImporterById, PLATFORM_IMPORTERS } from '../../domain/importers/registry';
import { UniversalPedigreeImporter } from '../../domain/importers/csvPedigreeImporter';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';

const FIXTURE_FILE = 'docs/fixtures/import-samples/evans-copper-cp-1.htm';
const fixtureText = fs.readFileSync(path.join(process.cwd(), FIXTURE_FILE), 'utf8');

describe('a keeper brings the walk Evans chart in (D1)', () => {
  it('offers the Evans reader in this build and imports the fixture as the chart’s seven animals', () => {
    // 1. The keeper build ships the module, and the page's list therefore offers the importer.
    expect(MODULE_STATUS['evans-importer']).toBe('active');
    expect(isAppRouteEnabled('evans-importer')).toBe(true);
    expect(PLATFORM_IMPORTERS.map((entry) => entry.id)).toContain('evans-pedigree');

    // 2. The offered entry is the Evans reader, and its picker lists the chart's own extension.
    const reader = getPlatformImporterById('evans-pedigree');
    expect(reader.acceptedExtensions).toContain('.htm');

    // 3. The chart goes in unchanged and comes out as the animals and Sire/Dam links it draws.
    const preview = reader.parse(
      [{ fileName: 'evans-copper-cp-1.htm', bytes: new TextEncoder().encode(fixtureText) }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals.map((animal) => animal.name).sort()).toEqual([
      'Copper',
      'Maternal Granddam',
      'Maternal Grandsire',
      'Oak King',
      'Senior Dam',
      'Senior Sire',
      'Valley Queen',
    ]);
    expect(preview.parentLinksResolved).toBe(6);
    const copper = preview.animals.find((animal) => animal.tattoo === 'CP-1');
    expect(copper?.name).toBe('Copper');
    expect(preview.animals.find((animal) => animal.id === copper?.sireId)?.name).toBe('Oak King');
    expect(preview.animals.find((animal) => animal.id === copper?.damId)?.name).toBe('Valley Queen');
    expect(preview.warnings).toEqual([]);
  });

  it('never sends a keeper to an Evans importer from the spreadsheet reader’s own words', () => {
    // The sentence the walk met — "Evans .HTM pedigree charts belong in the Evans importer" — is gone
    // from the spreadsheet reader, so no build can point at an Evans importer it does not have.
    expect(UniversalPedigreeImporter.instructions).not.toMatch(/Evans importer/i);
  });
});
