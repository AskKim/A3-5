# `src/app/` — Composition Root (`@app/*`)

The only layer allowed to import every other layer. It binds the content-agnostic engine, the reusable
feature modules and the livestock domain into one runnable app: adapters, configuration, ports and the
React bridge context. It owns wiring, not rules — biology stays in `@domain/*`, generic codecs in
`@features/*` and `@engine/*`.

## Catalog

| File | Owns |
| --- | --- |
| `appConfig.interface.ts` | Re-exports the sterilized `IAppConfiguration` contract and `isModuleEnabled` from `@engine/primitives/appConfig` (app metadata + module registrations), keeps `AppRuntimeServices`, and adds this app's `IPedigreeAppConfiguration` domain fields. |
| `ModuleHider.ts` | The Module Hider: every framework module (csv-importer, csv-exporter, backup-vault, document-export, ics-calendar, ocr-parser, p2p-sync, cloud-sync, importExport, admin, prompts, suggestions) and content screen, all `status: 'active'` unless hidden here; `isAppRouteEnabled` gates routes, navigation, shortcuts and `?route=` deep links, and the import/export hub and Settings read it per capability so a hidden framework module loses its panels and buttons too, `MODULE_OWNERS` makes the prompts and suggestions screens follow `admin`, and `MODULE_HIDER_BEHAVIOUR` states what hiding does and does not do. |
| `index.ts` | The `@app` entry surface, re-exporting the config, wiring, print/calendar adapters and the bridge context. |
| `pedigreeAppConfig.ts` | Thin compatibility facade: re-exports `PEDIGREE_APP_CONFIG`, `APP_MODULES` and `isAppRouteEnabled` from `appConfig.ts` for pre-registry importers. |
| `pedigreeAppWiring.ts` | The composition root itself: builds the storage adapter, the platform bridge and the feature modules, and hands them to the store. |
| `pedigreeCalendarClient.ts` | Binds the `ics-calendar` feature to pedigree terms — breeding, kindling and weaning dates, species names. |
| `pedigreePdfActions.ts` | Binds `document-export` and the PDF/file utilities to real pedigree jobs: pedigrees, cage cards, herd sheets. |
| `adminModuleReference.ts` | Human copy for the Admin module chart: what each registered module does, what hiding it actually removes, and the suite that drives it. Keyed by `AppModuleId`, so a registry change fails the typecheck until the chart describes it. |
| `animalCsvConfig.ts` | The animal column schema and field mappings the CSV importer and exporter are configured with. |
| `animalProfileSchema.ts` | The animal record schema: required fields, validation and the serialised profile shape. |
| `PlatformBridgeContext.tsx` | React context that gives every screen the platform bridge without threading it through props. |

`ports/` is the boundary components are allowed to use for store and platform access, so a screen can
read what it needs without importing `src/storage` or `src/hooks/barnStore` internals.

## The Module Hider

`ModuleHider.ts` is the one place a module is taken off the screens. It is named for exactly what
it does, because it **does not disable anything**:

- **Hides:** the route (so its lazy chunk is never requested), navigation and keyboard shortcuts,
  dashboard cards and hub blocks, launcher buttons, and reminders that exist only to open it.
- **Keeps:** the module's code in the build and its chunk in the precache list, its storage and data
  paths, and the engines other screens already use. Hiding never deletes or migrates a record.

`MODULE_HIDER_BEHAVIOUR` (in `adminModuleReference.ts`, so the prose ships with the lazy Admin route
rather than the boot chunk) is the authoritative two-sided list, and the Admin screen renders it, so
the page and this section cannot drift apart.

**Ownership.** `MODULE_OWNERS` lets one module carry a cluster: the Prompts Directory and the
Suggestion Backlog belong to `admin`, so they are open only while it is, whatever their own `status`
says. That is why the owner's toolkit leaves with a single word instead of leaving two orphan routes
and dead launchers behind. An id that nothing reads hides nothing at all — the Admin
chart labels those “Is this even a thing?”.

## Rules

- **Import direction.** `app` may import `@engine/*`, `@features/*`, `@domain/*`, `src/utils`,
  `src/storage` and `src/native`. Nothing imports `app` except `src/hooks` and `src/components`.
- **No rules of its own.** If a mapping needs a livestock decision (gestation length, registration
  rules), it belongs in `@domain/*` and is wired here; if it needs a generic codec, it belongs in
  `@features/*`.
- **Ports, not storage.** A component reaching for data gets a port from `ports/`; a direct storage
  import from a screen fails `verify:layers` (burn-down budget
  `scripts/ui-storage-coupling-budget.json` must stay empty).
- **Boot stays locked.** `src/main.tsx`, `src/App.tsx` and `index.html` are outside this layer and
  checksum-locked; wiring changes here must remain additive.

## Verification

```bash
npm run verify:layers       # import direction and sibling rules
npm run verify:extraction   # proves this layer is not needed by the extractable ones
npm run verify:readmes      # this README names every module in this folder
npm test -- src/app         # wiring and port contract tests
```
