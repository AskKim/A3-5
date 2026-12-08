/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Evans reader's subject extraction, against realistic chart pages: the page `<title>` must
 * never be stitched onto the `Name:` line, and a subject cell must not shadow the header block.
 */

import { describe, expect, it } from 'vitest';
import { EvansPedigreeImporter } from '../importers/evansPedigreeImporter';
import { makeEmptySnapshot } from './testFixtures';

function encodeUtf8(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

/** A 4-generation ARBA chart as Evans Software writes it: header block, then the rowspan table. */
const EVANS_CHART = `<!DOCTYPE html PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN">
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

/** The same chart with the tree table omitted — the header block is then the only name source. */
const EVANS_CHART_HEADER_ONLY = EVANS_CHART.replace(/<table[\s\S]*?<\/table>/i, '');

function parse(html: string, fileName: string) {
  return EvansPedigreeImporter.parse(
    [{ fileName, bytes: encodeUtf8(html) }],
    makeEmptySnapshot(),
    { fallbackSpeciesName: 'Rabbit' }
  );
}

describe('Evans reader subject name', () => {
  it('takes the subject name from the chart, not by gluing the page title to the Name: line', () => {
    const preview = parse(EVANS_CHART, 'copper-evans-pedigree.htm');

    const subject = preview.animals.find((animal) => animal.tattoo === 'CP-1');
    expect(subject).toBeDefined();
    expect(subject?.name).toBe('Copper');
    expect(preview.animals.every((animal) => !/pedigree\s*-/i.test(animal.name))).toBe(true);
  });

  it('reads the header-only chart the same way', () => {
    const preview = parse(EVANS_CHART_HEADER_ONLY, 'copper-header.htm');

    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0]?.name).toBe('Copper');
    expect(preview.animals[0]?.tattoo).toBe('CP-1');
    expect(preview.animals[0]?.sex).toBe('Female');
  });

  it("fills the subject cell's blank fields from the header block", () => {
    // Evans writes the DOB, breed and sex on the header lines above the tree and leaves them out of
    // the cell often enough that the cell alone must not be treated as the whole record.
    const preview = parse(
      EVANS_CHART.replace('<td rowspan="4" valign="top">Name: Copper<br>Ear Tag: CP-1<br>Sex: Doe<br>DOB: 03/15/2024</td>', '<td rowspan="4" valign="top">Name: Copper<br>Ear Tag: CP-1</td>'),
      'copper-header-dob.htm'
    );

    const subject = preview.animals.find((animal) => animal.tattoo === 'CP-1');
    expect(subject).toBeDefined();
    expect(subject?.name).toBe('Copper');
    expect(subject?.birthDateIso).toBe('2024-03-15');
    expect(subject?.breed).toBe('New Zealand');
    expect(subject?.variety).toBe('Broken Red');
    expect(subject?.sex).toBe('Female');
  });

  it('still falls back to the title name when the chart names no subject', () => {
    const preview = parse(
      '<html><head><title>Pedigree - Copper (CP-1)</title></head><body>' +
        '<div>Tattoo: CP-1</div></body></html>',
      'copper-title-only.htm'
    );

    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0]?.name).toBe('Copper');
  });
});
