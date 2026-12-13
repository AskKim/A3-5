/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * T3 of the round-trip order: a chart whose table opens and never closes must not arrive as a
 * subject-only pedigree in silence. The keeper's file is cut short mid-table, so the reader sees no
 * complete table and imports the header block alone — one animal, no sire, no dam, no sentence.
 */

import { describe, expect, it } from 'vitest';
import { EvansPedigreeImporter } from '../importers/evansPedigreeImporter';
import { makeEmptySnapshot } from './testFixtures';

/** A 7-animal ARBA chart: the subject, its sire and dam, and four grandparents. */
const SEVEN_ANIMAL_CHART = `<!DOCTYPE html PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN">
<html>
<head>
<meta http-equiv="Content-Type" content="text/html; charset=windows-1252">
<title>Pedigree - Copper (CP-1)</title>
</head>
<body bgcolor="#FFFFFF">
<div align="center"><b>Evans Software Pedigree</b></div>
<div>Name: Copper</div>
<div>Ear Tag: CP-1</div>
<div>Breed &amp; Variety: New Zealand, Broken Red</div>
<div>Sex: Doe</div>
<div>DOB: 03/15/2024</div>
<table border="1" cellspacing="0" cellpadding="2">
<tr>
<td rowspan="4" valign="top">Name: Copper<br>Ear Tag: CP-1<br>Sex: Doe<br>DOB: 03/15/2024</td>
<td rowspan="2" valign="top">Name: Oak King<br>Ear Tag: OK-01</td>
<td valign="top">Name: Senior Sire<br>Ear Tag: SS-01</td>
</tr>
<tr><td valign="top">Name: Senior Dam<br>Ear Tag: SD-01</td></tr>
<tr>
<td rowspan="2" valign="top">Name: Valley Queen<br>Ear Tag: VQ-02</td>
<td valign="top">Name: Maternal Grandsire<br>Ear Tag: MS-01</td>
</tr>
<tr><td valign="top">Name: Maternal Granddam<br>Ear Tag: MD-01</td></tr>
</table>
</body>
</html>`;

/** The same file after a download stopped early: 60% of its bytes, so the table never closes. */
const TRUNCATED_CHART = SEVEN_ANIMAL_CHART.slice(0, Math.floor(SEVEN_ANIMAL_CHART.length * 0.6));

function parse(html: string, fileName: string) {
  return EvansPedigreeImporter.parse(
    [{ fileName, bytes: new TextEncoder().encode(html) }],
    makeEmptySnapshot(),
    { fallbackSpeciesName: 'Rabbit' }
  );
}

describe('a truncated Evans chart', () => {
  it('really is cut inside the pedigree table', () => {
    expect(TRUNCATED_CHART).toContain('<table');
    expect(TRUNCATED_CHART).not.toContain('</table>');
  });

  it('still imports the subject, and says the ancestors were not read', () => {
    const preview = parse(TRUNCATED_CHART, 'import-audit-truncated-chart.htm');

    expect(preview.animals).toHaveLength(1);
    const said = preview.warnings.join(' ');
    expect(said).toContain('import-audit-truncated-chart.htm');
    expect(said).toMatch(/cut short/i);
    expect(said).toMatch(/sire and dam/i);
  });
});
