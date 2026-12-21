# `src/domain/importers/evans/` — Evans XML reader

`EVANS-READER-1`: a pure, DOM-free reader for Evans's XML export and its registered Import/Export
entry. The `.XPEDX` format and the retired `.HTM` chart reader are not read by this folder.

| File | Owns |
| --- | --- |
| `evansXml.ts` | The small strict XML tree reader: elements, text, CDATA, comments, entities and line-numbered malformed-file errors. |
| `evansReader.ts` | The Evans schema: header values, Animals fields, parent-key resolution against `CID`, section counts, plain problems, sparse parsed animals and the mapping into the app's CSV import fields. |
| `evansImporter.ts` | The Import/Export platform entry (`evans-xml`): file types, plain summary and instructions, behind the hidden `evans` module. |
| `evansPreview.ts` | Builds the shared import preview from the parsed animals: mapped records, reader problems as plain warnings, the diagnostic row, the species, and the `SireKey`/`DamKey` links to herd ids. |
| `evansWriter.ts` | Writes the same `ExportedData` shape for one species: a record per animal with only its filled fields, herd ids as `CID` and `SireKey`/`DamKey`, the other eight sections empty. Behind the hidden `evans` module too. |

`src/domain/__tests__/evansReader.test.ts` drives the reader modules with invented fixtures;
`src/domain/__tests__/evansWriter.test.ts` exports an invented family and re-imports it into an
empty workspace. The Evans demo
export sent by support is a format reference only and is never committed.
