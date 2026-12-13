/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: T6. One Evans chart names its subject only on the header lines above the
 * pedigree table; its subject cell holds `Ear Tag: CP-1` and no `Name:` line. The reader stored that
 * whole heading-and-value string as the animal's name — an animal called "Ear Tag: CP-1" in the herd.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * A cell that copies a column heading with its value names nothing. The name comes from the file's
 * own `Name:` line when it has one; a tag found that way stays the tag, and the animal is named after
 * it the way the spreadsheet reader names a row with no name — with nothing said, because nothing
 * was lost. Run with `npx vitest run src/domain/__tests__/evansFieldLabelNotName.test.ts`.
 */

import { describe, expect, it } from 'vitest';
import { EvansPedigreeImporter } from '../importers/evansPedigreeImporter';
import { parseAncestorTextLines } from '../importers/pedigreeImportEngine';
import { makeEmptySnapshot } from './testFixtures';

/** The 7-animal chart, with the subject cell's `Name: Copper` line missing. */
const CHART_WITH_NAMED_HEADER = `<!DOCTYPE html>
<html>
<head><title>Pedigree - Copper (CP-1)</title></head>
<body>
<div align="center"><b>Evans Software Pedigree</b></div>
<div>Name: Copper</div>
<div>Ear Tag: CP-1</div>
<div>Sex: Doe</div>
<div>DOB: 03/15/2024</div>
<table border="1">
<tr>
<td rowspan="4" valign="top">Ear Tag: CP-1<br>Sex: Doe<br>DOB: 03/15/2024</td>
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

/** The same chart with no name anywhere: the tag is the only thing that names the subject. */
const CHART_WITH_NO_NAME = CHART_WITH_NAMED_HEADER.replace(/<title>[^<]*<\/title>/, '').replace(
  '<div align="center"><b>Evans Software Pedigree</b></div>\n',
  ''
).replace('<div>Name: Copper</div>\n', '');

function parse(html: string, fileName: string) {
  return EvansPedigreeImporter.parse(
    [{ fileName, bytes: new TextEncoder().encode(html) }],
    makeEmptySnapshot(),
    { fallbackSpeciesName: 'Rabbit' }
  );
}

const looksLikeAHeading = (name: string) => /^[a-z][a-z ]{0,20}\s*:/i.test(name);

describe('Evans reader: a field heading is not a name', () => {
  it('never stores a heading-and-value cell as an animal name', () => {
    const preview = parse(CHART_WITH_NAMED_HEADER, 'import-audit-evans-no-name.htm');

    expect(preview.animals).toHaveLength(7);
    expect(preview.animals.map((animal) => animal.name).filter(looksLikeAHeading)).toEqual([]);
  });

  it("takes the name from the file's own Name line and keeps the tag", () => {
    const preview = parse(CHART_WITH_NAMED_HEADER, 'import-audit-evans-no-name.htm');
    const subject = preview.animals.find((animal) => animal.tattoo === 'CP-1');

    expect(subject?.name).toBe('Copper');
    expect(subject?.tattoo).toBe('CP-1');
    expect(preview.warnings).toEqual([]);
  });

  it('names the animal after its tag when the file names it nowhere, and says nothing', () => {
    const preview = parse(CHART_WITH_NO_NAME, 'import-audit-evans-tag-only.htm');
    const subject = preview.animals.find((animal) => animal.tattoo === 'CP-1');

    expect(subject?.name).toBe('CP-1');
    expect(subject?.tattoo).toBe('CP-1');
    expect(preview.warnings).toEqual([]);
  });

  it('reads a subject cell of headings alone as a tag, not as a name', () => {
    const meta = parseAncestorTextLines(['Ear Tag: CP-1', 'Sex: Doe'], 'Female');

    expect(meta.name).toBe('CP-1');
    expect(meta.tattoo).toBe('CP-1');
    expect(meta.sex).toBe('Female');
  });
});
