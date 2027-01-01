# `src/domain/exporters/` — Export Formats

The mirror of `../importers/`: every way records leave the app as a file someone else can open — CSV
spreadsheets, printable binders, report JSON, `.ics` calendars and future external platform schemas.
Pure TypeScript, no DOM and no storage.

## Modules

| File | Owns |
| --- | --- |
| `exporterTypes.ts` | The rules every export format has to follow. |
| `registry.ts` | The list of available export formats, so a new one can be added without changing the screens; re-exports the concern modules under `registry/`. |
| `registry/builtinExporters.ts` | Thin entry for the built-in export formats and the planned external schema targets; builds the descriptors through `builtinExporterBodies.ts`. |
| `registry/builtinExporterBodies.ts` | The built-in exporter descriptor metadata and payload bodies, split from `builtinExporters.ts`. |
| `registry/builtinExporterBodiesDocuments.ts` | Document export bodies for the built-in exporter registry. |
| `registry/builtinExporterBodiesExternalSchemas.ts` | External schema export bodies for the built-in exporter registry. |
| `registry/catalog.ts` | Builds the exporter catalog, describes each plugin and loads or runs an external exporter by id; moved out of `registry.ts`. |
| `registry/shared.ts` | Small shared helpers and the plugin descriptor type for the exporter registry; moved out of `registry.ts`. |
| `exporterLabels.ts` | The words on an exporter card, and the rule that keeps them true: a heading names no format (the badge shows it), and the button names the file's one extension. |

## Rules

- **Registry, not screens.** A new format registers in `registry.ts`; `src/components` reads the list
  and never hard-codes a format name.
- **Escaping belongs to the codec.** CSV cells are escaped by `@engine/codecs/csvCells`, HTML by
  `src/domain/inputSanitization.ts` — an exporter never writes its own escaping.
- **Descriptions are data.** A format's label, extension and MIME type live in its registry entry, so
  the UI, the importer and the tests agree on one definition.

## Verification

`npm run verify:layers` (no upward or storage imports) and `npm run verify:readmes` (this file names
every module). Export round-trips are covered by the suites under `src/domain/__tests__/`.
