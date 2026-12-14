/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Kim ruled on 2026-12-14 that the V3 build must not offer an import we cannot
 * prove, because no real Evans export has been run through the reader yet. So the keeper build hides
 * the Evans importer, and this test holds that word in place. The reader and its sample stay in the
 * tree, so the import can return after V3 — and this test still reads the sample through it, so the
 * code that comes back is the code that was proven to parse.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `docs/agent/team/STATE_OF_PLAY.md` carries the gate and the needs list. D1 of
 * `docs/agent/FIRST_TEN_MINUTES_WALK.md` (a keeper with an Evans chart finds no importer in the
 * build) is true again on purpose: the old version of this test required the module to be `active`,
 * which is the scope Kim changed. The gate now runs the other way: if the module is switched on
 * before a real export proves it, the first two assertions fail. The fixture
 * `docs/fixtures/import-samples/evans-copper-cp-1.htm` is invented here, by hand, and is not an export
 * from Evans Software or any other real software (see the folder's `README.md`), so it proves the
 * parser and never the import claim.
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

describe('the keeper build offers no Evans import it cannot prove (D1, Kim 2026-12-14)', () => {
  it('hides the Evans module, keeps the reader registered, and still parses the invented sample as seven animals', () => {
    // 1. The keeper build hides the module: no real Evans export has proved the import yet.
    expect(MODULE_STATUS['evans-importer']).toBe('hidden');
    expect(isAppRouteEnabled('evans-importer')).toBe(false);
    // 2. The reader stays in the tree and in the registry, so the import returns after V3.
    expect(PLATFORM_IMPORTERS.map((entry) => entry.id)).toContain('evans-pedigree');

    // 3. The reader that comes back is the one proven here, and it lists the chart's own extension.
    const reader = getPlatformImporterById('evans-pedigree');
    expect(reader.acceptedExtensions).toContain('.htm');

    // 4. The chart parses unchanged and comes out as the animals and Sire/Dam links it draws.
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
